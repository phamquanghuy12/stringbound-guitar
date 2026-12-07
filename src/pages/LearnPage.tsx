import { useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CaretDown,
  CheckCircle,
  Circle,
  Guitar,
  Metronome,
  MusicNotes,
  Play,
  Target,
  VideoCamera,
  Wrench,
} from '@phosphor-icons/react';
import {
  DEFAULT_ROUTINES,
  GRADES,
  LESSONS,
  MODULE_MAP,
  LESSON_MAP,
  getModuleShortLabel,
} from '../data/curriculum';
import {
  APK_CATALOG_SONG_IDS,
  APK_EXERCISE_DEFS,
  APK_MODULES,
  APK_VIDEO_TITLES,
  getApkRoutine,
  getApkStep,
  isApkCatalogSong,
  type ApkBlock,
  type ApkModule,
} from '../data/apkLearningPath';
import { getRiffsByModuleId } from '../data/riffs';
import { getSongsByModuleId } from '../data/songs';
import { getModuleProgress, getNextRecommendedLesson } from '../domain/analytics';
import { useAppStore } from '../state/useAppStore';

/** Render APK rich text: <font-weight="700"> → <strong>, drop <indent=…> markers. */
function renderRichText(text: string): ReactNode[] {
  const parts = text.split(
    /(<font-weight="?[\d]+"?>[^<]*<\/font-weight>|<\/?indent=[^>]*>)/g,
  );
  return parts.filter(Boolean).map((part, i) => {
    const bold = /^<font-weight="?[\d]+"?>([^<]*)<\/font-weight>$/.exec(part);
    if (bold) return <strong key={i}>{bold[1]}</strong>;
    if (part.startsWith('<indent=') || part.startsWith('</indent')) return null;
    return <span key={i}>{part}</span>;
  });
}

const APK_BLOCK_LABEL: Record<string, string> = {
  section: 'Phần',
  video: 'Bài giảng',
  song: 'Bài hát',
  practice: 'Luyện tập',
  routine: 'Lịch tập',
  riff: 'Riff',
  you_can_play: 'Bạn đã chơi được',
  chords: 'Hợp âm',
  heading: 'Tiêu đề',
  info: 'Thông tin',
  paragraph: 'Mô tả',
  tuner: 'Tuner',
};

function apkModuleCounts(mod: ApkModule) {
  const counts: Record<string, number> = {};
  for (const b of mod.blocks) {
    counts[b.type] = (counts[b.type] ?? 0) + 1;
  }
  return counts;
}

function ApkRoutinePanel({ stepUid }: { stepUid: string }) {
  const routine = getApkRoutine(stepUid);
  const workout = getApkStep(stepUid);
  if (!routine && !workout) return null;

  const workoutCategories = new Set(
    (workout?.exercises ?? []).map((e) => e.category).filter(Boolean) as string[],
  );
  const matchedDefs = APK_EXERCISE_DEFS.filter(
    (d) => d.category !== undefined && workoutCategories.has(d.category),
  );

  return (
    <div className="mt-3 space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
      {workout?.summary && (
        <div className="text-sm leading-relaxed text-[var(--text-primary)]">
          {renderRichText(workout.summary)}
        </div>
      )}
      {workout?.info && (
        <p className="text-xs text-[var(--text-secondary)]">{workout.info}</p>
      )}
      {workout?.alert && (
        <p className="text-xs font-semibold text-[var(--status-warn)]">{workout.alert}</p>
      )}

      {routine && (
        <div className="space-y-2">
          {routine.blocks.map((b, i) => {
            if (b.type === 'heading') {
              return (
                <div key={i} className="pt-1">
                  <div className="text-xs font-extrabold uppercase tracking-wide text-[var(--text-secondary)]">
                    {b.content}
                  </div>
                  {b.description && (
                    <div className="mt-1 whitespace-pre-line text-sm leading-relaxed text-[var(--text-primary)]">
                      {renderRichText(b.description)}
                    </div>
                  )}
                </div>
              );
            }
            if (b.type === 'practice') {
              return (
                <div key={i} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="flex items-center gap-2">
                    <Target size={14} className="text-[var(--accent-primary)]" aria-hidden="true" />
                    <span className="font-semibold text-[var(--text-primary)]">{b.title}</span>
                    {b.subtitle && (
                      <span className="text-xs text-[var(--text-secondary)]">· {b.subtitle}</span>
                    )}
                  </span>
                  {b.activity && (
                    <span className="font-mono-num rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]">
                      {b.activity}
                    </span>
                  )}
                </div>
              );
            }
            if (b.type === 'song') {
              const linkable = b.songId && isApkCatalogSong(b.songId);
              const inner = (
                <span className="flex flex-wrap items-center gap-2 text-sm">
                  <MusicNotes size={14} className="text-[var(--accent-secondary)]" aria-hidden="true" />
                  <span className="font-semibold text-[var(--text-primary)]">{b.title}</span>
                  {b.subtitle && (
                    <span className="text-xs text-[var(--text-secondary)]">· {b.subtitle}</span>
                  )}
                </span>
              );
              return (
                <div key={i}>
                  {linkable ? (
                    <Link to={`/song/jg-re-${b.songId}`} className="no-underline hover:opacity-80">
                      {inner}
                    </Link>
                  ) : (
                    inner
                  )}
                </div>
              );
            }
            if (b.type === 'video') return null; // no course videos in the learning path tab
            return null;
          })}
        </div>
      )}

      {matchedDefs.length > 0 && (
        <div className="border-t border-[var(--border-subtle)] pt-2.5">
          <div className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[var(--text-secondary)]">
            Giải thích loại bài tập
          </div>
          <ul className="space-y-1.5">
            {matchedDefs.slice(0, 4).map((d, i) => (
              <li key={i} className="text-xs leading-relaxed text-[var(--text-secondary)]">
                <span className="font-bold text-[var(--text-primary)]">{d.title}</span>
                {d.description ? ` — ${d.description}` : ''}
              </li>
            ))}
          </ul>
        </div>
      )}

      <Link
        to="/practice?tab=routines"
        className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-3.5 text-xs font-bold text-[var(--accent-on-primary)] no-underline hover:bg-[var(--accent-primary-hover)]"
      >
        <Play size={14} weight="fill" aria-hidden="true" />
        <span>Mở Luyện tập (Lịch tập & Timer)</span>
      </Link>
    </div>
  );
}

function ApkBlockRow({ block }: { block: ApkBlock }) {
  const step = block.step ? getApkStep(block.step) : undefined;

  if (block.type === 'info') {
    return (
      <p className="text-xs font-bold text-[var(--text-secondary)]">{block.content}</p>
    );
  }

  if (block.type === 'paragraph') {
    return (
      <p className="text-sm leading-relaxed text-[var(--text-primary)]">
        {renderRichText(block.content ?? '')}
      </p>
    );
  }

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

  if (block.type === 'section') {
    return (
      <div className="pt-1">
        <div className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--accent-primary)]">
          {block.header}
        </div>
        {block.steps && block.steps.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {block.steps.map((s, i) => {
              const label =
                s.label ??
                (s.stepUid ? getApkStep(s.stepUid)?.title : undefined) ??
                (s.activityKey ? APK_VIDEO_TITLES[s.activityKey]?.title : undefined) ??
                (s.kind === 'tuner' ? 'Tuner' : s.kind === 'riff' ? 'Riff' : 'Video');
              return (
                <span
                  key={i}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]"
                >
                  {s.kind === 'video' && <VideoCamera size={11} aria-hidden="true" />}
                  {s.kind === 'tuner' && <Wrench size={11} aria-hidden="true" />}
                  {s.kind === 'riff' && <Guitar size={11} aria-hidden="true" />}
                  <span>{label}</span>
                </span>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (block.type === 'video') {
    const title =
      block.title ??
      step?.title ??
      (block.activityKey ? APK_VIDEO_TITLES[block.activityKey]?.title : undefined);
    const summary = step?.summary || step?.description;
    return (
      <div className="flex items-start justify-between gap-3 py-1.5">
        <span className="flex min-w-0 items-start gap-2">
          <VideoCamera size={15} className="mt-0.5 shrink-0 text-[var(--text-secondary)]" aria-hidden="true" />
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-[var(--text-primary)]">{title}</span>
            {summary && (
              <span className="mt-0.5 block text-xs leading-relaxed text-[var(--text-secondary)]">
                {summary}
              </span>
            )}
          </span>
        </span>
        {block.duration && (
          <span className="font-mono-num shrink-0 text-xs text-[var(--text-secondary)]">
            {block.duration}
          </span>
        )}
      </div>
    );
  }

  if (block.type === 'song') {
    const linkable = block.songId && isApkCatalogSong(block.songId);
    const inner = (
      <span className="flex items-start justify-between gap-3 py-1.5">
        <span className="flex min-w-0 items-start gap-2">
          <MusicNotes size={15} className="mt-0.5 shrink-0 text-[var(--accent-secondary)]" aria-hidden="true" />
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-[var(--text-primary)]">
              {block.title}
            </span>
            {block.subtitle && (
              <span className="block text-xs text-[var(--text-secondary)]">{block.subtitle}</span>
            )}
            {step?.summary && (
              <span className="mt-0.5 block text-xs leading-relaxed text-[var(--text-secondary)]">
                {step.summary}
              </span>
            )}
          </span>
        </span>
        {block.duration && (
          <span className="font-mono-num shrink-0 text-xs text-[var(--text-secondary)]">
            {block.duration}
          </span>
        )}
      </span>
    );
    if (linkable) {
      return (
        <Link to={`/song/jg-re-${block.songId}`} className="block no-underline hover:opacity-80">
          {inner}
        </Link>
      );
    }
    return inner;
  }

  if (block.type === 'practice') {
    return (
      <Link
        to="/practice?tab=chord-perfect"
        className="flex items-start justify-between gap-3 py-1.5 no-underline hover:opacity-80"
      >
        <span className="flex min-w-0 items-start gap-2">
          <Target size={15} className="mt-0.5 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-[var(--text-primary)]">
              {block.title}
            </span>
            <span className="block text-xs text-[var(--text-secondary)]">
              {block.subtitle}
              {block.activity ? ` · ${block.activity}` : ''}
            </span>
          </span>
        </span>
        {block.duration && (
          <span className="font-mono-num shrink-0 text-xs text-[var(--text-secondary)]">
            {block.duration}
          </span>
        )}
      </Link>
    );
  }

  if (block.type === 'riff') {
    return (
      <div className="flex items-start justify-between gap-3 py-1.5">
        <span className="flex min-w-0 items-start gap-2">
          <Guitar size={15} className="mt-0.5 shrink-0 text-[var(--accent-secondary)]" aria-hidden="true" />
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-[var(--text-primary)]">
              {block.title}
            </span>
            {block.subtitle && (
              <span className="block text-xs text-[var(--text-secondary)]">{block.subtitle}</span>
            )}
          </span>
        </span>
        {block.duration && (
          <span className="font-mono-num shrink-0 text-xs text-[var(--text-secondary)]">
            {block.duration}
          </span>
        )}
      </div>
    );
  }

  if (block.type === 'tuner') {
    return (
      <Link
        to="/tools?tab=tuner"
        className="flex items-center gap-2 py-1.5 text-sm font-semibold text-[var(--text-primary)] no-underline hover:text-[var(--accent-primary)]"
      >
        <Wrench size={15} aria-hidden="true" />
        <span>{block.title ?? 'Tune your guitar'}</span>
        {block.subtitle && (
          <span className="text-xs font-normal text-[var(--text-secondary)]">· {block.subtitle}</span>
        )}
      </Link>
    );
  }

  if (block.type === 'you_can_play') {
    return (
      <div className="pt-1">
        <div className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--status-intune)]">
          {block.title ?? 'You can now play'}
        </div>
        {block.songIds && block.songIds.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {block.songIds.map((sid) =>
              isApkCatalogSong(sid) ? (
                <Link
                  key={sid}
                  to={`/song/jg-re-${sid}`}
                  className="inline-flex min-h-8 items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] no-underline transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                >
                  {sid}
                </Link>
              ) : (
                <span
                  key={sid}
                  className="font-mono-num inline-flex min-h-8 items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)]"
                >
                  {sid}
                </span>
              ),
            )}
          </div>
        )}
      </div>
    );
  }

  if (block.type === 'chords' && block.chords) {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--text-secondary)]">
          Hợp âm:
        </span>
        {block.chords.map((c) => (
          <span
            key={c}
            className="font-mono-num rounded bg-[var(--accent-soft)] px-2 py-0.5 text-xs font-bold text-[var(--accent-primary)]"
          >
            {c}
          </span>
        ))}
      </div>
    );
  }

  return null;
}

export function LearnPage() {
  const navigate = useNavigate();
  const completedLessonIds = useAppStore((s) => s.profile.completedLessonIds);
  const knownChordIds = useAppStore((s) => s.profile.knownChordIds);
  const toggleLessonComplete = useAppStore((s) => s.toggleLessonComplete);
  const routines = useAppStore((s) => s.routines);
  const setActiveRoutine = useAppStore((s) => s.setActiveRoutine);

  const completedSet = useMemo(() => new Set(completedLessonIds), [completedLessonIds]);
  const completedInGradesCount = useMemo(
    () => LESSONS.filter((l) => completedSet.has(l.id)).length,
    [completedSet],
  );
  const nextLesson = useMemo(
    () => getNextRecommendedLesson(LESSONS, completedLessonIds),
    [completedLessonIds],
  );

  const [expandedApkModuleId, setExpandedApkModuleId] = useState<number | null>(0);
  const [expandedRoutineStep, setExpandedRoutineStep] = useState<string | null>(null);

  const apkCompletedCount = useMemo(
    () => APK_MODULES.filter((m) => completedSet.has(`apk-mod-${m.id}`)).length,
    [completedSet],
  );

  const handleLoadModuleRoutine = async (routineId: string) => {
    const exists = routines.some((r) => r.id === routineId) || DEFAULT_ROUTINES.some((r) => r.id === routineId);
    if (exists) {
      await setActiveRoutine(routineId);
      navigate('/practice?tab=routines');
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Lộ trình học Guitar (Grade 1 → Grade 3)
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--text-secondary)]">
            {LESSONS.length} bài học tương tác với Grade 1 bám sát 8 Module chuẩn JustinGuitar (Module 0 → Module 7) cùng module tổng ôn cuối khóa <strong>thinhnger last course</strong> gồm 10 bài thực chiến Trung bình → Khó. Bổ sung toàn bộ data learning path chính thức từ APK Justin Guitar.
          </p>
        </div>

        <div className="flex items-center gap-3 text-sm">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2">
            <span className="text-[var(--text-secondary)]">Tiến độ: </span>
            <strong className="font-mono-num text-[var(--text-primary)]">
              {completedInGradesCount}/{LESSONS.length} bài
            </strong>
          </div>
        </div>
      </header>

      {/* ================= Official Justin Learning Path (APK data) ================= */}
      <section aria-labelledby="apk-path-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 id="apk-path-heading" className="text-xl font-extrabold text-[var(--text-primary)]">
              Official Justin Learning Path — dữ liệu từ APK
            </h2>
            <p className="max-w-3xl text-sm text-[var(--text-secondary)]">
              Trọn bộ {APK_MODULES.length} module chính thức, {Object.keys(APK_CATALOG_SONG_IDS).length > 0 ? '421 ' : ''}bước đường học, 14 lịch tập hằng ngày và 93 định nghĩa bài tập — trích từ XAPK (modules_v9, LearningPathSchemeDefinition, practiceroutine_v4). Không nhúng video trong tab này.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-bold">
            <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[var(--text-secondary)]">
              <span className="font-mono-num text-[var(--text-primary)]">{apkCompletedCount}/{APK_MODULES.length}</span> module đã mở
            </span>
            <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[var(--text-secondary)]">
              <span className="font-mono-num text-[var(--text-primary)]">{APK_EXERCISE_DEFS.length}</span> bài tập
            </span>
            <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[var(--text-secondary)]">
              <span className="font-mono-num text-[var(--text-primary)]">{Object.keys(APK_CATALOG_SONG_IDS).length}</span> bài hát liên kết
            </span>
          </div>
        </div>

        <ol className="space-y-3">
          {APK_MODULES.map((mod) => {
            const isExpanded = expandedApkModuleId === mod.id;
            const isDone = completedSet.has(`apk-mod-${mod.id}`);
            const counts = apkModuleCounts(mod);

            return (
              <li
                key={mod.id}
                className={`rounded-2xl border bg-[var(--bg-surface)] transition-colors ${
                  isDone ? 'border-[var(--status-intune)]/40' : 'border-[var(--border-subtle)]'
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
                      onClick={() => {
                        setExpandedRoutineStep(null);
                        setExpandedApkModuleId((curr) => (curr === mod.id ? null : mod.id));
                      }}
                      className="min-w-0 flex-1 cursor-pointer text-left"
                    >
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                        <span className="font-mono-num rounded bg-[var(--accent-soft)] px-2 py-0.5 text-[var(--accent-primary)]">
                          M{mod.id}
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 ${
                            mod.accessType === 'Free'
                              ? 'bg-[var(--status-intune-soft)] text-[var(--status-intune)]'
                              : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {mod.accessType || 'Official'}
                        </span>
                        <span className="text-[var(--text-secondary)]">
                          {Object.entries(counts)
                            .filter(([t]) => ['video', 'song', 'practice', 'riff'].includes(t))
                            .map(([t, n]) => `${n} ${APK_BLOCK_LABEL[t] ?? t}`)
                            .join(' · ')}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-2">
                        <h3 className="text-base font-extrabold text-[var(--text-primary)]">
                          {mod.secondaryTitle}: {mod.primaryTitle}
                        </h3>
                        <CaretDown
                          size={14}
                          className={`shrink-0 text-[var(--text-secondary)] transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                          aria-hidden="true"
                        />
                      </div>
                      {mod.info && (
                        <p className="mt-0.5 text-xs font-semibold text-[var(--text-secondary)]">
                          {mod.info}
                        </p>
                      )}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="space-y-3 border-t border-[var(--border-subtle)] px-4 pb-4 pt-3">
                    {mod.paragraph && (
                      <p className="text-sm leading-relaxed text-[var(--text-primary)]">
                        {renderRichText(mod.paragraph)}
                      </p>
                    )}

                    {mod.chords.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--text-secondary)]">
                          Hợp âm module:
                        </span>
                        {mod.chords.map((c) => (
                          <Link
                            key={c}
                            to="/tools?tab=chords"
                            className="font-mono-num rounded bg-[var(--accent-soft)] px-2 py-0.5 text-xs font-bold text-[var(--accent-primary)] no-underline hover:underline"
                          >
                            {c}
                          </Link>
                        ))}
                      </div>
                    )}

                    <div className="divide-y divide-[var(--border-subtle)]">
                      {mod.blocks
                        .filter((b) => !['info', 'paragraph', 'chords'].includes(b.type))
                        .map((b, i) => {
                          if (b.type === 'routine') {
                            const routineOpen = expandedRoutineStep === b.step;
                            return (
                              <div key={i} className="py-1.5">
                                <button
                                  type="button"
                                  aria-expanded={routineOpen}
                                  onClick={() =>
                                    setExpandedRoutineStep((curr) => (curr === b.step ? null : (b.step ?? null)))
                                  }
                                  className="flex w-full cursor-pointer items-center justify-between gap-3 text-left"
                                >
                                  <span className="flex min-w-0 items-center gap-2">
                                    <Play
                                      size={15}
                                      weight="fill"
                                      className="shrink-0 text-[var(--accent-primary)]"
                                      aria-hidden="true"
                                    />
                                    <span className="min-w-0">
                                      <span className="block text-sm font-semibold text-[var(--text-primary)]">
                                        {b.title ?? 'Daily practice routine'}
                                      </span>
                                      <span className="block text-xs text-[var(--text-secondary)]">
                                        {getApkStep(b.step ?? '')?.summary?.slice(0, 90) ??
                                          'Mục tiêu & bài tập hằng ngày của module'}
                                        …
                                      </span>
                                    </span>
                                  </span>
                                  <CaretDown
                                    size={14}
                                    className={`shrink-0 text-[var(--text-secondary)] transition-transform ${routineOpen ? 'rotate-180' : ''}`}
                                    aria-hidden="true"
                                  />
                                </button>
                                {routineOpen && b.step && <ApkRoutinePanel stepUid={b.step} />}
                              </div>
                            );
                          }
                          return <ApkBlockRow key={i} block={b} />;
                        })}
                    </div>

                    <div className="flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-3">
                      <Link
                        to="/practice?tab=chord-perfect"
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 text-xs font-bold text-[var(--text-primary)] no-underline hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                      >
                        <Target size={14} aria-hidden="true" />
                        <span>Luyện Chord Perfect</span>
                      </Link>
                      <Link
                        to="/practice?tab=omc"
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 text-xs font-bold text-[var(--text-primary)] no-underline hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                      >
                        <Play size={14} weight="fill" aria-hidden="true" />
                        <span>One-Minute Changes</span>
                      </Link>
                      <Link
                        to="/tools?tab=metronome"
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 text-xs font-bold text-[var(--text-primary)] no-underline hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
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

      {/* ============== Interactive curriculum (detailed VN lessons) ============== */}
      <div className="space-y-4 border-t border-[var(--border-subtle)] pt-6">
        <div>
          <h2 className="text-xl font-extrabold text-[var(--text-primary)]">
            Lộ trình tương tác — bài học chi tiết (Grade 1 → Grade 3)
          </h2>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
            Bài học Việt Nam có sơ đồ hợp âm, mic check và tiêu chí qua bài cho từng Module.
          </p>
        </div>

        <div className="space-y-10">
          {GRADES.map((grade) => {
            const gradeModules = grade.moduleIds.map((id) => MODULE_MAP[id]).filter(Boolean);
            const gradeLessons = gradeModules.flatMap((m) => m.lessonIds);
            const doneInGrade = gradeLessons.filter((id) => completedSet.has(id)).length;
            const gradePct = Math.round((doneInGrade / Math.max(1, gradeLessons.length)) * 100);

            return (
              <section key={grade.id} aria-labelledby={`grade-heading-${grade.id}`} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 id={`grade-heading-${grade.id}`} className="text-lg font-extrabold text-[var(--text-primary)]">
                      {grade.titleVi}
                    </h3>
                    <p className="mt-0.5 text-sm text-[var(--text-secondary)]">{grade.descriptionVi}</p>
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
                                    className={`flex min-h-12 items-center justify-between gap-2 py-2.5 text-sm no-underline transition-colors ${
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
    </div>
  );
}
