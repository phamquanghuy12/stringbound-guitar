import { describe, expect, it } from 'vitest';
import { CHORD_MAP } from '../../data/chords';
import { getChordPlayableStrings } from '../../domain/musicTheory';
import {
  buildChordTemplate,
  computeChromagram,
  dbSpectrumToLinear,
  matchChordChromagram,
  StableChordDetector,
} from './chromagramChord';

function synthesizeChordSpectrum(
  chordId: string,
  sampleRate = 44100,
  fftSize = 8192,
  capo = 0,
): Float32Array {
  const chord = CHORD_MAP[chordId];
  const bins = new Float32Array(fftSize / 2);
  const binHz = sampleRate / fftSize;
  const strings = getChordPlayableStrings(chord.frets, capo);

  for (const s of strings) {
    // Fundamental + 2nd + 3rd harmonic peaks
    const harmonics = [
      { mult: 1, amp: 1.0 },
      { mult: 2, amp: 0.45 },
      { mult: 3, amp: 0.22 },
    ];
    for (const h of harmonics) {
      const bin = Math.round((s.frequency * h.mult) / binHz);
      if (bin > 0 && bin < bins.length) {
        bins[bin] += h.amp;
      }
    }
  }
  return bins;
}

describe('chromagramChord', () => {
  const candidates = ['A', 'D', 'E', 'G', 'C', 'Am', 'Em'].map((id) => buildChordTemplate(CHORD_MAP[id]));

  it.each(['A', 'D', 'E', 'G', 'C', 'Am', 'Em'])(
    'accurately identifies open chord %s from synthesized FFT spectrum',
    (chordId) => {
      const spectrum = synthesizeChordSpectrum(chordId);
      const match = matchChordChromagram(spectrum, 44100, 8192, candidates);
      expect(match).not.toBeNull();
      expect(match!.chordId).toBe(chordId);
      expect(match!.confidence).toBeGreaterThan(0.8);
    },
  );

  it('rejects empty/silent spectra', () => {
    const empty = new Float32Array(4096);
    expect(matchChordChromagram(empty, 44100, 8192, candidates)).toBeNull();
  });

  it('requires consecutive frames via StableChordDetector before confirming', () => {
    const detector = new StableChordDetector(3);
    const spectrumA = synthesizeChordSpectrum('A');
    const matchA = matchChordChromagram(spectrumA, 44100, 8192, candidates)!;
    expect(detector.update(matchA)).toBeNull();
    expect(detector.update(matchA)).toBeNull();
    expect(detector.update(matchA)?.chordId).toBe('A');
    // Silence resets streak
    expect(detector.update(null)).toBeNull();
    expect(detector.update(matchA)).toBeNull();
  });

  it('transposes chord templates accurately when capo > 0 so G shape at Capo 2 matches sounding A chord', () => {
    const capo = 2;
    const capoTemplates = ['G', 'D', 'Em', 'C'].map((id) => buildChordTemplate(CHORD_MAP[id], capo));
    const soundingGAtCapo2 = synthesizeChordSpectrum('G', 44100, 8192, capo);
    const match = matchChordChromagram(soundingGAtCapo2, 44100, 8192, capoTemplates);
    expect(match).not.toBeNull();
    expect(match!.chordId).toBe('G');
    expect(match!.confidence).toBeGreaterThan(0.8);
  });

  it('ignores NaN spectrum bins, invalid sampleRate/fftSize, and supports zero-allocation dbSpectrumToLinear reuse', () => {
    const spectrum = synthesizeChordSpectrum('A');
    spectrum[50] = Number.NaN;
    const chroma = computeChromagram(spectrum, 44100, 8192);
    expect(chroma).not.toBeNull();
    expect(Array.from(chroma!).every((v) => Number.isFinite(v))).toBe(true);

    expect(computeChromagram(spectrum, 0, 8192)).toBeNull();
    expect(computeChromagram(spectrum, 44100, 0)).toBeNull();

    const db = new Float32Array(4096).fill(-120);
    db[25] = -12;
    const scratch = new Float32Array(4096);
    const out = dbSpectrumToLinear(db, scratch);
    expect(out).toBe(scratch);
    expect(out[25]).toBeCloseTo(Math.pow(10, -12 / 20), 5);
  });
});
