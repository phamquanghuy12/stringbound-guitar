import { afterEach, describe, expect, it, vi } from 'vitest';
import { computeCumulativeMeasureTimeline } from './lookaheadScheduler';
import { SongPlaybackEngine } from './songPlaybackEngine';
import { YouTubeSyncTimeline } from './youtubeTimeline';
import { CORE_STRUMMING_PATTERNS, STRUMMING_PATTERNS, STRUMMING_PATTERN_MAP, getStrummingPatternById } from '../data/strummingPatterns';
import { TIME_SIGNATURES, getTimeSignatureInfo } from '../data/timeSignatures';
import type { FlattenedMeasure, Song, TimeSignature } from '../domain/types';

let fakeNow = 0;

vi.mock('./audioContext', () => ({
  getAudioContext: () => ({
    get currentTime() {
      return fakeNow;
    },
    state: 'running',
  }),
  ensureAudioReady: vi.fn(async () => ({ currentTime: fakeNow, state: 'running' })),
  getNoiseBuffer: vi.fn(),
}));

vi.mock('./guitarVoice', () => ({
  guitarVoice: {
    prewarmChords: vi.fn(),
    strumChord: vi.fn(),
    playMutedChuck: vi.fn(),
    pluckString: vi.fn(),
  },
}));

vi.mock('./rhythmVoice', () => ({
  playKick: vi.fn(),
  playSnareBrush: vi.fn(),
  playHiHat: vi.fn(),
  playMetronomeClick: vi.fn(),
  playBassPulse: vi.fn(),
}));

describe('expanded strumming patterns, 8 time signatures & multi-meter timing', () => {
  afterEach(() => {
    vi.useRealTimers();
    fakeNow = 0;
  });

  it('imports all 44 JustinGuitar strumming patterns alongside 12 CORE_STRUMMING_PATTERNS and meter defaults', () => {
    expect(CORE_STRUMMING_PATTERNS).toHaveLength(12);
    expect(STRUMMING_PATTERNS.length).toBeGreaterThanOrEqual(56);

    expect(STRUMMING_PATTERN_MAP['strum-12-0']).toMatchObject({
      timeSignature: '12/8',
      beatsPerBar: 4,
      subdivision: 3,
    });
    expect(STRUMMING_PATTERN_MAP['strum-9-1']).toMatchObject({
      timeSignature: '3/4',
      beatsPerBar: 3,
      subdivision: 3,
    });
    expect(STRUMMING_PATTERN_MAP['strum-18-0']).toMatchObject({
      timeSignature: '6/8',
      beatsPerBar: 6,
      subdivision: 3,
    });
    expect(STRUMMING_PATTERN_MAP['strum-16-4']).toMatchObject({
      timeSignature: '4/4',
      beatsPerBar: 4,
      subdivision: 4,
    });
  });

  it('defines metadata for all 8 expanded TimeSignatures', () => {
    const expectedMeters: TimeSignature[] = ['4/4', '3/4', '6/8', '2/4', '12/8', '5/4', '6/4', '3/8'];
    expect(TIME_SIGNATURES).toHaveLength(8);
    for (const meter of expectedMeters) {
      const info = getTimeSignatureInfo(meter);
      expect(info.id).toBe(meter);
      expect(STRUMMING_PATTERN_MAP[info.defaultStrummingPatternId]).toBeDefined();
    }
  });

  it('computes proportional cumulative durations and YouTube bar lookup across mixed 4/4 and 2/4 bars', () => {
    const measures: FlattenedMeasure[] = [
      { barIndex: 0, sectionLabel: 'A', isSectionStart: true, chordId: 'G', strummingPatternId: 'strum-4-1' },
      { barIndex: 1, sectionLabel: 'A', isSectionStart: false, chordId: 'D', strummingPatternId: 'meter-2-4' },
      { barIndex: 2, sectionLabel: 'A', isSectionStart: false, chordId: 'C', strummingPatternId: 'strum-4-1' },
    ];
    // At 120 BPM: 4/4 bar = 2.0s, 2/4 bar = 1.0s, total = 5.0s
    const timeline = computeCumulativeMeasureTimeline(measures, 120, 1, getStrummingPatternById);
    expect(timeline.bars).toHaveLength(3);
    expect(timeline.bars[0]).toMatchObject({ startSec: 0, endSec: 2, durationSec: 2, widthUnits: 1 });
    expect(timeline.bars[1]).toMatchObject({ startSec: 2, endSec: 3, durationSec: 1, widthUnits: 0.5 });
    expect(timeline.bars[2]).toMatchObject({ startSec: 3, endSec: 5, durationSec: 2, widthUnits: 1 });
    expect(timeline.totalDurationSec).toBeCloseTo(5, 5);

    let mediaTimeSec = 2.5; // Middle of bar 1 (2/4 bar spans 2.0s..3.0s)
    const yt = new YouTubeSyncTimeline({
      totalBars: 3,
      measures,
      getPatternById: getStrummingPatternById,
      pattern: getStrummingPatternById('strum-4-1'),
      offsetSeconds: 0,
      syncBpm: 120,
      wrapProgression: false,
      getMediaState: () => ({ currentTimeSec: mediaTimeSec, isPlaying: true, playbackRate: 1 }),
    });

    const snap1 = yt.getVisualSnapshot(1000);
    expect(snap1.currentBarIndex).toBe(1);
    expect(snap1.barFloat).toBeCloseTo(1.5, 2);

    mediaTimeSec = 4.0; // Middle of bar 2 (4/4 bar spans 3.0s..5.0s)
    const snap2 = yt.getVisualSnapshot(2000);
    expect(snap2.currentBarIndex).toBe(2);
    expect(snap2.barFloat).toBeCloseTo(2.5, 2);
  });

  it('schedules per-measure meters in SongPlaybackEngine (4/4 bar 2.0s followed by 2/4 bar 1.0s at 120 BPM)', async () => {
    vi.useFakeTimers();
    const mixedSong: Song = {
      id: 'mixed-meter-test',
      titleVi: 'Mixed Meter Test',
      subtitleVi: 'Test',
      grade: 1,
      style: 'Folk / Acoustic',
      bpm: 120,
      timeSignature: '4/4',
      key: 'G',
      defaultCapo: 0,
      strummingPatternId: 'strum-4-1',
      requiredChordIds: ['G', 'D'],
      tipVi: 'Test',
      sections: [
        {
          label: 'Verse',
          measures: [
            { chordId: 'G', strummingPatternId: 'strum-4-1' },
            { chordId: 'D', strummingPatternId: 'meter-2-4' },
          ],
        },
      ],
    };

    const slots: Array<{ barIndex: number; duration: number }> = [];
    const engine = new SongPlaybackEngine(mixedSong, {
      onChordSlotScheduled: (evt) =>
        slots.push({ barIndex: evt.barIndex, duration: evt.endAudioTime - evt.startAudioTime }),
    });

    await engine.play(false);
    for (let i = 0; i < 65; i++) {
      fakeNow += 0.05;
      vi.advanceTimersByTime(50);
    }
    engine.stop();

    expect(slots).toHaveLength(2);
    expect(slots[0].barIndex).toBe(0);
    expect(slots[0].duration).toBeCloseTo(2.0, 4);
    expect(slots[1].barIndex).toBe(1);
    expect(slots[1].duration).toBeCloseTo(1.0, 4);
  });
});
