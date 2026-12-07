import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle, Circle, Guitar, MusicNotes, Play, Playlist } from '@phosphor-icons/react';
import {
  DEFAULT_ROUTINES,
  GRADES,
  LESSONS,
  MODULE_MAP,
  LESSON_MAP,
  getModuleShortLabel,
} from '../data/curriculum';
import { STRUMMING_FOUNDATIONS_COURSE } from '../data/strummingCourse';
import { getRiffsByModuleId } from '../data/riffs';
import { getSongsByModuleId } from '../data/songs';
import { getModuleProgress, getNextRecommendedLesson } from '../domain/analytics';
import { useAppStore } from '../state/useAppStore';

export function LearnPage() {
  const navigate = useNavigate();
  const completedLessonIds = useAppStore((s) => s.profile.completedLessonIds);
  const knownChordIds = useAppStore((s) => s.profile.knownChordIds);
  const routines = useAppStore((s) => s.routines);
  const setActiveRoutine = useAppStore((s) => s.setActiveRoutine);

  const completedSet = useMemo(() => new Set(completedLessonIds), [completedLessonIds]);
  const completedInGradesCount = useMemo(
    () => LESSONS.filter((l) => completedSet.has(l.id)).length,
    [completedSet],
  );
  const completedInStrummingCount = useMemo(
    () => STRUMMING_FOUNDATIONS_COURSE.lessons.filter((l) => completedSet.has(l.id)).length,
    [completedSet],
  );
  const nextLesson = useMemo(
    () => getNextRecommendedLesson(LESSONS, completedLessonIds),
    [completedLessonIds],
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
            {LESSONS.length} bài học tương tác với Grade 1 bám sát 8 Module chuẩn JustinGuitar (Module 0 → Module 7) cùng module tổng ôn cuối khóa <strong>thinhnger last course</strong> gồm 10 bài thực chiến Trung bình → Khó.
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

      {/* Featured Special Course: Strumming Foundations (Strumming SOS) */}
      <section
        aria-labelledby="special-course-strumming"
        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)]/50 p-5"
      >
        <div className="max-w-2xl space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent-primary)]">
            <Playlist size={13} weight="fill" aria-hidden="true" />
            <span>Khóa học chuyên đề · {STRUMMING_FOUNDATIONS_COURSE.shortTitle} · {STRUMMING_FOUNDATIONS_COURSE.durationLabel}</span>
          </div>
          <h2 id="special-course-strumming" className="text-xl font-extrabold text-[var(--text-primary)]">
            {STRUMMING_FOUNDATIONS_COURSE.titleVi}
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            {STRUMMING_FOUNDATIONS_COURSE.descriptionVi}
          </p>
        </div>

        <div className="flex flex-col items-start gap-2 sm:items-end">
          <span className="font-mono-num text-xs font-bold text-[var(--text-secondary)]">
            Hoàn thành {completedInStrummingCount}/{STRUMMING_FOUNDATIONS_COURSE.lessons.length} mục
          </span>
          <Link
            to="/learn/strumming-foundations"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 text-sm font-bold text-[var(--accent-on-primary)] no-underline hover:bg-[var(--accent-primary-hover)]"
          >
            <span>Mở khóa Strumming Foundations</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </section>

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
                  <h2 id={`grade-heading-${grade.id}`} className="text-xl font-extrabold text-[var(--text-primary)]">
                    {grade.titleVi}
                  </h2>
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
                          <h3 className="text-base font-extrabold text-[var(--text-primary)]">{mod.titleVi}</h3>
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
  );
}
