import { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Guitar,
  MusicNotes,
  Play,
  WarningCircle,
} from '@phosphor-icons/react';
import { CHORD_MAP } from '../data/chords';
import { getLessonById, getModuleById, getModuleShortLabel, LESSONS } from '../data/curriculum';
import { getRiffById, getRiffsByModuleId } from '../data/riffs';
import { getSongsByModuleId } from '../data/songs';
import { findAnchorFingers, SCALES } from '../domain/musicTheory';
import { useAppStore } from '../state/useAppStore';
import { ChordDiagram } from '../components/guitar/ChordDiagram';
import { Fretboard } from '../components/guitar/Fretboard';
import { MicChordCheckCard } from '../components/guitar/MicChordCheckCard';
import { RiffTabPlayer } from '../components/guitar/RiffTabPlayer';
import { StrummingStrip } from '../components/guitar/StrummingStrip';
import { EmptyState } from '../components/ui/EmptyState';

export function LessonDetailPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const navigate = useNavigate();

  const completedLessonIds = useAppStore((s) => s.profile.completedLessonIds);
  const leftHanded = useAppStore((s) => s.profile.leftHanded);
  const toggleLessonComplete = useAppStore((s) => s.toggleLessonComplete);
  const setActiveRoutine = useAppStore((s) => s.setActiveRoutine);

  const lesson = lessonId ? getLessonById(lessonId) : undefined;
  const mod = lesson ? getModuleById(lesson.moduleId) : undefined;

  const { prevLesson, nextLesson } = useMemo(() => {
    if (!lesson) return { prevLesson: null, nextLesson: null };
    const idx = LESSONS.findIndex((l) => l.id === lesson.id);
    return {
      prevLesson: idx > 0 ? LESSONS[idx - 1] : null,
      nextLesson: idx >= 0 && idx < LESSONS.length - 1 ? LESSONS[idx + 1] : null,
    };
  }, [lesson]);

  const anchorStrings = useMemo(() => {
    if (!lesson || lesson.focusChordIds.length < 2) return [];
    const a = CHORD_MAP[lesson.focusChordIds[0]];
    const b = CHORD_MAP[lesson.focusChordIds[1]];
    if (!a || !b) return [];
    return findAnchorFingers(a, b).map((h) => h.stringIndex);
  }, [lesson]);

  const activeScale = useMemo(
    () => (lesson?.scaleId ? SCALES.find((s) => s.id === lesson.scaleId) ?? null : null),
    [lesson],
  );

  const activeRiff = useMemo(
    () => (lesson?.riffId ? getRiffById(lesson.riffId) ?? null : null),
    [lesson],
  );

  if (!lesson || !mod) {
    return (
      <EmptyState
        title="Không tìm thấy bài học này"
        description="Đường dẫn bài học không tồn tại trong lộ trình Grade 1–3."
        action={
          <Link
            to="/learn"
            className="inline-flex min-h-11 items-center rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-bold text-[var(--accent-on-primary)] no-underline"
          >
            Quay về Lộ trình học
          </Link>
        }
      />
    );
  }

  const isCompleted = completedLessonIds.includes(lesson.id);

  const handleLoadRoutine = async () => {
    await setActiveRoutine(mod.defaultRoutineId);
    navigate('/practice?tab=routines');
  };

  return (
    <article className="mx-auto max-w-4xl space-y-8">
      {/* Breadcrumb & Header */}
      <header className="space-y-3 border-b border-[var(--border-subtle)] pb-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            to="/learn"
            className="inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-[var(--text-secondary)] no-underline hover:text-[var(--accent-primary)]"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>
              Grade {lesson.grade} · {mod.titleVi}
            </span>
          </Link>
          <span className="font-mono-num text-xs font-semibold text-[var(--text-secondary)]">
            Bài {lesson.order}/{LESSONS.length} · ~{lesson.durationMinutes} phút
          </span>
        </div>

        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          {lesson.titleVi}
        </h1>
        <p className="text-base text-[var(--text-secondary)]">{lesson.subtitleVi}</p>

        {lesson.newChordIds.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs font-semibold text-[var(--text-secondary)]">Hợp âm mới mở khóa:</span>
            {lesson.newChordIds.map((cid) => (
              <span
                key={cid}
                className="font-mono-num rounded-md bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--accent-primary)]"
              >
                {cid}
              </span>
            ))}
          </div>
        )}
      </header>

      {/* Objectives */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <h2 className="text-base font-extrabold text-[var(--text-primary)]">Mục tiêu bài học</h2>
        <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-[var(--text-primary)]">
          {lesson.objectivesVi.map((obj, idx) => (
            <li key={idx}>{obj}</li>
          ))}
        </ul>
      </section>

      {/* Embedded Interactive Chord Diagrams */}
      {lesson.focusChordIds.length > 0 && (
        <section aria-labelledby="lesson-chords-heading" className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="lesson-chords-heading" className="text-lg font-extrabold text-[var(--text-primary)]">
              Sơ đồ hợp âm tương tác
            </h2>
            <span className="text-xs text-[var(--text-secondary)]">
              Bấm số dây (6→1) bên dưới từng sơ đồ để nghe từng dây kiểm tra tiếng tịt
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {lesson.focusChordIds.map((cid) => {
              const chord = CHORD_MAP[cid];
              if (!chord) return null;
              return (
                <div
                  key={cid}
                  className="flex flex-col items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
                >
                  <ChordDiagram
                    chord={chord}
                    size="md"
                    leftHanded={leftHanded}
                    anchorStringIndices={anchorStrings}
                    showStrumButton
                  />
                  <p className="mt-3 text-center text-xs leading-relaxed text-[var(--text-secondary)]">
                    {chord.tipsVi}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Embedded Interactive Strumming Pattern Strip */}
      {lesson.strummingPatternId && (
        <section aria-labelledby="lesson-strum-heading" className="space-y-2">
          <h2 id="lesson-strum-heading" className="text-lg font-extrabold text-[var(--text-primary)]">
            Thực hành điệu quạt của bài
          </h2>
          <StrummingStrip
            key={`${lesson.id}-${lesson.strummingPatternId}`}
            patternId={lesson.strummingPatternId}
            demoChordId={lesson.focusChordIds[0] ?? 'G'}
          />
        </section>
      )}

      {/* Embedded Interactive Fretboard for Scale Lessons */}
      {activeScale && (
        <section aria-labelledby="lesson-scale-heading" className="space-y-3">
          <div>
            <h2 id="lesson-scale-heading" className="text-lg font-extrabold text-[var(--text-primary)]">
              {activeScale.nameVi}
            </h2>
            <p className="mt-0.5 text-sm text-[var(--text-secondary)]">{activeScale.descriptionVi}</p>
          </div>
          <Fretboard scale={activeScale} leftHanded={leftHanded} />
        </section>
      )}

      {/* Embedded Interactive Easy Riff 6-String TAB Player */}
      {activeRiff && (
        <section aria-labelledby="lesson-riff-heading" className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 id="lesson-riff-heading" className="text-lg font-extrabold text-[var(--text-primary)]">
                Thực hành Easy Riff: {activeRiff.titleVi}
              </h2>
              <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
                {activeRiff.artistRef} — {activeRiff.subtitleVi}
              </p>
            </div>
            <Link
              to={`/riffs/${activeRiff.id}`}
              className="text-xs font-bold text-[var(--accent-primary)] no-underline hover:underline"
            >
              Mở toàn màn hình →
            </Link>
          </div>
          <RiffTabPlayer key={activeRiff.id} riff={activeRiff} />
        </section>
      )}

      {/* Step-by-Step Guide */}
      <section className="space-y-4">
        <h2 className="text-lg font-extrabold text-[var(--text-primary)]">Hướng dẫn từng bước</h2>
        <div className="space-y-3">
          {lesson.stepsVi.map((step, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
            >
              <h3 className="text-base font-bold text-[var(--text-primary)]">{step.heading}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Common Mistakes */}
      {lesson.commonMistakesVi.length > 0 && (
        <section className="rounded-xl border border-[var(--status-warn)]/50 bg-[var(--status-warn-soft)] p-5">
          <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
            <WarningCircle size={20} weight="fill" className="text-[var(--status-warn)]" aria-hidden="true" />
            <span>Lỗi thường gặp cần tránh</span>
          </h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[var(--text-primary)]">
            {lesson.commonMistakesVi.map((m, idx) => (
              <li key={idx}>{m}</li>
            ))}
          </ul>
        </section>
      )}

      {/* Optional Beta Mic Chord Check */}
      {lesson.micCheckChordIds && lesson.micCheckChordIds.length > 0 && (
        <MicChordCheckCard key={lesson.id} chordIds={lesson.micCheckChordIds} />
      )}

      {/* Pass Criteria & Completion CTA */}
      <section className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 sm:p-6">
        <h2 className="text-base font-extrabold text-[var(--text-primary)]">Khi nào sẵn sàng qua bài?</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[var(--text-secondary)]">
          {lesson.passCriteriaVi.map((c, idx) => (
            <li key={idx}>{c}</li>
          ))}
        </ul>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
          <button
            type="button"
            aria-pressed={isCompleted}
            onClick={() => void toggleLessonComplete(lesson.id)}
            className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-5 text-sm font-bold transition-colors ${
              isCompleted
                ? 'border border-[var(--status-intune)] bg-[var(--status-intune-soft)] text-[var(--status-intune)]'
                : 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)]'
            }`}
          >
            <CheckCircle size={18} weight={isCompleted ? 'fill' : 'regular'} aria-hidden="true" />
            <span>{isCompleted ? 'Đã hoàn thành bài học' : 'Đánh dấu hoàn thành bài học'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleLoadRoutine()}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 text-sm font-bold text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
          >
            <Play size={16} weight="fill" aria-hidden="true" />
            <span>Nạp lịch tập {getModuleShortLabel(mod)}</span>
          </button>
        </div>
      </section>

      {/* Module Practice Songs & Easy Riffs */}
      {(() => {
        const modSongs = getSongsByModuleId(mod.id);
        const modRiffs = getRiffsByModuleId(mod.id);
        if (modSongs.length === 0 && modRiffs.length === 0) return null;
        return (
          <section className="space-y-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            {modSongs.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--text-primary)]">
                    <MusicNotes size={18} className="text-[var(--accent-primary)]" aria-hidden="true" />
                    <span>Bài hát Play-Along thực hành cho {getModuleShortLabel(mod)} ({modSongs.length} bài)</span>
                  </h2>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {modSongs.map((s) => (
                    <Link
                      key={s.id}
                      to={`/songs/${s.id}`}
                      className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5 no-underline transition-colors hover:border-[var(--accent-primary)]"
                    >
                      <div>
                        <div className="text-sm font-bold text-[var(--text-primary)]">{s.titleVi}</div>
                        <div className="font-mono-num mt-1 text-xs text-[var(--text-secondary)]">
                          {s.requiredChordIds.join(' · ')} — {s.bpm} BPM ({s.timeSignature})
                        </div>
                      </div>
                      <span className="mt-2.5 text-xs font-bold text-[var(--accent-primary)]">
                        Mở Play-Along →
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {modRiffs.length > 0 && (
              <div className={modSongs.length > 0 ? 'space-y-3 border-t border-[var(--border-subtle)] pt-4' : 'space-y-3'}>
                <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--text-primary)]">
                  <Guitar size={18} className="text-[var(--accent-secondary)]" aria-hidden="true" />
                  <span>Easy Riffs (TAB) bổ trợ cho {getModuleShortLabel(mod)} ({modRiffs.length} câu)</span>
                </h2>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {modRiffs.map((r) => (
                    <Link
                      key={r.id}
                      to={`/riffs/${r.id}`}
                      className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5 no-underline transition-colors hover:border-[var(--accent-secondary)]"
                    >
                      <div>
                        <div className="text-sm font-bold text-[var(--text-primary)]">{r.titleVi}</div>
                        <div className="mt-1 text-xs text-[var(--text-secondary)]">
                          {r.difficulty} · {r.bpm} BPM · {r.artistRef}
                        </div>
                      </div>
                      <span className="mt-2.5 text-xs font-bold text-[var(--accent-secondary)]">
                        Tập TAB 6 dây →
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </section>
        );
      })()}

      {/* Prev / Next Lesson Nav */}
      <nav aria-label="Chuyển bài học trước hoặc tiếp theo" className="flex flex-wrap items-center justify-between gap-3 pt-2">
        {prevLesson ? (
          <Link
            to={`/learn/${prevLesson.id}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--text-primary)] no-underline hover:border-[var(--accent-primary)]"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Bài trước: {prevLesson.titleVi}</span>
          </Link>
        ) : (
          <span />
        )}

        {nextLesson && (
          <Link
            to={`/learn/${nextLesson.id}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--text-primary)] no-underline hover:border-[var(--accent-primary)]"
          >
            <span>Bài tiếp: {nextLesson.titleVi}</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        )}
      </nav>
    </article>
  );
}
