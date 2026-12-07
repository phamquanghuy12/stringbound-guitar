import type { ChordDefinition, FretValue, ScaleDefinition, TuningPreset, TuningPresetId } from './types';

export const NOTE_NAMES_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;
export const NOTE_NAMES_FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] as const;

export const INTERVAL_LABELS = ['R', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'] as const;

/** Standard guitar open-string MIDI numbers from String 6 (Low E2=40) to String 1 (High E4=64) */
export const STANDARD_OPEN_MIDI: [number, number, number, number, number, number] = [40, 45, 50, 55, 59, 64];

export const STRING_DISPLAY_NUMBERS = [6, 5, 4, 3, 2, 1] as const;

export const TUNING_PRESETS: Record<TuningPresetId, TuningPreset> = {
  standard: {
    id: 'standard',
    nameVi: 'Standard (E A D G B E)',
    shortLabel: 'Standard',
    midiNotes: [40, 45, 50, 55, 59, 64],
    noteLabels: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'],
  },
  'drop-d': {
    id: 'drop-d',
    nameVi: 'Drop D (D A D G B E)',
    shortLabel: 'Drop D',
    midiNotes: [38, 45, 50, 55, 59, 64],
    noteLabels: ['D2', 'A2', 'D3', 'G3', 'B3', 'E4'],
  },
  'half-step-down': {
    id: 'half-step-down',
    nameVi: 'Half-Step Down (Eb Ab Db Gb Bb Eb)',
    shortLabel: 'Eb Standard',
    midiNotes: [39, 44, 49, 54, 58, 63],
    noteLabels: ['Eb2', 'Ab2', 'Db3', 'Gb3', 'Bb3', 'Eb4'],
  },
  chromatic: {
    id: 'chromatic',
    nameVi: 'Chromatic tự do',
    shortLabel: 'Chromatic',
    midiNotes: [40, 45, 50, 55, 59, 64],
    noteLabels: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'],
  },
};

export const SCALES: ScaleDefinition[] = [
  {
    id: 'am-pentatonic-pos1',
    nameVi: 'Am Pentatonic (Thế 1 — Ngăn 5)',
    rootPitchClass: 9, // A
    pitchClasses: [9, 0, 2, 4, 7], // A C D E G
    positionFretStart: 5,
    positionFretEnd: 8,
    descriptionVi:
      'Âm giai ngũ cung La thứ kinh điển nhất cho solo Blues, Rock và Pop. Ngón trỏ giữ ở ngăn 5 làm trục cho toàn bộ thế bấm.',
  },
  {
    id: 'em-pentatonic-open',
    nameVi: 'Em Pentatonic (Thế mở — Ngăn 0–3)',
    rootPitchClass: 4, // E
    pitchClasses: [4, 7, 9, 11, 2], // E G A B D
    positionFretStart: 0,
    positionFretEnd: 3,
    descriptionVi:
      'Âm giai ngũ cung Mi thứ tận dụng các dây buông ở đầu cần đàn — rất dễ chạy câu riff acoustic và nối hợp âm Em, G, D.',
  },
  {
    id: 'c-major-open',
    nameVi: 'C Major (Thế mở — Ngăn 0–3)',
    rootPitchClass: 0, // C
    pitchClasses: [0, 2, 4, 5, 7, 9, 11], // C D E F G A B
    positionFretStart: 0,
    positionFretEnd: 3,
    descriptionVi:
      'Âm giai Đô trưởng nền tảng giúp làm quen nốt tự nhiên không dấu hóa ở 3 ngăn đầu tiên của cần đàn.',
  },
];

export function midiToFrequency(midi: number): number {
  if (!Number.isFinite(midi)) return 440;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function frequencyToMidi(frequency: number): number {
  if (!Number.isFinite(frequency) || frequency <= 0) return 0;
  return 69 + 12 * Math.log2(frequency / 440);
}

export function getStringFretMidi(
  stringIndex: number,
  fret: number,
  capo = 0,
  openMidi: readonly number[] = STANDARD_OPEN_MIDI,
): number {
  const base = openMidi[stringIndex] ?? STANDARD_OPEN_MIDI[0];
  return base + fret + capo;
}

export function getStringFretFrequency(
  stringIndex: number,
  fret: number,
  capo = 0,
  openMidi: readonly number[] = STANDARD_OPEN_MIDI,
): number {
  return midiToFrequency(getStringFretMidi(stringIndex, fret, capo, openMidi));
}

export function midiToNoteLabel(midi: number, preferFlat = false): string {
  if (!Number.isFinite(midi)) return 'A4';
  const rounded = Math.round(midi);
  const pc = ((rounded % 12) + 12) % 12;
  const octave = Math.floor(rounded / 12) - 1;
  const name = preferFlat ? NOTE_NAMES_FLAT[pc] : NOTE_NAMES_SHARP[pc];
  return `${name}${octave}`;
}

export function frequencyToPitchInfo(frequency: number): {
  midi: number;
  noteName: string;
  octave: number;
  label: string;
  cents: number;
  targetFrequency: number;
} {
  if (!Number.isFinite(frequency) || frequency <= 0) {
    return {
      midi: 69,
      noteName: 'A',
      octave: 4,
      label: 'A4',
      cents: 0,
      targetFrequency: 440,
    };
  }
  const exactMidi = frequencyToMidi(frequency);
  const nearestMidi = Math.round(exactMidi);
  const cents = Math.round((exactMidi - nearestMidi) * 100);
  const pc = ((nearestMidi % 12) + 12) % 12;
  const octave = Math.floor(nearestMidi / 12) - 1;
  const noteName = NOTE_NAMES_SHARP[pc];
  return {
    midi: nearestMidi,
    noteName,
    octave,
    label: `${noteName}${octave}`,
    cents,
    targetFrequency: midiToFrequency(nearestMidi),
  };
}

export function centsBetween(detectedHz: number, targetHz: number): number {
  if (!Number.isFinite(detectedHz) || !Number.isFinite(targetHz) || detectedHz <= 0 || targetHz <= 0) {
    return 0;
  }
  return 1200 * Math.log2(detectedHz / targetHz);
}

/**
 * Transpose a chord symbol up by `semitones` (e.g. capo = 2 turns G into A, G/B into A/C#).
 */
export function transposeChordSymbol(symbol: string, semitones: number): string {
  if (!Number.isFinite(semitones)) return symbol;
  const shift = ((Math.trunc(semitones) % 12) + 12) % 12;
  if (shift === 0) return symbol;

  const transposeSingle = (token: string): string => {
    const match = token.match(/^([A-G])([#b]?)(.*)$/);
    if (!match) return token;
    const [, letter, accidental, suffix] = match;
    const baseNote = `${letter}${accidental}`;
    let pc = NOTE_NAMES_SHARP.indexOf(baseNote as (typeof NOTE_NAMES_SHARP)[number]);
    if (pc === -1) {
      pc = NOTE_NAMES_FLAT.indexOf(baseNote as (typeof NOTE_NAMES_FLAT)[number]);
    }
    if (pc === -1) return token;
    const nextPc = (pc + shift) % 12;
    return `${NOTE_NAMES_SHARP[nextPc]}${suffix}`;
  };

  if (symbol.includes('/')) {
    const [main, bass] = symbol.split('/');
    return `${transposeSingle(main)}/${transposeSingle(bass)}`;
  }
  return transposeSingle(symbol);
}

export interface AnchorFingerHint {
  finger: number;
  stringIndex: number;
  fretA: number;
  fretB: number;
  type: 'exact' | 'slide-same-string';
  descriptionVi: string;
}

/**
 * Finds shared anchor or slide fingers between two chord shapes — a core JustinGuitar trick.
 */
export function findAnchorFingers(chordA: ChordDefinition, chordB: ChordDefinition): AnchorFingerHint[] {
  const hints: AnchorFingerHint[] = [];
  for (let s = 0; s < 6; s++) {
    const fretA = chordA.frets[s];
    const fretB = chordB.frets[s];
    const fingerA = chordA.fingers[s];
    const fingerB = chordB.fingers[s];
    if (fretA === 'x' || fretB === 'x' || fretA === 0 || fretB === 0) continue;
    if (fingerA === 0 || fingerA !== fingerB) continue;

    const stringNum = STRING_DISPLAY_NUMBERS[s];
    if (fretA === fretB) {
      hints.push({
        finger: fingerA,
        stringIndex: s,
        fretA,
        fretB,
        type: 'exact',
        descriptionVi: `Giữ nguyên ngón ${fingerA} cố định ở dây ${stringNum}, ngăn ${fretA} khi chuyển ${chordA.symbol} ↔ ${chordB.symbol}.`,
      });
    } else if (Math.abs(fretA - fretB) <= 2) {
      hints.push({
        finger: fingerA,
        stringIndex: s,
        fretA,
        fretB,
        type: 'slide-same-string',
        descriptionVi: `Trượt nhẹ ngón ${fingerA} dọc dây ${stringNum} (ngăn ${fretA} ↔ ngăn ${fretB}) làm trục định vị.`,
      });
    }
  }
  return hints;
}

/** Returns playable string frequencies (6->1, skipping 'x') for a chord with optional capo */
export function getChordPlayableStrings(
  frets: readonly FretValue[],
  capo = 0,
): { stringIndex: number; stringNumber: number; fret: number; midi: number; frequency: number; noteLabel: string }[] {
  const result: {
    stringIndex: number;
    stringNumber: number;
    fret: number;
    midi: number;
    frequency: number;
    noteLabel: string;
  }[] = [];

  for (let s = 0; s < 6; s++) {
    const fret = frets[s];
    if (fret === 'x') continue;
    const midi = getStringFretMidi(s, fret, capo);
    result.push({
      stringIndex: s,
      stringNumber: STRING_DISPLAY_NUMBERS[s],
      fret,
      midi,
      frequency: midiToFrequency(midi),
      noteLabel: midiToNoteLabel(midi),
    });
  }
  return result;
}

export function canonicalOmcPairKey(chordA: string, chordB: string): string {
  return [chordA, chordB].sort((a, b) => a.localeCompare(b)).join('|');
}
