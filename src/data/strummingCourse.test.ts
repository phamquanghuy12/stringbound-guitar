import { describe, expect, it } from 'vitest';
import { CHORD_MAP } from './chords';
import { getAnySongById, getAnySongMetaById } from './songLookup';
import { STRUMMING_FOUNDATIONS_COURSE, STRUMMING_COURSE_SONGS } from './strummingCourse';
import { STRUMMING_PATTERN_MAP } from './strummingPatterns';
import { flattenSongMeasures } from '../domain/analytics';
import { resolveSongLyrics } from '../domain/lyrics';

describe('Strumming Foundations course bundle (strumming_foundations_bundle)', () => {
  it('imports all 28 course lessons (18 video, 5 practice, 5 song) cleanly without raw HTML', () => {
    expect(STRUMMING_FOUNDATIONS_COURSE.id).toBe('strumming-foundations');
    expect(STRUMMING_FOUNDATIONS_COURSE.lessons).toHaveLength(28);

    const videos = STRUMMING_FOUNDATIONS_COURSE.lessons.filter((l) => l.type === 'video');
    const practices = STRUMMING_FOUNDATIONS_COURSE.lessons.filter((l) => l.type === 'practice');
    const songs = STRUMMING_FOUNDATIONS_COURSE.lessons.filter((l) => l.type === 'song');

    expect(videos).toHaveLength(18);
    expect(practices).toHaveLength(5);
    expect(songs).toHaveLength(5);

    for (const item of STRUMMING_FOUNDATIONS_COURSE.lessons) {
      expect(/<[^>]+>/.test(item.titleEn)).toBe(false);
      expect(/<[^>]+>/.test(item.titleVi)).toBe(false);
      if (item.patternId) {
        expect(STRUMMING_PATTERN_MAP[item.patternId], `pattern ${item.patternId}`).toBeDefined();
      }
      if (item.songId) {
        expect(getAnySongById(item.songId), `sync song ${item.songId}`).toBeDefined();
        expect(getAnySongMetaById(item.songId), `meta ${item.songId}`).toBeDefined();
      }
    }
  });

  it('imports all 5 Strumming Foundations course songs with valid chords, patterns, and 16+ bars', () => {
    expect(STRUMMING_COURSE_SONGS).toHaveLength(5);
    for (const song of STRUMMING_COURSE_SONGS) {
      expect(song.id.startsWith('jg-re-200')).toBe(true);
      expect(STRUMMING_PATTERN_MAP[song.strummingPatternId]).toBeDefined();
      expect(STRUMMING_PATTERN_MAP[song.strummingPatternId].timeSignature).toBe(song.timeSignature);
      for (const cid of song.requiredChordIds) {
        expect(CHORD_MAP[cid]).toBeDefined();
      }
      const measures = flattenSongMeasures(song);
      expect(measures.length).toBeGreaterThanOrEqual(16);
      expect(resolveSongLyrics(song, undefined).lines).toHaveLength(measures.length);
    }
  });
});
