import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle,
  Circle,
  Metronome,
  MusicNotes,
  Play,
  Playlist,
  VideoCamera,
} from '@phosphor-icons/react';
import { getStrummingCourseSongById, STRUMMING_FOUNDATIONS_COURSE } from '../data/strummingCourse';
import { getStrummingLessonVideo, getVimeoEmbedUrl } from '../data/strummingCourseVideos';
import type { CourseLessonItem } from '../domain/types';
import { useAppStore } from '../state/useAppStore';
import { StrummingStrip } from '../components/guitar/StrummingStrip';

export function StrummingCoursePage() {
  const completedLessonIds = useAppStore((s) => s.profile.completedLessonIds);
  const toggleLessonComplete = useAppStore((s) => s.toggleLessonComplete);
  const [typeFilter, setTypeFilter] = useState<'all' | CourseLessonItem['type']>('all');
  const [expandedPracticeId, setExpandedPracticeId] = useState<string | null>(
    'strumming_course_grade_1_lesson_10_practice',
  );
  const [expandedVideoId, setExpandedVideoId] = useState<string | null>(null);

  const completedSet = useMemo(() => new Set(completedLessonIds), [completedLessonIds]);
  const course = STRUMMING_FOUNDATIONS_COURSE;
  const doneCount = useMemo(
    () => course.lessons.filter((l) => completedSet.has(l.id)).length,
    [course.lessons, completedSet],
  );
  const pct = Math.round((doneCount / Math.max(1, course.lessons.length)) * 100);

  const filteredLessons = useMemo(
    () =>
      typeFilter === 'all'
        ? course.lessons
        : course.lessons.filter((l) => l.type === typeFilter),
    [course.lessons, typeFilter],
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="space-y-4 border-b border-[var(--border-subtle)] pb-5">
        <Link
          to="/learn"
          className="inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-[var(--text-secondary)] no-underline hover:text-[var(--accent-primary)]"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Quay về Lộ trình học</span>
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold text-[var(--accent-primary)]">
              <Playlist size={14} weight="fill" aria-hidden="true" />
              <span>{course.shortTitle} · {course.durationLabel}</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              {course.titleVi}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
              {course.descriptionVi}
            </p>
          </div>

          <div className="min-w-48 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-[var(--text-secondary)]">Tiến độ khóa</span>
              <span className="font-mono-num text-[var(--text-primary)]">
                {doneCount}/{course.lessons.length} ({pct}%)
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
              <div
                className="h-full rounded-full bg-[var(--accent-primary)] transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Lọc nội dung khóa Strumming">
          {[
            { id: 'all', label: `Toàn bộ (${course.lessons.length})` },
            { id: 'video', label: 'Bài giảng kỹ thuật (18)' },
            { id: 'practice', label: 'Thực hành nhịp (5)' },
            { id: 'song', label: 'Bài Play-Along (5)' },
          ].map((tab) => {
            const active = typeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => setTypeFilter(tab.id as 'all' | CourseLessonItem['type'])}
                className={`min-h-10 cursor-pointer rounded-lg border px-3.5 text-xs font-bold transition-colors ${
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

      <ol className="space-y-3">
        {filteredLessons.map((item) => {
          const isDone = completedSet.has(item.id);
          const linkedSong = item.songId ? getStrummingCourseSongById(item.songId) : undefined;
          const isPracticeExpanded = expandedPracticeId === item.id;
          const lessonVideo = item.type === 'video' ? getStrummingLessonVideo(item.id) : null;
          const isVideoExpanded = expandedVideoId === item.id;

          return (
            <li
              key={item.id}
              className={`rounded-2xl border bg-[var(--bg-surface)] p-4 transition-colors ${
                isDone ? 'border-[var(--status-intune)]/40' : 'border-[var(--border-subtle)]'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <button
                    type="button"
                    aria-pressed={isDone}
                    aria-label={isDone ? `Bỏ đánh dấu hoàn thành ${item.titleVi}` : `Đánh dấu hoàn thành ${item.titleVi}`}
                    onClick={() => void toggleLessonComplete(item.id)}
                    className="mt-0.5 inline-flex min-h-10 min-w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:border-[var(--accent-primary)]"
                  >
                    {isDone ? (
                      <CheckCircle size={20} weight="fill" className="text-[var(--status-intune)]" aria-hidden="true" />
                    ) : (
                      <Circle size={20} className="text-[var(--border-strong)]" aria-hidden="true" />
                    )}
                  </button>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                      <span className="font-mono-num rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-[var(--text-secondary)]">
                        #{item.order}
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 ${
                          item.type === 'song'
                            ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                            : item.type === 'practice'
                              ? 'bg-[var(--status-intune-soft)] text-[var(--status-intune)]'
                              : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {item.subtitleVi}
                      </span>
                      {item.durationLabel && (
                        <span className="font-mono-num text-[var(--text-secondary)]">
                          · {item.durationLabel}
                        </span>
                      )}
                    </div>

                    <h2 className="text-base font-extrabold text-[var(--text-primary)]">{item.titleVi}</h2>
                    {item.titleEn !== item.titleVi && (
                      <p className="text-xs font-medium text-[var(--text-secondary)]">{item.titleEn}</p>
                    )}
                    <p className="pt-0.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {item.summaryVi}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {item.type === 'video' && (
                    <>
                      {lessonVideo && (
                        <button
                          type="button"
                          aria-expanded={isVideoExpanded}
                          onClick={() => {
                            setExpandedPracticeId(null);
                            setExpandedVideoId((curr) => (curr === item.id ? null : item.id));
                          }}
                          className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 text-xs font-bold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)]"
                        >
                          <Play size={14} weight="fill" aria-hidden="true" />
                          <span>{isVideoExpanded ? 'Thu gọn video' : 'Xem bài giảng'}</span>
                        </button>
                      )}
                      <Link
                        to="/tools?tab=metronome"
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs font-bold text-[var(--text-primary)] no-underline hover:border-[var(--accent-primary)]"
                      >
                        <Metronome size={15} aria-hidden="true" />
                        <span>Tập với Metronome</span>
                      </Link>
                    </>
                  )}

                  {item.type === 'practice' && item.patternId && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedPracticeId((curr) => (curr === item.id ? null : item.id))
                        }
                        className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 text-xs font-bold text-[var(--accent-on-primary)]"
                      >
                        <Play size={14} weight="fill" aria-hidden="true" />
                        <span>{isPracticeExpanded ? 'Thu gọn mẫu quạt' : 'Mở mẫu quạt tương tác'}</span>
                      </button>
                      <Link
                        to={`/tools?tab=metronome&pattern=${encodeURIComponent(item.patternId)}`}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs font-bold text-[var(--text-primary)] no-underline hover:border-[var(--accent-primary)]"
                      >
                        <Metronome size={15} aria-hidden="true" />
                        <span>Metronome</span>
                      </Link>
                    </>
                  )}

                  {item.type === 'song' && linkedSong && (
                    <Link
                      to={`/song/${linkedSong.id}`}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 text-xs font-bold text-[var(--accent-on-primary)] no-underline hover:bg-[var(--accent-primary-hover)]"
                    >
                      <MusicNotes size={15} weight="fill" aria-hidden="true" />
                      <span>Mở Play-Along ({linkedSong.bpm} BPM)</span>
                    </Link>
                  )}
                </div>
              </div>

              {item.type === 'video' && lessonVideo && isVideoExpanded && (
                <div className="mt-4 border-t border-[var(--border-subtle)] pt-3">
                  <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                    <VideoCamera size={14} aria-hidden="true" />
                    <span className="font-bold text-[var(--text-primary)]">{lessonVideo.title}</span>
                    {(item.durationLabel ?? lessonVideo.durationLabel) && (
                      <span className="font-mono-num">
                        · {item.durationLabel ?? lessonVideo.durationLabel}
                      </span>
                    )}
                  </div>
                  <iframe
                    src={getVimeoEmbedUrl(lessonVideo, true)}
                    title={item.titleVi}
                    allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
                    allowFullScreen
                    loading="lazy"
                    className="aspect-video w-full rounded-xl border border-[var(--border-subtle)] bg-black"
                  />
                </div>
              )}

              {item.type === 'practice' && item.patternId && isPracticeExpanded && (
                <div className="mt-4 border-t border-[var(--border-subtle)] pt-3">
                  <StrummingStrip patternId={item.patternId} initialBpm={85} demoChordId="G" />
                </div>
              )}

              {item.type === 'song' && linkedSong && (
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-xs text-[var(--text-secondary)]">
                  <span className="font-mono-num font-bold text-[var(--text-primary)]">
                    Key {linkedSong.key} · {linkedSong.timeSignature} · {linkedSong.strummingPatternId}
                  </span>
                  <span>· Hợp âm:</span>
                  {linkedSong.requiredChordIds.map((cid) => (
                    <span
                      key={cid}
                      className="font-mono-num rounded bg-[var(--bg-subtle)] px-2 py-0.5 font-bold text-[var(--text-primary)]"
                    >
                      {cid}
                    </span>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
