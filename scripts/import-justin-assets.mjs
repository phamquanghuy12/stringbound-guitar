import fs from 'node:fs';
import path from 'node:path';

const JUSTIN_DIR = '/Users/vking34/Downloads/justin_guitar_re/extracted_textassets';
const XML_PATH = path.join(JUSTIN_DIR, 'StandardGuitarInstrumentDefinitionExtended.xml');
const LP_PATH = path.join(JUSTIN_DIR, 'LearningPathExerciseDefinition.json');
const STRUM_PATH = path.join(JUSTIN_DIR, 'GuitarStrummingPatternDefinitions.json');

const REPO_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CHORDS_TS_PATH = path.join(REPO_ROOT, 'src/data/chords.ts');
const OUT_CHORDS_PATH = path.join(REPO_ROOT, 'src/data/justinExtendedChords.ts');
const OUT_COLLECTIONS_PATH = path.join(REPO_ROOT, 'src/data/chordCollections.ts');
const OUT_STRUMS_PATH = path.join(REPO_ROOT, 'src/data/justinStrummingPatterns.ts');

const NOTE_TO_PC = {
  C: 0, 'C#': 1, Db: 1,
  D: 2, 'D#': 3, Eb: 3,
  E: 4, Fb: 4, 'E#': 5,
  F: 5, 'F#': 6, Gb: 6,
  G: 7, 'G#': 8, Ab: 8,
  A: 9, 'A#': 10, Bb: 10,
  B: 11, Cb: 11, 'B#': 0,
};

const OPEN_STRING_PCS = [4, 9, 2, 7, 11, 4]; // E2 A2 D3 G3 B3 E4

function readCoreChordIds() {
  const src = fs.readFileSync(CHORDS_TS_PATH, 'utf8');
  return new Set([...src.matchAll(/id:\s*'([^']+)'/g)].map((m) => m[1]));
}

function getRootPitchClass(sym) {
  const m = /^([A-G][#b]?)/.exec(sym);
  if (!m) return 0;
  return NOTE_TO_PC[m[1]] ?? 0;
}

function computePitchClasses(frets) {
  const pcs = [];
  for (let i = 0; i < 6; i++) {
    const f = frets[i];
    if (typeof f === 'number') {
      const pc = (OPEN_STRING_PCS[i] + f) % 12;
      if (!pcs.includes(pc)) pcs.push(pc);
    }
  }
  return pcs;
}

function classifyChordCategory(sym, barres) {
  if (sym.includes('/')) return 'slash';
  if (/sus|add|69|11/.test(sym)) return 'sus-add9';
  if (sym.endsWith('5') && !sym.endsWith('b5')) return 'power';
  if (sym.includes('maj7')) return 'maj7';
  if (sym.includes('7')) return 'dominant7';
  if (barres.length > 0) return 'barre';
  if (/(^|[A-G][#b]?)(m(?!aj|ini)|dim|min(?!i))/.test(sym)) return 'open-minor';
  return 'open-major';
}

function inferGrade(sym, barres, frets) {
  const maxFret = Math.max(0, ...frets.filter((f) => typeof f === 'number'));
  if (sym.includes('/') || /add11|69|dim7/.test(sym) || maxFret >= 5) return 3;
  if (barres.length > 0 || /sus|add|maj7|6/.test(sym)) return 2;
  return 2;
}

function buildNameVi(sym) {
  if (sym.includes('/')) return `Hợp âm đảo bass ${sym}`;
  if (sym.endsWith('5')) return `Power Chord ${sym}`;
  if (sym.includes('maj7')) return `Hợp âm ${sym} (Major 7th)`;
  if (sym.includes('add9')) return `Hợp âm ${sym} (Add 9)`;
  if (sym.includes('add2')) return `Hợp âm ${sym} (Add 2)`;
  if (sym.includes('sus')) return `Hợp âm treo ${sym}`;
  if (sym.includes('dim')) return `Hợp âm giảm ${sym}`;
  return `Hợp âm ${sym}`;
}

function buildTipsVi(sym, barres, baseFret, fingers) {
  const parts = [];
  if (fingers.includes(5)) {
    parts.push('Vòng ngón cái (T) nhẹ lên mép trên cần đàn để bấm dây bass.');
  }
  if (barres.length > 0) {
    parts.push(`Chặn ngón ${barres[0].finger} tại ngăn ${barres[0].fret}, giữ thẳng cổ tay để các dây vang đều.`);
  }
  if (baseFret > 1 && barres.length === 0) {
    parts.push(`Đặt thế bấm từ ngăn ${baseFret}.`);
  }
  if (sym.includes('/')) {
    parts.push('Chú ý gảy rõ nốt bass mới sau dấu gạch chéo để tạo câu bass dẫn mượt.');
  }
  if (parts.length === 0) {
    parts.push('Bấm sát phía sau phím kim loại và kiểm tra từng dây vang rõ.');
  }
  return parts.join(' ');
}

function canonicalBaseName(rawSym) {
  if (rawSym === 'Emin7') return { canonical: 'Em7', isVariant: true };
  if (/^([^-]+)-var\d+(\/.+)?$/.test(rawSym)) {
    const [, head, slash = ''] = rawSym.match(/^([^-]+)-var\d+(\/.+)?$/);
    return { canonical: `${head}${slash}`, isVariant: true };
  }
  if (/^(.+)-var\d+$/.test(rawSym)) {
    const [, head] = rawSym.match(/^(.+)-var\d+$/);
    return { canonical: head, isVariant: true };
  }
  return { canonical: rawSym, isVariant: false };
}

function parseMusicXmlChords() {
  const xml = fs.readFileSync(XML_PATH, 'utf8');
  const harmonies = xml.match(/<harmony[\s\S]*?<\/harmony>/g) || [];
  const parsedByRawSym = new Map();

  for (const h of harmonies) {
    const rootStep = h.match(/<root-step>([^<]+)<\/root-step>/)?.[1] || '';
    const rootAlter = h.match(/<root-alter>([^<]+)<\/root-alter>/)?.[1] || '0';
    const kindMatch = h.match(/<kind([^>]*)>([^<]+)<\/kind>/);
    const kindAttrs = kindMatch?.[1] || '';
    const kindText = kindAttrs.match(/text="([^"]*)"/)?.[1];
    const bassStep = h.match(/<bass-step>([^<]+)<\/bass-step>/)?.[1];
    const bassAlter = h.match(/<bass-alter>([^<]+)<\/bass-alter>/)?.[1] || '0';

    const degVal = h.match(/<degree-value>([^<]+)<\/degree-value>/)?.[1];
    const degType = h.match(/<degree-type[^>]*>([^<]+)<\/degree-type>/)?.[1];
    const root = rootStep + (rootAlter === '1' ? '#' : rootAlter === '-1' ? 'b' : '');

    let suffix = '';
    if (kindText !== undefined) {
      suffix = kindText;
    } else if (degType === 'add' && (degVal === '9' || degVal === '2')) {
      suffix = `add${degVal}`;
    }

    const bass = bassStep
      ? '/' + bassStep + (bassAlter === '1' ? '#' : bassAlter === '-1' ? 'b' : '')
      : '';
    const rawSym = `${root}${suffix}${bass}`;
    if (!rawSym || parsedByRawSym.has(rawSym)) continue;

    const frets = ['x', 'x', 'x', 'x', 'x', 'x'];
    const fingers = [0, 0, 0, 0, 0, 0];
    const barreGroups = new Map();

    for (const m of h.matchAll(/<frame-note>([\s\S]*?)<\/frame-note>/g)) {
      const noteXml = m[1];
      const strNum = Number(noteXml.match(/<string>(\d+)<\/string>/)?.[1]);
      const fretNum = Number(noteXml.match(/<fret>(\d+)<\/fret>/)?.[1]);
      const finNum = Number(noteXml.match(/<fingering>(\d+)<\/fingering>/)?.[1] || 0);
      const barreType = noteXml.match(/<barre type="([^"]+)"/)?.[1];

      const idx = 6 - strNum; // String 6 -> index 0, String 1 -> index 5
      if (idx < 0 || idx > 5 || Number.isNaN(fretNum)) continue;

      frets[idx] = fretNum;
      fingers[idx] = Math.min(5, Math.max(0, finNum));

      if (barreType === 'start' || barreType === 'stop') {
        const key = `${fretNum}:${finNum || 1}`;
        const existing = barreGroups.get(key) || { fret: fretNum, finger: Math.max(1, finNum || 1), indices: [] };
        existing.indices.push(idx);
        barreGroups.set(key, existing);
      }
    }

    const barres = [...barreGroups.values()]
      .filter((b) => b.indices.length >= 2)
      .map((b) => ({
        fret: b.fret,
        fromStringIndex: Math.min(...b.indices),
        toStringIndex: Math.max(...b.indices),
        finger: b.finger,
      }));

    const positiveFrets = frets.filter((f) => typeof f === 'number' && f > 0);
    const minPosFret = positiveFrets.length > 0 ? Math.min(...positiveFrets) : 1;
    const maxFret = positiveFrets.length > 0 ? Math.max(...positiveFrets) : 1;
    const hasOpenString = frets.includes(0);
    const baseFret =
      hasOpenString ? 1 : minPosFret >= 2 && (maxFret > 4 || barres.length > 0) ? minPosFret : 1;

    parsedByRawSym.set(rawSym, {
      rawSym,
      frets,
      fingers,
      baseFret,
      barres: barres.length > 0 ? barres : undefined,
    });
  }

  return parsedByRawSym;
}

function generateChordsAndCollections() {
  const coreIds = readCoreChordIds();
  const parsedMap = parseMusicXmlChords();

  const extendedChords = [];
  const alternateVoicingsMap = {};
  const aliasMap = {};

  // First pass: collect canonical non-core chords (excluding variants)
  for (const [rawSym, shape] of parsedMap.entries()) {
    const { canonical, isVariant } = canonicalBaseName(rawSym);
    if (isVariant) continue;
    if (coreIds.has(canonical)) continue;

    const def = {
      id: canonical,
      symbol: canonical,
      nameVi: buildNameVi(canonical),
      category: classifyChordCategory(canonical, shape.barres || []),
      grade: inferGrade(canonical, shape.barres || [], shape.frets),
      rootPitchClass: getRootPitchClass(canonical),
      pitchClasses: computePitchClasses(shape.frets),
      frets: shape.frets,
      fingers: shape.fingers,
      baseFret: shape.baseFret,
      ...(shape.barres ? { barres: shape.barres } : {}),
      tipsVi: buildTipsVi(canonical, shape.barres || [], shape.baseFret, shape.fingers),
    };
    extendedChords.push(def);
  }

  // Promote canonical A7sus4 from A7sus4-var1 since XML has A7sus4-var1 & A7sus4-var2
  if (!coreIds.has('A7sus4') && !extendedChords.some((c) => c.id === 'A7sus4') && parsedMap.has('A7sus4-var1')) {
    const baseShape = parsedMap.get('A7sus4-var1');
    extendedChords.push({
      id: 'A7sus4',
      symbol: 'A7sus4',
      nameVi: buildNameVi('A7sus4'),
      category: classifyChordCategory('A7sus4', baseShape.barres || []),
      grade: inferGrade('A7sus4', baseShape.barres || [], baseShape.frets),
      rootPitchClass: getRootPitchClass('A7sus4'),
      pitchClasses: computePitchClasses(baseShape.frets),
      frets: baseShape.frets,
      fingers: baseShape.fingers,
      baseFret: baseShape.baseFret,
      ...(baseShape.barres ? { barres: baseShape.barres } : {}),
      tipsVi: buildTipsVi('A7sus4', baseShape.barres || [], baseShape.baseFret, baseShape.fingers),
    });
  }

  // Second pass: collect alternateVoicings & CHORD_ALIAS_MAP for -varN & Emin7
  for (const [rawSym, shape] of parsedMap.entries()) {
    const { canonical, isVariant } = canonicalBaseName(rawSym);
    if (!isVariant) continue;

    aliasMap[rawSym] = canonical;
    // Also support LP ordering X/Bass-varN <-> XML ordering X-varN/Bass
    const slashVar = rawSym.match(/^([^-]+)-(var\d+)\/(.+)$/);
    if (slashVar) {
      const altKey = `${slashVar[1]}/${slashVar[3]}-${slashVar[2]}`;
      aliasMap[altKey] = canonical;
    }

    // A7sus4-var1 was promoted to canonical A7sus4, so skip duplicating it in alternateVoicings
    if (rawSym === 'A7sus4-var1') continue;

    if (!alternateVoicingsMap[canonical]) alternateVoicingsMap[canonical] = [];
    alternateVoicingsMap[canonical].push({
      id: rawSym,
      frets: shape.frets,
      fingers: shape.fingers,
      baseFret: shape.baseFret,
      ...(shape.barres ? { barres: shape.barres } : {}),
      labelVi: rawSym === 'Emin7' ? 'Biến thể XML (Emin7)' : `Biến thể ${rawSym}`,
    });
  }

  // Attach alternateVoicings to extendedChords
  for (const chord of extendedChords) {
    if (alternateVoicingsMap[chord.id]) {
      chord.alternateVoicings = alternateVoicingsMap[chord.id];
    }
  }

  // Add canonical Fmini -> F alias if Fmini appears, though Fmini is already in parsedMap
  const chordsBanner = `// AUTO-GENERATED by scripts/import-justin-assets.mjs from StandardGuitarInstrumentDefinitionExtended.xml\n`;
  const chordsSrc = `${chordsBanner}import type { ChordDefinition, ChordVoicing } from '../domain/types';\n\nexport const EXTENDED_CHORDS: ChordDefinition[] = ${JSON.stringify(extendedChords, null, 2)};\n\nexport const CORE_ALTERNATE_VOICINGS: Record<string, ChordVoicing[]> = ${JSON.stringify(
    Object.fromEntries(Object.entries(alternateVoicingsMap).filter(([id]) => coreIds.has(id))),
    null,
    2,
  )};\n\nexport const CHORD_ALIAS_MAP: Record<string, string> = ${JSON.stringify(aliasMap, null, 2)};\n`;
  fs.writeFileSync(OUT_CHORDS_PATH, chordsSrc, 'utf8');

  // Parse LearningPathExerciseDefinition.json for 22 Chord Collections
  const lp = JSON.parse(fs.readFileSync(LP_PATH, 'utf8'));
  const targetCategories = new Set(['ChordPerfect', 'OneMinuteChanges', 'PerfectFastChanges', 'ChordStudy']);
  const gradeMap = {
    'wcx.cpr.dsc': { gradeLabel: 'Grade 1', moduleId: 'g1-m1', titleVi: 'Bộ hợp âm cơ bản (Chord Perfect)' },
    'wcx.omc.dsc': { gradeLabel: 'Grade 1', moduleId: 'g1-m1', titleVi: 'Chuyển hợp âm 1 phút cơ bản' },
    'wcx.pfc.dsc': { gradeLabel: 'Grade 1', moduleId: 'g1-m3', titleVi: 'Chuyển hợp âm nhanh chuẩn xác' },
    'wcx.cst.1': { gradeLabel: 'Grade 3', moduleId: 'g3-m15', titleVi: 'Kho hợp âm đảo bass (Slash Chords)' },
    'wcx.cst.2': { gradeLabel: 'Grade 2', moduleId: 'g2-m11', titleVi: 'Khám phá hợp âm mở rộng mới' },
    'chx.cst.0': { gradeLabel: 'Grade 2', moduleId: 'g2-m8', titleVi: 'Bộ Dsus2 & Dsus4' },
    'chx.cst.1': { gradeLabel: 'Grade 2', moduleId: 'g2-m8', titleVi: 'Bộ Asus2 & Asus4' },
    'chx.cst.2': { gradeLabel: 'Grade 2', moduleId: 'g2-m8', titleVi: 'Bộ Esus4 & E' },
    'chx.cst.3': { gradeLabel: 'Grade 2', moduleId: 'g2-m9', titleVi: 'Bộ hợp âm 7 (E7, A7, B7)' },
    'chx.cst.4': { gradeLabel: 'Grade 2', moduleId: 'g2-m9', titleVi: 'Bộ hợp âm 7 (G7, C7, D7)' },
    'chx.cst.5': { gradeLabel: 'Grade 2', moduleId: 'g2-m10', titleVi: 'Các thế bấm F dễ (F Chord Cheats)' },
  };

  const collections = (lp.descriptions || [])
    .filter((d) => targetCategories.has(d.category) && Array.isArray(d.items) && d.items.length > 0)
    .map((d) => {
      const cleanedIds = [];
      for (const rawItem of d.items) {
        if (!rawItem || rawItem === '1') continue;
        // Convert X/Bass-varN if needed, keep distinct valid chord IDs (all resolvable by getChordById)
        cleanedIds.push(rawItem);
      }
      const meta = gradeMap[d.key];
      const modMatch = d.key.match(/\.0([1-7])$/);
      const derivedGrade = meta?.gradeLabel ?? (modMatch ? 'Grade 1' : 'Grade 2');
      const derivedTitleVi =
        meta?.titleVi ??
        `${d.title} (${d.category === 'ChordPerfect' ? 'Chord Perfect' : d.category === 'OneMinuteChanges' ? '1 Minute Changes' : d.category})`;
      return {
        id: d.key,
        titleEn: d.title || d.key,
        titleVi: derivedTitleVi,
        exerciseType: d.category,
        gradeLabel: derivedGrade,
        ...(meta?.moduleId ? { moduleId: meta.moduleId } : {}),
        chordIds: cleanedIds,
        descriptionVi: d.description || '',
      };
    });

  const colBanner = `// AUTO-GENERATED by scripts/import-justin-assets.mjs from LearningPathExerciseDefinition.json\n`;
  const colSrc = `${colBanner}import type { ChordCollection } from '../domain/types';\n\nexport const CHORD_COLLECTIONS: ChordCollection[] = ${JSON.stringify(collections, null, 2)};\n`;
  fs.writeFileSync(OUT_COLLECTIONS_PATH, colSrc, 'utf8');

  console.log(
    `Generated ${extendedChords.length} extended chords (${Object.keys(aliasMap).length} aliases) & ${collections.length} chord collections.`,
  );
}

function buildStepLabels(beatsPerBar, subdivision) {
  const labels = [];
  for (let b = 1; b <= beatsPerBar; b++) {
    if (subdivision === 2) {
      labels.push(String(b), '&');
    } else if (subdivision === 3) {
      labels.push(String(b), 'la', 'li');
    } else {
      labels.push(String(b), 'e', '&', 'a');
    }
  }
  return labels;
}

function inferPatternGeometry(raw) {
  const id = String(raw.id || '');
  const strokeCount = Array.isArray(raw.strokes) ? raw.strokes.length : 8;
  const rawBeats = Number(raw.beats) || 4;
  const isShuffle = /swing|shuffle/i.test(raw.name || '');

  if (id === 'strum-6-none') {
    return { timeSignature: '6/8', beatsPerBar: 6, subdivision: 2, shuffleRatio: undefined };
  }
  if (id === 'strum-none') {
    return { timeSignature: '4/4', beatsPerBar: 4, subdivision: 2, shuffleRatio: undefined };
  }
  if (id.startsWith('strum-12-')) {
    return { timeSignature: '12/8', beatsPerBar: 4, subdivision: 3, shuffleRatio: isShuffle ? 0.67 : undefined };
  }
  if (id.startsWith('strum-9-')) {
    return { timeSignature: '3/4', beatsPerBar: 3, subdivision: 3, shuffleRatio: undefined };
  }
  if (id.startsWith('strum-18-')) {
    return { timeSignature: '6/8', beatsPerBar: 6, subdivision: 3, shuffleRatio: 0.67 };
  }
  if (id.startsWith('strum-16-')) {
    return { timeSignature: '4/4', beatsPerBar: 4, subdivision: 4, shuffleRatio: isShuffle ? 0.66 : undefined };
  }
  if (id.startsWith('strum-3-')) {
    return { timeSignature: '3/4', beatsPerBar: 3, subdivision: 2, shuffleRatio: undefined };
  }
  if (id.startsWith('strum-6-') || rawBeats === 6 || strokeCount === 12) {
    return { timeSignature: '6/8', beatsPerBar: 6, subdivision: 2, shuffleRatio: isShuffle ? 0.66 : undefined };
  }
  return { timeSignature: '4/4', beatsPerBar: 4, subdivision: 2, shuffleRatio: isShuffle ? 0.66 : undefined };
}

function mapStrokeType(type) {
  switch (type) {
    case 'down':
      return 'D';
    case 'up':
      return 'U';
    case 'muted':
      return 'X';
    default:
      return '-';
  }
}

function generateStrummingPatterns() {
  const rawJson = JSON.parse(fs.readFileSync(STRUM_PATH, 'utf8'));
  const rawList = Array.isArray(rawJson) ? rawJson : rawJson.patterns || Object.values(rawJson).find(Array.isArray) || [];

  const converted = rawList.map((raw) => {
    const geom = inferPatternGeometry(raw);
    const strokes = Array.isArray(raw.strokes) ? raw.strokes : [];
    const expectedLen = geom.beatsPerBar * geom.subdivision;
    const steps = strokes.slice(0, expectedLen).map((s) => mapStrokeType(s.type));
    while (steps.length < expectedLen) steps.push('-');

    const accentSteps = [];
    for (let i = 0; i < steps.length; i++) {
      if (steps[i] !== '-' && Number(strokes[i]?.dynamics ?? 0) >= 0.85) {
        accentSteps.push(i);
      }
    }
    if (accentSteps.length === 0) accentSteps.push(0);

    return {
      id: raw.id,
      nameVi: `${raw.name} (${geom.timeSignature})`,
      timeSignature: geom.timeSignature,
      beatsPerBar: geom.beatsPerBar,
      subdivision: geom.subdivision,
      steps,
      stepLabels: buildStepLabels(geom.beatsPerBar, geom.subdivision),
      accentSteps,
      ...(geom.shuffleRatio ? { shuffleRatio: geom.shuffleRatio } : {}),
      descriptionVi: `Mẫu quạt ${raw.name} theo nhịp ${geom.timeSignature} từ giáo trình JustinGuitar.`,
    };
  });

  const meterDefaults = [
    {
      id: 'meter-2-4',
      nameVi: 'Nhịp 2/4 Hành khúc (2/4)',
      timeSignature: '2/4',
      beatsPerBar: 2,
      subdivision: 2,
      steps: ['D', '-', 'D', 'U'],
      stepLabels: ['1', '&', '2', '&'],
      accentSteps: [0],
      descriptionVi: 'Mẫu quạt mặc định cho ô nhịp 2/4: nhấn mạnh phách 1 và móc nhẹ lên ở "&" cuối.',
    },
    {
      id: 'meter-12-8',
      nameVi: 'Nhịp 12/8 Slow Rock (12/8)',
      timeSignature: '12/8',
      beatsPerBar: 4,
      subdivision: 3,
      steps: ['D', '-', 'U', 'D', '-', 'U', 'D', '-', 'U', 'D', '-', 'U'],
      stepLabels: ['1', 'la', 'li', '2', 'la', 'li', '3', 'la', 'li', '4', 'la', 'li'],
      accentSteps: [0, 6],
      shuffleRatio: 0.67,
      descriptionVi: 'Mẫu quạt 12/8 chuẩn 4 phách chùm ba (mỗi phách 3 nốt móc đơn), tạo cảm giác Slow Rock/Blues mượt mà.',
    },
    {
      id: 'meter-5-4',
      nameVi: 'Nhịp 5/4 Bất đối xứng (3+2)',
      timeSignature: '5/4',
      beatsPerBar: 5,
      subdivision: 2,
      steps: ['D', '-', 'D', '-', 'D', 'U', 'D', '-', 'D', 'U'],
      stepLabels: ['1', '&', '2', '&', '3', '&', '4', '&', '5', '&'],
      accentSteps: [0, 6],
      descriptionVi: 'Mẫu quạt 5/4 chia nhóm 3+2 (nhấn phách 1 và phách 4), dùng trong các bài nhịp lẻ kinh điển.',
    },
    {
      id: 'meter-6-4',
      nameVi: 'Nhịp 6/4 Dàn trải',
      timeSignature: '6/4',
      beatsPerBar: 6,
      subdivision: 2,
      steps: ['D', '-', 'D', '-', 'D', 'U', 'D', '-', 'D', '-', 'D', 'U'],
      stepLabels: ['1', '&', '2', '&', '3', '&', '4', '&', '5', '&', '6', '&'],
      accentSteps: [0, 6],
      descriptionVi: 'Mẫu quạt 6/4 chia hai nửa 3+3 với 6 phách đen mỗi ô nhịp.',
    },
    {
      id: 'meter-3-8',
      nameVi: 'Nhịp 3/8 Waltz nhanh',
      timeSignature: '3/8',
      beatsPerBar: 3,
      subdivision: 2,
      steps: ['D', '-', 'D', 'U', 'D', '-'],
      stepLabels: ['1', '&', '2', '&', '3', '&'],
      accentSteps: [0],
      descriptionVi: 'Mẫu quạt 3/8 nhanh gọn theo 3 phách nhẹ nhàng.',
    },
  ];

  const allPatterns = [...converted, ...meterDefaults];
  const banner = `// AUTO-GENERATED by scripts/import-justin-assets.mjs from GuitarStrummingPatternDefinitions.json\n`;
  const src = `${banner}import type { StrummingPattern } from '../domain/types';\n\nexport const JUSTIN_STRUMMING_PATTERNS: StrummingPattern[] = ${JSON.stringify(allPatterns, null, 2)};\n`;
  fs.writeFileSync(OUT_STRUMS_PATH, src, 'utf8');
  console.log(`Generated ${converted.length} Justin strumming patterns + ${meterDefaults.length} meter defaults.`);
}

generateChordsAndCollections();
generateStrummingPatterns();
