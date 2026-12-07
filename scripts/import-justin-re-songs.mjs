#!/usr/bin/env node
/**
 * Reproducible importer selecting 100 Grade/Module-filtered songs exclusively
 * from `/Users/vking34/Downloads/justin_guitar_re` (no copyrighted lyrics or audio URLs).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SOURCE_DIR = '/Users/vking34/Downloads/justin_guitar_re/songdata';
const CATALOG_PATH = path.join(SOURCE_DIR, 'songcatalog.json');
const CHORDS_DIR = path.join(SOURCE_DIR, 'chords');
const OUT_PATH = path.join(ROOT, 'src/data/justinReSongs.ts');

const TARGET_COUNTS = { 1: 40, 2: 35, 3: 25 };
const ALLOWED_METERS = new Set(['4/4', '3/4', '6/8']);

function loadWebChordGrades() {
  const raw = fs.readFileSync(path.join(ROOT, 'src/data/chords.ts'), 'utf8');
  const map = new Map();
  const re = /id:\s*'([^']+)'[\s\S]*?grade:\s*(\d)/g;
  for (const m of raw.matchAll(re)) {
    map.set(m[1], Number(m[2]));
  }
  return map;
}

function normalizeTitleKey(title) {
  return title
    .toLowerCase()
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function loadExistingNormalizedTitles() {
  const songsRaw = fs.readFileSync(path.join(ROOT, 'src/data/songs.ts'), 'utf8');
  const ytRaw = fs.readFileSync(path.join(ROOT, 'src/data/songYouTubeTracks.ts'), 'utf8');
  const blocked = new Set();

  for (const m of songsRaw.matchAll(/titleVi:\s*(['"`])([\s\S]*?)\1/g)) {
    const clean = m[2]
      .replace(/^\d+\.\s*/, '')
      .replace(/\([^)]*\)/g, ' ');
    for (const part of clean.split(/[\/·–—]/)) {
      const k = normalizeTitleKey(part);
      if (k.length >= 3) blocked.add(k);
    }
  }
  for (const m of ytRaw.matchAll(/artistLabel:\s*(['"`])([\s\S]*?)\1/g)) {
    const parts = m[2].split(/[—–-]/);
    const titlePart = parts.length > 1 ? parts.slice(1).join(' ') : parts[0];
    const k = normalizeTitleKey(titlePart);
    if (k.length >= 3) blocked.add(k);
  }
  return blocked;
}

function mapModuleId(grade, chordSet, sourceModuleTag) {
  if (grade === 1) {
    const has = (c) => chordSet.has(c);
    const onlyIn = (allowed) => [...chordSet].every((c) => allowed.has(c));
    if (onlyIn(new Set(['Em'])) || onlyIn(new Set(['A']))) return 'g1-m0';
    if (onlyIn(new Set(['A', 'D']))) return 'g1-m1';
    if (onlyIn(new Set(['A', 'D', 'E']))) return 'g1-m2';
    if (onlyIn(new Set(['A', 'D', 'E', 'Em', 'Am']))) return 'g1-m3';
    if (onlyIn(new Set(['A', 'D', 'E', 'Em', 'Am', 'Dm']))) return 'g1-m4';
    if (onlyIn(new Set(['A', 'D', 'E', 'Em', 'Am', 'Dm', 'C']))) return 'g1-m5';
    if (sourceModuleTag === 'Module 7' || (has('G') && chordSet.size >= 5)) return 'g1-m7';
    return 'g1-m6';
  }
  if (grade === 2) {
    if (['E5', 'A5', 'G5', 'C5', 'D5'].some((c) => chordSet.has(c))) return 'g2-m5';
    if (['F', 'Am7', 'Dm7'].some((c) => chordSet.has(c))) return 'g2-m6';
    return 'g2-m4';
  }
  if (['Fm', 'F#m', 'Gm', 'Bm', 'B', 'C#m'].some((c) => chordSet.has(c))) return 'g3-m7';
  return 'g3-m8';
}

function mapStrummingPatternId(timeSignature, strumCode) {
  if (timeSignature === '3/4') return 'waltz-3-4';
  if (timeSignature === '6/8') return 'slow-6-8';
  const code = String(strumCode || '').trim();
  if (code === '1-1') return 'strum-beat-1';
  if (code === '4-1' || code === '4-2' || code === '4-3') return 'down-quarter';
  if (code === '8-2' || code === '8-3') return 'folk-4-4';
  if (code === '12-0' || code === '12-1' || code === '12-2') return 'blues-shuffle';
  if (code.startsWith('16-')) return 'pop-16th';
  return 'old-faithful';
}

function mapStyle(tags, strummingPatternId) {
  const tagSet = new Set(tags || []);
  if (tagSet.has('Blues') || tagSet.has('Jazz') || strummingPatternId === 'blues-shuffle') {
    return 'Blues';
  }
  if (
    tagSet.has('Rock') ||
    tagSet.has('Hard/Metal') ||
    tagSet.has('Punk/Grunge') ||
    tagSet.has('Power Chords') ||
    tagSet.has('Alternative') ||
    tagSet.has('Hard Rock')
  ) {
    return 'Rock / Power';
  }
  if (tagSet.has('Pop') || tagSet.has('Soft rock') || tagSet.has('Soul') || tagSet.has('R&B')) {
    return 'Pop Ballad';
  }
  return 'Folk / Acoustic';
}

const GENRE_ALIASES = {
  Traditionnal: 'Traditional',
  'Folk ': 'Folk',
  'TV & movie soundtrack': 'Soundtrack',
};

const NON_GENRE_TAGS = new Set([
  'English',
  'Spanish',
  'German',
  'Finnish',
  '2 Chords',
  '3 Chords',
  '4 Chords',
  'Color Chord',
  'Easy-To-Play',
  'Duet',
  'Free',
  'Hidden',
  'Live',
  'Love',
  'Power Chords',
  'Beginner',
  'Valentine',
  'Christmas',
  'Holiday',
  '50s',
  '60s',
  '70s',
  '80s',
  '90s',
  '00s',
  '10s',
]);

function extractGenres(tags, fallbackStyle) {
  const unique = new Set();
  for (const raw of tags || []) {
    const clean = (GENRE_ALIASES[raw] ?? raw).trim();
    if (!clean || NON_GENRE_TAGS.has(clean) || /^Module\b/i.test(clean)) continue;
    unique.add(clean);
  }
  if (unique.size === 0 && fallbackStyle) {
    unique.add(fallbackStyle);
  }
  return [...unique];
}

function buildSections(bars) {
  // Trim leading empty count-in bars
  let startIdx = 0;
  while (startIdx < bars.length && (!bars[startIdx].chords || bars[startIdx].chords.length === 0)) {
    startIdx++;
  }

  const sections = [];
  let prevMeasure = null;

  for (let i = startIdx; i < bars.length; i++) {
    const bar = bars[i];
    const chords = bar.chords || [];
    let measure = null;

    if (chords.length === 0) {
      if (!prevMeasure) continue;
      measure = { ...prevMeasure };
    } else if (chords.length === 1 || chords[0].name === chords[1].name) {
      measure = { chordId: chords[0].name };
    } else {
      measure = { chordId: chords[0].name, secondChordId: chords[1].name };
    }

    prevMeasure = measure;
    const label = (bar.part || 'Main').trim() || 'Main';
    const lastSec = sections[sections.length - 1];
    if (lastSec && lastSec.label === label) {
      lastSec.measures.push(measure);
    } else {
      sections.push({ label, measures: [measure] });
    }
  }
  return sections;
}

function main() {
  const chordGrades = loadWebChordGrades();
  const blockedTitles = loadExistingNormalizedTitles();
  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));

  const artistMap = new Map();
  for (const item of catalog.artists || []) {
    for (const [aid, info] of Object.entries(item)) {
      artistMap.set(aid, info?.name || 'Unknown');
    }
  }

  const candidates = [];
  const seenNormalizedTitles = new Set();

  for (const entry of catalog.songs || []) {
    const [sid, meta] = Object.entries(entry)[0];
    const tags = meta.tags || [];
    if (tags.includes('Essential Ukulele') || tags.includes('Hidden')) continue;

    const title = String(meta.title || '').trim();
    const normTitle = normalizeTitleKey(title);
    if (!title || normTitle.length < 2 || blockedTitles.has(normTitle)) continue;

    const artist = artistMap.get(meta.primaryArtist) || 'Unknown';
    if (artist.toLowerCase().includes('musopian')) continue;

    const chordPath = path.join(CHORDS_DIR, `${sid}.json`);
    if (!fs.existsSync(chordPath)) continue;

    const chordDoc = JSON.parse(fs.readFileSync(chordPath, 'utf8'));
    const bars = chordDoc.bars || [];
    const nonEmptyBars = bars.filter((b) => Array.isArray(b.chords) && b.chords.length > 0);
    if (nonEmptyBars.length < 8) continue;

    const meters = new Set(nonEmptyBars.map((b) => b.meter));
    if (meters.size !== 1) continue;
    const [timeSignature] = [...meters];
    if (!ALLOWED_METERS.has(timeSignature)) continue;

    const maxChordsPerBar = Math.max(...nonEmptyBars.map((b) => b.chords.length));
    if (maxChordsPerBar > 2) continue;

    const bpm = Math.round(Number(meta.bpm || 0));
    if (!Number.isFinite(bpm) || bpm < 45 || bpm > 210) continue;

    const chordSet = new Set();
    let validChords = true;
    for (const b of nonEmptyBars) {
      for (const c of b.chords) {
        if (!chordGrades.has(c.name)) {
          validChords = false;
          break;
        }
        chordSet.add(c.name);
      }
      if (!validChords) break;
    }
    if (!validChords || chordSet.size === 0) continue;

    if (seenNormalizedTitles.has(normTitle)) continue;
    seenNormalizedTitles.add(normTitle);

    const sections = buildSections(bars);
    const totalMeasures = sections.reduce((acc, s) => acc + s.measures.length, 0);
    if (sections.length === 0 || totalMeasures < 8) continue;

    const grade = Math.max(...[...chordSet].map((c) => chordGrades.get(c)));
    const moduleTags = tags.filter((t) => /^Module\s+\d+$/.test(t));
    const sourceModuleTag = moduleTags[0];
    const moduleId = mapModuleId(grade, chordSet, sourceModuleTag);
    const strummingPatternId = mapStrummingPatternId(timeSignature, meta.strum);
    const style = mapStyle(tags, strummingPatternId);
    const genres = extractGenres(tags, style);

    const requiredChordIds = [];
    const seenReq = new Set();
    for (const sec of sections) {
      for (const m of sec.measures) {
        if (!seenReq.has(m.chordId)) {
          seenReq.add(m.chordId);
          requiredChordIds.push(m.chordId);
        }
        if (m.secondChordId && !seenReq.has(m.secondChordId)) {
          seenReq.add(m.secondChordId);
          requiredChordIds.push(m.secondChordId);
        }
      }
    }

    const hasNamedParts = sections.some((s) => s.label !== 'Main');
    const score =
      (sourceModuleTag ? 1000 : 0) +
      (hasNamedParts ? 200 : 0) +
      (totalMeasures >= 24 && totalMeasures <= 110 ? 100 : 0) +
      (chordSet.size >= 3 ? 20 : 0);

    candidates.push({
      score,
      sid,
      song: {
        id: `jg-re-${sid}`,
        titleVi: title,
        subtitleVi: `${artist} · ${sourceModuleTag ?? `Grade ${grade}`} · ${totalMeasures} ô nhịp`,
        artist,
        genres,
        ...(sourceModuleTag ? { sourceModuleTag } : {}),
        grade,
        moduleId,
        style,
        bpm,
        timeSignature,
        key: String(chordDoc.key || requiredChordIds[0]),
        defaultCapo: 0,
        strummingPatternId,
        requiredChordIds,
        tipVi: `Bài nhập từ justin_guitar_re (${artist}${sourceModuleTag ? ` · ${sourceModuleTag}` : ''}). Chú ý vòng hợp âm ${requiredChordIds.join(' – ')} ở nhịp ${timeSignature}, ${bpm} BPM.`,
        sections,
      },
    });
  }

  const selected = [];
  for (const grade of [1, 2, 3]) {
    const byGrade = candidates
      .filter((c) => c.song.grade === grade)
      .sort((a, b) => b.score - a.score || a.song.titleVi.localeCompare(b.song.titleVi));

    // Spread module picks cleanly when filling quota
    const picks = byGrade.slice(0, TARGET_COUNTS[grade]).map((c) => c.song);
    if (picks.length < TARGET_COUNTS[grade]) {
      throw new Error(`Grade ${grade} only had ${picks.length} candidates, expected ${TARGET_COUNTS[grade]}`);
    }
    selected.push(...picks);
  }

  selected.sort(
    (a, b) =>
      a.grade - b.grade ||
      (a.moduleId || '').localeCompare(b.moduleId || '') ||
      a.titleVi.localeCompare(b.titleVi),
  );

  const fileBanner = `import type { Song } from '../domain/types';

/**
 * 100 Grade/Module-filtered Play-Along songs imported exclusively from
 * /Users/vking34/Downloads/justin_guitar_re (no copyrighted lyrics or audio URLs).
 * Regenerate via: node scripts/import-justin-re-songs.mjs
 */
export const JUSTIN_RE_SONGS: Song[] = ${JSON.stringify(selected, null, 2)};

export const JUSTIN_RE_SONG_MAP: Record<string, Song> = Object.fromEntries(
  JUSTIN_RE_SONGS.map((s) => [s.id, s]),
);

export function getJustinReSongById(id: string): Song | undefined {
  return Object.prototype.hasOwnProperty.call(JUSTIN_RE_SONG_MAP, id)
    ? JUSTIN_RE_SONG_MAP[id]
    : undefined;
}

export function isJustinReSongId(id: string): boolean {
  return Object.prototype.hasOwnProperty.call(JUSTIN_RE_SONG_MAP, id);
}
`;

  fs.writeFileSync(OUT_PATH, fileBanner, 'utf8');

  const gradeStats = selected.reduce((acc, s) => {
    acc[s.grade] = (acc[s.grade] || 0) + 1;
    return acc;
  }, {});
  const moduleTagCount = selected.filter((s) => s.sourceModuleTag).length;
  console.log(`Generated ${selected.length} songs -> ${OUT_PATH}`);
  console.log('By grade:', gradeStats, '| With Justin Module tag:', moduleTagCount);
}

main();
