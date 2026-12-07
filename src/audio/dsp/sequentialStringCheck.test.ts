import { describe, expect, it } from 'vitest';
import { CHORD_MAP } from '../../data/chords';
import { SequentialStringChecker } from './sequentialStringCheck';

describe('SequentialStringChecker (Chord Perfect 6->1 YIN)', () => {
  it('skips muted strings on D chord (checks only strings 4, 3, 2, 1) and completes sequentially', () => {
    const checker = new SequentialStringChecker(CHORD_MAP.D, {
      toleranceCents: 35,
      requiredStableFrames: 2,
    });
    const initial = checker.getSnapshot();
    expect(initial.items.map((i) => i.stringNumber)).toEqual([4, 3, 2, 1]);
    expect(initial.items[0].status).toBe('active');

    // Feed wrong pitch (octave too high on D3 -> D4 = 293.66Hz) -> must NOT pass!
    const octaveErr = checker.feedPitch(initial.items[0].targetFrequency * 2);
    expect(octaveErr.advanced).toBe(false);
    expect(octaveErr.snapshot.items[0].status).toBe('active');

    // Feed accurate pitch for each playable string 2 frames each
    for (let idx = 0; idx < initial.items.length; idx++) {
      const target = initial.items[idx].targetFrequency;
      const first = checker.feedPitch(target);
      expect(first.advanced).toBe(false);
      const second = checker.feedPitch(target * 1.005); // ~8.6 cents sharp, inside ±35c
      expect(second.advanced).toBe(true);
      expect(second.completed).toBe(idx === initial.items.length - 1);
    }
    expect(checker.getSnapshot().completed).toBe(true);
  });

  it('supports manual skipCurrentString when user wants to move past a string', () => {
    const checker = new SequentialStringChecker(CHORD_MAP.A);
    expect(checker.getSnapshot().items).toHaveLength(5); // strings 5..1
    const snap = checker.skipCurrentString();
    expect(snap.items[0].status).toBe('passed');
    expect(snap.items[1].status).toBe('active');
  });

  it('ignores NaN frequency and clamps requiredStableFrames >= 1', () => {
    const checker = new SequentialStringChecker(CHORD_MAP.D, { requiredStableFrames: 0 });
    const nanRes = checker.feedPitch(Number.NaN);
    expect(nanRes.advanced).toBe(false);
    expect(nanRes.snapshot.lastDetectedCents).toBeNull();

    const target = checker.getSnapshot().items[0].targetFrequency;
    expect(checker.feedPitch(target).advanced).toBe(true);
  });
});
