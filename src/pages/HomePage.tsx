import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpenText,
  CheckCircle,
  Flame,
  Guitar,
  MusicNotes,
  Play,
  Star,
  Timer,
} from '@phosphor-icons/react';
import { CHORD_MAP } from '../data/chords';
import { LESSONS, MODULES, getModuleShortLabel } from '../data/curriculum';
import { RIFFS } from '../data/riffs';
import { SONGS } from '../data/songs';
import {
  analyzeChordDiagnostics,
  buildOmcDrillRecommendations,
  calculateStreakStats,
  evaluateSongReadiness,
  formatDurationCompact,
  getNextRecommendedLesson,
  summarizeOmcByPair,
  summarizeSongPlayCounts,
} from '../domain/analytics';
import { useAppStore } from '../state/useAppStore';
import { getActiveRoutineItem, useRoutineSessionStore } from '../state/useRoutineSessionStore';
import { ChordDiagram } from '../components/guitar/ChordDiagram';
import { SongPlayCountBadge } from '../components/ui/SongPlayCountBadge';

export function HomePage() {
  const navigate = useNavigate();
  const completedLessonIds = useAppStore((s) => s.profile.completedLessonIds);
  const activeRoutineId = useAppStore((s) => s.profile.activeRoutineId);
  const dailyGoalMinutes = useAppStore((s) => s.profile.dailyGoalMinutes);
  const knownChordIds = useAppStore((s) => s.profile.knownChordIds);
  const leftHanded = useAppStore((s) => s.profile.leftHanded);
  const songMastery = useAppStore((s) => s.profile.songMastery);
  const routines = useAppStore((s) => s.routines);
  const omcRecords = useAppStore((s) => s.omcRecords);
  const practiceLogs = useAppStore((s) => s.practiceLogs);
  const songScoreRecords = useAppStore((s) => s.songScoreRecords);
  const songPlayEvents = useAppStore((s) => s.songPlayEvents);
  const startSession = useRoutineSessionStore((s) => s.startSession);
  const activeSessionRoutine = useRoutineSessionStore((s) => s.activeRoutine);

  const nextLesson = useMemo(
    () => getNextRecommendedLesson(LESSONS, completedLessonIds),
    [completedLessonIds],
  );

  const nextLessonModule = useMemo(
    () => (nextLesson ? MODULES.find((m) => m.id === nextLesson.moduleId) ?? null : null),
    [nextLesson],
  );

  const activeRoutine = useMemo(
    () => routines.find((r) => r.id === activeRoutineId) ?? routines[0] ?? null,
    [routines, activeRoutineId],
  );

  const streak = useMemo(() => calculateStreakStats(practiceLogs), [practiceLogs]);
  const todayMinutes = Math.round(streak.todaySeconds / 60);
  const goalPct = Math.min(100, Math.round((streak.todaySeconds / (dailyGoalMinutes * 60)) * 100));

  const allReadySongs = useMemo(
    () =>
      SONGS.map((s) => evaluateSongReadiness(s, knownChordIds)).filter(
        (r) => r.status === 'ready',
      ),
    [knownChordIds],
  );
  const readySongs = useMemo(() => allReadySongs.slice(0, 6), [allReadySongs]);

  const omcSummaries = useMemo(() => summarizeOmcByPair(omcRecords).slice(0, 4), [omcRecords]);
  const playCountsByItem = useMemo(() => summarizeSongPlayCounts(songPlayEvents), [songPlayEvents]);
  const weakTransitionDrills = useMemo(() => {
    if (songScoreRecords.length === 0) return [];
    const diag = analyzeChordDiagnostics(songScoreRecords);
    return buildOmcDrillRecommendations(diag.weakTransitions, omcRecords, 2);
  }, [songScoreRecords, omcRecords]);

  const handleStartRoutine = () => {
    if (activeSessionRoutine) {
      const currentItem = getActiveRoutineItem(useRoutineSessionStore.getState());
      if (currentItem?.kind === 'song' && currentItem.config.songId) {
        navigate(`/songs/${currentItem.config.songId}`);
      } else if (currentItem?.kind === 'riff' && currentItem.config.riffId) {
        navigate(`/riffs/${currentItem.config.riffId}`);
      } else {
        navigate('/practice?tab=routines');
      }
      return;
    }
    if (!activeRoutine) return;
    startSession(activeRoutine);
    const first = activeRoutine.items[0];
    if (first?.kind === 'song' && first.config.songId) {
      navigate(`/songs/${first.config.songId}`);
    } else if (first?.kind === 'riff' && first.config.riffId) {
      navigate(`/riffs/${first.config.riffId}`);
    } else {
      navigate('/practice?tab=routines');
    }
  };

  // Ring geometry
  const ringR = 26;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc * (1 - goalPct / 100);

  return (
    <div className="space-y-8">
      {/* Primary Guitarist Workbench: Today's Routine + Next Lesson (No marketing hero / welcome fluff) */}
      <section className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
        {/* Active Daily Practice Routine */}
        <div className="flex min-w-0 flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-6">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
                  Buổi tập hôm nay
                </h1>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  {activeRoutine ? activeRoutine.name : 'Chưa chọn lịch tập'}
                </p>
              </div>

              {/* Compact Daily Goal Ring + Streak */}
              <div className="flex items-center gap-3">
                <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
                  <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90" aria-hidden="true">
                    <circle
                      cx={32}
                      cy={32}
                      r={ringR}
                      fill="none"
                      stroke="var(--bg-subtle)"
                      strokeWidth={6}
                    />
                    <circle
                      cx={32}
                      cy={32}
                      r={ringR}
                      fill="none"
                      stroke={goalPct >= 100 ? 'var(--status-intune)' : 'var(--accent-primary)'}
                      strokeWidth={6}
                      strokeLinecap="round"
                      strokeDasharray={ringCirc}
                      strokeDashoffset={ringOffset}
                    />
                  </svg>
                  <span className="font-mono-num absolute text-xs font-extrabold text-[var(--text-primary)]">
                    {todayMinutes}/{dailyGoalMinutes}p
                  </span>
                </div>
              </div>
            </div>

            {/* Routine Item List (Clean hairline rows, no nested cards) */}
            {activeRoutine && (
              <ol className="mt-5 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
                {activeRoutine.items.map((item, idx) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="font-mono-num w-5 text-xs font-bold text-[var(--text-secondary)]">
                        {idx + 1}.
                      </span>
                      <span className="truncate font-medium text-[var(--text-primary)]">{item.title}</span>
                    </div>
                    <span className="font-mono-num shrink-0 text-xs font-semibold text-[var(--text-secondary)]">
                      {formatDurationCompact(item.durationSeconds)}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--text-secondary)]">
              <div className="flex items-center gap-2">
                <Flame
                  size={18}
                  weight={streak.practicedToday ? 'fill' : 'regular'}
                  className={streak.practicedToday ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'}
                  aria-hidden="true"
                />
                <span>
                  Chuỗi <strong className="font-mono-num text-[var(--text-primary)]">{streak.currentStreak} ngày</strong>
                  {streak.practicedToday ? ' (đã giữ hôm nay)' : ' · tập ≥1 phút để giữ chuỗi'}
                </span>
              </div>
              <Link
                to="/practice?tab=log"
                className="text-xs font-bold text-[var(--accent-primary)] no-underline hover:underline"
              >
                Thống kê Ngày · Tháng · Năm →
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/practice?tab=routines"
                className="inline-flex min-h-11 items-center rounded-lg border border-[var(--border-strong)] px-3.5 text-sm font-semibold text-[var(--text-primary)] no-underline transition-colors hover:border-[var(--accent-primary)]"
              >
                Đổi lịch tập
              </Link>
              <button
                type="button"
                onClick={handleStartRoutine}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-5 text-sm font-bold text-[var(--accent-on-primary)] transition-colors hover:bg-[var(--accent-primary-hover)]"
              >
                <Play size={18} weight="fill" aria-hidden="true" />
                <span>{activeSessionRoutine ? 'Tiếp tục buổi tập' : 'Bắt đầu lịch tập'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Next Recommended Lesson Card with Tactile Chord Preview or Objectives */}
        {nextLesson && (
          <div className="flex min-w-0 flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-6">
            <div>
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--accent-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <BookOpenText size={16} aria-hidden="true" />
                  <span>
                    Grade {nextLesson.grade}
                    {nextLessonModule ? ` · ${getModuleShortLabel(nextLessonModule)}` : ''}
                  </span>
                </span>
                <span className="font-mono-num text-[var(--text-secondary)]">
                  ~{nextLesson.durationMinutes} phút
                </span>
              </div>

              <h2 className="mt-2 text-xl font-extrabold text-[var(--text-primary)]">{nextLesson.titleVi}</h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">{nextLesson.subtitleVi}</p>

              {/* Show up to 2 playable focus chords, or key lesson objectives for posture/theory lessons */}
              {nextLesson.focusChordIds.length > 0 ? (
                <div className="mt-4 flex flex-wrap items-center justify-center gap-4 rounded-xl bg-[var(--bg-subtle)]/75 py-3">
                  {nextLesson.focusChordIds.slice(0, 2).map((cid) => {
                    const chord = CHORD_MAP[cid];
                    if (!chord) return null;
                    return (
                      <ChordDiagram
                        key={cid}
                        chord={chord}
                        size="sm"
                        leftHanded={leftHanded}
                        showStrumButton
                      />
                    );
                  })}
                </div>
              ) : (
                <ul className="mt-4 space-y-1.5 rounded-xl bg-[var(--bg-subtle)]/75 p-3.5 text-xs leading-relaxed text-[var(--text-primary)]">
                  {nextLesson.objectivesVi.map((obj, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle size={15} className="mt-0.5 shrink-0 text-[var(--accent-secondary)]" aria-hidden="true" />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-5 flex items-center justify-between gap-3">
              <Link
                to="/learn"
                className="text-sm font-semibold text-[var(--text-secondary)] underline hover:text-[var(--text-primary)]"
              >
                Xem toàn bộ lộ trình
              </Link>
              <Link
                to={`/learn/${nextLesson.id}`}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-[var(--accent-secondary)] px-4 text-sm font-bold text-white no-underline transition-opacity hover:opacity-90"
              >
                <span>Vào bài học</span>
                <ArrowRight size={16} weight="bold" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Ready-to-Play Songs Section */}
      <section aria-labelledby="home-ready-songs-heading">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 id="home-ready-songs-heading" className="text-lg font-extrabold text-[var(--text-primary)]">
              Bài hát chơi được ngay ({allReadySongs.length} bài phù hợp hợp âm bạn đã biết)
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              to="/songs?mode=riffs"
              className="inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-[var(--accent-secondary)] no-underline hover:underline"
            >
              <Guitar size={16} aria-hidden="true" />
              <span>Easy Riffs — TAB ({RIFFS.length})</span>
            </Link>
            <Link
              to="/songs?readiness=ready"
              className="inline-flex min-h-9 items-center gap-1 text-sm font-semibold text-[var(--accent-primary)] no-underline hover:underline"
            >
              <span>Mở kho {SONGS.length} bài</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>

        {readySongs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)]/50 p-5 text-sm text-[var(--text-secondary)]">
            Học xong hợp âm <strong>A</strong> và <strong>D</strong> trong Module 1 (hoặc đánh dấu hợp âm đã biết ở Kho hợp âm) để mở khóa ngay các bài Play-Along đầu tiên.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {readySongs.map(({ song }) => {
              const stars = songMastery[song.id] ?? 0;
              return (
                <Link
                  key={song.id}
                  to={`/songs/${song.id}`}
                  className="group flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 no-underline transition-colors hover:border-[var(--accent-primary)]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                      <span className="font-semibold">
                        Grade {song.grade} · {song.style}
                      </span>
                      <span className="font-mono-num">
                        {song.bpm} BPM · {song.timeSignature}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-base font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)]">
                      {song.titleVi}
                    </h3>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {song.requiredChordIds.map((cid) => (
                        <span
                          key={cid}
                          className="font-mono-num rounded bg-[var(--status-intune-soft)] px-2 py-0.5 text-xs font-bold text-[var(--status-intune)]"
                        >
                          {cid}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-0.5 text-[var(--accent-primary)]" aria-label={`Đánh giá ${stars} trên 3 sao`}>
                        {[1, 2, 3].map((n) => (
                          <Star key={n} size={14} weight={n <= stars ? 'fill' : 'regular'} aria-hidden="true" />
                        ))}
                      </span>
                      <SongPlayCountBadge playCount={playCountsByItem.get(song.id)} includeTodayTitle={false} />
                    </div>
                    <span className="inline-flex items-center gap-1 font-bold text-[var(--accent-primary)]">
                      <MusicNotes size={14} aria-hidden="true" />
                      <span>Chơi Play-Along</span>
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
        {/* Quick Easy Riffs Strip (Seven Nation Army, Peter Gunn, Smoke on the Water...) */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-extrabold text-[var(--accent-secondary)]">
              <Guitar size={15} weight="fill" aria-hidden="true" />
              <span>Easy Riffs kinh điển (TAB 6 dây):</span>
            </span>
            {RIFFS.slice(0, 3).map((r) => (
              <Link
                key={r.id}
                to={`/riffs/${r.id}`}
                className="inline-flex min-h-8 items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 font-semibold text-[var(--text-primary)] no-underline transition-colors hover:border-[var(--accent-secondary)] hover:text-[var(--accent-secondary)]"
              >
                {r.titleVi.split('(')[0].trim()}
              </Link>
            ))}
          </div>
          <Link
            to="/songs?mode=riffs"
            className="text-xs font-bold text-[var(--accent-secondary)] no-underline hover:underline"
          >
            Xem cả {RIFFS.length} câu Riff →
          </Link>
        </div>
      </section>

      {/* Recent One-Minute Changes Personal Bests */}
      <section aria-labelledby="home-omc-heading" className="string-divider pt-6">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="home-omc-heading" className="text-lg font-extrabold text-[var(--text-primary)]">
            Kỷ lục One-Minute Changes
          </h2>
          <Link
            to="/practice?tab=omc"
            className="inline-flex min-h-9 items-center gap-1 text-sm font-semibold text-[var(--accent-primary)] no-underline hover:underline"
          >
            <span>Tập bấm giờ 60 giây</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        {weakTransitionDrills.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--status-warn)]/45 bg-[var(--status-warn-soft)]/55 px-4 py-3">
            <div className="text-xs">
              <strong className="text-[var(--text-primary)]">Cần khắc phục từ các lượt chấm Micro:</strong>{' '}
              <span className="text-[var(--text-secondary)]">
                {weakTransitionDrills
                  .map((d) => `${d.fromChordId} → ${d.toChordId} (${d.accuracyPct}%)`)
                  .join(' · ')}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {weakTransitionDrills.map((d) => (
                <Link
                  key={d.pairKey}
                  to={`/practice?tab=omc&a=${encodeURIComponent(d.chordA)}&b=${encodeURIComponent(d.chordB)}`}
                  className="font-mono-num inline-flex min-h-11 items-center gap-1 rounded-md border border-[var(--accent-primary)] bg-[var(--bg-surface)] px-3.5 text-xs font-bold text-[var(--accent-primary)] no-underline hover:bg-[var(--accent-soft)]"
                >
                  <Timer size={14} aria-hidden="true" />
                  <span>Luyện OMC {d.chordA} ↔ {d.chordB}</span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {omcSummaries.length === 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <div className="text-sm text-[var(--text-secondary)]">
              Chưa có lượt One-Minute Changes nào. Hãy thử lượt đầu tiên với cặp <strong className="text-[var(--text-primary)]">A ↔ D</strong> (mục tiêu chuẩn: 60 lần/phút).
            </div>
            <Link
              to="/practice?tab=omc"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-bold text-[var(--accent-on-primary)] no-underline hover:bg-[var(--accent-primary-hover)]"
            >
              <Timer size={16} aria-hidden="true" />
              <span>Thử ngay A ↔ D</span>
            </Link>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {omcSummaries.map((item) => {
              const official = item.best60;
              const shown = official ?? item.best30!;
              const isOfficial = Boolean(official);
              const reachedGoal = isOfficial ? shown.count >= 60 : shown.count >= 30;
              return (
                <Link
                  key={item.pairKey}
                  to={`/practice?tab=omc&a=${encodeURIComponent(item.chordA)}&b=${encodeURIComponent(item.chordB)}`}
                  className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 no-underline transition-colors hover:border-[var(--accent-primary)]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-base font-extrabold text-[var(--text-primary)]">
                      {item.chordA} ↔ {item.chordB}
                    </span>
                    {reachedGoal && (
                      <CheckCircle size={18} weight="fill" className="text-[var(--status-intune)]" aria-hidden="true" />
                    )}
                  </div>
                  <div className="mt-3 flex items-baseline gap-1.5">
                    <span className="font-mono-num text-3xl font-extrabold text-[var(--accent-primary)]">
                      {shown.count}
                    </span>
                    <span className="text-xs font-medium text-[var(--text-secondary)]">
                      lần / {isOfficial ? '60s' : '30s (nhanh)'}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-[var(--text-secondary)]">
                    {item.totalAttempts} lượt tập đã lưu
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
