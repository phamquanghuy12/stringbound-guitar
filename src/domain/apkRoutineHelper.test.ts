import { describe, expect, it } from 'vitest';
import {
  APK_MODULES,
  APK_ROUTINES,
  getApkModule,
  getApkRoutine,
  getApkStep,
} from '../data/apkLearningPath';
import {
  buildPracticeRoutineFromApk,
  extractModuleSectionsWithoutVideos,
  getApkModuleGrade,
  normalizeChordForTrainer,
  parseApkPracticeBlock,
  parseApkRichText,
  resolveApkSongTarget,
} from './apkRoutineHelper';

describe('apkRoutineHelper', () => {
  it('assigns Grades 1..3 cleanly across all 23 APK modules and strips video blocks', () => {
    expect(APK_MODULES).toHaveLength(23);
    expect(getApkModuleGrade(0)).toBe(1);
    expect(getApkModuleGrade(7)).toBe(1);
    expect(getApkModuleGrade(8)).toBe(2);
    expect(getApkModuleGrade(14)).toBe(2);
    expect(getApkModuleGrade(15)).toBe(3);
    expect(getApkModuleGrade(22)).toBe(3);

    const mod1 = getApkModule(1)!;
    const sections = extractModuleSectionsWithoutVideos(mod1);
    expect(sections.length).toBeGreaterThan(0);
    // "Essentials" only contained videos so it must be omitted
    expect(sections.some((s) => s.header === 'Essentials')).toBe(false);
    // No video block survives anywhere
    for (const s of sections) {
      expect(s.blocks.some((b) => b.type === 'video')).toBe(false);
    }
    // Practice, song, riff, routine, and you_can_play remain intact
    const flatTypes = new Set(sections.flatMap((s) => s.blocks.map((b) => b.type)));
    expect(flatTypes.has('practice')).toBe(true);
    expect(flatTypes.has('song')).toBe(true);
    expect(flatTypes.has('riff')).toBe(true);
    expect(flatTypes.has('routine')).toBe(true);
  });

  it('parses rich text bullets and font-weight tags cleanly', () => {
    const lines = parseApkRichText(
      'Learn A & D!\n<indent=3%>•  Learn to play the <font-weight=700>A & D chords</font-weight></indent>',
    );
    expect(lines).toHaveLength(2);
    expect(lines[0].isBullet).toBe(false);
    expect(lines[1].isBullet).toBe(true);
    expect(lines[1].spans.map((sp) => sp.text).join('')).toBe('Learn to play the A & D chords');
    expect(lines[1].spans.some((sp) => sp.bold && sp.text === 'A & D chords')).toBe(true);
  });

  it('normalizes chord symbols and decodes APK practice activity codes into trainers', () => {
    expect(normalizeChordForTrainer('d')).toBe('D');
    expect(normalizeChordForTrainer('am')).toBe('Am');
    expect(normalizeChordForTrainer('fmaj7')).toBe('Fmaj7');

    const omc = parseApkPracticeBlock({
      type: 'practice',
      title: 'A to D',
      subtitle: 'One Minute Changes - 1:00',
      activity: 'ccx.omc.a,d',
    });
    expect(omc.kind).toBe('omc');
    expect(omc.durationSeconds).toBe(60);
    expect(omc.config.chordIds).toEqual(['A', 'D']);
    expect(omc.actionPath).toBe('/practice?tab=omc&a=A&b=D');

    const cpr = parseApkPracticeBlock({
      type: 'practice',
      title: 'D chord',
      subtitle: 'Chord Perfect',
      activity: 'chx.cpr.d,3',
    });
    expect(cpr.kind).toBe('chord-perfect');
    expect(cpr.config.chordIds).toEqual(['D']);
    expect(cpr.actionPath).toBe('/practice?tab=chord-perfect&chord=D');

    const strum = parseApkPracticeBlock({
      type: 'practice',
      title: 'Old Faithful',
      subtitle: 'Strumming',
      activity: 'stx.strum-8-1',
    });
    expect(strum.kind).toBe('strumming');
    expect(strum.config.strummingPatternId).toBe('strum-8-1');
    expect(strum.actionPath).toBe('/tools?tab=strumming');
  });

  it('builds runnable PracticeRoutine objects from all 14 APK_ROUTINES', () => {
    const keys = Object.keys(APK_ROUTINES);
    expect(keys).toHaveLength(14);

    const r1 = getApkRoutine('step01150')!;
    const r1Built = buildPracticeRoutineFromApk(r1, getApkStep('step01150'));
    expect(r1Built.id).toBe('apk-routine-step01150');
    expect(r1Built.items.length).toBeGreaterThanOrEqual(4);
    expect(r1Built.items[0].kind).toBe('chord-perfect');
    expect(r1Built.items[0].config.chordIds).toEqual(['D']);

    for (const k of keys) {
      const r = APK_ROUTINES[k];
      const built = buildPracticeRoutineFromApk(r, getApkStep(k));
      expect(built.items.length).toBeGreaterThanOrEqual(4);
    }
  });

  it('resolves playable web song titles from justinReSongIndex when available', () => {
    const wonderfulTonight = resolveApkSongTarget('107');
    expect(wonderfulTonight.meta?.titleVi).toBe('Wonderful Tonight');
    expect(wonderfulTonight.url).toBe('/song/jg-re-107');

    const unknown = resolveApkSongTarget('99999999');
    expect(unknown.meta).toBeNull();
    expect(unknown.url).toBeNull();
  });
});
