import { canonicalOmcPairKey } from './musicTheory';
import type {
  CurriculumModule,
  FlattenedMeasure,
  Lesson,
  OmcRecord,
  PracticeLog,
  Song,
  SongMicScoreRecord,
  SongPlayEvent,
  SongPlayItemKind,
  UserProfile,
} from './types';

export type PracticeAnalyticsScope = 'all' | 'songs';

export const STREAK_MIN_SECONDS_PER_DAY = 60;

export function toLocalDateISO(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(dateISO: string, deltaDays: number): string {
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  return toLocalDateISO(dt);
}

/**
 * Aggregates logged seconds per local YYYY-MM-DD date.
 * - scope = 'all': counts non-routine-included logs plus any excess `includedInRoutine` song time
 *   not covered by a saved `routine` log on that date (prevents double-counting completed routines
 *   while preserving time from abandoned or <30s routine sessions so `all >= songs` always holds).
 * - scope = 'songs': counts all `type === 'song'` logs, including routine-embedded song time.
 */
export function aggregateSecondsByDate(
  logs: readonly PracticeLog[],
  scope: PracticeAnalyticsScope = 'all',
): Map<string, number> {
  const totals = new Map<string, number>();

  if (scope === 'songs') {
    for (const log of logs) {
      if (!Number.isFinite(log.durationSeconds) || log.durationSeconds <= 0 || log.type !== 'song') continue;
      totals.set(log.dateISO, (totals.get(log.dateISO) ?? 0) + log.durationSeconds);
    }
    return totals;
  }

  const buckets = new Map<string, { nonRoutine: number; routineLog: number; routineSong: number }>();
  for (const log of logs) {
    if (!Number.isFinite(log.durationSeconds) || log.durationSeconds <= 0) continue;
    const entry = buckets.get(log.dateISO) ?? { nonRoutine: 0, routineLog: 0, routineSong: 0 };
    if (log.includedInRoutine) {
      entry.routineSong += log.durationSeconds;
    } else {
      entry.nonRoutine += log.durationSeconds;
      if (log.type === 'routine') {
        entry.routineLog += log.durationSeconds;
      }
    }
    buckets.set(log.dateISO, entry);
  }

  for (const [dateISO, b] of buckets.entries()) {
    const uncoveredRoutineSong = Math.max(0, b.routineSong - b.routineLog);
    const dayTotal = b.nonRoutine + uncoveredRoutineSong;
    if (dayTotal > 0) {
      totals.set(dateISO, dayTotal);
    }
  }
  return totals;
}

export interface StreakStats {
  currentStreak: number;
  longestStreak: number;
  practicedToday: boolean;
  todaySeconds: number;
}

/**
 * Streak rule (verified from Design Spec):
 * - A calendar day qualifies when total logged duration on that day >= 60 seconds.
 * - Editing dailyGoalMinutes does NOT retroactively alter streak history.
 * - If today has not yet reached 60s, currentStreak stays alive from yesterday until midnight.
 */
export function calculateStreakStats(
  logs: readonly PracticeLog[],
  todayISO: string = toLocalDateISO(),
): StreakStats {
  const byDate = aggregateSecondsByDate(logs);
  const qualifyingDates = Array.from(byDate.entries())
    .filter(([, secs]) => secs >= STREAK_MIN_SECONDS_PER_DAY)
    .map(([date]) => date)
    .sort();

  const qualifyingSet = new Set(qualifyingDates);
  const todaySeconds = byDate.get(todayISO) ?? 0;
  const practicedToday = todaySeconds >= STREAK_MIN_SECONDS_PER_DAY;

  // Current streak: start at today if qualified, otherwise yesterday
  let currentStreak = 0;
  let cursor = practicedToday ? todayISO : addDaysISO(todayISO, -1);
  while (qualifyingSet.has(cursor)) {
    currentStreak += 1;
    cursor = addDaysISO(cursor, -1);
  }

  // Longest streak across full history
  let longestStreak = 0;
  let running = 0;
  let prevDate: string | null = null;
  for (const date of qualifyingDates) {
    if (prevDate && addDaysISO(prevDate, 1) === date) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longestStreak) longestStreak = running;
    prevDate = date;
  }

  return {
    currentStreak,
    longestStreak,
    practicedToday,
    todaySeconds,
  };
}

export interface DailyPracticePoint {
  dateISO: string;
  labelVi: string;
  minutes: number;
  seconds: number;
}

const WEEKDAY_VI = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'] as const;

export function getLast7DaysPractice(
  logs: readonly PracticeLog[],
  todayISO: string = toLocalDateISO(),
): DailyPracticePoint[] {
  const byDate = aggregateSecondsByDate(logs);
  const points: DailyPracticePoint[] = [];
  for (let offset = -6; offset <= 0; offset++) {
    const dateISO = addDaysISO(todayISO, offset);
    const [y, m, d] = dateISO.split('-').map(Number);
    const weekday = WEEKDAY_VI[new Date(y, m - 1, d).getDay()];
    const seconds = byDate.get(dateISO) ?? 0;
    points.push({
      dateISO,
      labelVi: offset === 0 ? 'Hôm nay' : weekday,
      seconds,
      minutes: Math.round((seconds / 60) * 10) / 10,
    });
  }
  return points;
}

export type OmcTier = 'starter' | 'progressing' | 'mastered';

export interface OmcMilestone {
  tier: OmcTier;
  labelVi: string;
  target: number;
}

/**
 * Separate milestone scales for official 60s vs quick 30s rounds (no 30s×2 inflation).
 */
export function getOmcMilestone(count: number, durationSeconds: 30 | 60): OmcMilestone {
  if (durationSeconds === 60) {
    if (count >= 60) return { tier: 'mastered', labelVi: 'Đạt chuẩn JustinGuitar', target: 60 };
    if (count >= 30) return { tier: 'progressing', labelVi: 'Tiến bộ tốt', target: 60 };
    return { tier: 'starter', labelVi: 'Đang làm quen', target: 30 };
  }
  if (count >= 30) return { tier: 'mastered', labelVi: 'Xuất sắc (30s)', target: 30 };
  if (count >= 15) return { tier: 'progressing', labelVi: 'Tiến bộ tốt (30s)', target: 30 };
  return { tier: 'starter', labelVi: 'Đang làm quen (30s)', target: 15 };
}

export interface OmcPairSummary {
  pairKey: string;
  chordA: string;
  chordB: string;
  best60: OmcRecord | null;
  best30: OmcRecord | null;
  latest: OmcRecord;
  totalAttempts: number;
}

export function summarizeOmcByPair(records: readonly OmcRecord[]): OmcPairSummary[] {
  const map = new Map<string, OmcRecord[]>();
  for (const rec of records) {
    const bucket = map.get(rec.pairKey) ?? [];
    bucket.push(rec);
    map.set(rec.pairKey, bucket);
  }

  const summaries: OmcPairSummary[] = [];
  for (const [pairKey, list] of map.entries()) {
    const sorted = [...list].sort((a, b) => b.createdAt - a.createdAt);
    const r60 = list.filter((r) => r.durationSeconds === 60);
    const r30 = list.filter((r) => r.durationSeconds === 30);
    const best60 = r60.length ? r60.reduce((best, r) => (r.count > best.count ? r : best)) : null;
    const best30 = r30.length ? r30.reduce((best, r) => (r.count > best.count ? r : best)) : null;

    summaries.push({
      pairKey,
      chordA: sorted[0].chordA,
      chordB: sorted[0].chordB,
      best60,
      best30,
      latest: sorted[0],
      totalAttempts: list.length,
    });
  }

  return summaries.sort((a, b) => b.latest.createdAt - a.latest.createdAt);
}

export interface SongReadiness {
  song: Song;
  missingChords: string[];
  status: 'ready' | 'missing-one' | 'locked-more';
  knownRatio: number;
}

export function evaluateSongReadiness(song: Song, knownChordIds: readonly string[]): SongReadiness {
  const known = new Set(knownChordIds);
  const missingChords = song.requiredChordIds.filter((c) => !known.has(c));
  const status: SongReadiness['status'] =
    missingChords.length === 0
      ? 'ready'
      : missingChords.length === 1
        ? 'missing-one'
        : 'locked-more';
  const knownRatio =
    song.requiredChordIds.length === 0
      ? 1
      : (song.requiredChordIds.length - missingChords.length) / song.requiredChordIds.length;

  return { song, missingChords, status, knownRatio };
}

export function flattenSongMeasures(song: Song): FlattenedMeasure[] {
  const out: FlattenedMeasure[] = [];
  let barIndex = 0;
  for (const section of song.sections) {
    section.measures.forEach((m, idx) => {
      out.push({
        barIndex,
        sectionLabel: section.label,
        isSectionStart: idx === 0,
        chordId: m.chordId,
        secondChordId: m.secondChordId,
        strummingPatternId: m.strummingPatternId ?? song.strummingPatternId,
      });
      barIndex += 1;
    });
  }
  return out;
}

export function getNextRecommendedLesson(
  lessons: readonly Lesson[],
  completedLessonIds: readonly string[],
): Lesson | null {
  const completed = new Set(completedLessonIds);
  const ordered = [...lessons].sort((a, b) => a.grade - b.grade || a.order - b.order);
  return ordered.find((l) => !completed.has(l.id)) ?? ordered[ordered.length - 1] ?? null;
}

export function getModuleProgress(
  mod: CurriculumModule,
  completedLessonIds: readonly string[],
): { completed: number; total: number; percent: number } {
  const done = new Set(completedLessonIds);
  const completed = mod.lessonIds.filter((id) => done.has(id)).length;
  const total = mod.lessonIds.length;
  return {
    completed,
    total,
    percent: total === 0 ? 0 : Math.round((completed / total) * 100),
  };
}

export function getRecommendedModuleForKnownChords(
  modules: readonly CurriculumModule[],
  knownChordIds: readonly string[],
): CurriculumModule | null {
  const known = new Set(knownChordIds);
  const ordered = [...modules].sort((a, b) => a.grade - b.grade || a.order - b.order);
  for (const mod of ordered) {
    const hasUnlearned = mod.chordIds.some((c) => !known.has(c));
    if (hasUnlearned) return mod;
  }
  return ordered[ordered.length - 1] ?? null;
}

export function getTotalPracticeSeconds(
  logs: readonly PracticeLog[],
  scope: PracticeAnalyticsScope = 'all',
): number {
  let total = 0;
  for (const secs of aggregateSecondsByDate(logs, scope).values()) {
    total += secs;
  }
  return total;
}

export function formatDurationCompact(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  if (s >= 3600) {
    const hours = Math.floor(s / 3600);
    const remMins = Math.floor((s % 3600) / 60);
    if (remMins === 0) return `${hours} giờ`;
    return `${hours}g ${remMins}p`;
  }
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  if (mins === 0) return `${rem} giây`;
  if (rem === 0) return `${mins} phút`;
  return `${mins}p ${rem}s`;
}

export function formatElapsedClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatTimerMMSS(seconds: number): string {
  const clamped = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function getProfileCompletionSummary(
  profile: UserProfile,
  totalLessons: number,
  totalChords: number,
): { lessonsPercent: number; chordsPercent: number } {
  const uniqueLessons = new Set(profile.completedLessonIds).size;
  const uniqueChords = new Set(profile.knownChordIds).size;
  return {
    lessonsPercent:
      totalLessons > 0 ? Math.min(100, Math.round((uniqueLessons / totalLessons) * 100)) : 0,
    chordsPercent:
      totalChords > 0 ? Math.min(100, Math.round((uniqueChords / totalChords) * 100)) : 0,
  };
}

function isBetterScoreRecord(candidate: SongMicScoreRecord, currentBest: SongMicScoreRecord): boolean {
  if (candidate.accuracyPct !== currentBest.accuracyPct) {
    return candidate.accuracyPct > currentBest.accuracyPct;
  }
  if (candidate.tempoPercent !== currentBest.tempoPercent) {
    return candidate.tempoPercent > currentBest.tempoPercent;
  }
  return candidate.createdAt > currentBest.createdAt;
}

export interface SongScoreHistorySummary {
  runs: SongMicScoreRecord[]; // chronological ascending (oldest -> newest)
  bestFullRun: SongMicScoreRecord | null;
  bestAnyRun: SongMicScoreRecord | null;
  latestRun: SongMicScoreRecord | null;
  totalRuns: number;
  improvementDeltaPct: number | null;
}

export function getSongScoreHistory(
  records: readonly SongMicScoreRecord[],
  songId: string,
): SongScoreHistorySummary {
  const runs = records
    .filter((r) => r.songId === songId)
    .sort((a, b) => a.createdAt - b.createdAt);

  if (runs.length === 0) {
    return {
      runs: [],
      bestFullRun: null,
      bestAnyRun: null,
      latestRun: null,
      totalRuns: 0,
      improvementDeltaPct: null,
    };
  }

  let bestFullRun: SongMicScoreRecord | null = null;
  let bestAnyRun: SongMicScoreRecord | null = null;

  for (const r of runs) {
    if (!bestAnyRun || isBetterScoreRecord(r, bestAnyRun)) {
      bestAnyRun = r;
    }
    if (!r.isLoopRun && (!bestFullRun || isBetterScoreRecord(r, bestFullRun))) {
      bestFullRun = r;
    }
  }

  const latestRun = runs[runs.length - 1];
  const improvementDeltaPct = runs.length >= 2 ? latestRun.accuracyPct - runs[0].accuracyPct : null;

  return {
    runs,
    bestFullRun,
    bestAnyRun,
    latestRun,
    totalRuns: runs.length,
    improvementDeltaPct,
  };
}

export interface SongBestScoreSummary {
  bestAccuracyPct: number;
  bestTempoPercent: number;
  totalRuns: number;
  latestAccuracyPct: number;
  hasFullRun: boolean;
}

export function summarizeBestScoresBySong(
  records: readonly SongMicScoreRecord[],
): Map<string, SongBestScoreSummary> {
  // Single-pass O(n) aggregation without per-song array allocations or sorting
  const bestAcc = new Map<
    string,
    {
      bestFullRun: SongMicScoreRecord | null;
      bestAnyRun: SongMicScoreRecord | null;
      latestRun: SongMicScoreRecord;
      totalRuns: number;
    }
  >();

  for (const r of records) {
    const entry = bestAcc.get(r.songId);
    if (!entry) {
      bestAcc.set(r.songId, {
        bestFullRun: r.isLoopRun ? null : r,
        bestAnyRun: r,
        latestRun: r,
        totalRuns: 1,
      });
      continue;
    }

    entry.totalRuns += 1;
    if (isBetterScoreRecord(r, entry.bestAnyRun!)) {
      entry.bestAnyRun = r;
    }
    if (!r.isLoopRun && (!entry.bestFullRun || isBetterScoreRecord(r, entry.bestFullRun))) {
      entry.bestFullRun = r;
    }
    if (r.createdAt >= entry.latestRun.createdAt) {
      entry.latestRun = r;
    }
  }

  const result = new Map<string, SongBestScoreSummary>();
  for (const [songId, acc] of bestAcc.entries()) {
    const chosenBest = acc.bestFullRun ?? acc.bestAnyRun;
    if (!chosenBest) continue;
    result.set(songId, {
      bestAccuracyPct: chosenBest.accuracyPct,
      bestTempoPercent: chosenBest.tempoPercent,
      totalRuns: acc.totalRuns,
      latestAccuracyPct: acc.latestRun.accuracyPct,
      hasFullRun: acc.bestFullRun !== null,
    });
  }
  return result;
}

export interface AggregatedChordDiagnostic {
  chordId: string;
  perfect: number;
  good: number;
  wrong: number;
  miss: number;
  hits: number;
  lateCount: number;
  failCount: number;
  attempts: number;
  recentRunCount: number;
  accuracyPct: number;
  failPct: number;
  latePct: number;
  severityScore: number;
  isWeak: boolean;
}

export interface AggregatedTransitionDiagnostic {
  fromChordId: string;
  toChordId: string;
  omcPairKey: string;
  perfect: number;
  good: number;
  wrong: number;
  miss: number;
  hits: number;
  lateCount: number;
  failCount: number;
  attempts: number;
  recentRunCount: number;
  accuracyPct: number;
  failPct: number;
  latePct: number;
  severityScore: number;
  isWeak: boolean;
}

export interface ChordDiagnosticsSummary {
  allChordStats: Map<string, AggregatedChordDiagnostic>;
  weakChords: AggregatedChordDiagnostic[];
  weakTransitions: AggregatedTransitionDiagnostic[];
  analyzedRunCount: number;
}

export interface ChordDiagnosticsOptions {
  songId?: string;
  maxRunsPerItem?: number;
  minAttempts?: number;
}

function finalizeDiagnosticMetrics(
  counts: { perfect: number; good: number; wrong: number; miss: number; recentRunCount: number },
  minAttempts: number,
) {
  const hits = counts.perfect + counts.good;
  const lateCount = counts.good;
  const failCount = counts.wrong + counts.miss;
  const attempts = hits + failCount;
  const accuracyPct = attempts > 0 ? Math.round((hits / attempts) * 100) : 0;
  const failPct = attempts > 0 ? Math.round((failCount / attempts) * 100) : 0;
  const latePct = attempts > 0 ? Math.round((lateCount / attempts) * 100) : 0;
  const severityScore = 100 - accuracyPct + latePct * 0.35;
  const isWeak = attempts >= minAttempts && (accuracyPct < 85 || latePct >= 45);
  return {
    hits,
    lateCount,
    failCount,
    attempts,
    accuracyPct,
    failPct,
    latePct,
    severityScore,
    isWeak,
  };
}

/**
 * Analyzes recent SongMicScoreRecord runs with a per-item sliding window (default: 10 newest runs
 * containing that chord or transition) so old beginner mistakes age out automatically once improved.
 */
export function analyzeChordDiagnostics(
  records: readonly SongMicScoreRecord[],
  options?: ChordDiagnosticsOptions,
): ChordDiagnosticsSummary {
  const maxRunsPerItem = Math.max(1, options?.maxRunsPerItem ?? 10);
  const minAttempts = Math.max(1, options?.minAttempts ?? 3);

  const filtered = options?.songId
    ? records.filter((r) => r.songId === options.songId)
    : [...records];
  filtered.sort((a, b) => b.createdAt - a.createdAt);

  const chordBuckets = new Map<
    string,
    { perfect: number; good: number; wrong: number; miss: number; recentRunCount: number }
  >();
  const transitionBuckets = new Map<
    string,
    {
      fromChordId: string;
      toChordId: string;
      perfect: number;
      good: number;
      wrong: number;
      miss: number;
      recentRunCount: number;
    }
  >();

  for (const rec of filtered) {
    for (const c of rec.chordStats) {
      const entry = chordBuckets.get(c.chordId) ?? {
        perfect: 0,
        good: 0,
        wrong: 0,
        miss: 0,
        recentRunCount: 0,
      };
      if (entry.recentRunCount >= maxRunsPerItem) continue;
      entry.perfect += c.perfect;
      entry.good += c.good;
      entry.wrong += c.wrong;
      entry.miss += c.miss;
      entry.recentRunCount += 1;
      chordBuckets.set(c.chordId, entry);
    }

    for (const t of rec.transitionStats) {
      if (t.fromChordId === t.toChordId) continue;
      const key = `${t.fromChordId}->${t.toChordId}`;
      const entry = transitionBuckets.get(key) ?? {
        fromChordId: t.fromChordId,
        toChordId: t.toChordId,
        perfect: 0,
        good: 0,
        wrong: 0,
        miss: 0,
        recentRunCount: 0,
      };
      if (entry.recentRunCount >= maxRunsPerItem) continue;
      entry.perfect += t.perfect;
      entry.good += t.good;
      entry.wrong += t.wrong;
      entry.miss += t.miss;
      entry.recentRunCount += 1;
      transitionBuckets.set(key, entry);
    }
  }

  const allChordStats = new Map<string, AggregatedChordDiagnostic>();
  const weakChords: AggregatedChordDiagnostic[] = [];

  for (const [chordId, counts] of chordBuckets.entries()) {
    const metrics = finalizeDiagnosticMetrics(counts, minAttempts);
    if (metrics.attempts === 0) continue;
    const item: AggregatedChordDiagnostic = {
      chordId,
      perfect: counts.perfect,
      good: counts.good,
      wrong: counts.wrong,
      miss: counts.miss,
      recentRunCount: counts.recentRunCount,
      ...metrics,
    };
    allChordStats.set(chordId, item);
    if (item.isWeak) weakChords.push(item);
  }

  weakChords.sort((a, b) => b.severityScore - a.severityScore || b.attempts - a.attempts);

  const weakTransitions: AggregatedTransitionDiagnostic[] = [];
  for (const counts of transitionBuckets.values()) {
    const metrics = finalizeDiagnosticMetrics(counts, minAttempts);
    if (!metrics.isWeak) continue;
    weakTransitions.push({
      fromChordId: counts.fromChordId,
      toChordId: counts.toChordId,
      omcPairKey: canonicalOmcPairKey(counts.fromChordId, counts.toChordId),
      perfect: counts.perfect,
      good: counts.good,
      wrong: counts.wrong,
      miss: counts.miss,
      recentRunCount: counts.recentRunCount,
      ...metrics,
    });
  }

  weakTransitions.sort((a, b) => b.severityScore - a.severityScore || b.attempts - a.attempts);

  return {
    allChordStats,
    weakChords,
    weakTransitions,
    analyzedRunCount: filtered.length,
  };
}

export interface OmcDrillRecommendation {
  pairKey: string;
  chordA: string;
  chordB: string;
  fromChordId: string;
  toChordId: string;
  hits: number;
  attempts: number;
  accuracyPct: number;
  failPct: number;
  latePct: number;
  currentOmcBest60: number | null;
  currentOmcBest30: number | null;
  targetOmc: number;
}

export function buildOmcDrillRecommendations(
  weakTransitions: readonly AggregatedTransitionDiagnostic[],
  omcRecords: readonly OmcRecord[],
  limit = 5,
): OmcDrillRecommendation[] {
  const omcByPair = new Map(summarizeOmcByPair(omcRecords).map((s) => [s.pairKey, s]));
  const seenPairs = new Set<string>();
  const out: OmcDrillRecommendation[] = [];

  for (const wt of weakTransitions) {
    if (seenPairs.has(wt.omcPairKey)) continue;
    seenPairs.add(wt.omcPairKey);
    const omc = omcByPair.get(wt.omcPairKey);
    out.push({
      pairKey: wt.omcPairKey,
      chordA: wt.fromChordId,
      chordB: wt.toChordId,
      fromChordId: wt.fromChordId,
      toChordId: wt.toChordId,
      hits: wt.hits,
      attempts: wt.attempts,
      accuracyPct: wt.accuracyPct,
      failPct: wt.failPct,
      latePct: wt.latePct,
      currentOmcBest60: omc?.best60?.count ?? null,
      currentOmcBest30: omc?.best30?.count ?? null,
      targetOmc: 60,
    });
    if (out.length >= limit) break;
  }

  return out;
}

export interface SongPlayCountSummary {
  total: number;
  today: number;
  latestTodayEventId: string | null;
}

export function summarizeSongPlayCounts(
  events: readonly SongPlayEvent[],
  todayISO: string = toLocalDateISO(),
): Map<string, SongPlayCountSummary> {
  const latestTodayTs = new Map<string, number>();
  const map = new Map<string, SongPlayCountSummary>();

  for (const ev of events) {
    const cur = map.get(ev.itemId) ?? { total: 0, today: 0, latestTodayEventId: null };
    cur.total += 1;
    if (ev.dateISO === todayISO) {
      cur.today += 1;
      const prevTs = latestTodayTs.get(ev.itemId) ?? -Infinity;
      if (ev.createdAt >= prevTs) {
        latestTodayTs.set(ev.itemId, ev.createdAt);
        cur.latestTodayEventId = ev.id;
      }
    }
    map.set(ev.itemId, cur);
  }

  return map;
}

export function getSongSecondsForDate(
  logs: readonly PracticeLog[],
  itemId: string,
  dateISO: string = toLocalDateISO(),
): number {
  let total = 0;
  for (const log of logs) {
    if (
      log.type === 'song' &&
      log.referenceId === itemId &&
      log.dateISO === dateISO &&
      Number.isFinite(log.durationSeconds) &&
      log.durationSeconds > 0
    ) {
      total += log.durationSeconds;
    }
  }
  return total;
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export type PracticeItemResolver = (
  itemId: string,
) => { title: string; itemKind: SongPlayItemKind } | undefined;

export interface SongPeriodItemSummary {
  itemId: string;
  itemKind: SongPlayItemKind;
  title: string;
  durationSeconds: number;
  includedInRoutineSeconds: number;
  playsInPeriod: number;
  totalPlaysAllTime: number;
}

function stripLogTitlePrefix(title: string): string {
  return title.replace(/^(Play-Along|Easy Riff):\s*/i, '').trim() || title;
}

function inferKindFromLog(log: PracticeLog): SongPlayItemKind {
  if (log.referenceId?.startsWith('riff-') || /^Easy Riff:/i.test(log.title)) {
    return 'riff';
  }
  return 'song';
}

function buildSongBreakdown(
  periodLogs: readonly PracticeLog[],
  periodEvents: readonly SongPlayEvent[],
  allEvents: readonly SongPlayEvent[],
  resolveItem?: PracticeItemResolver,
): SongPeriodItemSummary[] {
  const allCounts = new Map<string, number>();
  for (const ev of allEvents) {
    allCounts.set(ev.itemId, (allCounts.get(ev.itemId) ?? 0) + 1);
  }

  const buckets = new Map<
    string,
    {
      itemId: string;
      itemKind: SongPlayItemKind;
      title: string;
      durationSeconds: number;
      includedInRoutineSeconds: number;
      playsInPeriod: number;
    }
  >();

  for (const log of periodLogs) {
    if (log.type !== 'song' || !Number.isFinite(log.durationSeconds) || log.durationSeconds <= 0) continue;
    const itemId = log.referenceId ?? log.id;
    let existing = buckets.get(itemId);
    if (!existing) {
      const resolved = resolveItem?.(itemId);
      existing = {
        itemId,
        itemKind: resolved?.itemKind ?? inferKindFromLog(log),
        title: resolved?.title ?? stripLogTitlePrefix(log.title),
        durationSeconds: 0,
        includedInRoutineSeconds: 0,
        playsInPeriod: 0,
      };
      buckets.set(itemId, existing);
    }
    existing.durationSeconds += log.durationSeconds;
    if (log.includedInRoutine) {
      existing.includedInRoutineSeconds += log.durationSeconds;
    }
  }

  for (const ev of periodEvents) {
    let existing = buckets.get(ev.itemId);
    if (!existing) {
      const resolved = resolveItem?.(ev.itemId);
      existing = {
        itemId: ev.itemId,
        itemKind: resolved?.itemKind ?? ev.itemKind,
        title: resolved?.title ?? ev.itemId,
        durationSeconds: 0,
        includedInRoutineSeconds: 0,
        playsInPeriod: 0,
      };
      buckets.set(ev.itemId, existing);
    }
    existing.playsInPeriod += 1;
  }

  return Array.from(buckets.values())
    .map((b) => ({
      ...b,
      totalPlaysAllTime: allCounts.get(b.itemId) ?? b.playsInPeriod,
    }))
    .sort(
      (a, b) =>
        b.durationSeconds - a.durationSeconds ||
        b.playsInPeriod - a.playsInPeriod ||
        a.title.localeCompare(b.title, 'vi'),
    );
}

export interface DailyPracticeSummary {
  dateISO: string;
  totalSeconds: number;
  totalSongPlays: number;
  distinctSongsCount: number;
  songBreakdown: SongPeriodItemSummary[];
  otherActivities: PracticeLog[];
}

export function getDailyPracticeSummary(
  logs: readonly PracticeLog[],
  events: readonly SongPlayEvent[],
  dateISO: string = toLocalDateISO(),
  scope: PracticeAnalyticsScope = 'all',
  resolveItem?: PracticeItemResolver,
): DailyPracticeSummary {
  const dayLogs = logs.filter((l) => l.dateISO === dateISO);
  const dayEvents = events.filter((e) => e.dateISO === dateISO);
  const byDate = aggregateSecondsByDate(dayLogs, scope);
  const totalSeconds = byDate.get(dateISO) ?? 0;
  const songBreakdown = buildSongBreakdown(dayLogs, dayEvents, events, resolveItem);
  const otherActivities =
    scope === 'all'
      ? dayLogs
          .filter((l) => l.type !== 'song' && Number.isFinite(l.durationSeconds) && l.durationSeconds > 0)
          .sort((a, b) => b.createdAt - a.createdAt)
      : [];

  return {
    dateISO,
    totalSeconds,
    totalSongPlays: dayEvents.length,
    distinctSongsCount: songBreakdown.length,
    songBreakdown,
    otherActivities,
  };
}

export interface MonthDayPoint {
  day: number;
  dateISO: string;
  weekdayVi: string;
  durationSeconds: number;
  minutes: number;
  songPlays: number;
}

export interface MonthlyPracticeSummary {
  year: number;
  month: number; // 1..12
  daysInMonth: number;
  totalSeconds: number;
  activeDays: number;
  avgSecondsPerActiveDay: number;
  totalSongPlays: number;
  days: MonthDayPoint[];
  songBreakdown: SongPeriodItemSummary[];
}

export function getMonthlyPracticeSummary(
  logs: readonly PracticeLog[],
  events: readonly SongPlayEvent[],
  year: number,
  month: number,
  scope: PracticeAnalyticsScope = 'all',
  resolveItem?: PracticeItemResolver,
): MonthlyPracticeSummary {
  const prefix = `${year}-${String(month).padStart(2, '0')}-`;
  const monthLogs = logs.filter((l) => l.dateISO.startsWith(prefix));
  const monthEvents = events.filter((e) => e.dateISO.startsWith(prefix));
  const byDate = aggregateSecondsByDate(monthLogs, scope);

  const playsByDate = new Map<string, number>();
  for (const ev of monthEvents) {
    playsByDate.set(ev.dateISO, (playsByDate.get(ev.dateISO) ?? 0) + 1);
  }

  const daysInMonth = getDaysInMonth(year, month);
  const days: MonthDayPoint[] = [];
  let totalSeconds = 0;
  let activeDays = 0;

  for (let day = 1; day <= daysInMonth; day++) {
    const dateISO = `${prefix}${String(day).padStart(2, '0')}`;
    const weekdayVi = WEEKDAY_VI[new Date(year, month - 1, day).getDay()];
    const durationSeconds = byDate.get(dateISO) ?? 0;
    const songPlays = playsByDate.get(dateISO) ?? 0;
    totalSeconds += durationSeconds;
    if (durationSeconds > 0) activeDays += 1;
    days.push({
      day,
      dateISO,
      weekdayVi,
      durationSeconds,
      minutes: Math.round((durationSeconds / 60) * 10) / 10,
      songPlays,
    });
  }

  return {
    year,
    month,
    daysInMonth,
    totalSeconds,
    activeDays,
    avgSecondsPerActiveDay: activeDays > 0 ? Math.round(totalSeconds / activeDays) : 0,
    totalSongPlays: monthEvents.length,
    days,
    songBreakdown: buildSongBreakdown(monthLogs, monthEvents, events, resolveItem),
  };
}

export interface YearMonthPoint {
  month: number; // 1..12
  labelVi: string;
  durationSeconds: number;
  minutes: number;
  activeDays: number;
  songPlays: number;
}

export interface YearlyPracticeSummary {
  year: number;
  totalSeconds: number;
  activeDays: number;
  avgSecondsPerActiveMonth: number;
  totalSongPlays: number;
  bestMonth: { month: number; durationSeconds: number } | null;
  months: YearMonthPoint[];
  songBreakdown: SongPeriodItemSummary[];
}

export function getYearlyPracticeSummary(
  logs: readonly PracticeLog[],
  events: readonly SongPlayEvent[],
  year: number,
  scope: PracticeAnalyticsScope = 'all',
  resolveItem?: PracticeItemResolver,
): YearlyPracticeSummary {
  const yearPrefix = `${year}-`;
  const yearLogs = logs.filter((l) => l.dateISO.startsWith(yearPrefix));
  const yearEvents = events.filter((e) => e.dateISO.startsWith(yearPrefix));
  const byDate = aggregateSecondsByDate(yearLogs, scope);

  const monthSeconds = new Array<number>(12).fill(0);
  const monthActiveDays = new Array<number>(12).fill(0);
  const monthSongPlays = new Array<number>(12).fill(0);

  let totalSeconds = 0;
  let activeDays = 0;

  for (const [dateISO, secs] of byDate.entries()) {
    if (secs <= 0) continue;
    const mIdx = Number(dateISO.slice(5, 7)) - 1;
    if (mIdx >= 0 && mIdx < 12) {
      monthSeconds[mIdx] += secs;
      monthActiveDays[mIdx] += 1;
      totalSeconds += secs;
      activeDays += 1;
    }
  }

  for (const ev of yearEvents) {
    const mIdx = Number(ev.dateISO.slice(5, 7)) - 1;
    if (mIdx >= 0 && mIdx < 12) {
      monthSongPlays[mIdx] += 1;
    }
  }

  const months: YearMonthPoint[] = [];
  let activeMonths = 0;
  let bestMonth: { month: number; durationSeconds: number } | null = null;

  for (let m = 1; m <= 12; m++) {
    const durationSeconds = monthSeconds[m - 1];
    if (durationSeconds > 0) {
      activeMonths += 1;
      if (!bestMonth || durationSeconds > bestMonth.durationSeconds) {
        bestMonth = { month: m, durationSeconds };
      }
    }
    months.push({
      month: m,
      labelVi: `T${m}`,
      durationSeconds,
      minutes: Math.round((durationSeconds / 60) * 10) / 10,
      activeDays: monthActiveDays[m - 1],
      songPlays: monthSongPlays[m - 1],
    });
  }

  return {
    year,
    totalSeconds,
    activeDays,
    avgSecondsPerActiveMonth: activeMonths > 0 ? Math.round(totalSeconds / activeMonths) : 0,
    totalSongPlays: yearEvents.length,
    bestMonth,
    months,
    songBreakdown: buildSongBreakdown(yearLogs, yearEvents, events, resolveItem),
  };
}
