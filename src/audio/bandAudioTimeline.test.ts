import { describe, expect, it } from 'vitest';
import { BandAudioTimeline } from './bandAudioTimeline';
import type { BandSongClockEntry } from '../data/bandClocksLoader';
import type { FlattenedMeasure, StrummingPattern } from '../domain/types';

const PATTERN_4_4: StrummingPattern = {
  id: 'strum-4-1',
  nameVi: 'Basic 4/4 Down-Up',
  timeSignature: '4/4',
  beatsPerBar: 4,
  subdivision: 2,
  steps: ['D', '-', 'D', 'U', '-', 'U', 'D', 'U'],
  stepLabels: ['1', '&', '2', '&', '3', '&', '4', '&'],
  accentSteps: [2, 6],
  descriptionVi: '4/4 standard strumming pattern',
};

function makeMeasures(count: number, chord = 'C'): FlattenedMeasure[] {
  return Array.from({ length: count }, (_, i) => ({
    barIndex: i,
    chordId: chord,
    sectionLabel: i === 0 ? 'Intro' : 'Main',
    isSectionStart: i === 0,
    strummingPatternId: PATTERN_4_4.id,
  }));
}

describe('BandAudioTimeline', () => {
  it('holds in lead-in (barFloat < 0) with beat count-in before Bar #1 for Viva La Vida (138)', () => {
    // Real clock head for jg-re-138: s=2, c=1, margin=0.2, bpm=138 (1.739s per bar)
    const clock138: BandSongClockEntry = {
      s: 2,
      c: 1,
      t: [0, 1.739, 3.478, 5.217, 6.957, 8.696, 10.435],
    };
    let mediaTime = 0;
    let isPlaying = false;

    const tl = new BandAudioTimeline({
      songId: 'jg-re-138',
      bpm: 138,
      measures: makeMeasures(6),
      pattern: PATTERN_4_4,
      clockEntry: clock138,
      margin: 0.2,
      speed: 1,
      getMediaState: () => ({ currentTimeSec: mediaTime, isPlaying }),
    });

    // Paused at 0 -> framed nicely at bar #1 (0)
    const stopped = tl.getVisualSnapshot(0);
    expect(stopped.isPlaying).toBe(false);
    expect(stopped.barFloat).toBe(0);
    expect(stopped.isCountIn).toBe(false);

    // Playing from 0.0 -> waits through margin (0.2s) + 2 lead bars (0..3.678s)
    isPlaying = true;
    mediaTime = 0.05;
    const atHead = tl.getVisualSnapshot(50);
    expect(atHead.isCountIn).toBe(true);
    expect(atHead.currentBarIndex).toBe(0);
    expect(atHead.barFloat).toBeCloseTo(-2, 3);

    // Mid first silent wait bar: t = 1.07s (~halfway between 0.2 and 1.939)
    mediaTime = 1.07;
    const midWait = tl.getVisualSnapshot(1070);
    expect(midWait.isCountIn).toBe(true);
    expect(midWait.currentBarIndex).toBe(0);
    expect(midWait.barFloat).toBeGreaterThan(-1.6);
    expect(midWait.barFloat).toBeLessThan(-1.4);

    // Inside second pre-song bar (count-in bar: 1.939..3.678s): beats 1..4
    mediaTime = 1.95; // beat 1
    const beat1 = tl.getVisualSnapshot(1950);
    expect(beat1.isCountIn).toBe(true);
    expect(beat1.countInBeat).toBe(1);
    expect(beat1.barFloat).toBeLessThan(-0.95);

    mediaTime = 2.85; // slightly past halfway of 1.939..3.678 -> beat 3
    const beat3 = tl.getVisualSnapshot(2850);
    expect(beat3.isCountIn).toBe(true);
    expect(beat3.countInBeat).toBe(3);

    mediaTime = 3.45; // beat 4 right before #1 C
    const beat4 = tl.getVisualSnapshot(3450);
    expect(beat4.isCountIn).toBe(true);
    expect(beat4.countInBeat).toBe(4);
    expect(beat4.barFloat).toBeLessThan(0);

    // Exact Beat 1 of Bar #1 C = 3.478 + 0.2 = 3.678s
    mediaTime = 3.678;
    const enterBar1 = tl.getVisualSnapshot(3678);
    expect(enterBar1.isCountIn).toBe(false);
    expect(enterBar1.currentBarIndex).toBe(0);
    expect(enterBar1.barFloat).toBeCloseTo(0, 2);

    // Beat 1 of Bar #2 D = 5.217 + 0.2 = 5.417s
    mediaTime = 5.417;
    const enterBar2 = tl.getVisualSnapshot(5417);
    expect(enterBar2.isCountIn).toBe(false);
    expect(enterBar2.currentBarIndex).toBe(1);
    expect(enterBar2.barFloat).toBeCloseTo(1, 2);
  });

  it('scales pre-stretched speed variants accurately without double scaling', () => {
    const clock138: BandSongClockEntry = {
      s: 2,
      c: 1,
      t: [0, 1.739, 3.478, 5.217, 6.957],
    };
    let mediaTime = 3.678; // At 0.8x, 3.678s is STILL in lead-in (since Bar #1 starts at 3.678/0.8 = 4.5975s!)
    const tl = new BandAudioTimeline({
      songId: 'jg-re-138',
      bpm: 138,
      measures: makeMeasures(2),
      pattern: PATTERN_4_4,
      clockEntry: clock138,
      margin: 0.2,
      speed: 0.8,
      getMediaState: () => ({ currentTimeSec: mediaTime, isPlaying: true }),
    });

    expect(tl.getBarStartTimeSeconds(0)).toBeCloseTo(3.678 / 0.8, 3);
    const snapAt3678 = tl.getVisualSnapshot(3678);
    expect(snapAt3678.isCountIn).toBe(true);
    expect(snapAt3678.barFloat).toBeLessThan(0);
    expect(snapAt3678.effectiveBpm).toBe(Math.round(138 * 0.8));

    mediaTime = 3.678 / 0.8 + 0.001;
    const snapAtBar1 = tl.getVisualSnapshot(4600);
    expect(snapAtBar1.isCountIn).toBe(false);
    expect(snapAtBar1.currentBarIndex).toBe(0);
    expect(snapAtBar1.barFloat).toBeCloseTo(0, 2);
  });

  it('tracks non-uniform bar durations in live clock[] (e.g. half-bar / rubato)', () => {
    const varClock: BandSongClockEntry = {
      s: 2,
      c: 1,
      // Note bar #1 (idx 2..3) = 1.18s, bar #2 (idx 3..4) = 0.59s, bar #3 (idx 4..5) = 1.11s
      t: [0, 1.18, 2.36, 3.54, 4.13, 5.24],
    };
    let mediaTime = 3.74; // margin 0.2 -> bar #2 starts at 3.74, ends at 4.33
    const tl = new BandAudioTimeline({
      songId: 'jg-re-91',
      bpm: 102,
      measures: makeMeasures(3),
      pattern: PATTERN_4_4,
      clockEntry: varClock,
      margin: 0.2,
      speed: 1,
      getMediaState: () => ({ currentTimeSec: mediaTime, isPlaying: true }),
    });

    expect(tl.getVisualSnapshot(3740).currentBarIndex).toBe(1);
    mediaTime = 4.035; // midpoint of short 0.59s bar (#2)
    expect(tl.getVisualSnapshot(4035).barFloat).toBeCloseTo(1.5, 2);

    mediaTime = 4.34; // enters bar #3 at 4.13 + 0.2 = 4.33
    expect(tl.getVisualSnapshot(4340).currentBarIndex).toBe(2);
  });

  it('supports userOffsetSec calibration, loop bounds, and extrapolation past clock tail', () => {
    const shortClock: BandSongClockEntry = {
      s: 2,
      c: 1,
      t: [0, 2.0, 4.0, 6.0], // Only has timestamps up to Bar #2 (missing #3, #4)
    };
    let mediaTime = 4.25;
    const tl = new BandAudioTimeline({
      songId: 'jg-re-test',
      bpm: 120,
      measures: makeMeasures(4),
      pattern: PATTERN_4_4,
      clockEntry: shortClock,
      margin: 0.0,
      speed: 1,
      userOffsetSec: 0.3,
      getMediaState: () => ({ currentTimeSec: mediaTime, isPlaying: true }),
    });

    // Bar #1 shifted by +0.3s -> 4.30s
    expect(tl.getBarStartTimeSeconds(0)).toBeCloseTo(4.3, 3);
    expect(tl.getVisualSnapshot(4250).isCountIn).toBe(true); // 4.25 < 4.30

    mediaTime = 4.31;
    expect(tl.getVisualSnapshot(4310).currentBarIndex).toBe(0);

    // Extrapolated bars #2 (idx 2 -> 6.3 + 2.0 = 8.3) and #3 (idx 3 -> 10.3)
    expect(tl.getBarStartTimeSeconds(2)).toBeCloseTo(8.3, 2);
    expect(tl.getBarStartTimeSeconds(3)).toBeCloseTo(10.3, 2);

    const loopBounds = tl.getLoopBoundsSeconds({ startBar: 1, endBar: 2 });
    expect(loopBounds.startSec).toBeCloseTo(6.3, 2);
    expect(loopBounds.endSec).toBeCloseTo(10.3, 2);
  });

  it('synthesizes a 2-bar fallback lead-in when clockEntry is not yet loaded', () => {
    let mediaTime = 0.5;
    const tl = new BandAudioTimeline({
      songId: 'jg-re-custom',
      bpm: 120, // 2.0s per 4/4 bar
      measures: makeMeasures(4),
      pattern: PATTERN_4_4,
      clockEntry: null,
      margin: 0.2,
      speed: 1,
      getMediaState: () => ({ currentTimeSec: mediaTime, isPlaying: true }),
    });

    // Lead-in: 0.2 margin + 2 * 2.0 = 4.2s before Bar #1
    expect(tl.getBarStartTimeSeconds(0)).toBeCloseTo(4.2, 2);
    expect(tl.getVisualSnapshot(500).isCountIn).toBe(true);
    expect(tl.getVisualSnapshot(500).barFloat).toBeLessThan(-1.5);

    mediaTime = 4.25;
    expect(tl.getVisualSnapshot(4250).isCountIn).toBe(false);
    expect(tl.getVisualSnapshot(4250).currentBarIndex).toBe(0);
  });

  it('smoothly extrapolates frames between quantized HTMLAudio currentTime updates and snaps on backward seek', () => {
    const clock: BandSongClockEntry = {
      s: 2,
      c: 1,
      t: [0, 2.0, 4.0, 6.0, 8.0, 10.0],
    };
    let mediaTime = 4.0; // right at Bar #1
    const tl = new BandAudioTimeline({
      songId: 'jg-re-smooth',
      bpm: 120,
      measures: makeMeasures(4),
      pattern: PATTERN_4_4,
      clockEntry: clock,
      margin: 0,
      speed: 1,
      getMediaState: () => ({ currentTimeSec: mediaTime, isPlaying: true }),
    });

    const f1 = tl.getVisualSnapshot(1000);
    // 150ms later, <audio>.currentTime hasn't ticked yet (still reports 4.0)
    const f2 = tl.getVisualSnapshot(1150);
    expect(f2.barFloat).toBeGreaterThan(f1.barFloat);
    expect(f2.barFloat).toBeCloseTo(0.075, 2);

    // Explicit seek backward to 1.0s (inside lead-in) -> must snap immediately!
    mediaTime = 1.0;
    tl.notifyExternalSeek(1.0);
    const fSeek = tl.getVisualSnapshot(1200);
    expect(fSeek.isCountIn).toBe(true);
    expect(fSeek.barFloat).toBeCloseTo(-1.5, 2);
  });
});
