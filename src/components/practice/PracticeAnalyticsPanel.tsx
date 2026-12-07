import { useCallback, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  CalendarBlank,
  CaretLeft,
  CaretRight,
  ChartBar,
  CheckCircle,
  Guitar,
  MusicNotes,
} from '@phosphor-icons/react';
import { getRiffById } from '../../data/riffs';
import { getAnySongMetaById } from '../../data/songLookup';
import { getSongRoutePath } from '../../data/songs';
import {
  addDaysISO,
  formatDurationCompact,
  getDailyPracticeSummary,
  getMonthlyPracticeSummary,
  getYearlyPracticeSummary,
  type PracticeAnalyticsScope,
  type PracticeItemResolver,
  type SongPeriodItemSummary,
  toLocalDateISO,
} from '../../domain/analytics';
import type { PracticeLog, SongPlayEvent } from '../../domain/types';

type AnalyticsPeriod = 'day' | 'month' | 'year';
const VALID_PERIODS: readonly AnalyticsPeriod[] = ['day', 'month', 'year'];

export interface PracticeAnalyticsPanelProps {
  practiceLogs: PracticeLog[];
  songPlayEvents: SongPlayEvent[];
  dailyGoalMinutes: number;
}

function formatDateVi(dateISO: string): string {
  const [y, m, d] = dateISO.split('-');
  return `${d}/${m}/${y}`;
}

function formatShortBarDuration(seconds: number): string {
  if (seconds <= 0) return '–';
  if (seconds >= 3600) {
    const h = Math.round((seconds / 3600) * 10) / 10;
    return `${h}g`;
  }
  const mins = Math.round(seconds / 60);
  if (mins >= 1) return `${mins}p`;
  return `${seconds}s`;
}

function SongBreakdownList({
  items,
  periodPlayLabel,
  emptyText,
}: {
  items: SongPeriodItemSummary[];
  periodPlayLabel: string;
  emptyText: string;
}) {
  const [expanded, setExpanded] = useState(false);
  if (items.length === 0) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)]/60 p-4 text-xs text-[var(--text-secondary)]">
        <span>{emptyText}</span>
        <Link
          to="/songs?readiness=ready"
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 text-xs font-bold text-[var(--accent-on-primary)] no-underline hover:bg-[var(--accent-primary-hover)]"
        >
          <MusicNotes size={15} weight="fill" aria-hidden="true" />
          <span>Mở Kho bài hát</span>
        </Link>
      </div>
    );
  }

  const visible = expanded ? items : items.slice(0, 8);
  const hiddenCount = items.length - visible.length;

  return (
    <div className="space-y-2">
      <ul className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5">
        {visible.map((item) => {
          const href = item.itemKind === 'riff' ? `/riffs/${item.itemId}` : getSongRoutePath(item.itemId);
          return (
            <li key={`${item.itemKind}:${item.itemId}`} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={href}
                    className="truncate text-sm font-bold text-[var(--text-primary)] no-underline hover:text-[var(--accent-primary)]"
                  >
                    {item.title}
                  </Link>
                  <span className="inline-flex items-center gap-1 rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--text-secondary)]">
                    {item.itemKind === 'riff' ? (
                      <>
                        <Guitar size={11} aria-hidden="true" />
                        <span>Easy Riff</span>
                      </>
                    ) : (
                      <>
                        <MusicNotes size={11} aria-hidden="true" />
                        <span>Bài hát</span>
                      </>
                    )}
                  </span>
                </div>
                {item.includedInRoutineSeconds > 0 && (
                  <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                    Gồm {formatDurationCompact(item.includedInRoutineSeconds)} tập trong Lịch tập
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-mono-num font-extrabold text-[var(--text-primary)]">
                  {item.durationSeconds > 0 ? formatDurationCompact(item.durationSeconds) : '0 giây'}
                </span>
                {item.playsInPeriod > 0 && (
                  <span className="font-mono-num inline-flex items-center gap-1 rounded bg-[var(--status-intune-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--status-intune)]">
                    <CheckCircle size={12} weight="fill" aria-hidden="true" />
                    <span>
                      {item.playsInPeriod} lần ({periodPlayLabel})
                    </span>
                  </span>
                )}
                {item.totalPlaysAllTime > 0 && (
                  <span className="font-mono-num text-[11px] font-semibold text-[var(--text-secondary)]">
                    Tổng {item.totalPlaysAllTime}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {hiddenCount > 0 && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="min-h-11 cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
        >
          Xem thêm {hiddenCount} bài khác
        </button>
      )}
      {expanded && items.length > 8 && (
        <button
          type="button"
          onClick={() => setExpanded(false)}
          className="min-h-11 cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          Thu gọn danh sách
        </button>
      )}
    </div>
  );
}

export function PracticeAnalyticsPanel({
  practiceLogs,
  songPlayEvents,
  dailyGoalMinutes,
}: PracticeAnalyticsPanelProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const todayISO = toLocalDateISO();
  const [currentYear, currentMonth] = todayISO.split('-').map(Number);

  const rawPeriod = searchParams.get('period');
  const period: AnalyticsPeriod = VALID_PERIODS.includes(rawPeriod as AnalyticsPeriod)
    ? (rawPeriod as AnalyticsPeriod)
    : 'day';
  const scope: PracticeAnalyticsScope = searchParams.get('scope') === 'songs' ? 'songs' : 'all';

  const [selectedDateISO, setSelectedDateISO] = useState(todayISO);
  const [selectedMonthYear, setSelectedMonthYear] = useState({ year: currentYear, month: currentMonth });
  const [selectedMonthDayISO, setSelectedMonthDayISO] = useState<string | null>(todayISO);
  const [selectedYear, setSelectedYear] = useState(currentYear);

  const setUrlParam = useCallback(
    (key: 'period' | 'scope', value: string) => {
      const next = new URLSearchParams(searchParams);
      next.set('tab', 'log');
      next.set(key, value);
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const resolveItem: PracticeItemResolver = useCallback((itemId: string) => {
    const song = getAnySongMetaById(itemId);
    if (song) return { title: song.titleVi, itemKind: 'song' };
    const riff = getRiffById(itemId);
    if (riff) return { title: riff.titleVi, itemKind: 'riff' };
    return undefined;
  }, []);

  const dailySummary = useMemo(
    () =>
      period === 'day'
        ? getDailyPracticeSummary(practiceLogs, songPlayEvents, selectedDateISO, scope, resolveItem)
        : null,
    [period, practiceLogs, songPlayEvents, selectedDateISO, scope, resolveItem],
  );

  const monthlySummary = useMemo(
    () =>
      period === 'month'
        ? getMonthlyPracticeSummary(
            practiceLogs,
            songPlayEvents,
            selectedMonthYear.year,
            selectedMonthYear.month,
            scope,
            resolveItem,
          )
        : null,
    [period, practiceLogs, songPlayEvents, selectedMonthYear.year, selectedMonthYear.month, scope, resolveItem],
  );

  const yearlySummary = useMemo(
    () =>
      period === 'year'
        ? getYearlyPracticeSummary(practiceLogs, songPlayEvents, selectedYear, scope, resolveItem)
        : null,
    [period, practiceLogs, songPlayEvents, selectedYear, scope, resolveItem],
  );

  // Pick a sensible active date inside the viewed month for inline day inspection
  const effectiveMonthInspectISO = useMemo(() => {
    if (!monthlySummary) return todayISO;
    const prefix = `${selectedMonthYear.year}-${String(selectedMonthYear.month).padStart(2, '0')}-`;
    if (selectedMonthDayISO && selectedMonthDayISO.startsWith(prefix)) {
      return selectedMonthDayISO;
    }
    if (todayISO.startsWith(prefix)) return todayISO;
    const lastActive = [...monthlySummary.days].reverse().find((d) => d.durationSeconds > 0 || d.songPlays > 0);
    return lastActive?.dateISO ?? monthlySummary.days[0]?.dateISO ?? todayISO;
  }, [monthlySummary, selectedMonthYear, selectedMonthDayISO, todayISO]);

  const monthInspectedDaySummary = useMemo(
    () =>
      period === 'month'
        ? getDailyPracticeSummary(practiceLogs, songPlayEvents, effectiveMonthInspectISO, scope, resolveItem)
        : null,
    [period, practiceLogs, songPlayEvents, effectiveMonthInspectISO, scope, resolveItem],
  );

  const shiftMonth = (delta: number) => {
    setSelectedMonthYear((prev) => {
      const dt = new Date(prev.year, prev.month - 1 + delta, 1);
      const nextY = dt.getFullYear();
      const nextM = dt.getMonth() + 1;
      if (nextY > currentYear || (nextY === currentYear && nextM > currentMonth)) {
        return prev;
      }
      return { year: nextY, month: nextM };
    });
  };

  const openMonthFromYear = (year: number, month: number) => {
    setSelectedMonthYear({ year, month });
    const monthPrefix = `${year}-${String(month).padStart(2, '0')}-`;
    setSelectedMonthDayISO(todayISO.startsWith(monthPrefix) ? todayISO : `${monthPrefix}01`);
    setUrlParam('period', 'month');
  };

  const openDayDetail = (dateISO: string) => {
    setSelectedDateISO(dateISO);
    setUrlParam('period', 'day');
  };

  const isViewingCurrentMonth =
    selectedMonthYear.year === currentYear && selectedMonthYear.month === currentMonth;
  const dailyGoalSeconds = dailyGoalMinutes * 60;
  const dailyGoalPct = dailySummary
    ? Math.min(100, Math.round((dailySummary.totalSeconds / dailyGoalSeconds) * 100))
    : 0;
  const monthlyGoalDays = monthlySummary
    ? monthlySummary.days.filter((d) => d.durationSeconds >= dailyGoalSeconds).length
    : 0;
  const monthlyMaxMin = monthlySummary
    ? Math.max(dailyGoalMinutes, ...monthlySummary.days.map((d) => d.minutes), 10)
    : dailyGoalMinutes;
  const monthlyGoalLineBottomPx = Math.round(20 + (dailyGoalMinutes / monthlyMaxMin) * 108);
  const yearlyMaxSec = yearlySummary
    ? Math.max(...yearlySummary.months.map((m) => m.durationSeconds), 600)
    : 600;

  return (
    <section
      aria-label="Tổng hợp thời gian luyện tập theo Ngày, Tháng và Năm"
      className="space-y-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5"
    >
      {/* Top Controls: Period tabs + Activity scope filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="mr-1 flex items-center gap-1.5 text-base font-extrabold text-[var(--text-primary)]">
            <ChartBar size={18} weight="fill" className="text-[var(--accent-primary)]" aria-hidden="true" />
            <span>Tổng hợp thời gian</span>
          </h2>
          <div
            role="tablist"
            aria-label="Chọn chu kỳ tổng hợp thời gian"
            className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5"
          >
            {(
              [
                { id: 'day', label: 'Theo Ngày' },
                { id: 'month', label: 'Theo Tháng' },
                { id: 'year', label: 'Theo Năm' },
              ] as const
            ).map((opt) => {
              const active = period === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setUrlParam('period', opt.id)}
                  className={`min-h-11 cursor-pointer rounded-md px-3 text-xs font-bold transition-colors ${
                    active
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div
          role="group"
          aria-label="Lọc phạm vi dữ liệu tổng hợp"
          className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5"
        >
          {(
            [
              { id: 'all', label: 'Tất cả hoạt động' },
              { id: 'songs', label: 'Chỉ bài hát & Riff' },
            ] as const
          ).map((opt) => {
            const active = scope === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setUrlParam('scope', opt.id)}
                className={`min-h-11 cursor-pointer rounded-md px-3 text-xs font-bold transition-colors ${
                  active
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ==================== VIEW 1: DAILY SUMMARY ==================== */}
      {period === 'day' && dailySummary && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedDateISO((d) => addDaysISO(d, -1))}
                aria-label="Xem ngày hôm trước"
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
              >
                <CaretLeft size={18} weight="bold" aria-hidden="true" />
              </button>

              <label className="relative inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs font-bold text-[var(--text-primary)]">
                <CalendarBlank size={16} className="text-[var(--accent-primary)]" aria-hidden="true" />
                <span>{selectedDateISO === todayISO ? `Hôm nay · ${formatDateVi(selectedDateISO)}` : formatDateVi(selectedDateISO)}</span>
                <input
                  type="date"
                  aria-label="Chọn ngày xem tổng hợp"
                  max={todayISO}
                  value={selectedDateISO}
                  onChange={(e) => {
                    if (e.target.value && e.target.value <= todayISO) {
                      setSelectedDateISO(e.target.value);
                    }
                  }}
                  className="font-mono-num ml-1 cursor-pointer rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-xs font-semibold text-[var(--text-primary)]"
                />
              </label>

              <button
                type="button"
                disabled={selectedDateISO >= todayISO}
                onClick={() =>
                  setSelectedDateISO((d) => {
                    const next = addDaysISO(d, 1);
                    return next <= todayISO ? next : d;
                  })
                }
                aria-label="Xem ngày kế tiếp"
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <CaretRight size={18} weight="bold" aria-hidden="true" />
              </button>

              {selectedDateISO !== todayISO && (
                <button
                  type="button"
                  onClick={() => setSelectedDateISO(todayISO)}
                  className="min-h-11 cursor-pointer rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-3 text-xs font-bold text-[var(--accent-primary)]"
                >
                  Hôm nay
                </button>
              )}
            </div>

            <span className="font-mono-num text-xs text-[var(--text-secondary)]">
              Mục tiêu ngày: {dailyGoalMinutes} phút
            </span>
          </div>

          {/* Daily KPI Row */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <div className="text-xs font-semibold text-[var(--text-secondary)]">
                {scope === 'songs' ? 'Thời gian chơi bài hát' : 'Tổng thời gian trong ngày'}
              </div>
              <div className="font-mono-num mt-1 text-2xl font-extrabold text-[var(--text-primary)]">
                {formatDurationCompact(dailySummary.totalSeconds)}
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                <div
                  className={`h-full rounded-full ${
                    dailyGoalPct >= 100 ? 'bg-[var(--status-intune)]' : 'bg-[var(--accent-primary)]'
                  }`}
                  style={{ width: `${dailyGoalPct}%` }}
                />
              </div>
              <div className="font-mono-num mt-1 text-[11px] font-semibold text-[var(--text-secondary)]">
                {dailyGoalPct}% mục tiêu ({dailyGoalMinutes} phút)
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <div className="text-xs font-semibold text-[var(--text-secondary)]">Số bài hát / Riff đã chơi</div>
              <div className="font-mono-num mt-1 text-2xl font-extrabold text-[var(--accent-primary)]">
                {dailySummary.distinctSongsCount}
              </div>
              <div className="mt-1 text-[11px] text-[var(--text-secondary)]">
                Tính cả bài có phát nhạc hoặc đã ấn tích
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <div className="text-xs font-semibold text-[var(--text-secondary)]">Lượt tích hoàn thành</div>
              <div className="font-mono-num mt-1 text-2xl font-extrabold text-[var(--status-intune)]">
                {dailySummary.totalSongPlays}
              </div>
              <div className="mt-1 text-[11px] text-[var(--text-secondary)]">
                Số lần ấn nút ✓ Đã chơi xong trong ngày
              </div>
            </div>
          </div>

          {/* Per-Song Breakdown for Selected Day */}
          <div className="space-y-2">
            <h3 className="text-xs font-extrabold text-[var(--text-secondary)]">
              Chi tiết từng bài hát &amp; Easy Riff ({dailySummary.songBreakdown.length})
            </h3>
            <SongBreakdownList
              items={dailySummary.songBreakdown}
              periodPlayLabel="ngày này"
              emptyText={`Chưa có thời gian phát hoặc lượt tích bài hát nào trong ngày ${formatDateVi(selectedDateISO)}.`}
            />
          </div>

          {/* Other Non-Song Activities on That Day */}
          {scope === 'all' && dailySummary.otherActivities.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-extrabold text-[var(--text-secondary)]">
                Hoạt động luyện tập khác trong ngày ({dailySummary.otherActivities.length})
              </h3>
              <ul className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5">
                {dailySummary.otherActivities.map((act) => (
                  <li key={act.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs">
                    <span className="font-semibold text-[var(--text-primary)]">{act.title}</span>
                    <span className="font-mono-num font-bold text-[var(--text-secondary)]">
                      {formatDurationCompact(act.durationSeconds)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* ==================== VIEW 2: MONTHLY SUMMARY ==================== */}
      {period === 'month' && monthlySummary && monthInspectedDaySummary && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Xem tháng trước"
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
              >
                <CaretLeft size={18} weight="bold" aria-hidden="true" />
              </button>

              <span className="font-mono-num inline-flex min-h-11 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 text-sm font-extrabold text-[var(--text-primary)]">
                Tháng {monthlySummary.month} / {monthlySummary.year}
              </span>

              <button
                type="button"
                disabled={isViewingCurrentMonth}
                onClick={() => shiftMonth(1)}
                aria-label="Xem tháng kế tiếp"
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <CaretRight size={18} weight="bold" aria-hidden="true" />
              </button>

              {!isViewingCurrentMonth && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMonthYear({ year: currentYear, month: currentMonth });
                    setSelectedMonthDayISO(todayISO);
                  }}
                  className="min-h-11 cursor-pointer rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-3 text-xs font-bold text-[var(--accent-primary)]"
                >
                  Tháng này
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[var(--status-intune)]" aria-hidden="true" />
                Đạt mục tiêu (≥{dailyGoalMinutes}p)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[var(--accent-primary)]" aria-hidden="true" />
                Có tập
              </span>
            </div>
          </div>

          {/* Monthly KPI Row */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Tổng thời gian tháng</div>
              <div className="font-mono-num mt-1 text-xl font-extrabold text-[var(--text-primary)]">
                {formatDurationCompact(monthlySummary.totalSeconds)}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Số ngày có tập</div>
              <div className="font-mono-num mt-1 text-xl font-extrabold text-[var(--accent-primary)]">
                {monthlySummary.activeDays}/{monthlySummary.daysInMonth}
              </div>
              <div className="font-mono-num text-[11px] text-[var(--text-secondary)]">
                {monthlyGoalDays} ngày đạt mục tiêu
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <div className="text-[11px] font-semibold text-[var(--text-secondary)]">TB / ngày tập</div>
              <div className="font-mono-num mt-1 text-xl font-extrabold text-[var(--text-primary)]">
                {monthlySummary.activeDays > 0
                  ? formatDurationCompact(monthlySummary.avgSecondsPerActiveDay)
                  : '0 giây'}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Lượt tích hoàn thành</div>
              <div className="font-mono-num mt-1 text-xl font-extrabold text-[var(--status-intune)]">
                {monthlySummary.totalSongPlays}
              </div>
            </div>
          </div>

          {/* Daily Bar Chart across Month (1..28/29/30/31) */}
          <div className="space-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span className="font-bold text-[var(--text-primary)]">
                Thời gian từng ngày (Ngày 1 → {monthlySummary.daysInMonth})
              </span>
              <span>Bấm vào cột ngày để xem chi tiết</span>
            </div>

            <div className="overflow-x-auto pb-1">
              <div className="relative min-w-[560px] pt-2">
                {/* Dashed Daily Goal Reference Line aligned to exact h-28 (108px inner + 20px base) bar track */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute right-0 left-0 border-t border-dashed border-[var(--status-intune)]/75"
                  style={{ bottom: `${monthlyGoalLineBottomPx}px` }}
                />

                <div
                  className="grid items-end gap-1"
                  style={{ gridTemplateColumns: `repeat(${monthlySummary.daysInMonth}, minmax(0, 1fr))` }}
                >
                  {monthlySummary.days.map((pt) => {
                    const heightPct =
                      pt.durationSeconds > 0
                        ? Math.max(8, Math.min(100, Math.round((pt.minutes / monthlyMaxMin) * 100)))
                        : 0;
                    const hitGoal = pt.durationSeconds >= dailyGoalSeconds;
                    const isSelected = pt.dateISO === effectiveMonthInspectISO;
                    const isToday = pt.dateISO === todayISO;
                    return (
                      <button
                        key={pt.dateISO}
                        type="button"
                        aria-pressed={isSelected}
                        aria-label={`Ngày ${pt.day}/${monthlySummary.month}: ${formatDurationCompact(pt.durationSeconds)}, ${pt.songPlays} lượt tích`}
                        title={`${formatDateVi(pt.dateISO)} (${pt.weekdayVi}): ${formatDurationCompact(pt.durationSeconds)}${
                          pt.songPlays > 0 ? ` · ${pt.songPlays} lượt tích` : ''
                        }`}
                        onClick={() => setSelectedMonthDayISO(pt.dateISO)}
                        className={`flex min-h-36 cursor-pointer flex-col items-center justify-end gap-1 rounded-md px-0.5 py-1 transition-colors ${
                          isSelected
                            ? 'bg-[var(--accent-soft)] ring-1 ring-[var(--accent-primary)]'
                            : 'hover:bg-[var(--bg-subtle)]'
                        }`}
                      >
                        <div className="flex h-28 w-full items-end rounded-sm bg-[var(--bg-subtle)]/70 p-0.5">
                          <div
                            className={`w-full rounded-sm transition-[height] duration-150 ${
                              hitGoal
                                ? 'bg-[var(--status-intune)]'
                                : pt.durationSeconds > 0
                                  ? 'bg-[var(--accent-primary)]'
                                  : 'bg-transparent'
                            }`}
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>
                        <span
                          className={`font-mono-num text-[10px] leading-none ${
                            isSelected || isToday
                              ? 'font-extrabold text-[var(--accent-primary)]'
                              : 'font-semibold text-[var(--text-secondary)]'
                          }`}
                        >
                          {pt.day}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Inline Selected Day Quick Preview inside Month View */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/55 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-extrabold text-[var(--text-primary)]">
                  Chi tiết ngày {formatDateVi(effectiveMonthInspectISO)}
                  {effectiveMonthInspectISO === todayISO ? ' (Hôm nay)' : ''}
                </div>
                <div className="font-mono-num mt-0.5 text-xs text-[var(--text-secondary)]">
                  Tổng: <strong className="text-[var(--text-primary)]">{formatDurationCompact(monthInspectedDaySummary.totalSeconds)}</strong>
                  {' · '}
                  {monthInspectedDaySummary.distinctSongsCount} bài hát
                  {' · '}
                  {monthInspectedDaySummary.totalSongPlays} lượt tích
                </div>
              </div>
              <button
                type="button"
                onClick={() => openDayDetail(effectiveMonthInspectISO)}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-lg border border-[var(--accent-primary)] bg-[var(--bg-surface)] px-3 text-xs font-bold text-[var(--accent-primary)] hover:bg-[var(--accent-soft)]"
              >
                <span>Xem đầy đủ ngày này</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>

            {monthInspectedDaySummary.songBreakdown.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {monthInspectedDaySummary.songBreakdown.slice(0, 6).map((item) => (
                  <Link
                    key={`${item.itemKind}:${item.itemId}`}
                    to={item.itemKind === 'riff' ? `/riffs/${item.itemId}` : getSongRoutePath(item.itemId)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] no-underline hover:border-[var(--accent-primary)]"
                  >
                    <span className="truncate max-w-44">{item.title}</span>
                    <span className="font-mono-num text-[11px] font-bold text-[var(--accent-primary)]">
                      {formatDurationCompact(item.durationSeconds)}
                    </span>
                    {item.playsInPeriod > 0 && (
                      <span className="font-mono-num text-[11px] font-bold text-[var(--status-intune)]">
                        ✓{item.playsInPeriod}
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Monthly Song Breakdown */}
          <div className="space-y-2">
            <h3 className="text-xs font-extrabold text-[var(--text-secondary)]">
              Bài hát &amp; Easy Riff trong Tháng {monthlySummary.month}/{monthlySummary.year} ({monthlySummary.songBreakdown.length})
            </h3>
            <SongBreakdownList
              items={monthlySummary.songBreakdown}
              periodPlayLabel={`T${monthlySummary.month}`}
              emptyText={`Chưa có bài hát hoặc Easy Riff nào được tập trong Tháng ${monthlySummary.month}/${monthlySummary.year}.`}
            />
          </div>
        </div>
      )}

      {/* ==================== VIEW 3: YEARLY SUMMARY ==================== */}
      {period === 'year' && yearlySummary && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedYear((y) => y - 1)}
                aria-label="Xem năm trước"
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
              >
                <CaretLeft size={18} weight="bold" aria-hidden="true" />
              </button>

              <span className="font-mono-num inline-flex min-h-11 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 text-sm font-extrabold text-[var(--text-primary)]">
                Năm {yearlySummary.year}
              </span>

              <button
                type="button"
                disabled={selectedYear >= currentYear}
                onClick={() => setSelectedYear((y) => Math.min(currentYear, y + 1))}
                aria-label="Xem năm kế tiếp"
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <CaretRight size={18} weight="bold" aria-hidden="true" />
              </button>

              {selectedYear !== currentYear && (
                <button
                  type="button"
                  onClick={() => setSelectedYear(currentYear)}
                  className="min-h-11 cursor-pointer rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-3 text-xs font-bold text-[var(--accent-primary)]"
                >
                  Năm nay
                </button>
              )}
            </div>

            <span className="text-xs text-[var(--text-secondary)]">
              Bấm vào cột tháng bất kỳ để xem từng ngày trong tháng đó
            </span>
          </div>

          {/* Yearly KPI Row */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Tổng thời gian năm</div>
              <div className="font-mono-num mt-1 text-xl font-extrabold text-[var(--text-primary)]">
                {formatDurationCompact(yearlySummary.totalSeconds)}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Số ngày có tập</div>
              <div className="font-mono-num mt-1 text-xl font-extrabold text-[var(--accent-primary)]">
                {yearlySummary.activeDays} ngày
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Tháng tập nhiều nhất</div>
              <div className="font-mono-num mt-1 text-base font-extrabold text-[var(--text-primary)]">
                {yearlySummary.bestMonth
                  ? `Tháng ${yearlySummary.bestMonth.month} · ${formatDurationCompact(yearlySummary.bestMonth.durationSeconds)}`
                  : '—'}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Lượt tích hoàn thành</div>
              <div className="font-mono-num mt-1 text-xl font-extrabold text-[var(--status-intune)]">
                {yearlySummary.totalSongPlays}
              </div>
            </div>
          </div>

          {/* 12-Month Bar Chart */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="overflow-x-auto pb-1">
              <div className="grid min-w-[500px] grid-cols-12 items-end gap-1.5 pt-2">
                {yearlySummary.months.map((m) => {
                  const heightPct =
                    m.durationSeconds > 0
                      ? Math.max(10, Math.min(100, Math.round((m.durationSeconds / yearlyMaxSec) * 100)))
                      : 0;
                  const isBest = yearlySummary.bestMonth?.month === m.month;
                  const isFuture = selectedYear === currentYear && m.month > currentMonth;
                  return (
                    <button
                      key={m.month}
                      type="button"
                      disabled={isFuture}
                      onClick={() => openMonthFromYear(selectedYear, m.month)}
                      aria-label={`Tháng ${m.month}/${selectedYear}: ${formatDurationCompact(m.durationSeconds)}, ${m.activeDays} ngày tập, ${m.songPlays} lượt tích`}
                      title={`Tháng ${m.month}/${selectedYear}: ${formatDurationCompact(m.durationSeconds)} · ${m.activeDays} ngày tập · ${m.songPlays} lượt tích`}
                      className="flex min-h-40 cursor-pointer flex-col items-center justify-end gap-1 rounded-lg px-1 py-1.5 transition-colors hover:bg-[var(--bg-subtle)] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <span className="font-mono-num text-[10px] font-bold text-[var(--text-secondary)]">
                        {formatShortBarDuration(m.durationSeconds)}
                      </span>
                      <div className="flex h-24 w-full items-end rounded-md bg-[var(--bg-subtle)] p-0.5">
                        <div
                          className={`w-full rounded-sm transition-[height] duration-150 ${
                            isBest
                              ? 'bg-[var(--status-intune)]'
                              : m.durationSeconds > 0
                                ? 'bg-[var(--accent-primary)]'
                                : 'bg-transparent'
                          }`}
                          style={{ height: `${heightPct}%` }}
                        />
                      </div>
                      <span className="font-mono-num text-xs font-extrabold text-[var(--text-primary)]">
                        {m.labelVi}
                      </span>
                      <span className="font-mono-num text-[10px] text-[var(--text-secondary)]">
                        {m.activeDays > 0 ? `${m.activeDays}ng` : '–'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Yearly Breakdown: Active Months + Top Songs */}
          <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="space-y-2">
              <h3 className="text-xs font-extrabold text-[var(--text-secondary)]">
                Các tháng có hoạt động trong năm {yearlySummary.year}
              </h3>
              {yearlySummary.months.every((m) => m.durationSeconds === 0 && m.songPlays === 0) ? (
                <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)]/60 p-4 text-xs text-[var(--text-secondary)]">
                  Chưa có dữ liệu luyện tập nào trong năm {yearlySummary.year}.
                </div>
              ) : (
                <ul className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5">
                  {yearlySummary.months
                    .filter((m) => m.durationSeconds > 0 || m.songPlays > 0)
                    .map((m) => (
                      <li key={m.month} className="py-2">
                        <button
                          type="button"
                          onClick={() => openMonthFromYear(selectedYear, m.month)}
                          className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 text-left text-xs transition-colors hover:text-[var(--accent-primary)]"
                        >
                          <div>
                            <span className="font-bold text-[var(--text-primary)]">
                              Tháng {m.month}/{yearlySummary.year}
                            </span>
                            <span className="font-mono-num ml-2 text-[11px] text-[var(--text-secondary)]">
                              {m.activeDays} ngày tập
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono-num font-extrabold text-[var(--text-primary)]">
                              {formatDurationCompact(m.durationSeconds)}
                            </span>
                            {m.songPlays > 0 && (
                              <span className="font-mono-num rounded bg-[var(--status-intune-soft)] px-1.5 py-0.5 text-[11px] font-bold text-[var(--status-intune)]">
                                ✓ {m.songPlays}
                              </span>
                            )}
                            <ArrowRight size={13} className="text-[var(--text-secondary)]" aria-hidden="true" />
                          </div>
                        </button>
                      </li>
                    ))}
                </ul>
              )}
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-extrabold text-[var(--text-secondary)]">
                Top bài hát &amp; Easy Riff năm {yearlySummary.year} ({yearlySummary.songBreakdown.length})
              </h3>
              <SongBreakdownList
                items={yearlySummary.songBreakdown}
                periodPlayLabel={`${yearlySummary.year}`}
                emptyText={`Chưa có bài hát hoặc Easy Riff nào được tập trong năm ${yearlySummary.year}.`}
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
