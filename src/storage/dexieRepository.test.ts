import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import type { SongMicScoreRecord } from '../domain/types';
import { DexieStorageRepository } from './dexieRepository';

describe('DexieStorageRepository', () => {
  const repos: DexieStorageRepository[] = [];

  function createRepo(): DexieStorageRepository {
    const repo = new DexieStorageRepository(`StringboundTest_${Date.now()}_${Math.random()}`);
    repos.push(repo);
    return repo;
  }

  afterEach(async () => {
    for (const r of repos.splice(0)) {
      await r.closeAndDelete();
    }
  });

  it('seeds default profile and 15 module routines on init', async () => {
    const repo = createRepo();
    await repo.init();

    const profile = await repo.getProfile();
    expect(profile.id).toBe('default');
    expect(profile.dailyGoalMinutes).toBe(15);

    const routines = await repo.listRoutines();
    expect(routines).toHaveLength(15);
    expect(routines.some((r) => r.id === 'routine-g1-thinhnger-last-course')).toBe(true);
  });

  it('auto-syncs newly added routine-g1-thinhnger-last-course into an existing DB while preserving custom routines', async () => {
    const repo = createRepo();
    await repo.init();

    await repo.deleteRoutine('routine-g1-thinhnger-last-course');
    await repo.saveRoutine({
      id: 'custom-user-routine-1',
      name: 'Lịch tập tự tạo của tôi',
      isDefault: false,
      updatedAt: 999999,
      items: [],
    });

    await repo.init();
    const routines = await repo.listRoutines();
    expect(routines.some((r) => r.id === 'routine-g1-thinhnger-last-course')).toBe(true);
    expect(routines.some((r) => r.id === 'custom-user-routine-1')).toBe(true);
  });

  it('persists OMC records, practice logs, notes, and executes atomic backup export/import', async () => {
    const repo = createRepo();
    await repo.init();

    await repo.addOmcRecord({
      id: 'omc-test-1',
      pairKey: 'A|D',
      chordA: 'A',
      chordB: 'D',
      count: 48,
      durationSeconds: 60,
      mode: 'manual',
      createdAt: 1000,
    });
    await repo.addPracticeLog({
      id: 'log-test-1',
      dateISO: '2026-12-06',
      durationSeconds: 600,
      type: 'routine',
      title: 'Lịch tập Grade 1',
      createdAt: 2000,
    });
    await repo.updatePracticeLogNote('log-test-1', 'Ngón áp út đã bớt chạm dây 1');

    const backup = await repo.exportBackup();
    expect(backup.schemaVersion).toBe(1);
    expect(backup.omcRecords).toHaveLength(1);
    expect(backup.practiceLogs[0].notes).toBe('Ngón áp út đã bớt chạm dây 1');

    await repo.resetAll();
    expect(await repo.listOmcRecords()).toHaveLength(0);
    expect(await repo.listPracticeLogs()).toHaveLength(0);

    await repo.importBackup(backup);
    expect(await repo.listOmcRecords()).toHaveLength(1);
    expect((await repo.listPracticeLogs())[0].notes).toBe('Ngón áp út đã bớt chạm dây 1');
  });

  it('persists showLyrics toggle and customSongLyrics across reloads and backup round-trips', async () => {
    const repo = createRepo();
    await repo.init();

    const initial = await repo.getProfile();
    expect(initial.showLyrics).toBe(true);

    await repo.saveProfile({
      ...initial,
      showLyrics: false,
      customSongLyrics: { 'g1-m1-dance-night-away': ['Đêm nay ta ngân câu ca'] },
    });

    const reloaded = await repo.getProfile();
    expect(reloaded.showLyrics).toBe(false);
    expect(reloaded.customSongLyrics?.['g1-m1-dance-night-away']).toEqual(['Đêm nay ta ngân câu ca']);

    const backup = await repo.exportBackup();
    await repo.resetAll();
    expect((await repo.getProfile()).showLyrics).toBe(true);

    await repo.importBackup(backup);
    const restored = await repo.getProfile();
    expect(restored.showLyrics).toBe(false);
    expect(restored.customSongLyrics?.['g1-m1-dance-night-away']).toEqual(['Đêm nay ta ngân câu ca']);
  });

  it('persists, upserts, deletes songScoreRecords and preserves v1 data across v1->v2 DB upgrade', async () => {
    const dbName = `StringboundUpgrade_${Date.now()}_${Math.random()}`;
    const legacyDb = new Dexie(dbName);
    legacyDb.version(1).stores({
      profile: 'id',
      routines: 'id, moduleId, updatedAt',
      omcRecords: 'id, pairKey, durationSeconds, createdAt',
      practiceLogs: 'id, dateISO, type, createdAt',
    });
    await legacyDb.open();
    await legacyDb.table('omcRecords').put({
      id: 'omc-legacy-1',
      pairKey: 'A|D',
      chordA: 'A',
      chordB: 'D',
      count: 42,
      durationSeconds: 60,
      mode: 'manual',
      createdAt: 500,
    });
    legacyDb.close();

    const repo = new DexieStorageRepository(dbName);
    repos.push(repo);
    await repo.init();

    expect(await repo.listOmcRecords()).toHaveLength(1);

    const score1: SongMicScoreRecord = {
      id: 'score-1',
      songId: 'g1-m1-dance-night-away',
      dateISO: '2026-12-06',
      createdAt: 1000,
      tempoPercent: 100,
      effectiveBpm: 76,
      capo: 0,
      isLoopRun: false,
      score: 1200,
      accuracyPct: 78,
      bestStreak: 6,
      perfectCount: 10,
      goodCount: 4,
      wrongCount: 2,
      missCount: 2,
      totalFinalized: 18,
      chordStats: [
        { chordId: 'D', perfect: 6, good: 2, wrong: 0, miss: 1 },
        { chordId: 'A', perfect: 4, good: 2, wrong: 2, miss: 1 },
      ],
      transitionStats: [
        { fromChordId: 'D', toChordId: 'A', perfect: 2, good: 2, wrong: 2, miss: 1 },
      ],
    };
    const score2: SongMicScoreRecord = {
      ...score1,
      id: 'score-2',
      createdAt: 2000,
      accuracyPct: 92,
      isLoopRun: true,
      loopRange: { startBar: 4, endBar: 7 },
    };

    await repo.saveSongScoreRecord(score1);
    await repo.saveSongScoreRecord(score2);
    // Upsert score1 with improved accuracy (pause->resume scenario)
    await repo.saveSongScoreRecord({ ...score1, accuracyPct: 84, perfectCount: 11 });

    const listed = await repo.listSongScoreRecords();
    expect(listed).toHaveLength(2);
    expect(listed[0].id).toBe('score-2');
    expect(listed[1].accuracyPct).toBe(84);

    const backup = await repo.exportBackup();
    expect(backup.songScoreRecords).toHaveLength(2);

    await repo.resetAll();
    expect(await repo.listSongScoreRecords()).toHaveLength(0);

    await repo.importBackup(backup);
    const afterImport = await repo.listSongScoreRecords();
    expect(afterImport).toHaveLength(2);
    expect(afterImport[0].loopRange).toEqual({ startBar: 4, endBar: 7 });

    await repo.deleteSongScoreRecord('score-2');
    expect(await repo.listSongScoreRecords()).toHaveLength(1);
  });

  it('persists customYouTubeTracks across reloads and backup round-trips', async () => {
    const repo = createRepo();
    await repo.init();

    const initial = await repo.getProfile();
    expect(initial.customYouTubeTracks).toEqual({});

    await repo.saveProfile({
      ...initial,
      customYouTubeTracks: {
        'g1-fifties-ballad': {
          videoId: 'TJx9E-rUqhg',
          offsetSeconds: 3.1,
          syncBpm: 118,
          wrapProgression: true,
        },
      },
    });

    const reloaded = await repo.getProfile();
    expect(reloaded.customYouTubeTracks?.['g1-fifties-ballad']?.videoId).toBe('TJx9E-rUqhg');
    expect(reloaded.customYouTubeTracks?.['g1-fifties-ballad']?.offsetSeconds).toBe(3.1);

    const backup = await repo.exportBackup();
    await repo.resetAll();
    expect((await repo.getProfile()).customYouTubeTracks).toEqual({});

    await repo.importBackup(backup);
    const restored = await repo.getProfile();
    expect(restored.customYouTubeTracks?.['g1-fifties-ballad']?.videoId).toBe('TJx9E-rUqhg');
  });

  it('upgrades v2 DB to v3 preserving existing records, accumulates daily song time atomically, and round-trips songPlayEvents in backup', async () => {
    const dbName = `StringboundUpgradeV3_${Date.now()}_${Math.random()}`;
    const v2Db = new Dexie(dbName);
    v2Db.version(1).stores({
      profile: 'id',
      routines: 'id, moduleId, updatedAt',
      omcRecords: 'id, pairKey, durationSeconds, createdAt',
      practiceLogs: 'id, dateISO, type, createdAt',
    });
    v2Db.version(2).stores({
      profile: 'id',
      routines: 'id, moduleId, updatedAt',
      omcRecords: 'id, pairKey, durationSeconds, createdAt',
      practiceLogs: 'id, dateISO, type, createdAt',
      songScoreRecords: 'id, songId, dateISO, createdAt',
    });
    await v2Db.open();
    await v2Db.table('practiceLogs').put({
      id: 'log-legacy-song',
      dateISO: '2026-12-05',
      durationSeconds: 120,
      type: 'song',
      title: 'Play-Along: Bài cũ',
      referenceId: 'g1-island-sunshine',
      createdAt: 500,
    });
    v2Db.close();

    const repo = new DexieStorageRepository(dbName);
    repos.push(repo);
    await repo.init();

    const initialLogs = await repo.listPracticeLogs();
    expect(initialLogs.some((l) => l.id === 'log-legacy-song')).toBe(true);

    const first = await repo.accumulateSongPracticeTime({
      dateISO: '2026-12-06',
      itemId: 'g1-island-sunshine',
      itemKind: 'song',
      title: 'Play-Along: Nắng sớm đảo xanh',
      deltaSeconds: 15,
      includedInRoutine: false,
      nowMs: 1000,
    });
    expect(first.id).toBe('daily-song:2026-12-06:g1-island-sunshine');
    expect(first.durationSeconds).toBe(15);

    const second = await repo.accumulateSongPracticeTime({
      dateISO: '2026-12-06',
      itemId: 'g1-island-sunshine',
      itemKind: 'song',
      title: 'Play-Along: Nắng sớm đảo xanh',
      deltaSeconds: 20,
      includedInRoutine: false,
      nowMs: 2000,
    });
    expect(second.id).toBe('daily-song:2026-12-06:g1-island-sunshine');
    expect(second.durationSeconds).toBe(35);
    expect(second.updatedAt).toBe(2000);

    const routineSong = await repo.accumulateSongPracticeTime({
      dateISO: '2026-12-06',
      itemId: 'g1-island-sunshine',
      itemKind: 'song',
      title: 'Play-Along: Nắng sớm đảo xanh',
      deltaSeconds: 40,
      includedInRoutine: true,
      nowMs: 3000,
    });
    expect(routineSong.id).toBe('daily-song-routine:2026-12-06:g1-island-sunshine');
    expect(routineSong.includedInRoutine).toBe(true);
    expect(routineSong.durationSeconds).toBe(40);

    await repo.addSongPlayEvent({
      id: 'play-1',
      itemId: 'g1-island-sunshine',
      itemKind: 'song',
      dateISO: '2026-12-06',
      createdAt: 1000,
    });
    await repo.addSongPlayEvent({
      id: 'play-2',
      itemId: 'riff-seven-nation-army',
      itemKind: 'riff',
      dateISO: '2026-12-06',
      createdAt: 2000,
    });

    const events = await repo.listSongPlayEvents();
    expect(events).toHaveLength(2);
    expect(events[0].id).toBe('play-2');

    const backup = await repo.exportBackup();
    expect(backup.songPlayEvents).toHaveLength(2);

    await repo.resetAll();
    expect(await repo.listSongPlayEvents()).toHaveLength(0);

    await repo.importBackup(backup);
    expect(await repo.listSongPlayEvents()).toHaveLength(2);

    await repo.deleteSongPlayEvent('play-2');
    const remaining = await repo.listSongPlayEvents();
    expect(remaining).toHaveLength(1);
    expect(remaining[0].id).toBe('play-1');
  });

  it('rejects non-finite or non-positive deltaSeconds in accumulateSongPracticeTime without poisoning existing logs', async () => {
    const repo = createRepo();
    await repo.init();

    await repo.accumulateSongPracticeTime({
      dateISO: '2026-12-06',
      itemId: 'g1-island-sunshine',
      itemKind: 'song',
      title: 'Play-Along: Nắng sớm đảo xanh',
      deltaSeconds: 30,
      includedInRoutine: false,
      nowMs: 1000,
    });

    await expect(
      repo.accumulateSongPracticeTime({
        dateISO: '2026-12-06',
        itemId: 'g1-island-sunshine',
        itemKind: 'song',
        title: 'Play-Along: Nắng sớm đảo xanh',
        deltaSeconds: Number.NaN,
        includedInRoutine: false,
        nowMs: 2000,
      }),
    ).rejects.toThrow();

    await expect(
      repo.accumulateSongPracticeTime({
        dateISO: '2026-12-06',
        itemId: 'g1-island-sunshine',
        itemKind: 'song',
        title: 'Play-Along: Nắng sớm đảo xanh',
        deltaSeconds: 0,
        includedInRoutine: false,
        nowMs: 2500,
      }),
    ).rejects.toThrow();

    const logs = await repo.listPracticeLogs();
    const daily = logs.find((l) => l.id === 'daily-song:2026-12-06:g1-island-sunshine');
    expect(daily?.durationSeconds).toBe(30);
  });

  it('keeps exportBackup pure read-only, deep-merges partial audioMixer on getProfile, and tolerates concurrent init()', async () => {
    const dbName = `StringboundPureExport_${Date.now()}_${Math.random()}`;
    const repo = new DexieStorageRepository(dbName);
    repos.push(repo);
    await Promise.all([repo.init(), repo.init()]);

    await repo.resetAll();
    const internalDb = (repo as unknown as { db: Dexie }).db;
    await internalDb.table('profile').clear();
    await internalDb.table('routines').clear();

    const backup = await repo.exportBackup();
    expect(backup.profile.id).toBe('default');
    expect(backup.routines).toHaveLength(15);

    // exportBackup() on empty tables must NOT mutate IndexedDB
    expect(await internalDb.table('profile').count()).toBe(0);
    expect(await internalDb.table('routines').count()).toBe(0);

    // Partial audioMixer in DB must deep-merge missing channels cleanly
    await internalDb.table('profile').put({
      id: 'default',
      audioMixer: { guitar: 0.42 },
    });

    const merged = await repo.getProfile();
    expect(merged.audioMixer.guitar).toBe(0.42);
    expect(merged.audioMixer.drums).toBe(0.7);
    expect(merged.audioMixer.click).toBe(0.3);
  });
});
