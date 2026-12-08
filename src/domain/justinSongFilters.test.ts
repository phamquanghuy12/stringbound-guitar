import { describe, expect, it } from 'vitest';
import rawSongsJson from '../../public/data/justin-re-songs.json?raw';
import {
  JUSTIN_FEATURED_ARTISTS,
  JUSTIN_MOST_POPULAR_SONG_IDS,
  JUSTIN_MOOD_PLAYLISTS,
} from '../data/justinCuratedCollections';
import { JUSTIN_RE_SONG_INDEX, getJustinReSongMeta } from '../data/justinReSongIndex';
import { getAnySongMetaById } from '../data/songLookup';
import { getStrummingPatternById } from '../data/strummingPatterns';
import type { Song } from '../domain/types';

const JUSTIN_RE_SONGS: Song[] = JSON.parse(rawSongsJson) as Song[];
import {
  extractJustinArtists,
  extractJustinGenres,
  extractJustinModuleTags,
  extractJustinStrummingPatternIds,
  extractJustinTimeSignatures,
  filterJustinSongs,
} from './justinSongFilters';

describe('justinSongFilters', () => {
  it('extracts unique JustinGuitar Module tags sorted numerically', () => {
    const tags = extractJustinModuleTags(JUSTIN_RE_SONGS);
    expect(tags.length).toBeGreaterThanOrEqual(8);
    expect(tags).toContain('Module 1');
    expect(tags).toContain('Module 2');
    expect(new Set(tags).size).toBe(tags.length);

    const nums = tags.map((t) => Number(t.replace('Module ', '')));
    const sortedNums = [...nums].sort((a, b) => a - b);
    expect(nums).toEqual(sortedNums);

    const artists = extractJustinArtists(JUSTIN_RE_SONGS);
    expect(artists.length).toBeGreaterThanOrEqual(40);
    expect(new Set(artists).size).toBe(artists.length);

    const genres = extractJustinGenres(JUSTIN_RE_SONGS);
    expect(genres).toContain('Rock');
    expect(genres).toContain('Country');
    expect(new Set(genres).size).toBe(genres.length);
  });

  it('filters 100 songs by readiness, grade, Stringbound moduleId, Justin sourceModuleTag, artist, genre, style, and query', () => {
    const grade1Chords = ['A', 'D', 'E', 'Em', 'Am', 'Dm', 'C', 'G'];

    const allRes = filterJustinSongs(JUSTIN_RE_SONGS, grade1Chords, {
      readiness: 'all',
      grade: 'all',
      moduleId: 'all',
      sourceModuleTag: 'all',
      artist: 'all',
      genre: 'all',
      style: 'all',
      query: '',
    });
    expect(allRes.filtered.length).toBe(JUSTIN_RE_SONGS.length);
    expect(allRes.filtered.length).toBeGreaterThanOrEqual(1250);
    expect(allRes.readyCount).toBeGreaterThan(40);
    expect(allRes.missingOneCount).toBeGreaterThan(0);

    const g2M6Res = filterJustinSongs(JUSTIN_RE_SONGS, grade1Chords, {
      readiness: 'missing-one',
      grade: '2',
      moduleId: 'g2-m6',
      sourceModuleTag: 'all',
      artist: 'all',
      genre: 'all',
      style: 'all',
      query: '',
    });
    expect(g2M6Res.filtered.length).toBeGreaterThan(0);
    for (const item of g2M6Res.filtered) {
      expect(item.status).toBe('missing-one');
      expect(item.song.grade).toBe(2);
      expect(item.song.moduleId).toBe('g2-m6');
    }

    const mod2Res = filterJustinSongs(JUSTIN_RE_SONGS, grade1Chords, {
      readiness: 'ready',
      grade: '1',
      moduleId: 'all',
      sourceModuleTag: 'Module 2',
      artist: 'all',
      genre: 'all',
      style: 'all',
      query: '',
    });
    expect(mod2Res.filtered.length).toBeGreaterThan(0);
    for (const item of mod2Res.filtered) {
      expect(item.status).toBe('ready');
      expect(item.song.sourceModuleTag).toBe('Module 2');
    }

    // Filter by explicit artist and genre
    const sampleWithArtistAndGenre = JUSTIN_RE_SONGS.find(
      (s) => Boolean(s.artist) && (s.genres?.length ?? 0) > 0,
    )!;
    const artistGenreRes = filterJustinSongs(JUSTIN_RE_SONGS, grade1Chords, {
      readiness: 'all',
      grade: 'all',
      moduleId: 'all',
      sourceModuleTag: 'all',
      artist: sampleWithArtistAndGenre.artist!,
      genre: sampleWithArtistAndGenre.genres![0],
      style: 'all',
      query: '',
    });
    expect(artistGenreRes.filtered.length).toBeGreaterThan(0);
    for (const item of artistGenreRes.filtered) {
      expect(item.song.artist).toBe(sampleWithArtistAndGenre.artist);
      expect(item.song.genres).toContain(sampleWithArtistAndGenre.genres![0]);
    }

    // Search by artist name
    const sampleWithArtist = JUSTIN_RE_SONGS.find((s) => (s.artist ?? '').length >= 4)!;
    const queryRes = filterJustinSongs(JUSTIN_RE_SONGS, grade1Chords, {
      readiness: 'all',
      grade: 'all',
      moduleId: 'all',
      sourceModuleTag: 'all',
      artist: 'all',
      genre: 'all',
      style: 'all',
      query: sampleWithArtist.artist!.toLowerCase(),
    });
    expect(queryRes.filtered.some((x) => x.song.id === sampleWithArtist.id)).toBe(true);
  });

  it('extracts and filters by timeSignature, strummingPatternId, and sync JUSTIN_RE_SONG_INDEX metadata', () => {
    const grade1Chords = ['A', 'D', 'E', 'Em', 'Am', 'Dm', 'C', 'G'];
    const meters = extractJustinTimeSignatures(JUSTIN_RE_SONGS);
    expect(meters).toContain('4/4');
    expect(meters).toContain('3/4');
    expect(meters).toContain('12/8');

    const strumIds = extractJustinStrummingPatternIds(JUSTIN_RE_SONGS);
    expect(strumIds.length).toBeGreaterThanOrEqual(10);

    const waltzRes = filterJustinSongs(JUSTIN_RE_SONGS, grade1Chords, {
      readiness: 'all',
      grade: 'all',
      moduleId: 'all',
      sourceModuleTag: 'all',
      artist: 'all',
      genre: 'all',
      timeSignature: '3/4',
      strummingPatternId: 'all',
      style: 'all',
      query: '',
    });
    expect(waltzRes.filtered.length).toBeGreaterThan(20);
    for (const item of waltzRes.filtered) {
      const hasWaltz =
        item.song.timeSignature === '3/4' ||
        item.song.sections.some((sec) =>
          sec.measures.some(
            (m) =>
              m.strummingPatternId !== undefined &&
              getStrummingPatternById(m.strummingPatternId).timeSignature === '3/4',
          ),
        );
      expect(hasWaltz).toBe(true);
    }

    const firstStrumId = strumIds[0];
    const strumRes = filterJustinSongs(JUSTIN_RE_SONGS, grade1Chords, {
      readiness: 'all',
      grade: 'all',
      moduleId: 'all',
      sourceModuleTag: 'all',
      artist: 'all',
      genre: 'all',
      timeSignature: 'all',
      strummingPatternId: firstStrumId,
      style: 'all',
      query: '',
    });
    expect(strumRes.filtered.length).toBeGreaterThan(0);
    for (const item of strumRes.filtered) {
      expect(item.song.strummingPatternId).toBe(firstStrumId);
    }

    // Sync index resolves title & artist for PracticeAnalyticsPanel without full JSON
    const firstIndex = JUSTIN_RE_SONG_INDEX[0];
    expect(getJustinReSongMeta(firstIndex.id)?.barCount).toBeGreaterThanOrEqual(4);
    expect(getAnySongMetaById(firstIndex.id)?.titleVi).toBe(firstIndex.titleVi);

    // Pipe-delimited genre tags split cleanly (e.g. 44 Blues: Traditional & Blues)
    const genresAll = extractJustinGenres(JUSTIN_RE_SONGS);
    expect(genresAll.some((g) => g.includes('|'))).toBe(false);

    // Per-measure mixed-meter match finds songs with a 2/4 bar inside a 4/4 song
    const mixed24 = filterJustinSongs(JUSTIN_RE_SONGS, grade1Chords, {
      readiness: 'all',
      grade: 'all',
      moduleId: 'all',
      sourceModuleTag: 'all',
      artist: 'all',
      genre: 'all',
      timeSignature: '2/4',
      strummingPatternId: 'all',
      style: 'all',
      query: '',
    });
    expect(mixed24.filtered.length).toBeGreaterThan(0);
  });

  it('filters Most Popular, Mood playlists in curated order, and validates Featured Artists', () => {
    const grade1Chords = ['A', 'D', 'E', 'Em', 'Am', 'Dm', 'C', 'G'];
    const popularRes = filterJustinSongs(JUSTIN_RE_SONGS, grade1Chords, {
      readiness: 'all',
      grade: 'all',
      moduleId: 'all',
      sourceModuleTag: 'all',
      collection: 'popular',
      artist: 'all',
      genre: 'all',
      style: 'all',
      query: '',
    });
    expect(popularRes.filtered.map((x) => x.song.id)).toEqual([...JUSTIN_MOST_POPULAR_SONG_IDS]);
    expect(popularRes.filtered).toHaveLength(10);

    expect(JUSTIN_MOOD_PLAYLISTS).toHaveLength(13);
    const campfireRes = filterJustinSongs(JUSTIN_RE_SONGS, grade1Chords, {
      readiness: 'all',
      grade: 'all',
      moduleId: 'all',
      sourceModuleTag: 'all',
      collection: 'mood:campfire',
      artist: 'all',
      genre: 'all',
      style: 'all',
      query: '',
    });
    expect(campfireRes.filtered).toHaveLength(10);
    expect(campfireRes.filtered[0].song.id).toBe('jg-re-349');

    expect(JUSTIN_FEATURED_ARTISTS).toHaveLength(6);
    expect(new Set(JUSTIN_FEATURED_ARTISTS.map((a) => a.dotHex)).size).toBe(6);
    for (const artistTheme of JUSTIN_FEATURED_ARTISTS) {
      const artistRes = filterJustinSongs(JUSTIN_RE_SONGS, grade1Chords, {
        readiness: 'all',
        grade: 'all',
        moduleId: 'all',
        sourceModuleTag: 'all',
        artist: artistTheme.name,
        genre: 'all',
        style: 'all',
        query: '',
      });
      expect(artistRes.filtered.length).toBeGreaterThanOrEqual(8);
    }
  });
});
