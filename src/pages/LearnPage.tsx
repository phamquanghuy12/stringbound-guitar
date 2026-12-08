import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BookOpenText,
  CaretDown,
  CheckCircle,
  Circle,
  Guitar,
  ListChecks,
  Metronome,
  MusicNotes,
  Play,
  Target,
  WaveSine,
  Wrench,
} from '@phosphor-icons/react';
import {
  DEFAULT_ROUTINES,
  GRADES,
  LESSONS,
  LESSON_MAP,
  MODULE_MAP,
  getModuleShortLabel,
} from '../data/curriculum';
import {
  APK_MODULES,
  getApkStep,
  type ApkBlock,
  type ApkModule,
} from '../data/apkLearningPath';
import { getRiffsByModuleId } from '../data/riffs';
import { getSongsByModuleId } from '../data/songs';
import {
  extractModuleSectionsWithoutVideos,
  getApkModuleGrade,
  parseApkPracticeBlock,
  resolveApkRiffId,
  resolveApkSongTarget,
} from '../domain/apkRoutineHelper';
import { getModuleProgress, getNextRecommendedLesson } from '../domain/analytics';
import type { GradeId } from '../domain/types';
import { useAppStore } from '../state/useAppStore';
import { ApkRichText } from '../components/apk/ApkRichText';

type LearnViewFilter = 'all' | '1' | '2' | '3' | 'vn';
const VALID_VIEWS: readonly LearnViewFilter[] = ['all', '1', '2', '3', 'vn'];

const APK_GRADE_META: Record<
  GradeId,
  { title: string; subtitle: string }
> = {
  1: {
    title: 'Grade 1 — Nhập môn chuẩn JustinGuitar (Quickstart → Module 7)',
    subtitle: 'Lên dây, 8 hợp âm mở (A, D, E, Em, Am, Dm, C, G), nhịp 4/4 – 3/4 – 6/8, Old Faithful & câu Riff 1–3 dây.',
  },
  2: {
    title: 'Grade 2 — Củng cố nhịp điệu, F Barre & Blues (Module 8 → Module 14)',
    subtitle: 'Stuck 3&4 chords, hợp âm F, Am/Em Pentatonic, Fingerstyle P-i-m-a, Power Chords, 12-Bar Blues & Slash chords.',
  },
  3: {
    title: 'Grade 3 — Nền tảng biểu cảm & Nghe cảm âm (Module 15 → Module 22)',
    subtitle: 'Finger Gym, ghép giai điệu trên hợp âm, Open Tunings, vừa đàn vừa hát, hợp âm theo giọng & Double Strumming.',
  },
};

function summarizeModuleNonVideoCounts(mod: ApkModule) {
  let practice = 0;
  let song = 0;
  let riff = 0;
  let hasRoutine = false;
  for (const b of mod.blocks) {
    if (b.type === 'practice') practice += 1;
    else if (b.type === 'song') song += 1;
    else if (b.type === 'you_can_play') song += b.songIds?.length ?? 0;
    else if (b.type === 'riff') riff += 1;
    else if (b.type === 'routine') hasRoutine = true;
  }
  return { practice, song, riff, hasRoutine };
}

function getInteractiveModuleForApk(apkModuleId: number): string | null {
  if (apkModuleId >= 0 && apkModuleId <= 7) return `g1-m${apkModuleId}`;
  if (apkModuleId === 9) return 'g2-m6';
  if (apkModuleId === 12) return 'g2-m5';
  if (apkModuleId === 13) return 'g2-m4';
  if (apkModuleId >= 15 && apkModuleId <= 17) return 'g3-m7';
  if (apkModuleId >= 18) return 'g3-m8';
  return null;
}

function ApkModuleBlockItem({
  block,
  moduleId,
}: {
  block: ApkBlock;
  moduleId: number;
}) {
  const step = block.step ? getApkStep(block.step) : undefined;

  if (block.type === 'heading') {
    return (
      <div className="pt-1">
        <h4 className="text-sm font-extrabold text-[var(--text-primary)]">{block.content}</h4>
        {block.description && (
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{block.description}</p>
        )}
      </div>
    );
  }

  if (block.type === 'practice') {
    const parsed = parseApkPracticeBlock(block, step);
    return (
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Target size={15} className="shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
            <span className="text-sm font-bold text-[var(--text-primary)]">{block.title}</span>
            {block.subtitle && (
              <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                {block.subtitle}
              </span>
            )}
            {block.duration && (
              <span className="font-mono-num text-xs font-semibold text-[var(--text-secondary)]">
                {block.duration}
              </span>
            )}
          </div>
          {parsed.exerciseDef?.description && (
            <p className="mt-1 pl-6 text-xs leading-relaxed text-[var(--text-secondary)]">
              {parsed.exerciseDef.description}
            </p>
          )}
        </div>
        <Link
          to={parsed.actionPath}
          className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-bold text-[var(--text-primary)] no-underline hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
        >
          <span>{parsed.actionLabel}</span>
          <ArrowRight size={13} aria-hidden="true" />
        </Link>
      </div>
    );
  }

  if (block.type === 'riff') {
    const riffId = resolveApkRiffId(moduleId, block);
    const content = (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5">
        <span className="flex min-w-0 items-center gap-2">
          <Guitar size={15} className="shrink-0 text-[var(--accent-secondary)]" aria-hidden="true" />
          <span className="min-w-0">
            <span className="block text-sm font-bold text-[var(--text-primary)]">{block.title}</span>
            {block.subtitle && (
              <span className="block text-xs text-[var(--text-secondary)]">{block.subtitle}</span>
            )}
          </span>
        </span>
        <span className="inline-flex items-center gap-2 text-xs font-bold text-[var(--accent-secondary)]">
          {block.duration && <span className="font-mono-num text-[var(--text-secondary)]">{block.duration}</span>}
          {riffId && <span>Mở TAB Riff →</span>}
        </span>
      </div>
    );
    return riffId ? (
      <Link to={`/riffs/${riffId}`} className="block no-underline hover:opacity-90">
        {content}
      </Link>
    ) : (
      content
    );
  }

  if (block.type === 'tuner') {
    return (
      <Link
        to="/tools?tab=tuner"
        className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm font-bold text-[var(--text-primary)] no-underline hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
      >
        <span className="flex items-center gap-2">
          <Wrench size={15} aria-hidden="true" />
          <span>{block.title ?? 'Lên dây đàn (Tuner)'}</span>
        </span>
        <span className="text-xs text-[var(--accent-primary)]">Mở Tuner →</span>
      </Link>
    );
  }

  if (block.type === 'song') {
    const resolved = resolveApkSongTarget(block.songId);
    const inner = (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5">
        <span className="flex min-w-0 items-start gap-2">
          <MusicNotes size={15} className="mt-0.5 shrink-0 text-[var(--accent-secondary)]" aria-hidden="true" />
          <span className="min-w-0">
            <span className="block text-sm font-bold text-[var(--text-primary)]">
              {resolved.meta?.titleVi ?? block.title}
            </span>
            <span className="block text-xs text-[var(--text-secondary)]">
              {resolved.meta?.artist ?? block.subtitle ?? 'Bài tập áp dụng'}
              {resolved.meta ? ` · ${resolved.meta.bpm} BPM · ${resolved.meta.timeSignature}` : ''}
            </span>
            {step?.summary && (
              <span className="mt-0.5 block text-xs leading-relaxed text-[var(--text-secondary)]">
                {step.summary}
              </span>
            )}
          </span>
        </span>
        <span className="inline-flex items-center gap-2 text-xs font-bold">
          {block.duration && (
            <span className="font-mono-num text-[var(--text-secondary)]">{block.duration}</span>
          )}
          {resolved.url && <span className="text-[var(--accent-primary)]">Mở Play-Along →</span>}
        </span>
      </div>
    );
    return resolved.url ? (
      <Link to={resolved.url} className="block no-underline hover:opacity-90">
        {inner}
      </Link>
    ) : (
      inner
    );
  }

  if (block.type === 'you_can_play') {
    const resolvedList = (block.songIds ?? []).map((sid) => resolveApkSongTarget(sid));
    const playableList = resolvedList.filter((r) => r.url !== null);
    if (resolvedList.length === 0) return null;

    return (
      <div className="rounded-xl border border-[var(--status-intune)]/30 bg-[var(--status-intune-soft)]/40 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-extrabold uppercase tracking-wide text-[var(--status-intune)]">
            {block.title ?? 'Bài hát chơi được ngay sau module này'} ({playableList.length || resolvedList.length})
          </span>
          <Link
            to="/song"
            className="text-xs font-bold text-[var(--accent-primary)] no-underline hover:underline"
          >
            Xem kho Song →
          </Link>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {(playableList.length > 0 ? playableList : resolvedList).map((item) =>
            item.url ? (
              <Link
                key={item.songId}
                to={item.url}
                className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] no-underline transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
              >
                <span>{item.meta?.titleVi ?? item.songId}</span>
                {item.meta?.artist && (
                  <span className="text-[10px] text-[var(--text-secondary)]">· {item.meta.artist}</span>
                )}
              </Link>
            ) : (
              <span
                key={item.songId}
                className="font-mono-num inline-flex min-h-8 items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs text-[var(--text-secondary)]"
              >
                #{item.songId}
              </span>
            ),
          )}
        </div>
      </div>
    );
  }

  if (block.type === 'routine' && block.step) {
    return (
      <Link
        to={`/routines?tab=apk&step=${encodeURIComponent(block.step)}`}
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] px-4 py-3 text-sm no-underline transition-colors hover:border-[var(--accent-primary)]"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <ListChecks size={18} weight="fill" className="shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
          <span className="min-w-0">
            <span className="block font-extrabold text-[var(--text-primary)]">
              {block.title ?? `Lịch tập hằng ngày Module ${moduleId}`}
            </span>
            <span className="block text-xs text-[var(--text-secondary)]">
              Đã tách sang tab riêng Lịch tập (Practice Routine) kèm Timer &amp; bài kiểm tra
            </span>
          </span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-extrabold text-[var(--accent-primary)]">
          <span>Mở tab Lịch tập</span>
          <ArrowRight size={14} aria-hidden="true" />
        </span>
      </Link>
    );
  }

  return null;
}

export function LearnPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const completedLessonIds = useAppStore((s) => s.profile.completedLessonIds);
  const knownChordIds = useAppStore((s) => s.profile.knownChordIds);
  const toggleLessonComplete = useAppStore((s) => s.toggleLessonComplete);
  const routines = useAppStore((s) => s.routines);
  const setActiveRoutine = useAppStore((s) => s.setActiveRoutine);

  const rawView = searchParams.get('grade');
  const activeView: LearnViewFilter = VALID_VIEWS.includes(rawView as LearnViewFilter)
    ? (rawView as LearnViewFilter)
    : 'all';

  const setView = (nextView: LearnViewFilter) => {
    const next = new URLSearchParams(searchParams);
    if (nextView === 'all') next.delete('grade');
    else next.set('grade', nextView);
    setSearchParams(next, { replace: true });
  };

  const completedSet = useMemo(() => new Set(completedLessonIds), [completedLessonIds]);
  const completedInGradesCount = useMemo(
    () => LESSONS.filter((l) => completedSet.has(l.id)).length,
    [completedSet],
  );
  const nextLesson = useMemo(
    () => getNextRecommendedLesson(LESSONS, completedLessonIds),
    [completedLessonIds],
  );
  const apkCompletedCount = useMemo(
    () => APK_MODULES.filter((m) => completedSet.has(`apk-mod-${m.id}`)).length,
    [completedSet],
  );

  const [expandedApkModuleId, setExpandedApkModuleId] = useState<number | null>(1);

  const visibleApkGrades: GradeId[] = useMemo(() => {
    if (activeView === '1') return [1];
    if (activeView === '2') return [2];
    if (activeView === '3') return [3];
    if (activeView === 'vn') return [];
    return [1, 2, 3];
  }, [activeView]);

  const handleLoadModuleRoutine = async (routineId: string) => {
    const exists =
      routines.some((r) => r.id === routineId) ||
      DEFAULT_ROUTINES.some((r) => r.id === routineId);
    if (exists) {
      await setActiveRoutine(routineId);
      navigate('/practice?tab=routines');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Progress Overview */}
      <header className="space-y-4 border-b border-[var(--border-subtle)] pb-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold text-[var(--accent-primary)]">
              <BookOpenText size={15} weight="fill" aria-hidden="true" />
              <span>Lộ trình Guitar · Grade 1 → Grade 3 (Không video)</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Lộ trình học Guitar (23 Module chuẩn APK + Bài học tương tác)
            </h1>
            <p className="max-w-3xl text-sm text-[var(--text-secondary)]">
              Tổng hợp trọn bộ {APK_MODULES.length} Module theo cấu trúc <code className="font-mono-num">modules_v9</code> (bỏ qua toàn bộ video, tập trung vào hợp âm, mục tiêu kỹ năng, bài tập thực hành, riff &amp; bài hát áp dụng). Các lịch tập hằng ngày đã được tách riêng sang tab <strong>Lịch tập</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
              <span className="text-[var(--text-secondary)]">Module APK: </span>
              <strong className="font-mono-num text-[var(--text-primary)]">
                {apkCompletedCount}/{APK_MODULES.length}
              </strong>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
              <span className="text-[var(--text-secondary)]">Bài VN: </span>
              <strong className="font-mono-num text-[var(--text-primary)]">
                {completedInGradesCount}/{LESSONS.length}
              </strong>
            </div>
          </div>
        </div>

        {/* Quick Navigation Bar */}
        <div className="flex flex-wrap items-center gap-2">
          {nextLesson && (
            <Link
              to={`/learn/${nextLesson.id}`}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-3.5 text-xs font-bold text-[var(--accent-on-primary)] no-underline hover:bg-[var(--accent-primary-hover)]"
            >
              <Play size={14} weight="fill" aria-hidden="true" />
              <span>Tiếp tục bài tương tác: {nextLesson.titleVi}</span>
            </Link>
          )}
          <Link
            to="/routines"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-xs font-bold text-[var(--text-primary)] no-underline hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
          >
            <ListChecks size={15} weight="bold" aria-hidden="true" />
            <span>Mở tab Lịch tập (14 Practice Routines)</span>
          </Link>
          <Link
            to="/learn/strumming-foundations"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-xs font-bold text-[var(--text-primary)] no-underline hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
          >
            <WaveSine size={15} weight="bold" aria-hidden="true" />
            <span>Khóa Strumming Foundations</span>
          </Link>
        </div>

        {/* Grade Filter Tabs */}
        <div className="flex flex-wrap gap-2 pt-1" role="tablist" aria-label="Lọc cấp độ lộ trình">
          {(
            [
              { id: 'all', label: `Tất cả (${APK_MODULES.length} Module)` },
              { id: '1', label: 'Grade 1 (M0–M7)' },
              { id: '2', label: 'Grade 2 (M8–M14)' },
              { id: '3', label: 'Grade 3 (M15–M22)' },
              { id: 'vn', label: `Bài học tương tác VN (${LESSONS.length})` },
            ] as const
          ).map((t) => {
            const active = activeView === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setView(t.id)}
                className={`min-h-10 cursor-pointer rounded-lg border px-3.5 text-xs font-bold transition-colors ${
                  active
                    ? 'border-[var(--accent-secondary)] bg-[var(--accent-secondary)] text-white'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* ==================== APK MODULES BY GRADE (NO VIDEOS) ==================== */}
      {visibleApkGrades.length > 0 && (
        <div className="space-y-8">
          {visibleApkGrades.map((grade) => {
            const gradeMods = APK_MODULES.filter((m) => getApkModuleGrade(m.id) === grade);
            const doneCount = gradeMods.filter((m) => completedSet.has(`apk-mod-${m.id}`)).length;
            const meta = APK_GRADE_META[grade];

            return (
              <section key={grade} aria-labelledby={`apk-grade-${grade}`} className="space-y-3">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <h2 id={`apk-grade-${grade}`} className="text-lg font-extrabold text-[var(--text-primary)]">
                      {meta.title}
                    </h2>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{meta.subtitle}</p>
                  </div>
                  <span className="font-mono-num rounded-md bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-bold text-[var(--text-primary)]">
                    {doneCount}/{gradeMods.length} module
                  </span>
                </div>

                <ol className="space-y-3">
                  {gradeMods.map((mod) => {
                    const isExpanded = expandedApkModuleId === mod.id;
                    const isDone = completedSet.has(`apk-mod-${mod.id}`);
                    const counts = summarizeModuleNonVideoCounts(mod);
                    const sections = isExpanded ? extractModuleSectionsWithoutVideos(mod) : [];
                    const interactiveModId = getInteractiveModuleForApk(mod.id);
                    const interactiveMod = interactiveModId ? MODULE_MAP[interactiveModId] : undefined;

                    return (
                      <li
                        key={mod.id}
                        className={`rounded-2xl border bg-[var(--bg-surface)] transition-colors ${
                          isDone ? 'border-[var(--status-intune)]/45' : 'border-[var(--border-subtle)]'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3 p-4">
                          <div className="flex min-w-0 flex-1 items-start gap-3">
                            <button
                              type="button"
                              aria-pressed={isDone}
                              aria-label={isDone ? `Bỏ đánh dấu Module ${mod.id}` : `Đánh dấu Module ${mod.id} đã học`}
                              onClick={() => void toggleLessonComplete(`apk-mod-${mod.id}`)}
                              className="mt-0.5 inline-flex min-h-10 min-w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:border-[var(--accent-primary)]"
                            >
                              {isDone ? (
                                <CheckCircle size={20} weight="fill" className="text-[var(--status-intune)]" aria-hidden="true" />
                              ) : (
                                <Circle size={20} className="text-[var(--border-strong)]" aria-hidden="true" />
                              )}
                            </button>

                            <button
                              type="button"
                              aria-expanded={isExpanded}
                              onClick={() =>
                                setExpandedApkModuleId((curr) => (curr === mod.id ? null : mod.id))
                              }
                              className="min-w-0 flex-1 cursor-pointer text-left"
                            >
                              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                                <span className="font-mono-num rounded bg-[var(--accent-soft)] px-2 py-0.5 text-[var(--accent-primary)]">
                                  M{mod.id}
                                </span>
                                <span className="text-[var(--text-secondary)]">
                                  {[
                                    counts.practice > 0 ? `${counts.practice} Bài tập` : null,
                                    counts.riff > 0 ? `${counts.riff} Riff` : null,
                                    counts.song > 0 ? `${counts.song} Bài hát` : null,
                                    counts.hasRoutine ? 'Có Lịch tập' : null,
                                  ]
                                    .filter(Boolean)
                                    .join(' · ') || 'Tổng hợp kỹ năng'}
                                </span>
                              </div>

                              <div className="mt-1 flex items-center gap-2">
                                <h3 className="text-base font-extrabold text-[var(--text-primary)]">
                                  {mod.secondaryTitle}: {mod.primaryTitle}
                                </h3>
                                <CaretDown
                                  size={14}
                                  className={`shrink-0 text-[var(--text-secondary)] transition-transform ${
                                    isExpanded ? 'rotate-180' : ''
                                  }`}
                                  aria-hidden="true"
                                />
                              </div>

                              {mod.chords.length > 0 && (
                                <div className="mt-2 flex flex-wrap gap-1">
                                  {mod.chords.map((c) => {
                                    const known = knownChordIds.includes(c);
                                    return (
                                      <span
                                        key={c}
                                        className={`font-mono-num rounded px-2 py-0.5 text-[11px] font-bold ${
                                          known
                                            ? 'bg-[var(--status-intune-soft)] text-[var(--status-intune)]'
                                            : 'bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                                        }`}
                                      >
                                        {c}
                                      </span>
                                    );
                                  })}
                                </div>
                              )}
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="space-y-4 border-t border-[var(--border-subtle)] px-4 pb-4 pt-3">
                            {mod.paragraph && (
                              <ApkRichText
                                text={mod.paragraph}
                                className="text-sm leading-relaxed text-[var(--text-primary)]"
                              />
                            )}

                            {interactiveMod && (
                              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-xs">
                                <span className="font-semibold text-[var(--text-primary)]">
                                  Bài học tương tác VN tương ứng: <strong>{interactiveMod.titleVi}</strong>
                                </span>
                                <Link
                                  to={`/learn/${interactiveMod.lessonIds[0]}`}
                                  className="font-bold text-[var(--accent-primary)] no-underline hover:underline"
                                >
                                  Mở bài học ({interactiveMod.lessonIds.length} bài) →
                                </Link>
                              </div>
                            )}

                            <div className="space-y-3">
                              {sections.map((sec, sIdx) => (
                                <div key={`${sec.header ?? 'group'}-${sIdx}`} className="space-y-2">
                                  {sec.header && (
                                    <div className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--accent-primary)]">
                                      {sec.header}
                                    </div>
                                  )}
                                  <div className="space-y-2">
                                    {sec.blocks.map((block, bIdx) => (
                                      <ApkModuleBlockItem key={bIdx} block={block} moduleId={mod.id} />
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>

                            <div className="flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-3">
                              <Link
                                to="/tools?tab=chords"
                                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 text-xs font-bold text-[var(--text-primary)] no-underline hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                              >
                                <BookOpenText size={14} aria-hidden="true" />
                                <span>Sơ đồ hợp âm</span>
                              </Link>
                              <Link
                                to="/practice?tab=omc"
                                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 text-xs font-bold text-[var(--text-primary)] no-underline hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                              >
                                <Play size={14} weight="fill" aria-hidden="true" />
                                <span>One-Minute Changes</span>
                              </Link>
                              <Link
                                to="/tools?tab=metronome"
                                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 text-xs font-bold text-[var(--text-primary)] no-underline hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                              >
                                <Metronome size={14} aria-hidden="true" />
                                <span>Metronome</span>
                              </Link>
                            </div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </section>
            );
          })}
        </div>
      )}

      {/* ==================== INTERACTIVE VIETNAMESE CURRICULUM ==================== */}
      {(activeView === 'all' || activeView === 'vn') && (
        <div
          className={`space-y-6 ${activeView === 'all' ? 'border-t border-[var(--border-subtle)] pt-6' : ''}`}
        >
          <div>
            <h2 className="text-xl font-extrabold text-[var(--text-primary)]">
              Giáo trình tương tác tiếng Việt ({LESSONS.length} bài có sơ đồ hợp âm &amp; chấm Micro)
            </h2>
            <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
              Bao gồm Module 0 → Module 7, module tổng ôn cuối khóa <strong>thinhnger last course</strong>, bài Play-Along kèm câu Riff TAB cho từng module.
            </p>
          </div>

          <div className="space-y-8">
            {GRADES.map((grade) => {
              const gradeModules = grade.moduleIds.map((id) => MODULE_MAP[id]).filter(Boolean);
              const gradeLessons = gradeModules.flatMap((m) => m.lessonIds);
              const doneInGrade = gradeLessons.filter((id) => completedSet.has(id)).length;
              const gradePct = Math.round((doneInGrade / Math.max(1, gradeLessons.length)) * 100);

              return (
                <section key={grade.id} aria-labelledby={`vn-grade-${grade.id}`} className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 id={`vn-grade-${grade.id}`} className="text-lg font-extrabold text-[var(--text-primary)]">
                        {grade.titleVi}
                      </h3>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{grade.descriptionVi}</p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <div className="h-2.5 w-28 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                        <div
                          className="h-full rounded-full bg-[var(--accent-primary)]"
                          style={{ width: `${gradePct}%` }}
                        />
                      </div>
                      <span className="font-mono-num text-xs font-bold text-[var(--text-secondary)]">
                        {doneInGrade}/{gradeLessons.length}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
                    {gradeModules.map((mod) => {
                      const prog = getModuleProgress(mod, completedLessonIds);
                      const modSongs = getSongsByModuleId(mod.id);
                      const modRiffs = getRiffsByModuleId(mod.id);
                      return (
                        <div
                          key={mod.id}
                          className="flex min-w-0 flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="text-base font-extrabold text-[var(--text-primary)]">{mod.titleVi}</h4>
                              <span className="font-mono-num shrink-0 rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-bold text-[var(--text-secondary)]">
                                {prog.completed}/{prog.total}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-[var(--text-secondary)]">{mod.summaryVi}</p>

                            {mod.chordIds.length > 0 && (
                              <div className="mt-3 flex flex-wrap gap-1">
                                {mod.chordIds.map((cid) => {
                                  const known = knownChordIds.includes(cid);
                                  return (
                                    <span
                                      key={cid}
                                      className={`font-mono-num rounded px-2 py-0.5 text-[11px] font-bold ${
                                        known
                                          ? 'bg-[var(--status-intune-soft)] text-[var(--status-intune)]'
                                          : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                                      }`}
                                    >
                                      {cid}
                                    </span>
                                  );
                                })}
                              </div>
                            )}

                            <ul className="mt-4 divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
                              {mod.lessonIds.map((lid) => {
                                const lesson = LESSON_MAP[lid];
                                if (!lesson) return null;
                                const isDone = completedSet.has(lid);
                                const isRecommended = nextLesson?.id === lid && !isDone;
                                return (
                                  <li key={lid}>
                                    <Link
                                      to={`/learn/${lid}`}
                                      className={`flex min-h-11 items-center justify-between gap-2 py-2 text-sm no-underline transition-colors ${
                                        isRecommended
                                          ? 'font-bold text-[var(--accent-primary)]'
                                          : 'font-medium text-[var(--text-primary)] hover:text-[var(--accent-primary)]'
                                      }`}
                                    >
                                      <span className="flex min-w-0 items-center gap-2">
                                        {isDone ? (
                                          <CheckCircle
                                            size={18}
                                            weight="fill"
                                            className="shrink-0 text-[var(--status-intune)]"
                                            aria-hidden="true"
                                          />
                                        ) : (
                                          <Circle
                                            size={18}
                                            className={`shrink-0 ${
                                              isRecommended
                                                ? 'text-[var(--accent-primary)]'
                                                : 'text-[var(--border-strong)]'
                                            }`}
                                            aria-hidden="true"
                                          />
                                        )}
                                        <span className="leading-snug">{lesson.titleVi}</span>
                                      </span>
                                      <ArrowRight size={15} className="shrink-0 opacity-60" aria-hidden="true" />
                                    </Link>
                                  </li>
                                );
                              })}
                            </ul>

                            {modSongs.length > 0 && (
                              <div className="mt-3 border-t border-[var(--border-subtle)] pt-3">
                                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)]">
                                  <MusicNotes size={14} className="text-[var(--accent-primary)]" aria-hidden="true" />
                                  <span>Bài hát Play-Along ({modSongs.length} bài)</span>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  {modSongs.map((s) => (
                                    <Link
                                      key={s.id}
                                      to={`/songs/${s.id}`}
                                      className="inline-flex min-h-8 items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] no-underline transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                                    >
                                      {s.titleVi}
                                    </Link>
                                  ))}
                                </div>
                              </div>
                            )}

                            {modRiffs.length > 0 && (
                              <div className="mt-3 border-t border-[var(--border-subtle)] pt-3">
                                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)]">
                                  <Guitar size={14} className="text-[var(--accent-secondary)]" aria-hidden="true" />
                                  <span>Easy Riffs — TAB ({modRiffs.length} câu)</span>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  {modRiffs.map((r) => (
                                    <Link
                                      key={r.id}
                                      to={`/riffs/${r.id}`}
                                      className="inline-flex min-h-8 items-center rounded-md border border-[var(--accent-secondary)]/30 bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] no-underline transition-colors hover:border-[var(--accent-secondary)] hover:text-[var(--accent-secondary)]"
                                    >
                                      {r.titleVi}
                                    </Link>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="mt-4 border-t border-[var(--border-subtle)] pt-3">
                            <button
                              type="button"
                              onClick={() => void handleLoadModuleRoutine(mod.defaultRoutineId)}
                              className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 text-xs font-bold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                            >
                              <Play size={14} weight="fill" aria-hidden="true" />
                              <span>Nạp lịch tập {getModuleShortLabel(mod)}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
