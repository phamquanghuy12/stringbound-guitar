#!/usr/bin/env node
/**
 * Extracts per-song structure clock timestamps and lead-in indices
 * from `/Users/vking34/Downloads/justin_guitar_re/songdata` for every song
 * listed in `src/data/bandBackingTracks.ts`, producing lazy-loaded
 * `public/data/band-clocks.json`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SOURCE_DIR = '/Users/vking34/Downloads/justin_guitar_re/songdata';
const STRUCT_DIR = path.join(SOURCE_DIR, 'structures');
const CHORDS_DIR = path.join(SOURCE_DIR, 'chords');
const TRACKS_TS_PATH = path.join(ROOT, 'src/data/bandBackingTracks.ts');
const OUT_JSON_PATH = path.join(ROOT, 'public/data/band-clocks.json');

function roundMs(value) {
  return Math.round(Number(value) * 1000) / 1000;
}

function main() {
  const tracksSrc = fs.readFileSync(TRACKS_TS_PATH, 'utf8');
  const songIds = [
    ...new Set([...tracksSrc.matchAll(/songId:\s*(\d+)/g)].map((m) => Number(m[1]))),
  ].sort((a, b) => a - b);

  const output = {};
  let missingCount = 0;

  for (const sid of songIds) {
    const structPath = path.join(STRUCT_DIR, `${sid}.json`);
    if (!fs.existsSync(structPath)) {
      missingCount += 1;
      continue;
    }

    const structDoc = JSON.parse(fs.readFileSync(structPath, 'utf8'));
    const rawClock = Array.isArray(structDoc.clock) ? structDoc.clock : [];
    const stBars = Array.isArray(structDoc.bars) ? structDoc.bars : [];

    // Match the exact first bar imported by `scripts/import-justin-re-songs.mjs`
    let songStartBarIndex = -1;
    const chordPath = path.join(CHORDS_DIR, `${sid}.json`);
    if (fs.existsSync(chordPath)) {
      const chordDoc = JSON.parse(fs.readFileSync(chordPath, 'utf8'));
      const chBars = Array.isArray(chordDoc.bars) ? chordDoc.bars : [];
      songStartBarIndex = chBars.findIndex(
        (b) => Array.isArray(b?.chords) && b.chords.length > 0,
      );
    }
    if (songStartBarIndex < 0) {
      songStartBarIndex = stBars.findIndex(
        (b) => Array.isArray(b?.events) && b.events.some((e) => e?.type === 'chord'),
      );
    }
    if (songStartBarIndex < 0) {
      songStartBarIndex = 0;
    }

    let countInBarIndex = stBars.findIndex(
      (b) => Array.isArray(b?.events) && b.events.some((e) => e?.type === 'countIn'),
    );
    if (countInBarIndex < 0) {
      countInBarIndex = songStartBarIndex > 0 ? songStartBarIndex - 1 : -1;
    }

    const clock = rawClock
      .map((t) => roundMs(t))
      .filter((t) => Number.isFinite(t) && t >= 0);

    if (clock.length === 0) {
      missingCount += 1;
      continue;
    }

    output[String(sid)] = {
      s: songStartBarIndex,
      c: countInBarIndex,
      t: clock,
    };
  }

  fs.mkdirSync(path.dirname(OUT_JSON_PATH), { recursive: true });
  fs.writeFileSync(OUT_JSON_PATH, JSON.stringify(output), 'utf8');

  const bytes = fs.statSync(OUT_JSON_PATH).size;
  console.log(
    `Generated ${OUT_JSON_PATH}: ${Object.keys(output).length} entries (${missingCount} skipped), ${(bytes / 1024).toFixed(1)} KB`,
  );
}

main();
