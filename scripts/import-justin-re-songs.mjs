#!/usr/bin/env node
/**
 * Reproducible maximum-scope importer reading exclusively from
 * `/Users/vking34/Downloads/justin_guitar_re` (ignoring /Users/vking34/Downloads/data,
 * never importing copyrighted lyrics or Musopia .m4a audio URLs).
 *
 * Outputs:
 * - public/data/justin-re-songs.json (lazy-loaded compact JSON of full Song records)
 * - src/data/justinReSongIndex.ts (lightweight static catalog index without `sections`)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SOURCE_DIR = '/Users/vking34/Downloads/justin_guitar_re/songdata';
const CATALOG_PATH = path.join(SOURCE_DIR, 'songcatalog.json');
const CHORDS_DIR = path.join(SOURCE_DIR, 'chords');

const OUT_JSON_PATH = path.join(ROOT, 'public/data/justin-re-songs.json');
const OUT_INDEX_PATH = path.join(ROOT, 'src/data/justinReSongIndex.ts');
const LEGACY_TS_PATH = path.join(ROOT, 'src/data/justinReSongs.ts');

const SUPPORTED_METERS = new Set(['4/4', '3/4', '6/8', '2/4', '12/8', '5/4', '6/4', '3/8']);
const METER_DEFAULT_PATTERN = {
  '4/4': 'strum-8-1',
  '3/4': 'strum-3-2',
  '6/8': 'strum-6-1',
  '2/4': 'meter-2-4',
  '12/8': 'strum-12-0',
  '5/4': 'meter-5-4',
  '6/4': 'meter-6-4',
  '3/8': 'meter-3-8',
};

const PITCH_CLASS_MAP = {
  C: 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  F: 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
};

function extractAssignedJson(fileText, startMarker, endMarker) {
  const start = fileText.indexOf(startMarker);
  if (start < 0) throw new Error(`Missing marker: ${startMarker}`);
  const from = start + startMarker.length;
  const end = endMarker ? fileText.indexOf(endMarker, from) : fileText.lastIndexOf(';');
  if (end < 0) throw new Error(`Missing end marker after: ${startMarker}`);
  return JSON.parse(fileText.slice(from, end).trim());
}

function loadWebChordsAndAliases() {
  const coreRaw = fs.readFileSync(path.join(ROOT, 'src/data/chords.ts'), 'utf8');
  const gradeMap = new Map();
  const re = /id:\s*'([^']+)'[\s\S]*?grade:\s*(\d)/g;
  for (const m of coreRaw.matchAll(re)) {
    gradeMap.set(m[1], Number(m[2]));
  }

  const extRaw = fs.readFileSync(path.join(ROOT, 'src/data/justinExtendedChords.ts'), 'utf8');
  const extChords = extractAssignedJson(
    extRaw,
    'export const EXTENDED_CHORDS: ChordDefinition[] = ',
    ';\n\nexport const CORE_ALTERNATE_VOICINGS',
  );
  for (const c of extChords) {
    gradeMap.set(c.id, Number(c.grade) || 2);
  }

  const aliasObj = extractAssignedJson(
    extRaw,
    'export const CHORD_ALIAS_MAP: Record<string, string> = ',
    ';\n',
  );
  const aliasMap = new Map(Object.entries(aliasObj));
  return { gradeMap, aliasMap };
}

function loadWebStrummingPatterns() {
  const coreRaw = fs.readFileSync(path.join(ROOT, 'src/data/strummingPatterns.ts'), 'utf8');
  const map = new Map();
  const coreRe = /id:\s*'([^']+)'[\s\S]*?timeSignature:\s*'([^']+)'/g;
  for (const m of coreRaw.matchAll(coreRe)) {
    map.set(m[1], m[2]);
  }

  const justinRaw = fs.readFileSync(path.join(ROOT, 'src/data/justinStrummingPatterns.ts'), 'utf8');
  const justinList = extractAssignedJson(
    justinRaw,
    'export const JUSTIN_STRUMMING_PATTERNS: StrummingPattern[] = ',
    ';\n',
  );
  for (const p of justinList) {
    map.set(p.id, p.timeSignature);
  }
  return map;
}

function normalizeMeter(rawMeter) {
  const m = String(rawMeter || '').trim();
  if (m === '1/4') return '2/4';
  if (m === '12/4' || m === '4/2') return '4/4';
  if (SUPPORTED_METERS.has(m)) return m;
  return '4/4';
}

function parseRootAndMinor(symbol) {
  const m = /^([A-G][#b]?)(m(?!aj))?/.exec(String(symbol || '').trim());
  if (!m || !(m[1] in PITCH_CLASS_MAP)) return null;
  return { pc: PITCH_CLASS_MAP[m[1]], isMinor: Boolean(m[2]), triad: m[1] + (m[2] ? 'm' : '') };
}

function diatonicFitScore(kpc, isMinor, requiredChordIds) {
  const allowed = new Set();
  const add = (pc, min) => allowed.add(`${((pc % 12) + 12) % 12}:${min ? 'm' : 'M'}`);
  if (!isMinor) {
    add(kpc, false);
    add(kpc + 2, true);
    add(kpc + 4, true);
    add(kpc + 5, false);
    add(kpc + 7, false);
    add(kpc + 9, true);
  } else {
    add(kpc, true);
    add(kpc + 3, false);
    add(kpc + 5, true);
    add(kpc + 7, true);
    add(kpc + 7, false);
    add(kpc + 8, false);
    add(kpc + 10, false);
  }
  let hits = 0;
  for (const cid of requiredChordIds) {
    const parsed = parseRootAndMinor(cid);
    if (!parsed) continue;
    if (
      allowed.has(`${parsed.pc}:${parsed.isMinor ? 'm' : 'M'}`) ||
      (cid.endsWith('5') && (allowed.has(`${parsed.pc}:M`) || allowed.has(`${parsed.pc}:m`)))
    ) {
      hits++;
    }
  }
  return hits;
}

function inferShapeKeyAndCapo(concertKeyRaw, requiredChordIds, sections) {
  const docParsed = parseRootAndMinor(concertKeyRaw);
  const firstChord = sections[0]?.measures[0]?.chordId ?? requiredChordIds[0];
  const lastSec = sections[sections.length - 1];
  const lastChord = lastSec?.measures[lastSec.measures.length - 1]?.chordId ?? firstChord;
  const firstParsed = parseRootAndMinor(firstChord);
  const lastParsed = parseRootAndMinor(lastChord);

  if (!docParsed) {
    return {
      key: firstParsed?.triad ?? requiredChordIds[0],
      defaultCapo: 0,
      halfStepDownKey: null,
    };
  }

  const relPc = docParsed.isMinor ? (docParsed.pc + 3) % 12 : (docParsed.pc + 9) % 12;
  const relMinor = !docParsed.isMinor;

  const exactInReq = requiredChordIds.some((c) => {
    const p = parseRootAndMinor(c);
    return p && p.pc === docParsed.pc && p.isMinor === docParsed.isMinor;
  });
  const relInReq = requiredChordIds.some((c) => {
    const p = parseRootAndMinor(c);
    return p && p.pc === relPc && p.isMinor === relMinor;
  });
  const tonicRootMatch = Boolean(firstParsed && firstParsed.pc === docParsed.pc);

  if (exactInReq || relInReq || tonicRootMatch) {
    return { key: String(concertKeyRaw).trim(), defaultCapo: 0, halfStepDownKey: null };
  }

  const candidates = [];
  const seen = new Set();
  for (const c of [firstChord, lastChord, ...requiredChordIds]) {
    const p = parseRootAndMinor(c);
    if (p && !seen.has(p.triad)) {
      seen.add(p.triad);
      candidates.push(p);
    }
  }

  let best = candidates[0];
  let bestScore = -1;
  for (const cand of candidates) {
    const fit = diatonicFitScore(cand.pc, cand.isMinor, requiredChordIds);
    const sameMode = cand.isMinor === docParsed.isMinor ? 2.0 : 0.0;
    const isFirst = firstParsed && cand.triad === firstParsed.triad;
    const isLast = lastParsed && cand.triad === lastParsed.triad;
    const anchor = isFirst && isLast ? 2.0 : isFirst ? 1.0 : isLast ? 0.5 : 0.0;
    const total = fit + sameMode + anchor;
    if (total > bestScore) {
      bestScore = total;
      best = cand;
    }
  }

  if (!best) {
    return { key: String(concertKeyRaw).trim(), defaultCapo: 0, halfStepDownKey: null };
  }

  const delta = (docParsed.pc - best.pc + 12) % 12;
  const defaultCapo =
    delta >= 1 && delta <= 7 && best.isMinor === docParsed.isMinor ? delta : 0;
  const halfStepDownKey =
    defaultCapo === 0 && delta === 11 ? String(concertKeyRaw).trim() : null;

  return { key: best.triad, defaultCapo, halfStepDownKey };
}

function normalizeTitleKey(title) {
  return title
    .toLowerCase()
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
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
    if (['F', 'Am7', 'Dm7', 'Fmini', 'Fmaj7', 'Fmaj7/C'].some((c) => chordSet.has(c))) return 'g2-m6';
    return 'g2-m4';
  }
  if (['Fm', 'F#m', 'Gm', 'Bm', 'B', 'C#m', 'Bb', 'Eb', 'Ab'].some((c) => chordSet.has(c))) return 'g3-m7';
  return 'g3-m8';
}

function resolvePlayableStrummingPattern(timeSignature, strumCode, patternMeterMap) {
  const code = String(strumCode || '').trim();
  if (code && code !== 'none') {
    const cand = code.startsWith('strum-') ? code : `strum-${code}`;
    if (!cand.includes('none') && patternMeterMap.get(cand) === timeSignature) {
      return cand;
    }
  }
  return METER_DEFAULT_PATTERN[timeSignature] ?? 'strum-8-1';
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
    for (const part of String(raw).split('|')) {
      const clean = (GENRE_ALIASES[part] ?? part).trim();
      if (!clean || NON_GENRE_TAGS.has(clean) || /^Module\b/i.test(clean)) continue;
      unique.add(clean);
    }
  }
  if (unique.size === 0 && fallbackStyle) {
    unique.add(fallbackStyle);
  }
  return [...unique];
}

function resolveCanonicalChord(rawName, gradeMap, aliasMap) {
  const clean = String(rawName || '').trim();
  if (!clean) return null;
  if (gradeMap.has(clean)) return clean;
  const aliased = aliasMap.get(clean);
  if (aliased && gradeMap.has(aliased)) return aliased;
  return null;
}

function buildSections(bars, songTimeSignature, gradeMap, aliasMap) {
  let startIdx = 0;
  while (startIdx < bars.length && (!bars[startIdx].chords || bars[startIdx].chords.length === 0)) {
    startIdx++;
  }

  const sections = [];
  let prevMeasure = null;

  for (let i = startIdx; i < bars.length; i++) {
    const bar = bars[i];
    const barMeter = normalizeMeter(bar.meter || songTimeSignature);
    const chords = bar.chords || [];
    let measure = null;

    if (chords.length === 0) {
      if (!prevMeasure) continue;
      measure = { chordId: prevMeasure.chordId, ...(prevMeasure.secondChordId ? { secondChordId: prevMeasure.secondChordId } : {}) };
    } else if (chords.length === 1) {
      const c0 = resolveCanonicalChord(chords[0].name, gradeMap, aliasMap);
      if (!c0) return null;
      measure = { chordId: c0 };
    } else if (chords.length === 2) {
      const c0 = resolveCanonicalChord(chords[0].name, gradeMap, aliasMap);
      const c1 = resolveCanonicalChord(chords[1].name, gradeMap, aliasMap);
      if (!c0 || !c1) return null;
      measure = c0 === c1 ? { chordId: c0 } : { chordId: c0, secondChordId: c1 };
    } else {
      // Compress 3+ chord bars into half-bar pair (start & midpoint)
      const c0 = resolveCanonicalChord(chords[0].name, gradeMap, aliasMap);
      const midIdx = Math.floor(chords.length / 2);
      const cMid = resolveCanonicalChord(chords[midIdx].name, gradeMap, aliasMap);
      if (!c0 || !cMid) return null;
      measure = c0 === cMid ? { chordId: c0 } : { chordId: c0, secondChordId: cMid };
    }

    if (barMeter !== songTimeSignature) {
      measure.strummingPatternId = METER_DEFAULT_PATTERN[barMeter] ?? 'strum-8-1';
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
  const { gradeMap, aliasMap } = loadWebChordsAndAliases();
  const patternMeterMap = loadWebStrummingPatterns();
  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));

  const artistMap = new Map();
  for (const item of catalog.artists || []) {
    for (const [aid, info] of Object.entries(item)) {
      artistMap.set(aid, info?.name || 'Unknown');
    }
  }

  const dedupedByKey = new Map();
  const skippedStats = { ukuleleOrHidden: 0, missingFileOrTooShort: 0, missingChords: 0, internalDuplicate: 0 };

  for (const entry of catalog.songs || []) {
    const [sid, meta] = Object.entries(entry)[0];
    const tags = meta.tags || [];
    if (tags.includes('Essential Ukulele') || tags.includes('Hidden')) {
      skippedStats.ukuleleOrHidden++;
      continue;
    }

    const title = String(meta.title || '').trim();
    const normTitle = normalizeTitleKey(title);
    if (!title || normTitle.length < 1) continue;

    const artistRaw = artistMap.get(meta.primaryArtist) || 'JustinGuitar Catalog';
    const artist = artistRaw.toLowerCase().includes('musopian') ? 'JustinGuitar Practice' : artistRaw;

    const chordPath = path.join(CHORDS_DIR, `${sid}.json`);
    if (!fs.existsSync(chordPath)) {
      skippedStats.missingFileOrTooShort++;
      continue;
    }

    const chordDoc = JSON.parse(fs.readFileSync(chordPath, 'utf8'));
    const bars = chordDoc.bars || [];
    const nonEmptyBars = bars.filter((b) => Array.isArray(b.chords) && b.chords.length > 0);
    if (nonEmptyBars.length < 4) {
      skippedStats.missingFileOrTooShort++;
      continue;
    }

    // Dominant normalized meter across played bars
    const meterCounts = new Map();
    for (const b of nonEmptyBars) {
      const m = normalizeMeter(b.meter);
      meterCounts.set(m, (meterCounts.get(m) || 0) + 1);
    }
    const timeSignature = [...meterCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '4/4';

    const rawBpm = Number(meta.bpm || 0);
    const bpm = Number.isFinite(rawBpm) && rawBpm > 0 ? Math.max(40, Math.min(240, Math.round(rawBpm))) : 100;

    const chordSet = new Set();
    let hasMissingChord = false;
    for (const b of nonEmptyBars) {
      for (const c of b.chords) {
        const canonical = resolveCanonicalChord(c.name, gradeMap, aliasMap);
        if (!canonical) {
          hasMissingChord = true;
          break;
        }
        chordSet.add(canonical);
      }
      if (hasMissingChord) break;
    }
    if (hasMissingChord || chordSet.size === 0) {
      skippedStats.missingChords++;
      continue;
    }

    const sections = buildSections(bars, timeSignature, gradeMap, aliasMap);
    if (!sections || sections.length === 0) {
      skippedStats.missingChords++;
      continue;
    }
    const totalMeasures = sections.reduce((acc, s) => acc + s.measures.length, 0);
    if (totalMeasures < 4) {
      skippedStats.missingFileOrTooShort++;
      continue;
    }

    const rawGrade = Math.max(...[...chordSet].map((c) => gradeMap.get(c) ?? 2));
    const grade = rawGrade === 1 || rawGrade === 2 || rawGrade === 3 ? rawGrade : 2;
    const moduleTags = tags.filter((t) => /^Module\s+\d+$/.test(t));
    const sourceModuleTag = moduleTags[0];
    const moduleId = mapModuleId(grade, chordSet, sourceModuleTag);
    const strummingPatternId = resolvePlayableStrummingPattern(timeSignature, meta.strum, patternMeterMap);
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
    const { key, defaultCapo, halfStepDownKey } = inferShapeKeyAndCapo(
      chordDoc.key || requiredChordIds[0],
      requiredChordIds,
      sections,
    );
    const capoTip =
      defaultCapo > 0
        ? ` Gợi ý kẹp Capo ngăn ${defaultCapo} để khớp giọng bản thu.`
        : halfStepDownKey
          ? ` Bản thu gốc hạ dây nửa cung (${halfStepDownKey}).`
          : '';
    const score =
      (sourceModuleTag ? 1000 : 0) +
      (hasNamedParts ? 200 : 0) +
      Math.min(100, totalMeasures) +
      (chordSet.size >= 3 ? 20 : 0);

    const songObj = {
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
      key,
      defaultCapo,
      strummingPatternId,
      requiredChordIds,
      tipVi: `Bài nhập từ justin_guitar_re (${artist}${sourceModuleTag ? ` · ${sourceModuleTag}` : ''}). Chú ý vòng hợp âm ${requiredChordIds.join(' – ')} ở nhịp ${timeSignature}, ${bpm} BPM.${capoTip}`,
      sections,
    };

    const dedupeKey = `${normTitle}|${artist.toLowerCase()}`;
    const prev = dedupedByKey.get(dedupeKey);
    if (prev) {
      skippedStats.internalDuplicate++;
      if (score > prev.score) {
        dedupedByKey.set(dedupeKey, { score, song: songObj, barCount: totalMeasures });
      }
    } else {
      dedupedByKey.set(dedupeKey, { score, song: songObj, barCount: totalMeasures });
    }
  }

  const allEntries = [...dedupedByKey.values()];
  allEntries.sort(
    (a, b) =>
      a.song.grade - b.song.grade ||
      (a.song.moduleId || '').localeCompare(b.song.moduleId || '') ||
      a.song.titleVi.localeCompare(b.song.titleVi),
  );

  const selectedSongs = allEntries.map((e) => e.song);
  const indexEntries = allEntries.map(({ song, barCount }) => {
    const { sections: _sections, ...metaOnly } = song;
    return { ...metaOnly, barCount };
  });

  fs.mkdirSync(path.dirname(OUT_JSON_PATH), { recursive: true });
  fs.writeFileSync(OUT_JSON_PATH, JSON.stringify(selectedSongs), 'utf8');

  const indexBanner = `import type { SongCatalogIndexEntry } from '../domain/types';

/**
 * Lightweight static catalog index (~${indexEntries.length} songs) without measure arrays.
 * Full song arrangements live in lazy-loaded public/data/justin-re-songs.json.
 * Regenerate via: node scripts/import-justin-re-songs.mjs
 */
export const JUSTIN_RE_SONG_INDEX: SongCatalogIndexEntry[] = JSON.parse(
  ${JSON.stringify(JSON.stringify(indexEntries))}
) as SongCatalogIndexEntry[];

export const JUSTIN_RE_SONG_INDEX_MAP: Record<string, SongCatalogIndexEntry> = Object.fromEntries(
  JUSTIN_RE_SONG_INDEX.map((s) => [s.id, s]),
);

export function getJustinReSongMeta(id: string): SongCatalogIndexEntry | undefined {
  return Object.prototype.hasOwnProperty.call(JUSTIN_RE_SONG_INDEX_MAP, id)
    ? JUSTIN_RE_SONG_INDEX_MAP[id]
    : undefined;
}

export function isJustinReSongId(id: string): boolean {
  return Object.prototype.hasOwnProperty.call(JUSTIN_RE_SONG_INDEX_MAP, id);
}
`;
  fs.writeFileSync(OUT_INDEX_PATH, indexBanner, 'utf8');

  if (fs.existsSync(LEGACY_TS_PATH)) {
    fs.unlinkSync(LEGACY_TS_PATH);
  }

  const bytes = fs.statSync(OUT_JSON_PATH).size;
  const meterSummary = selectedSongs.reduce((acc, s) => {
    acc[s.timeSignature] = (acc[s.timeSignature] || 0) + 1;
    return acc;
  }, {});
  console.log(`Generated ${selectedSongs.length} songs -> ${OUT_JSON_PATH} (${(bytes / 1024).toFixed(1)} KB)`);
  console.log(`Generated static index -> ${OUT_INDEX_PATH}`);
  console.log('By timeSignature:', meterSummary, '| Skipped:', skippedStats);
}

main();
