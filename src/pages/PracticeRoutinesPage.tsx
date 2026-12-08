import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  ListChecks,
  MagnifyingGlass,
  MusicNotes,
  PencilSimple,
  Play,
  Target,
  WarningCircle,
} from '@phosphor-icons/react';
import {
  APK_EXERCISE_DEFS,
  APK_ROUTINES,
  getApkRoutine,
  getApkStep,
  type ApkExerciseDef,
} from '../data/apkLearningPath';
import {
  buildPracticeRoutineFromApk,
  parseApkPracticeBlock,
  resolveApkSongTarget,
} from '../domain/apkRoutineHelper';
import { formatDurationCompact } from '../domain/analytics';
import type { PracticeRoutine } from '../domain/types';
import { useAppStore } from '../state/useAppStore';
import { useRoutineSessionStore } from '../state/useRoutineSessionStore';
import { ApkRichText } from '../components/apk/ApkRichText';

type RoutinePageTab = 'apk' | 'exercises' | 'custom';
const VALID_TABS: readonly RoutinePageTab[] = ['apk', 'exercises', 'custom'];

const ORDERED_APK_ROUTINES = Object.values(APK_ROUTINES).sort((a, b) => {
  const num = (s: string) => Number(/\d+/.exec(s)?.[0] ?? 0);
  return num(a.secondaryTitle) - num(b.secondaryTitle) || a.step.localeCompare(b.step);
});

const EXERCISE_CATEGORY_GROUPS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'OneMinuteChanges', label: 'Đổi hợp âm 1 phút' },
  { id: 'ChordPerfect', label: 'Chord Perfect' },
  { id: 'ChordStudy', label: 'Nghiên cứu hợp âm' },
  { id: 'justin.activity.StrummingExercise', label: 'Quạt chả (Strumming)' },
  { id: 'Scale', label: 'Âm giai (Scales)' },
  { id: 'other', label: 'Kỹ thuật & Blues' },
] as const;

const KNOWN_MAIN_CATEGORIES = new Set([
  'OneMinuteChanges',
  'ChordPerfect',
  'ChordStudy',
  'justin.activity.StrummingExercise',
  'Scale',
]);

function resolveExerciseAction(def: ApkExerciseDef): { to: string; label: string } {
  if (def.category === 'OneMinuteChanges' || def.category === 'PerfectFastChanges') {
    const a = def.items?.[0];
    const b = def.items?.[1];
    return {
      to: a && b ? `/practice?tab=omc&a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}` : '/practice?tab=omc',
      label: 'Luyện OMC',
    };
  }
  if (def.category === 'ChordPerfect') {
    const c = def.items?.[0];
    return {
      to: c ? `/practice?tab=chord-perfect&chord=${encodeURIComponent(c)}` : '/practice?tab=chord-perfect',
      label: 'Luyện Chord Perfect',
    };
  }
  if (def.category === 'justin.activity.StrummingExercise') {
    return { to: '/tools?tab=strumming', label: 'Xem Điệu quạt' };
  }
  return { to: '/tools?tab=metronome', label: 'Mở Metronome' };
}

export function PracticeRoutinesPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const routines = useAppStore((s) => s.routines);
  const activeRoutineId = useAppStore((s) => s.profile.activeRoutineId);
  const setActiveRoutine = useAppStore((s) => s.setActiveRoutine);
  const startSession = useRoutineSessionStore((s) => s.startSession);

  const rawTab = searchParams.get('tab');
  const activeTab: RoutinePageTab = VALID_TABS.includes(rawTab as RoutinePageTab)
    ? (rawTab as RoutinePageTab)
    : 'apk';

  const rawStep = searchParams.get('step');
  const selectedRoutine =
    (rawStep ? getApkRoutine(rawStep) : undefined) ?? ORDERED_APK_ROUTINES[0];
  const selectedWorkoutStep = selectedRoutine ? getApkStep(selectedRoutine.step) : undefined;

  const [exQuery, setExQuery] = useState('');
  const [exCat, setExCat] = useState<string>('all');

  const setParams = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(patch)) {
      if (!v) next.delete(k);
      else next.set(k, v);
    }
    setSearchParams(next, { replace: true });
  };

  const parsedExercisesInSelected = useMemo(() => {
    if (!selectedRoutine) return [];
    return selectedRoutine.blocks
      .filter((b) => b.type === 'practice')
      .map((block) => ({
        block,
        parsed: parseApkPracticeBlock(block, selectedWorkoutStep),
      }));
  }, [selectedRoutine, selectedWorkoutStep]);

  const totalRoutineSeconds = useMemo(
    () => parsedExercisesInSelected.reduce((sum, item) => sum + item.parsed.durationSeconds, 0),
    [parsedExercisesInSelected],
  );

  const milestoneSongs = useMemo(() => {
    if (!selectedRoutine) return [];
    return selectedRoutine.blocks
      .filter((b) => b.type === 'song')
      .map((block) => ({
        block,
        resolved: resolveApkSongTarget(block.songId),
      }));
  }, [selectedRoutine]);

  const headingBlocks = useMemo(() => {
    if (!selectedRoutine) return [];
    return selectedRoutine.blocks.filter((b) => b.type === 'heading');
  }, [selectedRoutine]);

  const filteredExerciseDefs = useMemo(() => {
    const q = exQuery.trim().toLowerCase();
    return APK_EXERCISE_DEFS.filter((d) => {
      const cat = d.category ?? '';
      if (exCat === 'other') {
        if (KNOWN_MAIN_CATEGORIES.has(cat)) return false;
      } else if (exCat !== 'all' && cat !== exCat) {
        return false;
      }
      if (!q) return true;
      const hay = `${d.title} ${d.subtitle} ${d.description} ${(d.items ?? []).join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [exQuery, exCat]);

  const handleLaunchApkRoutine = () => {
    if (!selectedRoutine) return;
    const built = buildPracticeRoutineFromApk(selectedRoutine, selectedWorkoutStep);
    if (built.items.length === 0) return;
    startSession(built);
    navigate('/practice?tab=routines');
  };

  const handleLaunchUserRoutine = (routine: PracticeRoutine) => {
    void setActiveRoutine(routine.id);
    startSession(routine);
    const first = routine.items[0];
    if (first?.kind === 'song' && first.config.songId) {
      navigate(`/songs/${first.config.songId}`);
      return;
    }
    navigate('/practice?tab=routines');
  };

  return (
    <div className="space-y-6">
      <header className="border-b border-[var(--border-subtle)] pb-4">
        <div className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold text-[var(--accent-primary)]">
          <ListChecks size={15} weight="fill" aria-hidden="true" />
          <span>Practice Routine · Tách riêng từ giáo trình APK</span>
        </div>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          Lịch tập hằng ngày &amp; Thư viện bài tập
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-[var(--text-secondary)]">
          Trọn bộ {ORDERED_APK_ROUTINES.length} lịch tập chuẩn từng Module (Module 1 → Module 14 từ{' '}
          <code className="font-mono-num">practiceroutine_v4</code>), {APK_EXERCISE_DEFS.length} định nghĩa bài tập kỹ thuật và các lịch tập cá nhân kèm Timer đếm giờ.
        </p>

        <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Phân mục Lịch tập">
          {(
            [
              { id: 'apk', label: `Lịch tập 14 Module (${ORDERED_APK_ROUTINES.length})` },
              { id: 'exercises', label: `Thư viện bài tập (${APK_EXERCISE_DEFS.length})` },
              { id: 'custom', label: `Lịch tập cá nhân (${routines.length})` },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setParams({ tab: tab.id })}
                className={`min-h-11 cursor-pointer rounded-lg border px-4 text-sm font-bold transition-colors ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* ==================== TAB 1: 14 OFFICIAL MODULE PRACTICE ROUTINES ==================== */}
      {activeTab === 'apk' && selectedRoutine && (
        <div className="space-y-5">
          {/* Module Selector Strip */}
          <div
            className="flex flex-wrap gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
            role="navigation"
            aria-label="Chọn lịch tập theo Module"
          >
            {ORDERED_APK_ROUTINES.map((r) => {
              const active = r.step === selectedRoutine.step;
              const modNum = /\d+/.exec(r.secondaryTitle)?.[0] ?? r.secondaryTitle;
              return (
                <button
                  key={r.step}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setParams({ tab: 'apk', step: r.step })}
                  className={`min-h-10 cursor-pointer rounded-lg border px-3 text-xs font-bold transition-colors ${
                    active
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  Module {modNum}
                </button>
              );
            })}
          </div>

          {/* Selected Routine Detail */}
          <section className="space-y-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                  <span className="rounded-md bg-[var(--accent-soft)] px-2.5 py-0.5 text-[var(--accent-primary)]">
                    {selectedRoutine.secondaryTitle}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[var(--text-secondary)]">
                    <Clock size={13} aria-hidden="true" />
                    <span className="font-mono-num">
                      ~{Math.max(1, Math.round(totalRoutineSeconds / 60))} phút ({parsedExercisesInSelected.length} bài)
                    </span>
                  </span>
                </div>
                <h2 className="text-xl font-extrabold text-[var(--text-primary)]">
                  {selectedRoutine.secondaryTitle} — {selectedRoutine.primaryTitle}
                </h2>
                {selectedWorkoutStep?.summary && (
                  <p className="max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)]">
                    {selectedWorkoutStep.summary}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handleLaunchApkRoutine}
                className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 text-sm font-bold text-[var(--accent-on-primary)] transition-colors hover:bg-[var(--accent-primary-hover)]"
              >
                <Play size={17} weight="fill" aria-hidden="true" />
                <span>Chạy Timer Lịch tập này</span>
              </button>
            </div>

            {/* Goals & Warnings */}
            {(headingBlocks.length > 0 || selectedWorkoutStep?.info || selectedWorkoutStep?.alert) && (
              <div className="grid gap-3 md:grid-cols-2">
                {headingBlocks[0]?.description && (
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
                    <div className="mb-1.5 text-xs font-extrabold uppercase tracking-wide text-[var(--accent-primary)]">
                      {headingBlocks[0].content ?? 'Mục tiêu luyện tập'}
                    </div>
                    <ApkRichText
                      text={headingBlocks[0].description}
                      className="text-sm leading-relaxed text-[var(--text-primary)]"
                    />
                  </div>
                )}

                {(selectedWorkoutStep?.info || selectedWorkoutStep?.alert) && (
                  <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 text-xs leading-relaxed">
                    {selectedWorkoutStep?.info && (
                      <p className="font-medium text-[var(--text-primary)]">
                        <strong className="text-[var(--accent-secondary)]">Lời khuyên thời lượng: </strong>
                        {selectedWorkoutStep.info}
                      </p>
                    )}
                    {selectedWorkoutStep?.alert && (
                      <p className="flex items-start gap-1.5 font-semibold text-[var(--status-warn)]">
                        <WarningCircle size={15} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
                        <span>{selectedWorkoutStep.alert}</span>
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Daily Practice Drill Steps */}
            <div className="space-y-2.5">
              <h3 className="text-sm font-extrabold uppercase tracking-wide text-[var(--text-secondary)]">
                Các bài tập trong buổi ({parsedExercisesInSelected.length})
              </h3>
              <ol className="space-y-2.5">
                {parsedExercisesInSelected.map(({ block, parsed }, idx) => (
                  <li
                    key={`${block.title}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-num inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-extrabold text-[var(--accent-primary)]">
                          {idx + 1}
                        </span>
                        <span className="text-sm font-extrabold text-[var(--text-primary)]">
                          {block.title}
                        </span>
                        {block.subtitle && (
                          <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-semibold text-[var(--text-secondary)]">
                            {block.subtitle}
                          </span>
                        )}
                        <span className="font-mono-num text-xs font-bold text-[var(--accent-secondary)]">
                          {formatDurationCompact(parsed.durationSeconds)}
                        </span>
                      </div>
                      {parsed.exerciseDef?.description && (
                        <p className="pl-8 text-xs leading-relaxed text-[var(--text-secondary)]">
                          {parsed.exerciseDef.description}
                        </p>
                      )}
                    </div>

                    <Link
                      to={parsed.actionPath}
                      className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-bold text-[var(--text-primary)] no-underline transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                    >
                      <Target size={14} aria-hidden="true" />
                      <span>{parsed.actionLabel}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </div>

            {/* Ready to Move On Milestone Songs */}
            {milestoneSongs.length > 0 && (
              <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold uppercase tracking-wide text-[var(--status-intune)]">
                    {headingBlocks[1]?.content ?? 'Bài kiểm tra sẵn sàng lên cấp'}
                  </h3>
                  {headingBlocks[1]?.description && (
                    <span className="text-xs text-[var(--text-secondary)]">
                      {headingBlocks[1].description}
                    </span>
                  )}
                </div>

                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {milestoneSongs.map(({ block, resolved }, idx) =>
                    resolved.url ? (
                      <Link
                        key={`${block.title}-${idx}`}
                        to={resolved.url}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-xs font-bold text-[var(--text-primary)] no-underline transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <MusicNotes size={15} className="shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
                          <span className="truncate">{resolved.meta?.titleVi ?? block.title}</span>
                        </span>
                        <ArrowRight size={14} className="shrink-0 opacity-70" aria-hidden="true" />
                      </Link>
                    ) : (
                      <div
                        key={`${block.title}-${idx}`}
                        className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs font-semibold text-[var(--text-secondary)]"
                      >
                        <MusicNotes size={15} className="shrink-0 opacity-60" aria-hidden="true" />
                        <span className="truncate">{block.title}</span>
                      </div>
                    ),
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ==================== TAB 2: 93 APK EXERCISE DEFINITIONS ==================== */}
      {activeTab === 'exercises' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <div className="relative min-w-60 flex-1">
              <label htmlFor="apk-exercise-search" className="sr-only">
                Tìm bài tập kỹ thuật
              </label>
              <MagnifyingGlass
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
              />
              <input
                id="apk-exercise-search"
                type="search"
                value={exQuery}
                onChange={(e) => setExQuery(e.target.value)}
                placeholder="Tìm tên bài tập, điệu quạt, âm giai hoặc hợp âm..."
                className="min-h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] py-1.5 pl-9 pr-3 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {EXERCISE_CATEGORY_GROUPS.map((g) => {
                const active = exCat === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setExCat(g.id)}
                    className={`min-h-9 cursor-pointer rounded-full border px-3 text-xs font-bold transition-colors ${
                      active
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {g.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredExerciseDefs.map((def, idx) => {
              const action = resolveExerciseAction(def);
              return (
                <article
                  key={`${def.title}-${def.subtitle}-${idx}`}
                  className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                      <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 text-[var(--accent-primary)]">
                        {def.subtitle}
                      </span>
                      {def.duration && (
                        <span className="font-mono-num text-[var(--text-secondary)]">
                          {def.duration} phút
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 text-base font-extrabold text-[var(--text-primary)]">
                      {def.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {def.description}
                    </p>
                    {def.items && def.items.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1">
                        {def.items.slice(0, 8).map((item) => (
                          <span
                            key={item}
                            className="font-mono-num rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] font-bold text-[var(--text-primary)]"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-3 border-t border-[var(--border-subtle)] pt-2.5">
                    <Link
                      to={action.to}
                      className="inline-flex min-h-9 items-center gap-1.5 text-xs font-bold text-[var(--accent-primary)] no-underline hover:underline"
                    >
                      <span>{action.label}</span>
                      <ArrowRight size={13} aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== TAB 3: CUSTOM & PRESET USER ROUTINES ==================== */}
      {activeTab === 'custom' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <div>
              <h2 className="text-base font-extrabold text-[var(--text-primary)]">
                Lịch tập cài sẵn theo giáo trình Grade 1–3 &amp; Lịch tự tạo
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Khởi chạy ngay kèm thanh Timer nổi, hoặc sang màn hình quản lý để tạo/chỉnh sửa từng mục tập.
              </p>
            </div>
            <Link
              to="/practice?tab=routines"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 text-xs font-bold text-[var(--text-primary)] no-underline hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
            >
              <PencilSimple size={15} aria-hidden="true" />
              <span>Quản lý / Tạo lịch mới</span>
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {routines.map((r) => {
              const totalSec = r.items.reduce((acc, it) => acc + it.durationSeconds, 0);
              const isSelected = r.id === activeRoutineId;
              return (
                <article
                  key={r.id}
                  className={`flex flex-col justify-between rounded-2xl border bg-[var(--bg-surface)] p-5 ${
                    isSelected ? 'border-[var(--accent-primary)]' : 'border-[var(--border-subtle)]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wide text-[var(--text-secondary)]">
                          {r.isDefault ? 'Preset giáo trình' : 'Lịch cá nhân'}
                        </span>
                        <h3 className="text-base font-extrabold text-[var(--text-primary)]">{r.name}</h3>
                      </div>
                      <span className="font-mono-num shrink-0 rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-bold text-[var(--text-primary)]">
                        {formatDurationCompact(totalSec)}
                      </span>
                    </div>

                    <ul className="mt-3 space-y-1 text-xs text-[var(--text-secondary)]">
                      {r.items.map((item) => (
                        <li key={item.id} className="flex justify-between gap-2">
                          <span className="truncate">• {item.title}</span>
                          <span className="font-mono-num shrink-0 font-semibold">
                            {formatDurationCompact(item.durationSeconds)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-4 border-t border-[var(--border-subtle)] pt-3">
                    <button
                      type="button"
                      onClick={() => handleLaunchUserRoutine(r)}
                      className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 text-xs font-bold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)]"
                    >
                      <Play size={15} weight="fill" aria-hidden="true" />
                      <span>Bắt đầu lịch tập này</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
