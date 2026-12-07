import { describe, expect, it } from 'vitest';
import { SONGS } from '../data/songs';
import {
  extractYouTubeVideoId,
  getBarDurationForSync,
  getBarStartTimeSeconds,
  getLoopTimeBounds,
  isValidYouTubeVideoId,
  pickClosestYouTubeRate,
  resolveYouTubeTrackConfig,
  type BuiltInYouTubeTrack,
} from './youtubeTrack';

describe('youtubeTrack domain utilities', () => {
  it('extracts 11-char YouTube video IDs from standard URLs, short links, music, embed, shorts, and raw IDs', () => {
    expect(extractYouTubeVideoId('https://www.youtube.com/watch?v=TJx9E-rUqhg')).toBe('TJx9E-rUqhg');
    expect(extractYouTubeVideoId('https://youtube.com/watch?v=HNBCVM4KbUM&t=42s&list=PL123')).toBe('HNBCVM4KbUM');
    expect(extractYouTubeVideoId('https://youtu.be/qU9mHegkTc4?si=abc')).toBe('qU9mHegkTc4');
    expect(extractYouTubeVideoId('https://music.youtube.com/watch?v=5NV6Rdv1a3I')).toBe('5NV6Rdv1a3I');
    expect(extractYouTubeVideoId('https://www.youtube.com/embed/HuS5NuXRb5Y?autoplay=1')).toBe('HuS5NuXRb5Y');
    expect(extractYouTubeVideoId('https://www.youtube.com/shorts/BC19kwABFwc')).toBe('BC19kwABFwc');
    expect(extractYouTubeVideoId('  rXwMrBb2x1Q  ')).toBe('rXwMrBb2x1Q');
  });

  it('rejects non-YouTube URLs, malformed IDs, and unsafe javascript inputs', () => {
    expect(extractYouTubeVideoId('')).toBeNull();
    expect(extractYouTubeVideoId('not-a-valid-id')).toBeNull();
    expect(extractYouTubeVideoId('https://evil.example/watch?v=TJx9E-rUqhg')).toBeNull();
    expect(extractYouTubeVideoId('javascript:alert(1)')).toBeNull();
    expect(isValidYouTubeVideoId('TJx9E-rUqhg')).toBe(true);
    expect(isValidYouTubeVideoId('short')).toBe(false);
  });

  it('resolves built-in track config and overrides cleanly with custom user calibration', () => {
    const song = SONGS.find((s) => s.id === 'g1-fifties-ballad')!;
    const builtIn: BuiltInYouTubeTrack = {
      videoId: 'TJx9E-rUqhg',
      fallbackVideoId: 'hwZNL7QVJjE',
      artistLabel: 'Ben E. King — Stand By Me',
      defaultOffsetSeconds: 1.5,
      defaultSyncBpm: 118,
    };

    const fromBuiltIn = resolveYouTubeTrackConfig(song, builtIn);
    expect(fromBuiltIn).toEqual({
      videoId: 'TJx9E-rUqhg',
      fallbackVideoId: 'hwZNL7QVJjE',
      artistLabel: 'Ben E. King — Stand By Me',
      offsetSeconds: 1.5,
      syncBpm: 118,
      wrapProgression: true,
      isCustom: false,
    });

    const fromCustom = resolveYouTubeTrackConfig(song, builtIn, {
      videoId: 'hwZNL7QVJjE',
      offsetSeconds: 3.2,
      syncBpm: 116,
      wrapProgression: false,
    });
    expect(fromCustom).toEqual({
      videoId: 'hwZNL7QVJjE',
      fallbackVideoId: undefined,
      artistLabel: 'Video YouTube cá nhân',
      offsetSeconds: 3.2,
      syncBpm: 116,
      wrapProgression: false,
      isCustom: true,
    });

    // Song with neither built-in nor custom returns null
    expect(resolveYouTubeTrackConfig(song, undefined, undefined)).toBeNull();
  });

  it('computes exact bar durations, bar start timestamps, and A-B loop windows', () => {
    // 120 BPM, 4/4 -> 2.0s per bar
    const barDur = getBarDurationForSync(120, 4);
    expect(barDur).toBeCloseTo(2.0, 5);
    expect(getBarStartTimeSeconds(1.5, barDur, 0)).toBeCloseTo(1.5, 5);
    expect(getBarStartTimeSeconds(1.5, barDur, 4)).toBeCloseTo(9.5, 5);

    const bounds = getLoopTimeBounds(1.5, barDur, { startBar: 4, endBar: 7 });
    expect(bounds.startSeconds).toBeCloseTo(9.5, 5);
    expect(bounds.endSeconds).toBeCloseTo(17.5, 5);

    // 6/8 at 60 BPM -> 6 beats * 1s = 6s per bar (matches lookaheadScheduler beatsPerBar convention)
    expect(getBarDurationForSync(60, 6)).toBeCloseTo(6.0, 5);
  });

  it('picks the closest YouTube-supported playback rate cleanly', () => {
    const standardRates = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2];
    expect(pickClosestYouTubeRate(1.0, standardRates)).toBe(1);
    expect(pickClosestYouTubeRate(0.8, standardRates)).toBe(0.75);
    expect(pickClosestYouTubeRate(0.9, standardRates)).toBe(1);
    expect(pickClosestYouTubeRate(0.5, standardRates)).toBe(0.5);
    expect(pickClosestYouTubeRate(1.25, standardRates)).toBe(1.25);
    // Fallback when player reports empty list
    expect(pickClosestYouTubeRate(0.8, [])).toBe(0.75);
  });
});
