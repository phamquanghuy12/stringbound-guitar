import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  LookaheadScheduler,
  advanceSongCursor,
  computeNormalizedStepOffsets,
  getBarDurationSeconds,
  getStepDurationSeconds,
  getStepOffsetInBarSeconds,
} from './lookaheadScheduler';

describe('lookaheadScheduler timing & loop math', () => {
  it('computes exact bar and step durations across tempo multipliers', () => {
    const spec100 = { bpm: 120, tempoMultiplier: 1, beatsPerBar: 4, subdivision: 2 };
    expect(getBarDurationSeconds(spec100)).toBeCloseTo(2.0, 5);
    expect(getStepDurationSeconds(spec100, 0)).toBeCloseTo(0.25, 5);

    const spec50 = { bpm: 120, tempoMultiplier: 0.5, beatsPerBar: 4, subdivision: 2 };
    expect(getBarDurationSeconds(spec50)).toBeCloseTo(4.0, 5);
  });

  it('preserves exact total bar length when applying blues shuffle swing ratio', () => {
    const shuffle = { bpm: 90, tempoMultiplier: 1, beatsPerBar: 4, subdivision: 2, shuffleRatio: 0.66 };
    const totalFromSteps = getStepOffsetInBarSeconds(shuffle, 8);
    expect(totalFromSteps).toBeCloseTo(getBarDurationSeconds(shuffle), 5);
    expect(getStepDurationSeconds(shuffle, 0)).toBeGreaterThan(getStepDurationSeconds(shuffle, 1));
  });

  it('advances count-in -> bar 0 -> A-B loop wrapping cleanly', () => {
    // Count-in bar -1 last step -> jumps to loop startBar = 4
    const afterCountIn = advanceSongCursor({ barIndex: -1, stepIndex: 7 }, 8, 16, { startBar: 4, endBar: 7 });
    expect(afterCountIn.next).toEqual({ barIndex: 4, stepIndex: 0 });
    expect(afterCountIn.finished).toBe(false);

    // End of loop bar 7 -> wraps back to bar 4
    const wrapped = advanceSongCursor({ barIndex: 7, stepIndex: 7 }, 8, 16, { startBar: 4, endBar: 7 });
    expect(wrapped.next).toEqual({ barIndex: 4, stepIndex: 0 });
    expect(wrapped.looped).toBe(true);

    // End of song without loop -> finished = true
    const done = advanceSongCursor({ barIndex: 15, stepIndex: 7 }, 8, 16, null);
    expect(done.finished).toBe(true);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('does not leak an interval timer when stop() is called synchronously inside initial start() tick', () => {
    vi.useFakeTimers();
    let ticks = 0;
    const scheduler = new LookaheadScheduler({
      getAudioTime: () => 0,
      onScheduleTick: () => {
        ticks += 1;
        scheduler.stop();
      },
    });
    scheduler.start();
    vi.advanceTimersByTime(100);
    expect(ticks).toBe(1);
    expect(scheduler.running).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('sanitizes invalid subdivision, beatsPerBar, shuffleRatio, and computes normalized step offsets', () => {
    const weird = { bpm: Number.NaN, tempoMultiplier: 0, beatsPerBar: 0, subdivision: 0, shuffleRatio: Number.NaN };
    expect(Number.isFinite(getBarDurationSeconds(weird))).toBe(true);
    expect(getBarDurationSeconds(weird)).toBeGreaterThan(0);
    expect(Number.isFinite(getStepDurationSeconds(weird, 0))).toBe(true);

    const offsets = computeNormalizedStepOffsets({
      beatsPerBar: 4,
      subdivision: 2,
      shuffleRatio: 0.66,
      stepCount: 8,
    });
    expect(offsets).toHaveLength(8);
    expect(offsets[0]).toBe(0);
    expect(offsets[7]).toBeLessThan(1);
    expect(offsets[1] - offsets[0]).toBeGreaterThan(offsets[2] - offsets[1]);
  });
});
