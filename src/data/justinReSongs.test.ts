import { afterEach, describe, expect, it, vi } from 'vitest';
import rawSongsJson from '../../public/data/justin-re-songs.json?raw';
import { CHORD_MAP } from './chords';
import { MODULE_MAP } from './curriculum';
import {
  JUSTIN_RE_SONG_INDEX,
  JUSTIN_RE_SONG_INDEX_MAP,
  getJustinReSongMeta,
  isJustinReSongId,
} from './justinReSongIndex';
import {
  loadJustinReSongs,
  getLoadedJustinReSongById,
  __resetJustinSongsLoaderCacheForTests,
} from './justinSongsLoader';
import { SONGS, SONG_MAP, getSongRoutePath } from './songs';
import { getAnySongMetaById, resolveAnySongAsync } from './songLookup';
import { STRUMMING_PATTERN_MAP } from './strummingPatterns';
import { TIME_SIGNATURE_MAP } from './timeSignatures';
import { flattenSongMeasures } from '../domain/analytics';
import { resolveSongLyrics } from '../domain/lyrics';

function installPublicJsonFetchMock() {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => JSON.parse(rawSongsJson),
    })),
  );
}

describe('full maximum-scope justin_guitar_re catalog (lazy JSON + static index)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    __resetJustinSongsLoaderCacheForTests();
  });

  it('keeps the 44 built-in SONGS isolated and indexes 1,250+ compatible songs in JUSTIN_RE_SONG_INDEX', () => {
    expect(SONGS).toHaveLength(44);
    expect(JUSTIN_RE_SONG_INDEX.length).toBeGreaterThanOrEqual(1250);

    const grades = new Set(JUSTIN_RE_SONG_INDEX.map((s) => s.grade));
    expect(grades).toEqual(new Set([1, 2, 3]));

    const seen = new Set<string>();
    for (const meta of JUSTIN_RE_SONG_INDEX) {
      expect(meta.id.startsWith('jg-re-')).toBe(true);
      expect(isJustinReSongId(meta.id)).toBe(true);
      expect(seen.has(meta.id)).toBe(false);
      seen.add(meta.id);
      expect(Object.prototype.hasOwnProperty.call(SONG_MAP, meta.id)).toBe(false);
      expect(JUSTIN_RE_SONG_INDEX_MAP[meta.id]).toBe(meta);
    }

    expect(getJustinReSongMeta('toString')).toBeUndefined();
    expect(getAnySongMetaById('toString')).toBeUndefined();
    expect(getAnySongMetaById(SONGS[0].id)?.id).toBe(SONGS[0].id);
    expect(getAnySongMetaById(JUSTIN_RE_SONG_INDEX[0].id)?.id).toBe(JUSTIN_RE_SONG_INDEX[0].id);
    expect(getSongRoutePath(SONGS[0].id)).toBe(`/songs/${SONGS[0].id}`);
    expect(getSongRoutePath(JUSTIN_RE_SONG_INDEX[0].id)).toBe(`/song/${JUSTIN_RE_SONG_INDEX[0].id}`);
    expect(isJustinReSongId(SONGS[0].id)).toBe(false);
  });

  it('lazy-loads full 1,250+ songs and verifies chord, multi-meter, strumming, and bar-count invariants', async () => {
    installPublicJsonFetchMock();
    const songs = await loadJustinReSongs();
    expect(songs).toHaveLength(JUSTIN_RE_SONG_INDEX.length);

    const resolvedFirst = await resolveAnySongAsync(songs[0].id);
    expect(resolvedFirst?.id).toBe(songs[0].id);
    expect(getLoadedJustinReSongById(songs[0].id)?.id).toBe(songs[0].id);

    const maxBarCount = Math.max(...songs.map((s) => flattenSongMeasures(s).length));
    expect(maxBarCount).toBeGreaterThanOrEqual(500);

    for (const song of songs) {
      expect(song.artist?.trim().length ?? 0).toBeGreaterThan(0);
      expect(song.genres?.length ?? 0).toBeGreaterThan(0);
      expect(song.bpm).toBeGreaterThanOrEqual(40);
      expect(song.bpm).toBeLessThanOrEqual(240);
      expect(Object.prototype.hasOwnProperty.call(TIME_SIGNATURE_MAP, song.timeSignature)).toBe(true);

      const pattern = STRUMMING_PATTERN_MAP[song.strummingPatternId];
      expect(pattern, `Song ${song.id} pattern ${song.strummingPatternId}`).toBeDefined();
      expect(pattern.id.includes('none')).toBe(false);
      expect(pattern.timeSignature).toBe(song.timeSignature);

      expect(song.moduleId).toBeDefined();
      expect(MODULE_MAP[song.moduleId!], `Song ${song.id} module ${song.moduleId}`).toBeDefined();

      expect(song.sections.length).toBeGreaterThan(0);
      for (const sec of song.sections) {
        expect(sec.measures.length).toBeGreaterThan(0);
        for (const m of sec.measures) {
          expect(CHORD_MAP[m.chordId], `Song ${song.id} chord ${m.chordId}`).toBeDefined();
          if (m.secondChordId) {
            expect(CHORD_MAP[m.secondChordId], `Song ${song.id} 2nd chord ${m.secondChordId}`).toBeDefined();
          }
          if (m.strummingPatternId) {
            expect(STRUMMING_PATTERN_MAP[m.strummingPatternId]).toBeDefined();
          }
        }
      }

      const measures = flattenSongMeasures(song);
      expect(measures.length).toBeGreaterThanOrEqual(4);
      expect(measures.length).toBeLessThanOrEqual(1000);
      const resolvedLyrics = resolveSongLyrics(song, undefined);
      expect(resolvedLyrics.lines).toHaveLength(measures.length);
    }
  });
});
