import { describe, expect, it } from 'vitest';
import { JUSTIN_RE_SONGS } from '../data/justinReSongs';
import { extractJustinModuleTags, filterJustinSongs } from './justinSongFilters';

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
  });

  it('filters 100 songs by readiness, grade, Stringbound moduleId, Justin sourceModuleTag, style, and query', () => {
    const grade1Chords = ['A', 'D', 'E', 'Em', 'Am', 'Dm', 'C', 'G'];

    const allRes = filterJustinSongs(JUSTIN_RE_SONGS, grade1Chords, {
      readiness: 'all',
      grade: 'all',
      moduleId: 'all',
      sourceModuleTag: 'all',
      style: 'all',
      query: '',
    });
    expect(allRes.filtered).toHaveLength(100);
    expect(allRes.readyCount).toBe(40);
    expect(allRes.missingOneCount).toBeGreaterThan(0);

    const g2M6Res = filterJustinSongs(JUSTIN_RE_SONGS, grade1Chords, {
      readiness: 'missing-one',
      grade: '2',
      moduleId: 'g2-m6',
      sourceModuleTag: 'all',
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
      style: 'all',
      query: '',
    });
    expect(mod2Res.filtered.length).toBeGreaterThan(0);
    for (const item of mod2Res.filtered) {
      expect(item.status).toBe('ready');
      expect(item.song.sourceModuleTag).toBe('Module 2');
    }

    // Search by artist name
    const sampleWithArtist = JUSTIN_RE_SONGS.find((s) => (s.artist ?? '').length >= 4)!;
    const queryRes = filterJustinSongs(JUSTIN_RE_SONGS, grade1Chords, {
      readiness: 'all',
      grade: 'all',
      moduleId: 'all',
      sourceModuleTag: 'all',
      style: 'all',
      query: sampleWithArtist.artist!.toLowerCase(),
    });
    expect(queryRes.filtered.some((x) => x.song.id === sampleWithArtist.id)).toBe(true);
  });
});
