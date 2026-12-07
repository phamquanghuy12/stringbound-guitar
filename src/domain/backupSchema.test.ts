import { describe, expect, it } from 'vitest';
import { parseBackupJson } from './backupSchema';
import type { StringboundBackupV1 } from './types';

const VALID_BACKUP: StringboundBackupV1 = {
  schemaVersion: 1,
  exportedAt: '2026-12-06T05:00:00.000Z',
  profile: {
    id: 'default',
    onboardingCompleted: true,
    knownChordIds: ['A', 'D'],
    completedLessonIds: ['l-1-1'],
    completedModuleIds: [],
    songMastery: { 'g1-two-chord-groove': 2 },
    dailyGoalMinutes: 15,
    theme: 'light',
    leftHanded: false,
    audioMixer: { guitar: 0.85, drums: 0.7, click: 0.4 },
    micBetaEnabled: false,
    activeRoutineId: 'routine-g1-m1',
    showLyrics: true,
  },
  routines: [],
  omcRecords: [
    {
      id: 'omc-1',
      pairKey: 'A|D',
      chordA: 'A',
      chordB: 'D',
      count: 44,
      durationSeconds: 60,
      mode: 'manual',
      createdAt: 1700000000000,
    },
  ],
  practiceLogs: [
    {
      id: 'log-1',
      dateISO: '2026-12-06',
      durationSeconds: 600,
      type: 'routine',
      title: 'Lịch tập Grade 1',
      createdAt: 1700000000000,
    },
  ],
};

describe('backupSchema', () => {
  it('accepts a valid v1 backup payload', () => {
    const res = parseBackupJson(JSON.stringify(VALID_BACKUP));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.profile.knownChordIds).toEqual(['A', 'D']);
      expect(res.data.omcRecords).toHaveLength(1);
    }
  });

  it('rejects invalid JSON with clear Vietnamese error', () => {
    const res = parseBackupJson('{not valid json');
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errorVi).toContain('JSON');
    }
  });

  it('rejects unsupported schemaVersion', () => {
    const res = parseBackupJson(JSON.stringify({ ...VALID_BACKUP, schemaVersion: 2 }));
    expect(res.ok).toBe(false);
  });

  it('rejects malformed profile mixer ranges', () => {
    const broken = structuredClone(VALID_BACKUP);
    broken.profile.audioMixer.guitar = 2.5;
    const res = parseBackupJson(JSON.stringify(broken));
    expect(res.ok).toBe(false);
  });

  it('accepts routines containing kind: riff with valid riffId', () => {
    const withRiff = structuredClone(VALID_BACKUP);
    withRiff.routines = [
      {
        id: 'routine-custom-1',
        name: 'Lịch tập Riff',
        isDefault: false,
        updatedAt: 1700000000000,
        items: [
          {
            id: 'item-1',
            title: 'Seven Nation Army',
            kind: 'riff',
            durationSeconds: 180,
            config: { riffId: 'riff-seven-nation-army' },
          },
        ],
      },
    ];
    const res = parseBackupJson(JSON.stringify(withRiff));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.routines[0].items[0].kind).toBe('riff');
      expect(res.data.routines[0].items[0].config.riffId).toBe('riff-seven-nation-army');
    }
  });

  it('rejects malformed routine item config fields (non-string chordIds or out-of-range bpm)', () => {
    const badConfig = structuredClone(VALID_BACKUP);
    badConfig.routines = [
      {
        id: 'r-bad',
        name: 'Bad',
        isDefault: false,
        updatedAt: 1700000000000,
        items: [
          {
            id: 'it-1',
            title: 'Bad BPM',
            kind: 'strumming',
            durationSeconds: 120,
            config: { bpm: 999 },
          },
        ],
      },
    ];
    expect(parseBackupJson(JSON.stringify(badConfig)).ok).toBe(false);

    const badChordsRaw = JSON.stringify(VALID_BACKUP).replace(
      '"routines":[]',
      '"routines":[{"id":"r2","name":"Bad","isDefault":false,"updatedAt":1,"items":[{"id":"i1","title":"X","kind":"omc","durationSeconds":60,"config":{"chordIds":[123]}}]}]',
    );
    expect(parseBackupJson(badChordsRaw).ok).toBe(false);
  });

  it('strips prototype-polluting keys from songMastery', () => {
    const rawWithProto = JSON.stringify(VALID_BACKUP).replace(
      '"songMastery":{"g1-two-chord-groove":2}',
      '"songMastery":{"__proto__":3,"constructor":2,"g1-two-chord-groove":2}',
    );
    const res = parseBackupJson(rawWithProto);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(Object.prototype.hasOwnProperty.call(res.data.profile.songMastery, '__proto__')).toBe(false);
      expect(Object.prototype.hasOwnProperty.call(res.data.profile.songMastery, 'constructor')).toBe(false);
      expect(res.data.profile.songMastery['g1-two-chord-groove']).toBe(2);
    }
  });

  it('defaults showLyrics to true for older v1 backups and validates/sanitizes customSongLyrics', () => {
    const legacyPayload = structuredClone(VALID_BACKUP) as unknown as Record<string, unknown>;
    delete (legacyPayload.profile as Record<string, unknown>).showLyrics;
    const legacyRes = parseBackupJson(JSON.stringify(legacyPayload));
    expect(legacyRes.ok).toBe(true);
    if (legacyRes.ok) {
      expect(legacyRes.data.profile.showLyrics).toBe(true);
      expect(legacyRes.data.profile.customSongLyrics).toEqual({});
    }

    const withLyrics = structuredClone(VALID_BACKUP);
    withLyrics.profile.showLyrics = false;
    withLyrics.profile.customSongLyrics = {
      'g1-two-chord-groove': ['Câu hát tự nhập 1', 'Câu hát tự nhập 2'],
    };
    const rawWithProto = JSON.stringify(withLyrics).replace(
      '"g1-two-chord-groove":["Câu hát tự nhập 1","Câu hát tự nhập 2"]',
      '"__proto__":["bad"],"g1-two-chord-groove":["Câu hát tự nhập 1","Câu hát tự nhập 2"]',
    );
    const parsed = parseBackupJson(rawWithProto);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.data.profile.showLyrics).toBe(false);
      expect(Object.prototype.hasOwnProperty.call(parsed.data.profile.customSongLyrics, '__proto__')).toBe(false);
      expect(parsed.data.profile.customSongLyrics?.['g1-two-chord-groove']).toEqual([
        'Câu hát tự nhập 1',
        'Câu hát tự nhập 2',
      ]);
    }

    const badShowLyrics = JSON.stringify(legacyPayload).replace('"leftHanded":false', '"leftHanded":false,"showLyrics":"yes"');
    expect(parseBackupJson(badShowLyrics).ok).toBe(false);

    const badCustomLyrics = JSON.stringify(legacyPayload).replace(
      '"leftHanded":false',
      '"leftHanded":false,"customSongLyrics":{"song":[123]}',
    );
    expect(parseBackupJson(badCustomLyrics).ok).toBe(false);
  });

  it('defaults optional micLatencyMs and micSensitivity for legacy v1 backups and validates when provided', () => {
    const legacy = parseBackupJson(JSON.stringify(VALID_BACKUP));
    expect(legacy.ok).toBe(true);
    if (legacy.ok) {
      expect(legacy.data.profile.micLatencyMs).toBe(40);
      expect(legacy.data.profile.micSensitivity).toBe('medium');
    }

    const withCalibration = structuredClone(VALID_BACKUP);
    withCalibration.profile.micLatencyMs = 80;
    withCalibration.profile.micSensitivity = 'high';
    const validRes = parseBackupJson(JSON.stringify(withCalibration));
    expect(validRes.ok).toBe(true);
    if (validRes.ok) {
      expect(validRes.data.profile.micLatencyMs).toBe(80);
      expect(validRes.data.profile.micSensitivity).toBe('high');
    }

    const invalidLatency = structuredClone(VALID_BACKUP);
    invalidLatency.profile.micLatencyMs = 999;
    expect(parseBackupJson(JSON.stringify(invalidLatency)).ok).toBe(false);

    const invalidSens = JSON.stringify(VALID_BACKUP).replace(
      '"leftHanded":false',
      '"leftHanded":false,"micSensitivity":"ultra"',
    );
    expect(parseBackupJson(invalidSens).ok).toBe(false);
  });

  it('defaults songScoreRecords to [] for legacy v1 backups and validates/rejects malformed score records', () => {
    const legacy = parseBackupJson(JSON.stringify(VALID_BACKUP));
    expect(legacy.ok).toBe(true);
    if (legacy.ok) {
      expect(legacy.data.songScoreRecords).toEqual([]);
    }

    const withScores = structuredClone(VALID_BACKUP);
    withScores.songScoreRecords = [
      {
        id: 'score-1',
        songId: 'g1-island-sunshine',
        dateISO: '2026-12-06',
        createdAt: 1700000000000,
        tempoPercent: 85,
        effectiveBpm: 88,
        capo: 2,
        isLoopRun: true,
        loopRange: { startBar: 0, endBar: 3 },
        score: 740,
        accuracyPct: 88,
        bestStreak: 5,
        perfectCount: 6,
        goodCount: 2,
        wrongCount: 1,
        missCount: 0,
        totalFinalized: 9,
        chordStats: [{ chordId: 'G', perfect: 4, good: 0, wrong: 0, miss: 0 }],
        transitionStats: [{ fromChordId: 'G', toChordId: 'C', perfect: 2, good: 2, wrong: 1, miss: 0 }],
      },
    ];
    const validRes = parseBackupJson(JSON.stringify(withScores));
    expect(validRes.ok).toBe(true);
    if (validRes.ok) {
      expect(validRes.data.songScoreRecords).toHaveLength(1);
      expect(validRes.data.songScoreRecords?.[0].loopRange).toEqual({ startBar: 0, endBar: 3 });
    }

    const badAccuracy = structuredClone(withScores);
    badAccuracy.songScoreRecords![0].accuracyPct = 105;
    expect(parseBackupJson(JSON.stringify(badAccuracy)).ok).toBe(false);

    const badTempo = structuredClone(withScores);
    badTempo.songScoreRecords![0].tempoPercent = 20;
    expect(parseBackupJson(JSON.stringify(badTempo)).ok).toBe(false);

    const badNegStat = structuredClone(withScores);
    badNegStat.songScoreRecords![0].chordStats[0].miss = -1;
    expect(parseBackupJson(JSON.stringify(badNegStat)).ok).toBe(false);
  });

  it('defaults customYouTubeTracks to {} for legacy backups and validates/sanitizes entries', () => {
    const legacy = parseBackupJson(JSON.stringify(VALID_BACKUP));
    expect(legacy.ok).toBe(true);
    if (legacy.ok) {
      expect(legacy.data.profile.customYouTubeTracks).toEqual({});
    }

    const withYt = structuredClone(VALID_BACKUP);
    withYt.profile.customYouTubeTracks = {
      'g1-fifties-ballad': {
        videoId: 'TJx9E-rUqhg',
        offsetSeconds: 2.4,
        syncBpm: 118,
        wrapProgression: true,
      },
    };
    const rawWithProto = JSON.stringify(withYt).replace(
      '"g1-fifties-ballad":{',
      '"__proto__":{"videoId":"TJx9E-rUqhg","offsetSeconds":0,"syncBpm":100,"wrapProgression":true},"g1-fifties-ballad":{',
    );
    const parsed = parseBackupJson(rawWithProto);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(Object.prototype.hasOwnProperty.call(parsed.data.profile.customYouTubeTracks, '__proto__')).toBe(false);
      expect(parsed.data.profile.customYouTubeTracks?.['g1-fifties-ballad']).toEqual({
        videoId: 'TJx9E-rUqhg',
        offsetSeconds: 2.4,
        syncBpm: 118,
        wrapProgression: true,
      });
    }

    const badVideoId = structuredClone(withYt);
    badVideoId.profile.customYouTubeTracks!['g1-fifties-ballad'].videoId = 'invalid';
    expect(parseBackupJson(JSON.stringify(badVideoId)).ok).toBe(false);

    const badBpm = structuredClone(withYt);
    badBpm.profile.customYouTubeTracks!['g1-fifties-ballad'].syncBpm = 500;
    expect(parseBackupJson(JSON.stringify(badBpm)).ok).toBe(false);
  });

  it('defaults songPlayEvents to [] for legacy v1 backups and validates/rejects malformed play events and new PracticeLog fields', () => {
    const legacy = parseBackupJson(JSON.stringify(VALID_BACKUP));
    expect(legacy.ok).toBe(true);
    if (legacy.ok) {
      expect((legacy.data as { songPlayEvents?: unknown[] }).songPlayEvents).toEqual([]);
    }

    const withPlays = {
      ...structuredClone(VALID_BACKUP),
      practiceLogs: [
        {
          id: 'daily-song-routine:2026-12-06:g1-island-sunshine',
          dateISO: '2026-12-06',
          durationSeconds: 180,
          type: 'song' as const,
          title: 'Play-Along: Nắng sớm đảo xanh',
          referenceId: 'g1-island-sunshine',
          createdAt: 1700000000000,
          updatedAt: 1700000005000,
          includedInRoutine: true,
        },
      ],
      songPlayEvents: [
        {
          id: 'play-1',
          itemId: 'g1-island-sunshine',
          itemKind: 'song' as const,
          dateISO: '2026-12-06',
          createdAt: 1700000001000,
        },
        {
          id: 'play-2',
          itemId: 'riff-seven-nation-army',
          itemKind: 'riff' as const,
          dateISO: '2026-12-06',
          createdAt: 1700000002000,
        },
      ],
    };

    const validRes = parseBackupJson(JSON.stringify(withPlays));
    expect(validRes.ok).toBe(true);
    if (validRes.ok) {
      const log0 = validRes.data.practiceLogs[0] as { updatedAt?: number; includedInRoutine?: boolean };
      expect(log0.updatedAt).toBe(1700000005000);
      expect(log0.includedInRoutine).toBe(true);
      const events = (validRes.data as { songPlayEvents?: Array<{ id: string; itemKind: string }> }).songPlayEvents;
      expect(events).toHaveLength(2);
      expect(events?.[1].itemKind).toBe('riff');
    }

    const badKind = structuredClone(withPlays);
    (badKind.songPlayEvents[0] as { itemKind: string }).itemKind = 'lesson';
    expect(parseBackupJson(JSON.stringify(badKind)).ok).toBe(false);

    const badDate = structuredClone(withPlays);
    badDate.songPlayEvents[0].dateISO = '2026/12/06';
    expect(parseBackupJson(JSON.stringify(badDate)).ok).toBe(false);

    const forbiddenItemId = structuredClone(withPlays);
    forbiddenItemId.songPlayEvents[0].itemId = '__proto__';
    expect(parseBackupJson(JSON.stringify(forbiddenItemId)).ok).toBe(false);

    const badUpdatedAt = structuredClone(withPlays);
    badUpdatedAt.practiceLogs[0].updatedAt = -10;
    expect(parseBackupJson(JSON.stringify(badUpdatedAt)).ok).toBe(false);

    const badIncludedFlag = structuredClone(withPlays);
    (badIncludedFlag.practiceLogs[0] as unknown as { includedInRoutine: string }).includedInRoutine = 'yes';
    expect(parseBackupJson(JSON.stringify(badIncludedFlag)).ok).toBe(false);

    const impossiblePlayDate = structuredClone(withPlays);
    impossiblePlayDate.songPlayEvents[0].dateISO = '2026-02-31';
    expect(parseBackupJson(JSON.stringify(impossiblePlayDate)).ok).toBe(false);

    const impossibleLogDate = structuredClone(withPlays);
    impossibleLogDate.practiceLogs[0].dateISO = '2026-02-29';
    expect(parseBackupJson(JSON.stringify(impossibleLogDate)).ok).toBe(false);

    const forbiddenRefId = structuredClone(withPlays);
    forbiddenRefId.practiceLogs[0].referenceId = 'constructor';
    expect(parseBackupJson(JSON.stringify(forbiddenRefId)).ok).toBe(false);
  });

  it('enforces size, array-length, string-length caps, deduplicates profile IDs, and rejects invalid score dates', () => {
    // 1. Oversized raw payload (> 5MB) rejected inside parseBackupJson itself
    const hugeNotes = 'x'.repeat(5 * 1024 * 1024 + 10);
    expect(parseBackupJson(hugeNotes).ok).toBe(false);

    // 2. Oversized string field inside valid-size JSON rejected
    const oversizedNoteBackup = structuredClone(VALID_BACKUP);
    oversizedNoteBackup.practiceLogs[0].notes = 'a'.repeat(5000);
    expect(parseBackupJson(JSON.stringify(oversizedNoteBackup)).ok).toBe(false);

    // 3. Unbounded profile array (> 500 items) rejected
    const hugeChordList = structuredClone(VALID_BACKUP);
    hugeChordList.profile.knownChordIds = Array.from({ length: 600 }, (_, i) => `C${i}`);
    expect(parseBackupJson(JSON.stringify(hugeChordList)).ok).toBe(false);

    // 4. Duplicate IDs in knownChordIds / completedLessonIds deduplicated cleanly
    const dupProfile = structuredClone(VALID_BACKUP);
    dupProfile.profile.knownChordIds = ['A', 'D', 'A', 'D'];
    dupProfile.profile.completedLessonIds = ['l-1-1', 'l-1-1'];
    const dupRes = parseBackupJson(JSON.stringify(dupProfile));
    expect(dupRes.ok).toBe(true);
    if (dupRes.ok) {
      expect(dupRes.data.profile.knownChordIds).toEqual(['A', 'D']);
      expect(dupRes.data.profile.completedLessonIds).toEqual(['l-1-1']);
    }

    // 5. Impossible calendar date in songScoreRecords rejected
    const badScoreDate = structuredClone(VALID_BACKUP);
    badScoreDate.songScoreRecords = [
      {
        id: 'score-bad-date',
        songId: 'g1-island-sunshine',
        dateISO: '2026-02-31',
        createdAt: 1700000000000,
        tempoPercent: 100,
        effectiveBpm: 100,
        capo: 0,
        isLoopRun: false,
        score: 100,
        accuracyPct: 80,
        bestStreak: 2,
        perfectCount: 2,
        goodCount: 0,
        wrongCount: 0,
        missCount: 0,
        totalFinalized: 2,
        chordStats: [],
        transitionStats: [],
      },
    ];
    expect(parseBackupJson(JSON.stringify(badScoreDate)).ok).toBe(false);

    // 6. Duplicate entity IDs rejected
    const dupLogIds = structuredClone(VALID_BACKUP);
    dupLogIds.practiceLogs.push({ ...dupLogIds.practiceLogs[0] });
    expect(parseBackupJson(JSON.stringify(dupLogIds)).ok).toBe(false);
  });

  it('enforces canonical OMC pairKey, non-empty routine items, MAX_LYRIC_LINE_LENGTH, and reconciles dangling activeRoutineId', () => {
    // 1. Mismatched OMC pairKey rejected
    const badPairKey = structuredClone(VALID_BACKUP);
    badPairKey.omcRecords[0].pairKey = 'C|G';
    expect(parseBackupJson(JSON.stringify(badPairKey)).ok).toBe(false);

    // 2. Empty routine.items rejected
    const emptyRoutine = structuredClone(VALID_BACKUP);
    emptyRoutine.routines = [
      {
        id: 'empty-r',
        name: 'Trống',
        isDefault: false,
        updatedAt: 1000,
        items: [],
      },
    ];
    expect(parseBackupJson(JSON.stringify(emptyRoutine)).ok).toBe(false);

    // 3. Lyric line > 200 chars rejected (aligned with MAX_LYRIC_LINE_LENGTH)
    const longLyric = structuredClone(VALID_BACKUP);
    longLyric.profile.customSongLyrics = { 'g1-island-sunshine': ['x'.repeat(210)] };
    expect(parseBackupJson(JSON.stringify(longLyric)).ok).toBe(false);

    // 3b. Long songs up to 1000 bars (e.g. 533-bar jg-re-4919) accepted; >1000 rejected
    const sampleScoreRecord = {
      id: 'score-long-1',
      songId: 'jg-re-4919',
      dateISO: '2026-12-07',
      createdAt: 1700000000000,
      tempoPercent: 100,
      effectiveBpm: 112,
      capo: 0,
      isLoopRun: true,
      loopRange: { startBar: 10, endBar: 533 },
      score: 820,
      accuracyPct: 91,
      bestStreak: 8,
      perfectCount: 10,
      goodCount: 2,
      wrongCount: 0,
      missCount: 0,
      totalFinalized: 12,
      chordStats: [{ chordId: 'G', perfect: 10, good: 2, wrong: 0, miss: 0 }],
      transitionStats: [],
    };
    const longSongLyrics = structuredClone(VALID_BACKUP);
    longSongLyrics.profile.customSongLyrics = {
      'jg-re-4919': Array.from({ length: 533 }, (_, i) => `Bar ${i + 1}`),
      'jg-re-max-1000': Array.from({ length: 1000 }, (_, i) => `Bar ${i + 1}`),
    };
    longSongLyrics.songScoreRecords = [sampleScoreRecord];
    expect(parseBackupJson(JSON.stringify(longSongLyrics)).ok).toBe(true);

    const overMaxLyrics = structuredClone(VALID_BACKUP);
    overMaxLyrics.profile.customSongLyrics = {
      'jg-re-4919': Array.from({ length: 1001 }, () => 'x'),
    };
    expect(parseBackupJson(JSON.stringify(overMaxLyrics)).ok).toBe(false);

    const overMaxLoop = structuredClone(VALID_BACKUP);
    overMaxLoop.songScoreRecords = [{ ...sampleScoreRecord, loopRange: { startBar: 0, endBar: 1001 } }];
    expect(parseBackupJson(JSON.stringify(overMaxLoop)).ok).toBe(false);

    // 4. Dangling activeRoutineId reconciled when routines array is provided
    const danglingActive = structuredClone(VALID_BACKUP);
    danglingActive.profile.activeRoutineId = 'deleted-routine';
    danglingActive.routines = [
      {
        id: 'routine-valid-1',
        name: 'Hợp lệ',
        isDefault: false,
        updatedAt: 1000,
        items: [
          {
            id: 'i1',
            title: 'OMC',
            kind: 'omc',
            durationSeconds: 60,
            config: { chordIds: ['A', 'D'] },
          },
        ],
      },
    ];
    const parsed = parseBackupJson(JSON.stringify(danglingActive));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.data.profile.activeRoutineId).toBe('routine-valid-1');
    }
  });
});
