import { describe, expect, it } from 'vitest';
import { CHORDS, CHORD_MAP, CORE_CHORDS } from './chords';
import {
  DEFAULT_ROUTINES,
  GRADES,
  LESSONS,
  MODULES,
  LESSON_MAP,
  MODULE_MAP,
  getModuleBadgeLabel,
  getModuleShortLabel,
} from './curriculum';
import { RIFFS, RIFF_MAP } from './riffs';
import { SONG_LYRICS } from './songLyrics';
import { SONG_YOUTUBE_TRACKS } from './songYouTubeTracks';
import { SONGS, SONG_MAP, getSongsByModuleId } from './songs';
import { STRUMMING_PATTERN_MAP } from './strummingPatterns';
import { flattenSongMeasures, getRecommendedModuleForKnownChords } from '../domain/analytics';
import { SCALES } from '../domain/musicTheory';
import { isValidYouTubeVideoId } from '../domain/youtubeTrack';

describe('content integrity across chords, curriculum, routines, songs, and riffs', () => {
  it('has valid core catalog counts and flexible curriculum sizing', () => {
    expect(CORE_CHORDS).toHaveLength(38);
    expect(CHORDS.length).toBeGreaterThanOrEqual(125);
    expect(GRADES).toHaveLength(3);
    expect(MODULES).toHaveLength(15);
    expect(LESSONS.length).toBeGreaterThan(0);
    expect(DEFAULT_ROUTINES).toHaveLength(15);
    expect(SONGS).toHaveLength(44);
    expect(RIFFS).toHaveLength(8);
    expect(RIFF_MAP['riff-seven-nation-army']).toBeDefined();
  });

  it('enforces structural integrity across all modules and lessons without arbitrary minimum lesson quotas', () => {
    const grade1Modules = MODULES.filter((m) => m.grade === 1);
    expect(grade1Modules.map((m) => m.order)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    for (const mod of grade1Modules) {
      const songs = getSongsByModuleId(mod.id);
      expect(songs.length, `Module ${mod.id} Play-Along songs >= 2`).toBeGreaterThanOrEqual(2);
    }

    const orderedModuleLessonIds: string[] = [];
    for (const grade of GRADES) {
      for (const modId of grade.moduleIds) {
        const mod = MODULE_MAP[modId];
        expect(mod, `Grade ${grade.id} module ${modId}`).toBeDefined();
        expect(mod.grade, `Module ${mod.id} grade matches Grade ${grade.id}`).toBe(grade.id);
        expect(mod.lessonIds.length, `Module ${mod.id} has >= 1 lesson`).toBeGreaterThanOrEqual(1);
        expect(new Set(mod.lessonIds).size, `Module ${mod.id} unique lessonIds`).toBe(mod.lessonIds.length);
        for (const lid of mod.lessonIds) {
          const lesson = LESSON_MAP[lid];
          expect(lesson, `Module ${mod.id} lesson ${lid} exists`).toBeDefined();
          expect(lesson.moduleId, `Lesson ${lid} belongs to ${mod.id}`).toBe(mod.id);
          expect(lesson.grade, `Lesson ${lid} belongs to grade ${grade.id}`).toBe(grade.id);
          orderedModuleLessonIds.push(lid);
        }
      }
    }

    expect(LESSONS.map((l) => l.id)).toEqual(orderedModuleLessonIds);
    expect(LESSONS.map((l) => l.order)).toEqual(LESSONS.map((_, idx) => idx + 1));

    const g1IntroducedChords = new Set(
      LESSONS.filter((l) => l.grade === 1).flatMap((l) => l.newChordIds),
    );
    for (const coreChord of ['A', 'D', 'E', 'Em', 'Am', 'Dm', 'C', 'G']) {
      expect(g1IntroducedChords.has(coreChord), `Grade 1 introduces ${coreChord}`).toBe(true);
    }
  });

  it('verifies every lesson references valid module, chords, strumming pattern, and scale', () => {
    const scaleIds = new Set(SCALES.map((s) => s.id));
    for (const lesson of LESSONS) {
      expect(MODULE_MAP[lesson.moduleId], `Lesson ${lesson.id} module`).toBeDefined();
      for (const cid of [...lesson.newChordIds, ...lesson.focusChordIds, ...(lesson.micCheckChordIds ?? [])]) {
        expect(CHORD_MAP[cid], `Lesson ${lesson.id} chord ${cid}`).toBeDefined();
      }
      if (lesson.strummingPatternId) {
        expect(STRUMMING_PATTERN_MAP[lesson.strummingPatternId], `Lesson ${lesson.id} pattern`).toBeDefined();
      }
      if (lesson.scaleId) {
        expect(scaleIds.has(lesson.scaleId), `Lesson ${lesson.id} scale`).toBe(true);
      }
      if (lesson.riffId) {
        expect(RIFF_MAP[lesson.riffId], `Lesson ${lesson.id} riff ${lesson.riffId}`).toBeDefined();
      }
    }
  });

  it('verifies every module links to valid lessons, chords, OMC pairs, and routine', () => {
    const routineMap = Object.fromEntries(DEFAULT_ROUTINES.map((r) => [r.id, r]));
    for (const mod of MODULES) {
      expect(routineMap[mod.defaultRoutineId], `Module ${mod.id} routine`).toBeDefined();
      for (const lid of mod.lessonIds) {
        expect(LESSON_MAP[lid], `Module ${mod.id} lesson ${lid}`).toBeDefined();
      }
      for (const cid of mod.chordIds) {
        expect(CHORD_MAP[cid], `Module ${mod.id} chord ${cid}`).toBeDefined();
      }
      for (const [a, b] of mod.recommendedOmcPairs) {
        expect(CHORD_MAP[a]).toBeDefined();
        expect(CHORD_MAP[b]).toBeDefined();
      }
    }
  });

  it('verifies every song references valid strumming pattern, moduleId, and chords in all measures', () => {
    for (const song of SONGS) {
      expect(STRUMMING_PATTERN_MAP[song.strummingPatternId], `Song ${song.id} pattern`).toBeDefined();
      if (song.moduleId) {
        expect(MODULE_MAP[song.moduleId], `Song ${song.id} moduleId ${song.moduleId}`).toBeDefined();
      }
      const usedChords = new Set<string>();
      for (const section of song.sections) {
        expect(section.measures.length).toBeGreaterThan(0);
        for (const m of section.measures) {
          expect(CHORD_MAP[m.chordId], `Song ${song.id} measure chord ${m.chordId}`).toBeDefined();
          usedChords.add(m.chordId);
          if (m.secondChordId) {
            expect(CHORD_MAP[m.secondChordId], `Song ${song.id} 2nd chord ${m.secondChordId}`).toBeDefined();
            usedChords.add(m.secondChordId);
          }
          if (m.strummingPatternId) {
            expect(STRUMMING_PATTERN_MAP[m.strummingPatternId]).toBeDefined();
          }
        }
      }
      for (const req of song.requiredChordIds) {
        expect(CHORD_MAP[req], `Song ${song.id} req chord ${req}`).toBeDefined();
        expect(usedChords.has(req), `Song ${song.id} required chord ${req} actually appears in measures`).toBe(true);
      }
    }
  });

  it('verifies every Easy Riff has valid moduleId, bounds, and 6-string TAB note coordinates', () => {
    const ids = new Set<string>();
    for (const riff of RIFFS) {
      expect(ids.has(riff.id), `Unique riff id ${riff.id}`).toBe(false);
      ids.add(riff.id);
      expect(MODULE_MAP[riff.moduleId], `Riff ${riff.id} moduleId`).toBeDefined();
      expect(riff.bpm).toBeGreaterThanOrEqual(60);
      expect(riff.bpm).toBeLessThanOrEqual(200);
      expect(riff.totalBars).toBeGreaterThanOrEqual(1);
      const totalSteps = riff.beatsPerBar * riff.subdivision * riff.totalBars;
      expect(riff.notes.length).toBeGreaterThanOrEqual(4);
      for (const note of riff.notes) {
        expect(note.stringIndex, `Riff ${riff.id} stringIndex`).toBeGreaterThanOrEqual(0);
        expect(note.stringIndex, `Riff ${riff.id} stringIndex`).toBeLessThanOrEqual(5);
        expect(note.fret, `Riff ${riff.id} fret`).toBeGreaterThanOrEqual(0);
        expect(note.fret, `Riff ${riff.id} fret`).toBeLessThanOrEqual(20);
        expect(note.stepIndex, `Riff ${riff.id} stepIndex`).toBeGreaterThanOrEqual(0);
        expect(note.stepIndex, `Riff ${riff.id} stepIndex`).toBeLessThan(totalSteps);
        expect(note.durationSteps).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it('verifies every default routine item references valid songs, riffs, chords, and patterns', () => {
    for (const routine of DEFAULT_ROUTINES) {
      for (const item of routine.items) {
        if (item.config.songId) {
          expect(SONG_MAP[item.config.songId], `Routine ${routine.id} song ${item.config.songId}`).toBeDefined();
        }
        if (item.config.riffId) {
          expect(RIFF_MAP[item.config.riffId], `Routine ${routine.id} riff ${item.config.riffId}`).toBeDefined();
        }
        for (const cid of item.config.chordIds ?? []) {
          expect(CHORD_MAP[cid], `Routine ${routine.id} chord ${cid}`).toBeDefined();
        }
        if (item.config.strummingPatternId) {
          expect(STRUMMING_PATTERN_MAP[item.config.strummingPatternId]).toBeDefined();
        }
      }
    }
  });

  it('guarantees every song has built-in synced lyrics aligned 1-to-1 with its flattened measures', () => {
    for (const song of SONGS) {
      const entry = SONG_LYRICS[song.id];
      expect(entry, `Song ${song.id} has built-in lyrics`).toBeDefined();
      const measures = flattenSongMeasures(song);
      expect(entry.lines.length, `Song ${song.id} lyric count matches ${measures.length} bars`).toBe(measures.length);
      const nonEmptyVocalCount = entry.lines.filter((line) => {
        const t = line.trim();
        return t.length > 0 && !t.startsWith('(') && !t.startsWith('♪');
      }).length;
      expect(nonEmptyVocalCount, `Song ${song.id} has singable lyric lines`).toBeGreaterThanOrEqual(4);
      for (const line of entry.lines) {
        expect(line.length, `Song ${song.id} lyric line stays music-stand legible`).toBeLessThanOrEqual(140);
      }
    }
  });

  it('verifies all curated YouTube vocal tracks map to valid songs with valid 11-char IDs and sync BPMs', () => {
    const entries = Object.entries(SONG_YOUTUBE_TRACKS);
    expect(entries.length).toBeGreaterThanOrEqual(18);
    for (const [songId, track] of entries) {
      expect(SONG_MAP[songId], `YouTube track songId ${songId} exists`).toBeDefined();
      expect(isValidYouTubeVideoId(track.videoId), `Song ${songId} videoId valid`).toBe(true);
      if (track.fallbackVideoId) {
        expect(isValidYouTubeVideoId(track.fallbackVideoId), `Song ${songId} fallbackVideoId valid`).toBe(true);
      }
      expect(track.defaultSyncBpm, `Song ${songId} syncBpm range`).toBeGreaterThanOrEqual(40);
      expect(track.defaultSyncBpm, `Song ${songId} syncBpm range`).toBeLessThanOrEqual(240);
      expect(track.defaultOffsetSeconds, `Song ${songId} offset >= 0`).toBeGreaterThanOrEqual(0);
    }
  });

  it('verifies thinhnger last course capstone module has 10 unique Grade 1 open-chord songs and distinct UI labels', () => {
    const capstone = MODULE_MAP['g1-thinhnger-last-course'];
    expect(capstone).toBeDefined();
    expect(GRADES[0].moduleIds[GRADES[0].moduleIds.length - 1]).toBe('g1-thinhnger-last-course');
    expect(capstone.titleVi.toLowerCase()).toContain('thinhnger last course');
    expect(getModuleShortLabel(capstone)).toBe('thinhnger last course');
    expect(getModuleBadgeLabel(capstone)).toBe('thinhnger last course');

    const grade2First = MODULE_MAP['g2-m4'];
    expect(getModuleShortLabel(grade2First)).toBe('Module 8');
    expect(getModuleBadgeLabel(grade2First)).toBe('Mod 8');

    expect(getRecommendedModuleForKnownChords(MODULES, ['A', 'D'])?.id).toBe('g1-m2');

    const capstoneSongs = getSongsByModuleId('g1-thinhnger-last-course');
    expect(capstoneSongs).toHaveLength(10);

    const g1OpenChords = new Set(['A', 'D', 'E', 'Em', 'Am', 'Dm', 'C', 'G']);
    const existingG1Titles = new Set(
      SONGS.filter((s) => s.grade === 1 && s.moduleId !== 'g1-thinhnger-last-course').map((s) =>
        s.titleVi.toLowerCase(),
      ),
    );
    const seenIds = new Set<string>();

    for (const song of capstoneSongs) {
      expect(song.grade).toBe(1);
      expect(seenIds.has(song.id), `Unique song id ${song.id}`).toBe(false);
      seenIds.add(song.id);
      expect(existingG1Titles.has(song.titleVi.toLowerCase()), `No duplicate title ${song.titleVi}`).toBe(false);
      for (const cid of song.requiredChordIds) {
        expect(g1OpenChords.has(cid), `Song ${song.id} required chord ${cid} is Grade 1 open`).toBe(true);
      }
      for (const sec of song.sections) {
        for (const m of sec.measures) {
          expect(g1OpenChords.has(m.chordId), `Song ${song.id} measure chord ${m.chordId}`).toBe(true);
          if (m.secondChordId) {
            expect(g1OpenChords.has(m.secondChordId), `Song ${song.id} 2nd chord ${m.secondChordId}`).toBe(true);
          }
        }
      }
    }
  });
});
