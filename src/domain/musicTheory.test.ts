import { describe, expect, it } from 'vitest';
import { CHORD_MAP } from '../data/chords';
import {
  canonicalOmcPairKey,
  centsBetween,
  findAnchorFingers,
  frequencyToMidi,
  frequencyToPitchInfo,
  getChordPlayableStrings,
  getStringFretFrequency,
  midiToFrequency,
  midiToNoteLabel,
  transposeChordSymbol,
} from './musicTheory';

describe('musicTheory', () => {
  it('calculates exact standard tuning open-string frequencies', () => {
    expect(midiToFrequency(69)).toBeCloseTo(440, 2); // A4
    expect(getStringFretFrequency(0, 0)).toBeCloseTo(82.41, 1); // E2
    expect(getStringFretFrequency(1, 0)).toBeCloseTo(110.0, 1); // A2
    expect(getStringFretFrequency(2, 0)).toBeCloseTo(146.83, 1); // D3
    expect(getStringFretFrequency(3, 0)).toBeCloseTo(196.0, 1); // G3
    expect(getStringFretFrequency(4, 0)).toBeCloseTo(246.94, 1); // B3
    expect(getStringFretFrequency(5, 0)).toBeCloseTo(329.63, 1); // E4
  });

  it('applies capo pitch shift accurately', () => {
    // Low E open with Capo 2 = F#2 (~92.50 Hz)
    expect(getStringFretFrequency(0, 0, 2)).toBeCloseTo(92.5, 1);
  });

  it('converts frequencies to pitch info and cents accurately', () => {
    const info = frequencyToPitchInfo(440);
    expect(info.label).toBe('A4');
    expect(info.cents).toBe(0);

    expect(centsBetween(440 * Math.pow(2, 5 / 1200), 440)).toBeCloseTo(5, 1);
    expect(centsBetween(440 * Math.pow(2, -12 / 1200), 440)).toBeCloseTo(-12, 1);
  });

  it('transposes regular, minor, 7th, and slash chords by capo semitones', () => {
    expect(transposeChordSymbol('G', 2)).toBe('A');
    expect(transposeChordSymbol('Em7', 2)).toBe('F#m7');
    expect(transposeChordSymbol('Cadd9', 2)).toBe('Dadd9');
    expect(transposeChordSymbol('G/B', 2)).toBe('A/C#');
    expect(transposeChordSymbol('D', 0)).toBe('D');
  });

  it('finds exact JustinGuitar anchor finger between A and D', () => {
    const hints = findAnchorFingers(CHORD_MAP.A, CHORD_MAP.D);
    expect(hints.length).toBeGreaterThanOrEqual(1);
    expect(hints[0].type).toBe('exact');
    expect(hints[0].finger).toBe(1);
    expect(hints[0].stringIndex).toBe(3); // String 3 (G)
  });

  it('returns only playable strings for D chord (skips strings 6 and 5)', () => {
    const playable = getChordPlayableStrings(CHORD_MAP.D.frets);
    expect(playable.map((s) => s.stringNumber)).toEqual([4, 3, 2, 1]);
  });

  it('normalizes canonical OMC pair keys regardless of chord order', () => {
    expect(canonicalOmcPairKey('D', 'A')).toBe('A|D');
    expect(canonicalOmcPairKey('A', 'D')).toBe('A|D');
  });

  it('handles NaN/Infinity frequencies and fractional semitones safely without undefinedNaN', () => {
    expect(frequencyToMidi(Number.NaN)).toBe(0);
    expect(frequencyToMidi(Number.POSITIVE_INFINITY)).toBe(0);
    expect(centsBetween(Number.NaN, 440)).toBe(0);
    expect(centsBetween(440, Number.POSITIVE_INFINITY)).toBe(0);
    expect(midiToNoteLabel(Number.NaN)).toBe('A4');
    const info = frequencyToPitchInfo(Number.NaN);
    expect(info.label).not.toContain('undefined');
    expect(Number.isFinite(info.cents)).toBe(true);
    expect(transposeChordSymbol('C', 1.5)).toBe('C#');
    expect(transposeChordSymbol('G', Number.NaN)).toBe('G');
  });
});
