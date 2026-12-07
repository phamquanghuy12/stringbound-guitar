import { describe, expect, it } from 'vitest';
import { getBarDurationSeconds, getStepDurationSeconds } from './lookaheadScheduler';
import {
  type BarAnchor,
  computeContinuousBarPosition,
  SmoothAudioClock,
} from './timelineClock';

describe('timelineClock (anti-jitter continuous bar motion)', () => {
  it('produces strictly monotonic, constant-velocity barFloat across Blues Shuffle (0.66 swing) at 120fps', () => {
    const spec = { bpm: 88, tempoMultiplier: 1, beatsPerBar: 4, subdivision: 2, shuffleRatio: 0.66 };
    const barDur = getBarDurationSeconds(spec);

    // Build 2 consecutive bar anchors with exact swung step start times
    const anchors: BarAnchor[] = [];
    let t = 10.0;
    for (let bar = 0; bar < 2; bar++) {
      const start = t;
      const stepStartTimes: number[] = [];
      for (let s = 0; s < 8; s++) {
        stepStartTimes.push(t);
        t += getStepDurationSeconds(spec, s);
      }
      anchors.push({
        barIndex: bar,
        startAudioTime: start,
        endAudioTime: t,
        stepStartTimes,
      });
    }

    const dt = 1 / 120; // 120Hz ProMotion frame step
    const expectedBarDelta = dt / barDur;
    let prevBarFloat = -1;
    let sawOddStep = false;

    for (let now = 10.0; now < 10.0 + barDur * 2 - dt; now += dt) {
      const pos = computeContinuousBarPosition(anchors, now);
      if (pos.stepIndex === 1) sawOddStep = true;

      if (prevBarFloat >= 0) {
        const frameDelta = pos.barFloat - prevBarFloat;
        // Must NEVER snap backward or teleport forward on shuffle boundaries!
        expect(frameDelta).toBeGreaterThan(0);
        expect(Math.abs(frameDelta - expectedBarDelta)).toBeLessThan(0.0005);
      }
      prevBarFloat = pos.barFloat;
    }
    expect(sawOddStep).toBe(true);
  });

  it('smooths coarse 21ms macOS/Bluetooth AudioContext.currentTime quanta into silky 120fps frames without drift', () => {
    const clock = new SmoothAudioClock();
    const frameDt = 1 / 120; // 8.33ms
    const audioQuantum = 0.0213; // ~1024 samples @ 48kHz

    let prevSmooth = -1;
    let maxFrameStep = 0;
    let minFrameStep = Infinity;

    for (let frame = 0; frame < 360; frame++) {
      const realPerf = 5.0 + frame * frameDt;
      // Quantized audio clock lags behind continuous perf clock in 21.3ms stair-steps
      const rawAudio = 1.0 + Math.floor((frame * frameDt) / audioQuantum) * audioQuantum;
      const smooth = clock.now(rawAudio, realPerf);

      if (prevSmooth >= 0) {
        const step = smooth - prevSmooth;
        expect(step).toBeGreaterThan(0); // ZERO frozen frames!
        if (step > maxFrameStep) maxFrameStep = step;
        if (step < minFrameStep) minFrameStep = step;
      }
      prevSmooth = smooth;
    }

    // Frame-to-frame advancement stays tight around 8.33ms (never 0ms freeze, never 21ms jump)
    expect(minFrameStep).toBeGreaterThan(frameDt * 0.65);
    expect(maxFrameStep).toBeLessThan(frameDt * 1.45);
  });

  it('keeps barFloat clean across an A-B loop wrap back to startBar', () => {
    const anchors: BarAnchor[] = [
      { barIndex: 3, startAudioTime: 2.0, endAudioTime: 4.0, stepStartTimes: [2.0, 3.0] },
      { barIndex: 0, startAudioTime: 4.0, endAudioTime: 6.0, stepStartTimes: [4.0, 5.0] },
    ];
    expect(computeContinuousBarPosition(anchors, 3.5).barFloat).toBeCloseTo(3.75, 4);
    expect(computeContinuousBarPosition(anchors, 4.5).barFloat).toBeCloseTo(0.25, 4);
  });

  it('caps forward extrapolation when AudioContext freezes and ignores NaN inputs', () => {
    const clock = new SmoothAudioClock();
    // Establish smooth phase lock up to rawAudio = 1.5s
    for (let i = 0; i <= 10; i++) {
      clock.now(1.0 + i * 0.05, 10.0 + i * 0.05);
    }
    // AudioContext stalls at 1.5s while performance.now() jumps ahead +5 seconds
    const stalled = clock.now(1.5, 15.5);
    expect(stalled).toBeLessThanOrEqual(1.58);
    expect(Number.isFinite(clock.now(Number.NaN, 16.0))).toBe(true);
  });
});
