import { describe, expect, it } from 'vitest';
import { getStrummingPatternById } from '../data/strummingPatterns';
import { YouTubeSyncTimeline } from './youtubeTimeline';

describe('YouTubeSyncTimeline', () => {
  const pattern = getStrummingPatternById('folk-4-4'); // 4/4, 8 steps per bar

  it('interpolates smoothly at 60fps between quantized YouTube getCurrentTime updates', () => {
    let mediaSec = 2.0;
    const timeline = new YouTubeSyncTimeline({
      totalBars: 16,
      pattern,
      offsetSeconds: 2.0,
      syncBpm: 120, // 2.0s per bar
      wrapProgression: true,
      getMediaState: () => ({ currentTimeSec: mediaSec, isPlaying: true, playbackRate: 1 }),
    });

    // t=0ms at mediaSec=2.0 -> bar 0.0
    const s0 = timeline.getVisualSnapshot(1000);
    expect(s0.isPlaying).toBe(true);
    expect(s0.isCountIn).toBe(false);
    expect(s0.barFloat).toBeCloseTo(0, 3);
    expect(s0.currentBarIndex).toBe(0);

    // 100ms later while YouTube still reports quantized mediaSec=2.0 -> smooth clock advances +0.1s (= +0.05 bar)
    const s1 = timeline.getVisualSnapshot(1100);
    expect(s1.barFloat).toBeCloseTo(0.05, 3);

    // 250ms later YouTube reports mediaSec=2.25 -> bar 0.125
    mediaSec = 2.25;
    const s2 = timeline.getVisualSnapshot(1250);
    expect(s2.barFloat).toBeCloseTo(0.125, 2);
    expect(s2.currentStepIndex).toBe(1);
  });

  it('produces count-in snapshot during the lead-in bar before offsetSeconds', () => {
    let mediaSec = 2.5; // offset 4.0, barDur 2.0 -> 1.5s before bar 0 -> barFloat = -0.75 (beat 2 of 4)
    const timeline = new YouTubeSyncTimeline({
      totalBars: 16,
      pattern,
      offsetSeconds: 4.0,
      syncBpm: 120,
      wrapProgression: true,
      getMediaState: () => ({ currentTimeSec: mediaSec, isPlaying: true, playbackRate: 1 }),
    });

    const snap = timeline.getVisualSnapshot(1000);
    expect(snap.isCountIn).toBe(true);
    expect(snap.barFloat).toBeCloseTo(-0.75, 2);
    expect(snap.countInBeat).toBe(2);
    expect(snap.currentBarIndex).toBe(0);

    // Once media passes offsetSeconds -> enters bar 0
    mediaSec = 4.2;
    const after = timeline.getVisualSnapshot(2700);
    expect(after.isCountIn).toBe(false);
    expect(after.currentBarIndex).toBe(0);
    expect(after.barFloat).toBeCloseTo(0.1, 2);
  });

  it('wraps chord progression seamlessly when video outlasts the chart and wrapProgression is enabled', () => {
    // 16 bars * 2s = 32s chart. At mediaSec=35s (offset 0) -> rawBar=17.5 -> wrapped bar=1.5
    const timeline = new YouTubeSyncTimeline({
      totalBars: 16,
      pattern,
      offsetSeconds: 0,
      syncBpm: 120,
      wrapProgression: true,
      getMediaState: () => ({ currentTimeSec: 35.0, isPlaying: true, playbackRate: 1 }),
    });

    const snap = timeline.getVisualSnapshot(1000);
    expect(snap.currentBarIndex).toBe(1);
    expect(snap.barFloat).toBeCloseTo(1.5, 2);

    // When wrapProgression is false, clamps cleanly at final bar
    timeline.updateConfig({ wrapProgression: false });
    const clamped = timeline.getVisualSnapshot(1000);
    expect(clamped.currentBarIndex).toBe(15);
    expect(clamped.barFloat).toBeCloseTo(16, 2);
  });

  it('computes A-B loop wrap trigger cleanly and scales effectiveBpm by playbackRate', () => {
    const timeline = new YouTubeSyncTimeline({
      totalBars: 16,
      pattern,
      offsetSeconds: 1.0,
      syncBpm: 100, // 2.4s per bar
      wrapProgression: true,
      getMediaState: () => ({ currentTimeSec: 1.0, isPlaying: true, playbackRate: 0.75 }),
    });

    expect(timeline.getVisualSnapshot(1000).effectiveBpm).toBe(75);

    const loop = { startBar: 2, endBar: 3 }; // start: 1 + 4.8 = 5.8s, end: 1 + 9.6 = 10.6s
    expect(timeline.getLoopWrapTargetSeconds(8.0, loop)).toBeNull();
    expect(timeline.getLoopWrapTargetSeconds(10.58, loop)).toBeCloseTo(5.8, 3);
    expect(timeline.getLoopWrapTargetSeconds(10.65, loop)).toBeCloseTo(5.8, 3);
  });

  it('debounces A-B loop seek wraps during async YouTube seek settle and skips loops past video duration', () => {
    const timeline = new YouTubeSyncTimeline({
      totalBars: 16,
      pattern,
      offsetSeconds: 1.0,
      syncBpm: 100, // 2.4s per bar
      wrapProgression: true,
      getMediaState: () => ({ currentTimeSec: 10.6, isPlaying: true, playbackRate: 1 }),
    });

    const loop = { startBar: 2, endBar: 3 }; // start: 5.8s, end: 10.6s
    // First hit at t=1000ms triggers seek to 5.8s
    expect(timeline.consumeLoopWrapTarget(10.6, 180, loop, 1000)).toBeCloseTo(5.8, 3);
    // 100ms & 200ms later YT still reports stale 10.6s -> MUST suppress duplicate seekTo calls
    expect(timeline.consumeLoopWrapTarget(10.6, 180, loop, 1100)).toBeNull();
    expect(timeline.consumeLoopWrapTarget(10.6, 180, loop, 1200)).toBeNull();
    // After cooldown expires (t=1600ms) it can trigger again
    expect(timeline.consumeLoopWrapTarget(10.6, 180, loop, 1600)).toBeCloseTo(5.8, 3);
    // If loop start is beyond video duration (e.g. 5s video), never trigger infinite seeks
    expect(timeline.consumeLoopWrapTarget(10.6, 5.0, loop, 3000)).toBeNull();
  });

  it('caps phantom forward extrapolation during YouTube buffering stalls and guards NaN config', () => {
    const timeline = new YouTubeSyncTimeline({
      totalBars: 16,
      pattern,
      offsetSeconds: 0,
      syncBpm: 120, // 2.0s per bar
      wrapProgression: true,
      getMediaState: () => ({ currentTimeSec: 10.0, isPlaying: true, playbackRate: 1 }),
    });

    const first = timeline.getVisualSnapshot(1000);
    // Player stalls at 10.0s for 4 seconds without emitting new currentTime
    const stalled = timeline.getVisualSnapshot(5000);
    expect(stalled.barFloat - first.barFloat).toBeLessThanOrEqual(0.25); // <= 0.5s out of 2.0s bar

    // NaN inputs fail gracefully without NaN snapshots
    timeline.updateConfig({ syncBpm: Number.NaN, offsetSeconds: Number.NaN });
    const safeSnap = timeline.getVisualSnapshot(5100);
    expect(Number.isFinite(safeSnap.barFloat)).toBe(true);
    expect(Number.isFinite(safeSnap.effectiveBpm)).toBe(true);
  });
});
