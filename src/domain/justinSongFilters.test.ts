import { describe, expect, it } from 'vitest';
import rawSongsJson from '../../public/data/justin-re-songs.json?raw';
import type { Song } from '../domain/types';

const JUSTIN_RE_SONGS: Song[] = JSON.parse(rawSongsJson) as Song[];
import {
  extractJustinArtists,
  extractJustinGenres,
  extractJustinModuleTags,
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
});
