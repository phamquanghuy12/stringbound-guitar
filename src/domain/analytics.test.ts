import { describe, expect, it } from 'vitest';
import { getRiffById } from '../data/riffs';
import { getSongById, SONGS } from '../data/songs';
import {
  aggregateSecondsByDate,
  analyzeChordDiagnostics,
  buildOmcDrillRecommendations,
  calculateStreakStats,
  evaluateSongReadiness,
  flattenSongMeasures,
  formatDurationCompact,
  formatElapsedClock,
  getDailyPracticeSummary,
  getDaysInMonth,
  getLast7DaysPractice,
  getMonthlyPracticeSummary,
  getOmcMilestone,
  getProfileCompletionSummary,
  getSongScoreHistory,
  getSongSecondsForDate,
  getTotalPracticeSeconds,
  getYearlyPracticeSummary,
  summarizeBestScoresBySong,
  summarizeOmcByPair,
  summarizeSongPlayCounts,
} from './analytics';
import type { OmcRecord, PracticeLog, SongMicScoreRecord, SongPlayEvent, UserProfile } from './types';

function makeLog(dateISO: string, durationSeconds: number, id = dateISO): PracticeLog {
  return {
    id,
    dateISO,
    durationSeconds,
    type: 'routine',
    title: 'Buổi tập',
    createdAt: Date.now(),
  };
}

describe('analytics', () => {
  it('counts streak strictly for days with >= 60s total practice and keeps streak alive through yesterday', () => {
    const logs: PracticeLog[] = [
      makeLog('2026-12-01', 600, '1'),
      makeLog('2026-12-02', 45, '2'), // below 60s -> breaks streak
      makeLog('2026-12-03', 30, '3a'),
      makeLog('2026-12-03', 35, '3b'), // 65s total -> qualifies!
      makeLog('2026-12-04', 900, '4'),
      makeLog('2026-12-05', 120, '5'),
    ];

    // On 2026-12-06 before today's session: streak from 03, 04, 05 = 3
    const beforeToday = calculateStreakStats(logs, '2026-12-06');
    expect(beforeToday.currentStreak).toBe(3);
    expect(beforeToday.longestStreak).toBe(3);
    expect(beforeToday.practicedToday).toBe(false);

    // After logging 60s on 2026-12-06 -> streak becomes 4
    const afterToday = calculateStreakStats([...logs, makeLog('2026-12-06', 60, '6')], '2026-12-06');
    expect(afterToday.currentStreak).toBe(4);
    expect(afterToday.longestStreak).toBe(4);
    expect(afterToday.practicedToday).toBe(true);
  });

  it('builds 7-day daily practice chart ending on todayISO', () => {
    const logs = [makeLog('2026-12-06', 900, 'a'), makeLog('2026-12-04', 300, 'b')];
    const series = getLast7DaysPractice(logs, '2026-12-06');
    expect(series).toHaveLength(7);
    expect(series[6].dateISO).toBe('2026-12-06');
    expect(series[6].minutes).toBe(15);
    expect(series[4].minutes).toBe(5);
    expect(series[0].minutes).toBe(0);
  });

  it('keeps 60s and 30s OMC PBs and milestones strictly separated', () => {
    expect(getOmcMilestone(60, 60).tier).toBe('mastered');
    expect(getOmcMilestone(42, 60).tier).toBe('progressing');
    expect(getOmcMilestone(25, 60).tier).toBe('starter');
    expect(getOmcMilestone(31, 30).tier).toBe('mastered');
    expect(getOmcMilestone(20, 30).tier).toBe('progressing');

    const records: OmcRecord[] = [
      { id: '1', pairKey: 'A|D', chordA: 'A', chordB: 'D', count: 38, durationSeconds: 60, mode: 'manual', createdAt: 100 },
      { id: '2', pairKey: 'A|D', chordA: 'A', chordB: 'D', count: 35, durationSeconds: 30, mode: 'manual', createdAt: 200 },
      { id: '3', pairKey: 'A|D', chordA: 'A', chordB: 'D', count: 52, durationSeconds: 60, mode: 'mic', createdAt: 300 },
    ];
    const summaries = summarizeOmcByPair(records);
    expect(summaries).toHaveLength(1);
    expect(summaries[0].best60?.count).toBe(52);
    expect(summaries[0].best30?.count).toBe(35);
  });

  it('evaluates song readiness accurately (ready / missing-one / locked-more)', () => {
    const rock3 = SONGS.find((s) => s.id === 'g1-three-chord-rock')!; // A, D, E
    expect(evaluateSongReadiness(rock3, ['A', 'D', 'E']).status).toBe('ready');
    const missing1 = evaluateSongReadiness(rock3, ['A', 'D']);
    expect(missing1.status).toBe('missing-one');
    expect(missing1.missingChords).toEqual(['E']);
    expect(evaluateSongReadiness(rock3, ['A']).status).toBe('locked-more');
  });

  it('flattens song sections into indexed measures cleanly', () => {
    const song = SONGS[0];
    const flat = flattenSongMeasures(song);
    expect(flat.length).toBeGreaterThanOrEqual(16);
    expect(flat[0].barIndex).toBe(0);
    expect(flat[0].isSectionStart).toBe(true);
    expect(flat[1].isSectionStart).toBe(false);
  });

  it('computes song score history, sliding-window chord diagnostics, and OMC drill recommendations', () => {
    const makeScore = (
      id: string,
      songId: string,
      createdAt: number,
      accuracyPct: number,
      tempoPercent: number,
      isLoopRun: boolean,
      chordStats: SongMicScoreRecord['chordStats'],
      transitionStats: SongMicScoreRecord['transitionStats'],
    ): SongMicScoreRecord => ({
      id,
      songId,
      dateISO: '2026-12-06',
      createdAt,
      tempoPercent,
      effectiveBpm: Math.round(90 * (tempoPercent / 100)),
      capo: 0,
      isLoopRun,
      score: accuracyPct * 10,
      accuracyPct,
      bestStreak: 4,
      perfectCount: 4,
      goodCount: 1,
      wrongCount: 1,
      missCount: 0,
      totalFinalized: 6,
      chordStats,
      transitionStats,
    });

    // Old run 100ms: C was 0% (0/4) — should drop out once 2 newer runs (maxRunsPerItem=2) are mastered!
    const oldFailing = makeScore(
      's1',
      'g1-island-sunshine',
      100,
      50,
      75,
      false,
      [
        { chordId: 'C', perfect: 0, good: 0, wrong: 2, miss: 2 },
        { chordId: 'G', perfect: 4, good: 0, wrong: 0, miss: 0 },
      ],
      [{ fromChordId: 'G', toChordId: 'C', perfect: 0, good: 0, wrong: 2, miss: 2 }],
    );

    const recent1 = makeScore(
      's2',
      'g1-island-sunshine',
      200,
      80,
      90,
      false,
      [
        { chordId: 'C', perfect: 3, good: 0, wrong: 0, miss: 0 },
        { chordId: 'F', perfect: 1, good: 3, wrong: 0, miss: 0 }, // 100% hit but 75% late!
      ],
      [
        { fromChordId: 'G', toChordId: 'C', perfect: 3, good: 0, wrong: 0, miss: 0 },
        { fromChordId: 'C', toChordId: 'F', perfect: 0, good: 1, wrong: 2, miss: 1 },
      ],
    );

    const recent2 = makeScore(
      's3',
      'g1-island-sunshine',
      300,
      92,
      100,
      true,
      [
        { chordId: 'C', perfect: 3, good: 0, wrong: 0, miss: 0 },
        { chordId: 'F', perfect: 1, good: 3, wrong: 0, miss: 0 },
      ],
      [
        { fromChordId: 'G', toChordId: 'C', perfect: 3, good: 0, wrong: 0, miss: 0 },
        { fromChordId: 'C', toChordId: 'F', perfect: 1, good: 0, wrong: 1, miss: 1 },
      ],
    );

    const records = [oldFailing, recent1, recent2];
    const hist = getSongScoreHistory(records, 'g1-island-sunshine');
    expect(hist.totalRuns).toBe(3);
    expect(hist.bestFullRun?.id).toBe('s2'); // prefers full run over loop run s3
    expect(hist.bestAnyRun?.id).toBe('s3');
    expect(hist.improvementDeltaPct).toBe(42);

    const bestMap = summarizeBestScoresBySong(records);
    expect(bestMap.get('g1-island-sunshine')?.bestAccuracyPct).toBe(80);
    expect(bestMap.get('g1-island-sunshine')?.latestAccuracyPct).toBe(92);

    // With maxRunsPerItem: 2, oldFailing drops out for C and G->C, leaving only F (late) & C->F (weak)
    const diag = analyzeChordDiagnostics(records, { maxRunsPerItem: 2, minAttempts: 3 });
    expect(diag.allChordStats.get('C')?.accuracyPct).toBe(100);
    expect(diag.weakChords.map((c) => c.chordId)).toEqual(['F']);
    expect(diag.weakChords[0].latePct).toBe(75);
    expect(diag.weakTransitions).toHaveLength(1);
    expect(diag.weakTransitions[0].fromChordId).toBe('C');
    expect(diag.weakTransitions[0].toChordId).toBe('F');

    const omcRecords: OmcRecord[] = [
      { id: 'omc1', pairKey: 'C|F', chordA: 'C', chordB: 'F', count: 28, durationSeconds: 60, mode: 'manual', createdAt: 10 },
    ];
    const recs = buildOmcDrillRecommendations(diag.weakTransitions, omcRecords);
    expect(recs).toHaveLength(1);
    expect(recs[0].pairKey).toBe('C|F');
    expect(recs[0].currentOmcBest60).toBe(28);
  });

  it('reconciles routine-embedded song logs without double-counting completed routines and without losing abandoned or <30s routine song time', () => {
    const logs: PracticeLog[] = [
      // Day 1: Completed 10m routine + 4m song inside routine + 3m standalone song => all=13m (780s), songs=7m (420s)
      { id: 'r1', dateISO: '2026-12-04', durationSeconds: 600, type: 'routine', title: 'Lịch tập M1', createdAt: 100 },
      {
        id: 'daily-song-routine:2026-12-04:g1-island-sunshine',
        dateISO: '2026-12-04',
        durationSeconds: 240,
        type: 'song',
        title: 'Play-Along: Nắng sớm đảo xanh',
        referenceId: 'g1-island-sunshine',
        includedInRoutine: true,
        createdAt: 110,
      },
      {
        id: 'daily-song:2026-12-04:g1-island-sunshine',
        dateISO: '2026-12-04',
        durationSeconds: 180,
        type: 'song',
        title: 'Play-Along: Nắng sớm đảo xanh',
        referenceId: 'g1-island-sunshine',
        createdAt: 120,
      },
      // Day 2: Abandoned routine (0s routine log) + 5m song inside routine => all=300s, songs=300s (qualifies for streak!)
      {
        id: 'daily-song-routine:2026-12-05:g1-island-sunshine',
        dateISO: '2026-12-05',
        durationSeconds: 300,
        type: 'song',
        title: 'Play-Along: Nắng sớm đảo xanh',
        referenceId: 'g1-island-sunshine',
        includedInRoutine: true,
        createdAt: 200,
      },
      // Day 3: Short <30s routine (0s routine log) + 15s song inside routine => all=15s, songs=15s
      {
        id: 'daily-song-routine:2026-12-06:g1-island-sunshine',
        dateISO: '2026-12-06',
        durationSeconds: 15,
        type: 'song',
        title: 'Play-Along: Nắng sớm đảo xanh',
        referenceId: 'g1-island-sunshine',
        includedInRoutine: true,
        createdAt: 300,
      },
    ];

    const allByDate = aggregateSecondsByDate(logs, 'all');
    const songsByDate = aggregateSecondsByDate(logs, 'songs');

    expect(allByDate.get('2026-12-04')).toBe(780);
    expect(songsByDate.get('2026-12-04')).toBe(420);
    expect(getSongSecondsForDate(logs, 'g1-island-sunshine', '2026-12-04')).toBe(420);

    expect(allByDate.get('2026-12-05')).toBe(300);
    expect(songsByDate.get('2026-12-05')).toBe(300);

    expect(allByDate.get('2026-12-06')).toBe(15);
    expect(songsByDate.get('2026-12-06')).toBe(15);

    expect(getTotalPracticeSeconds(logs, 'all')).toBe(780 + 300 + 15);
    expect(getTotalPracticeSeconds(logs, 'songs')).toBe(420 + 300 + 15);

    const streak = calculateStreakStats(logs, '2026-12-06');
    expect(streak.currentStreak).toBe(2); // 12-04 and 12-05 qualify (>= 60s), alive through yesterday
    expect(streak.todaySeconds).toBe(15);
  });

  it('summarizes song play counts (total, today, latestTodayEventId) and supports tick-only 0s songs in daily breakdown', () => {
    const events: SongPlayEvent[] = [
      { id: 'ev-100', itemId: 'g1-island-sunshine', itemKind: 'song', dateISO: '2026-12-05', createdAt: 100 },
      { id: 'ev-200', itemId: 'g1-island-sunshine', itemKind: 'song', dateISO: '2026-12-05', createdAt: 200 },
      { id: 'ev-300', itemId: 'g1-island-sunshine', itemKind: 'song', dateISO: '2026-12-06', createdAt: 300 },
      { id: 'ev-400', itemId: 'g1-island-sunshine', itemKind: 'song', dateISO: '2026-12-06', createdAt: 400 },
      { id: 'ev-500', itemId: 'riff-seven-nation-army', itemKind: 'riff', dateISO: '2026-12-05', createdAt: 500 },
    ];

    const counts = summarizeSongPlayCounts(events, '2026-12-06');
    expect(counts.get('g1-island-sunshine')).toEqual({
      total: 4,
      today: 2,
      latestTodayEventId: 'ev-400',
    });
    expect(counts.get('riff-seven-nation-army')).toEqual({
      total: 1,
      today: 0,
      latestTodayEventId: null,
    });

    const daily = getDailyPracticeSummary([], events, '2026-12-06', 'all', (id) =>
      id === 'g1-island-sunshine' ? { title: 'Nắng sớm đảo xanh', itemKind: 'song' } : undefined,
    );
    expect(daily.totalSeconds).toBe(0);
    expect(daily.totalSongPlays).toBe(2);
    expect(daily.distinctSongsCount).toBe(1);
    expect(daily.songBreakdown).toHaveLength(1);
    expect(daily.songBreakdown[0]).toMatchObject({
      itemId: 'g1-island-sunshine',
      title: 'Nắng sớm đảo xanh',
      durationSeconds: 0,
      playsInPeriod: 2,
      totalPlaysAllTime: 4,
    });
  });

  it('computes monthly summary across leap year Feb 2024 (29d), non-leap Feb 2026 (28d), and 31-day months with all vs songs scope', () => {
    expect(getDaysInMonth(2024, 2)).toBe(29);
    expect(getDaysInMonth(2026, 2)).toBe(28);
    expect(getDaysInMonth(2026, 12)).toBe(31);

    const feb2024 = getMonthlyPracticeSummary([], [], 2024, 2, 'all');
    expect(feb2024.daysInMonth).toBe(29);
    expect(feb2024.days).toHaveLength(29);
    expect(feb2024.days[28].dateISO).toBe('2024-02-29');

    const logs: PracticeLog[] = [
      { id: 'omc-1', dateISO: '2026-12-01', durationSeconds: 60, type: 'omc', title: 'OMC A-D', createdAt: 10 },
      {
        id: 'daily-song:2026-12-01:s1',
        dateISO: '2026-12-01',
        durationSeconds: 300,
        type: 'song',
        title: 'Play-Along: Bài 1',
        referenceId: 's1',
        createdAt: 20,
      },
      {
        id: 'daily-song:2026-12-10:s2',
        dateISO: '2026-12-10',
        durationSeconds: 600,
        type: 'song',
        title: 'Play-Along: Bài 2',
        referenceId: 's2',
        createdAt: 30,
      },
      {
        id: 'daily-song:2026-11-30:s2',
        dateISO: '2026-11-30',
        durationSeconds: 900,
        type: 'song',
        title: 'Play-Along: Bài 2',
        referenceId: 's2',
        createdAt: 5,
      },
    ];
    const events: SongPlayEvent[] = [
      { id: 'p1', itemId: 's1', itemKind: 'song', dateISO: '2026-12-01', createdAt: 25 },
      { id: 'p2', itemId: 's2', itemKind: 'song', dateISO: '2026-12-10', createdAt: 35 },
      { id: 'p3', itemId: 's2', itemKind: 'song', dateISO: '2026-12-10', createdAt: 36 },
      { id: 'p0', itemId: 's2', itemKind: 'song', dateISO: '2026-11-30', createdAt: 6 },
    ];

    const decAll = getMonthlyPracticeSummary(logs, events, 2026, 12, 'all');
    expect(decAll.days).toHaveLength(31);
    expect(decAll.totalSeconds).toBe(960);
    expect(decAll.activeDays).toBe(2);
    expect(decAll.avgSecondsPerActiveDay).toBe(480);
    expect(decAll.totalSongPlays).toBe(3);
    expect(decAll.days[0].durationSeconds).toBe(360);
    expect(decAll.days[0].songPlays).toBe(1);
    expect(decAll.days[9].durationSeconds).toBe(600);
    expect(decAll.days[9].songPlays).toBe(2);
    expect(decAll.songBreakdown[0]).toMatchObject({
      itemId: 's2',
      durationSeconds: 600,
      playsInPeriod: 2,
      totalPlaysAllTime: 3,
    });

    const decSongs = getMonthlyPracticeSummary(logs, events, 2026, 12, 'songs');
    expect(decSongs.totalSeconds).toBe(900);
    expect(decSongs.days[0].durationSeconds).toBe(300);
  });

  it('computes yearly summary across 12 months with bestMonth, activeDays, and songBreakdown', () => {
    const logs: PracticeLog[] = [
      { id: 'l1', dateISO: '2026-01-15', durationSeconds: 900, type: 'song', title: 'S1', referenceId: 's1', createdAt: 10 },
      { id: 'l2', dateISO: '2026-06-02', durationSeconds: 1800, type: 'song', title: 'S2', referenceId: 's2', createdAt: 20 },
      { id: 'l3', dateISO: '2026-06-03', durationSeconds: 1200, type: 'routine', title: 'R', createdAt: 30 },
      { id: 'l4', dateISO: '2025-12-31', durationSeconds: 5000, type: 'song', title: 'Old', referenceId: 's1', createdAt: 1 },
    ];
    const events: SongPlayEvent[] = [
      { id: 'e1', itemId: 's1', itemKind: 'song', dateISO: '2026-01-15', createdAt: 11 },
      { id: 'e2', itemId: 's2', itemKind: 'song', dateISO: '2026-06-02', createdAt: 21 },
      { id: 'e3', itemId: 's2', itemKind: 'song', dateISO: '2026-06-02', createdAt: 22 },
      { id: 'e0', itemId: 's1', itemKind: 'song', dateISO: '2025-12-31', createdAt: 2 },
    ];

    const y2026 = getYearlyPracticeSummary(logs, events, 2026, 'all');
    expect(y2026.months).toHaveLength(12);
    expect(y2026.months[0].labelVi).toBe('T1');
    expect(y2026.months[5].labelVi).toBe('T6');
    expect(y2026.months[5].durationSeconds).toBe(3000);
    expect(y2026.months[5].activeDays).toBe(2);
    expect(y2026.months[5].songPlays).toBe(2);
    expect(y2026.totalSeconds).toBe(3900);
    expect(y2026.activeDays).toBe(3);
    expect(y2026.avgSecondsPerActiveMonth).toBe(1950);
    expect(y2026.totalSongPlays).toBe(3);
    expect(y2026.bestMonth).toEqual({ month: 6, durationSeconds: 3000 });
    expect(y2026.songBreakdown[0].itemId).toBe('s2');
    expect(y2026.songBreakdown[1]).toMatchObject({ itemId: 's1', playsInPeriod: 1, totalPlaysAllTime: 2 });
  });

  it('formats durations >= 1 hour compactly and formats elapsed clock', () => {
    expect(formatDurationCompact(0)).toBe('0 giây');
    expect(formatDurationCompact(45)).toBe('45 giây');
    expect(formatDurationCompact(300)).toBe('5 phút');
    expect(formatDurationCompact(150)).toBe('2p 30s');
    expect(formatDurationCompact(3600)).toBe('1 giờ');
    expect(formatDurationCompact(5100)).toBe('1g 25p');

    expect(formatElapsedClock(0)).toBe('00:00');
    expect(formatElapsedClock(75)).toBe('01:15');
    expect(formatElapsedClock(3665)).toBe('1:01:05');
  });

  it('safely ignores Object.prototype keys like toString in catalog lookups and song breakdowns', () => {
    expect(getSongById('toString')).toBeUndefined();
    expect(getRiffById('toString')).toBeUndefined();

    const events: SongPlayEvent[] = [
      { id: 'ev-proto', itemId: 'toString', itemKind: 'song', dateISO: '2026-12-06', createdAt: 100 },
    ];
    const daily = getDailyPracticeSummary([], events, '2026-12-06', 'all', (id) => {
      const s = getSongById(id);
      if (s) return { title: s.titleVi, itemKind: 'song' };
      const r = getRiffById(id);
      if (r) return { title: r.titleVi, itemKind: 'riff' };
      return undefined;
    });
    expect(daily.songBreakdown).toHaveLength(1);
    expect(daily.songBreakdown[0].title).toBe('toString');
  });

  it('ignores non-finite NaN/Infinity durations in analytics aggregations and clamps completion percentages to 100%', () => {
    const logs: PracticeLog[] = [
      { id: 'ok', dateISO: '2026-12-06', durationSeconds: 120, type: 'song', title: 'OK', referenceId: 's1', createdAt: 1 },
      { id: 'nan', dateISO: '2026-12-06', durationSeconds: Number.NaN, type: 'song', title: 'Bad', referenceId: 's1', createdAt: 2 },
      { id: 'inf', dateISO: '2026-12-06', durationSeconds: Number.POSITIVE_INFINITY, type: 'routine', title: 'Inf', createdAt: 3 },
    ];
    expect(aggregateSecondsByDate(logs, 'all').get('2026-12-06')).toBe(120);
    expect(aggregateSecondsByDate(logs, 'songs').get('2026-12-06')).toBe(120);
    expect(getSongSecondsForDate(logs, 's1', '2026-12-06')).toBe(120);
    expect(getDailyPracticeSummary(logs, [], '2026-12-06', 'all').totalSeconds).toBe(120);

    const dupProfile = {
      completedLessonIds: ['l1', 'l1', 'l2', 'l3', 'l4'],
      knownChordIds: ['A', 'A', 'D', 'E', 'G'],
    } as UserProfile;
    expect(getProfileCompletionSummary(dupProfile, 2, 3)).toEqual({
      lessonsPercent: 100,
      chordsPercent: 100,
    });
  });
});
