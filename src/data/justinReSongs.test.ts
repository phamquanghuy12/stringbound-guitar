import { describe, expect, it } from 'vitest';
import { CHORD_MAP } from './chords';
import { MODULE_MAP } from './curriculum';
import {
  JUSTIN_RE_SONGS,
  JUSTIN_RE_SONG_MAP,
  getJustinReSongById,
  isJustinReSongId,
} from './justinReSongs';
import { SONGS, SONG_MAP, getSongRoutePath } from './songs';
import { getAnySongById } from './songLookup';
import { STRUMMING_PATTERN_MAP } from './strummingPatterns';
import { flattenSongMeasures } from '../domain/analytics';
import { resolveSongLyrics } from '../domain/lyrics';

describe('justin_guitar_re 100-song catalog integrity', () => {
  it('keeps the 44 built-in SONGS isolated and loads exactly 100 valid songs into JUSTIN_RE_SONGS', () => {
    expect(SONGS).toHaveLength(44);
    expect(JUSTIN_RE_SONGS).toHaveLength(100);

    const grades = new Set(JUSTIN_RE_SONGS.map((s) => s.grade));
    expect(grades).toEqual(new Set([1, 2, 3]));

    const moduleIds = new Set(JUSTIN_RE_SONGS.map((s) => s.moduleId).filter(Boolean));
    expect(moduleIds.size).toBeGreaterThanOrEqual(6);

    const withSourceTag = JUSTIN_RE_SONGS.filter((s) => Boolean(s.sourceModuleTag));
    expect(withSourceTag.length).toBeGreaterThanOrEqual(30);

    const uniqueGenres = new Set(JUSTIN_RE_SONGS.flatMap((s) => s.genres ?? []));
    expect(uniqueGenres.size).toBeGreaterThanOrEqual(10);
    expect(uniqueGenres.has('Rock')).toBe(true);
    expect(uniqueGenres.has('Country')).toBe(true);
  });

  it('prevents ID collisions, guards prototype keys, and resolves shared song routes', () => {
    const seen = new Set<string>();
    for (const song of JUSTIN_RE_SONGS) {
      expect(song.id.startsWith('jg-re-')).toBe(true);
      expect(isJustinReSongId(song.id)).toBe(true);
      expect(seen.has(song.id), `Duplicate ID ${song.id}`).toBe(false);
      seen.add(song.id);
      expect(Object.prototype.hasOwnProperty.call(SONG_MAP, song.id)).toBe(false);
      expect(JUSTIN_RE_SONG_MAP[song.id]).toBe(song);
    }

    expect(getJustinReSongById('toString')).toBeUndefined();
    expect(getAnySongById('toString')).toBeUndefined();
    expect(getAnySongById(SONGS[0].id)).toBe(SONGS[0]);
    expect(getAnySongById(JUSTIN_RE_SONGS[0].id)).toBe(JUSTIN_RE_SONGS[0]);
    expect(getSongRoutePath(SONGS[0].id)).toBe(`/songs/${SONGS[0].id}`);
    expect(getSongRoutePath(JUSTIN_RE_SONGS[0].id)).toBe(`/song/${JUSTIN_RE_SONGS[0].id}`);
    expect(isJustinReSongId(SONGS[0].id)).toBe(false);
  });

  it('verifies every imported song satisfies chord, meter, strumming, module, and measure invariants', () => {
    for (const song of JUSTIN_RE_SONGS) {
      expect(song.artist?.trim().length ?? 0).toBeGreaterThan(0);
      expect(song.genres?.length ?? 0).toBeGreaterThan(0);
      expect(song.bpm).toBeGreaterThanOrEqual(45);
      expect(song.bpm).toBeLessThanOrEqual(210);
      expect(['4/4', '3/4', '6/8']).toContain(song.timeSignature);

      const pattern = STRUMMING_PATTERN_MAP[song.strummingPatternId];
      expect(pattern, `Song ${song.id} pattern ${song.strummingPatternId}`).toBeDefined();
      expect(pattern.timeSignature).toBe(song.timeSignature);

      expect(song.moduleId).toBeDefined();
      const mod = MODULE_MAP[song.moduleId!];
      expect(mod, `Song ${song.id} moduleId ${song.moduleId}`).toBeDefined();
      expect(mod.grade).toBe(song.grade);

      const usedChords = new Set<string>();
      expect(song.sections.length).toBeGreaterThan(0);
      for (const section of song.sections) {
        expect(section.measures.length).toBeGreaterThan(0);
        for (const m of section.measures) {
          expect(CHORD_MAP[m.chordId], `Song ${song.id} chord ${m.chordId}`).toBeDefined();
          usedChords.add(m.chordId);
          if (m.secondChordId) {
            expect(CHORD_MAP[m.secondChordId], `Song ${song.id} 2nd chord ${m.secondChordId}`).toBeDefined();
            usedChords.add(m.secondChordId);
          }
        }
      }

      expect(song.requiredChordIds.length).toBeGreaterThan(0);
      for (const req of song.requiredChordIds) {
        expect(CHORD_MAP[req], `Song ${song.id} req chord ${req}`).toBeDefined();
        expect(usedChords.has(req), `Song ${song.id} req chord ${req} used in measures`).toBe(true);
      }

      const measures = flattenSongMeasures(song);
      expect(measures.length).toBeGreaterThanOrEqual(8);
      expect(measures.length).toBeLessThanOrEqual(500);
      const resolvedLyrics = resolveSongLyrics(song, undefined);
      expect(resolvedLyrics.lines).toHaveLength(measures.length);

      expect(song.defaultCapo).toBeGreaterThanOrEqual(0);
      expect(song.defaultCapo).toBeLessThanOrEqual(7);
      const keyChord = CHORD_MAP[song.key];
      const keyPc = keyChord ? keyChord.rootPitchClass : -1;
      const isMinorKey = song.key.endsWith('m') && !song.key.endsWith('maj');
      const relPc = keyPc >= 0 ? (isMinorKey ? (keyPc + 3) % 12 : (keyPc + 9) % 12) : -1;
      const shapeRoots = new Set(song.requiredChordIds.map((cid) => CHORD_MAP[cid].rootPitchClass));
      expect(
        shapeRoots.has(keyPc) || shapeRoots.has(relPc),
        `Song ${song.id} (${song.titleVi}) key=${song.key} matches chord shapes [${song.requiredChordIds.join(',')}]`,
      ).toBe(true);
    }

    expect(getJustinReSongById('jg-re-3213')).toMatchObject({ key: 'A', defaultCapo: 2 });
    expect(getJustinReSongById('jg-re-138')).toMatchObject({ key: 'G', defaultCapo: 1 });
    expect(getJustinReSongById('jg-re-1889')).toMatchObject({ key: 'Am', defaultCapo: 2 });
  });
});
