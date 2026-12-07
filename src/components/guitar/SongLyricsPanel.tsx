import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CaretDown,
  CaretUp,
  EyeSlash,
  MicrophoneStage,
  PencilSimple,
  Repeat,
  TextAa,
} from '@phosphor-icons/react';
import type { LoopBounds } from '../../audio/lookaheadScheduler';
import {
  getNextLyricTarget,
  groupLyricsBySection,
  type ResolvedLyricLine,
  type ResolvedSongLyrics,
} from '../../domain/lyrics';
import { transposeChordSymbol } from '../../domain/musicTheory';

interface SongLyricsPanelProps {
  lyrics: ResolvedSongLyrics;
  activeBarIndex: number;
  isPlaying: boolean;
  isCountIn: boolean;
  countInBeat: number;
  capo: number;
  loop: LoopBounds | null;
  onSeekToBar: (barIndex: number) => void;
  onOpenEditor: () => void;
  onHideLyrics: () => void;
}

function formatChordPill(chordId: string, secondChordId: string | undefined, capo: number): string {
  const base = secondChordId ? `${chordId} / ${secondChordId}` : chordId;
  if (capo <= 0) return base;
  const t1 = transposeChordSymbol(chordId, capo);
  const t2 = secondChordId ? transposeChordSymbol(secondChordId, capo) : null;
  return `${base} (${t2 ? `${t1}/${t2}` : t1})`;
}

function LyricLineContent({
  line,
  isLarge,
  isActive,
}: {
  line: ResolvedLyricLine;
  isLarge: boolean;
  isActive: boolean;
}) {
  if (!line.text) {
    return (
      <span className="italic text-[var(--text-secondary)]">
        ♪ Nhạc dạo — giữ đều nhịp quạt
      </span>
    );
  }

  // Split-bar chord cue syntax: "first half | second half"
  if (line.secondChordId && line.text.includes('|')) {
    const [firstHalf, ...rest] = line.text.split('|');
    const secondHalf = rest.join('|').trim();
    return (
      <span className="inline-flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span>{firstHalf.trim()}</span>
        <span
          className={`font-mono-num inline-flex items-center rounded px-1.5 py-0.5 text-xs font-extrabold ${
            isActive
              ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
              : 'bg-[var(--bg-surface)] text-[var(--accent-primary)] border border-[var(--border-subtle)]'
          }`}
        >
          {line.secondChordId}
        </span>
        <span className={isLarge ? '' : ''}>{secondHalf}</span>
      </span>
    );
  }

  return <span>{line.text}</span>;
}

export function SongLyricsPanel({
  lyrics,
  activeBarIndex,
  isPlaying,
  isCountIn,
  countInBeat,
  capo,
  loop,
  onSeekToBar,
  onOpenEditor,
  onHideLyrics,
}: SongLyricsPanelProps) {
  const [expanded, setExpanded] = useState(false);
  const [largeText, setLargeText] = useState(false);

  const sheetScrollRef = useRef<HTMLDivElement | null>(null);
  const activeRowRef = useRef<HTMLButtonElement | null>(null);

  const totalBars = lyrics.lines.length;
  const clampedActive = Math.max(0, Math.min(totalBars - 1, activeBarIndex));
  const currentLine = lyrics.lines[clampedActive];

  const upcomingTarget = useMemo(() => {
    if (isCountIn) {
      const startBar = loop ? loop.startBar : clampedActive;
      return { barIndex: Math.max(0, Math.min(totalBars - 1, startBar)), wrapsLoop: false };
    }
    return getNextLyricTarget(clampedActive, totalBars, loop);
  }, [isCountIn, loop, clampedActive, totalBars]);

  const upcomingLine = upcomingTarget ? lyrics.lines[upcomingTarget.barIndex] : null;

  // Group lines by section for the expandable full songsheet
  const sections = useMemo(() => groupLyricsBySection(lyrics.lines), [lyrics.lines]);

  // Gently keep active lyric row centered inside the expanded sheet without scrolling the whole page
  useEffect(() => {
    if (!expanded) return;
    const container = sheetScrollRef.current;
    const row = activeRowRef.current;
    if (!container || !row) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const rowTop = row.offsetTop;
    const targetScrollTop = Math.max(0, rowTop - container.clientHeight / 2 + row.clientHeight / 2);
    container.scrollTo({
      top: targetScrollTop,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  }, [expanded, clampedActive]);

  const sourceLabel =
    lyrics.source === 'custom'
      ? 'Lời cá nhân'
      : lyrics.source === 'practice-adaptation'
        ? 'Lời tập hát (bản quyền mở)'
        : 'Lời đồng bộ';

  if (!currentLine) return null;

  return (
    <section
      aria-label="Lời bài hát đồng bộ theo ô nhịp"
      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
    >
      {/* Header Row: Section Context, Source Label & Compact Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--accent-primary)]">
            <MicrophoneStage size={16} weight="fill" aria-hidden="true" />
            <span>Lời bài hát</span>
          </span>
          <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-bold text-[var(--text-primary)]">
            {currentLine.sectionLabel}
          </span>
          <span className="font-mono-num text-xs text-[var(--text-secondary)]">
            Ô #{clampedActive + 1}/{totalBars}
          </span>
          <span className="text-xs text-[var(--text-secondary)]">{sourceLabel}</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-pressed={largeText}
            aria-label={largeText ? 'Chuyển về cỡ chữ vừa' : 'Phóng to chữ cho giá nhạc'}
            onClick={() => setLargeText((v) => !v)}
            title={largeText ? 'Chuyển về cỡ chữ vừa' : 'Phóng to chữ cho giá nhạc (60–80cm)'}
            className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1 rounded-lg border px-2.5 text-xs font-bold transition-colors ${
              largeText
                ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <TextAa size={16} aria-hidden="true" />
            <span className="hidden sm:inline">{largeText ? 'Chữ lớn' : 'Cỡ chữ'}</span>
          </button>

          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 sm:px-3 text-xs font-bold text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
          >
            {expanded ? (
              <>
                <CaretUp size={15} aria-hidden="true" />
                <span>Thu gọn</span>
              </>
            ) : (
              <>
                <CaretDown size={15} aria-hidden="true" />
                <span>Xem cả bài</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenEditor}
            className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 sm:px-3 text-xs font-bold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)]"
          >
            <PencilSimple size={15} aria-hidden="true" />
            <span>Sửa lời</span>
          </button>

          <button
            type="button"
            onClick={onHideLyrics}
            aria-label="Tắt hiển thị lời bài hát (phím C)"
            title="Tắt lời bài hát (C)"
            className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs font-bold text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
          >
            <EyeSlash size={16} aria-hidden="true" />
            <span className="hidden sm:inline">Ẩn</span>
          </button>
        </div>
      </div>

      {/* Live 2-Line Music-Stand Teleprompter (Active Bar + Upcoming Cue) */}
      <div className="mt-3 space-y-2.5" aria-live="polite" aria-atomic="true">
        {isCountIn && isPlaying ? (
          <div className="rounded-lg border-l-4 border-[var(--accent-primary)] bg-[var(--accent-soft)]/70 px-4 py-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[var(--accent-primary)]">
              <span className="font-mono-num">Đếm nhịp vào · Phách {countInBeat}</span>
              <span>— Hít hơi sẵn sàng vào câu đầu tiên</span>
            </div>
            <p
              className={`mt-1 font-bold text-[var(--text-primary)] ${
                largeText ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg'
              }`}
            >
              Chuẩn bị hát cùng hợp âm {upcomingLine?.chordId ?? currentLine.chordId}...
            </p>
          </div>
        ) : (
          <div className="rounded-lg border-l-4 border-[var(--accent-primary)] bg-[var(--accent-soft)]/70 px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono-num inline-flex items-center rounded-md bg-[var(--accent-primary)] px-2 py-0.5 text-xs font-extrabold text-[var(--accent-on-primary)]">
                {formatChordPill(currentLine.chordId, currentLine.secondChordId, capo)}
              </span>
              <span className="font-mono-num text-xs font-semibold text-[var(--text-secondary)]">
                Đang hát · Ô #{currentLine.barIndex + 1}
              </span>
            </div>
            <p
              className={`mt-1.5 leading-snug ${
                currentLine.isInstrumentalCue
                  ? 'font-semibold italic text-[var(--text-secondary)]'
                  : 'font-extrabold text-[var(--text-primary)]'
              } ${largeText ? 'text-xl sm:text-2xl' : 'text-lg sm:text-xl'}`}
            >
              <LyricLineContent line={currentLine} isLarge={largeText} isActive />
            </p>
          </div>
        )}

        {/* Upcoming Line Preview */}
        {upcomingLine ? (
          <button
            type="button"
            onClick={() => onSeekToBar(upcomingLine.barIndex)}
            className="flex w-full min-h-11 cursor-pointer flex-wrap items-baseline justify-between gap-x-3 gap-y-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/80 px-4 py-2.5 text-left transition-colors hover:border-[var(--border-strong)]"
          >
            <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-2">
              <span className="shrink-0 text-xs font-bold text-[var(--text-secondary)]">
                {upcomingTarget?.wrapsLoop ? (
                  <span className="inline-flex items-center gap-1 text-[var(--accent-secondary)]">
                    <Repeat size={13} aria-hidden="true" />
                    <span>Lặp lại:</span>
                  </span>
                ) : (
                  'Tiếp theo:'
                )}
              </span>
              <span className="font-mono-num shrink-0 rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-xs font-bold text-[var(--text-primary)] border border-[var(--border-subtle)]">
                {upcomingLine.chordId}
                {upcomingLine.secondChordId ? ` / ${upcomingLine.secondChordId}` : ''}
              </span>
              <span
                className={`min-w-0 flex-1 ${
                  upcomingLine.isInstrumentalCue
                    ? 'italic text-[var(--text-secondary)]'
                    : 'font-semibold text-[var(--text-secondary)]'
                } ${largeText ? 'text-base sm:text-lg' : 'text-sm sm:text-base'}`}
              >
                <LyricLineContent line={upcomingLine} isLarge={largeText} isActive={false} />
              </span>
            </div>
            <span className="font-mono-num shrink-0 text-xs text-[var(--text-secondary)]">
              #{upcomingLine.barIndex + 1}
            </span>
          </button>
        ) : (
          <div className="rounded-lg border border-dashed border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)]">
            Ô nhịp cuối cùng của bài hát — ngân trọn phách kết!
          </div>
        )}
      </div>

      {/* Expandable Full Chords-over-Lyrics Sheet (Click any bar to seek!) */}
      {expanded && (
        <div className="mt-4 border-t border-[var(--border-subtle)] pt-3">
          <p className="mb-2 text-xs text-[var(--text-secondary)]">
            Bấm vào bất kỳ dòng lời nào để nhảy thẳng tới ô nhịp đó.
          </p>
          <div
            ref={sheetScrollRef}
            className="relative max-h-72 space-y-4 overflow-y-auto pr-1"
          >
            {sections.map((sec, sIdx) => (
              <div key={`${sec.label}-${sIdx}`} className="space-y-1">
                <h3 className="sticky top-0 z-10 bg-[var(--bg-surface)] py-1 text-xs font-extrabold text-[var(--text-secondary)]">
                  {sec.label}
                </h3>
                <div className="space-y-1">
                  {sec.lines.map((line) => {
                    const isCurrent = line.barIndex === clampedActive && !isCountIn;
                    const inLoop =
                      loop !== null &&
                      line.barIndex >= loop.startBar &&
                      line.barIndex <= loop.endBar;
                    return (
                      <button
                        key={line.barIndex}
                        ref={isCurrent ? activeRowRef : null}
                        type="button"
                        aria-current={isCurrent ? 'true' : undefined}
                        onClick={() => onSeekToBar(line.barIndex)}
                        className={`flex w-full min-h-11 cursor-pointer items-baseline gap-3 rounded-lg border px-3 py-2 text-left transition-colors ${
                          isCurrent
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                            : inLoop
                              ? 'border-[var(--accent-secondary)] bg-[var(--accent-secondary-soft)]/70 text-[var(--text-primary)]'
                              : 'border-transparent bg-[var(--bg-subtle)]/55 text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <span className="font-mono-num w-8 shrink-0 text-xs text-[var(--text-secondary)]">
                          #{line.barIndex + 1}
                        </span>
                        <span className="font-mono-num w-16 shrink-0 text-xs font-extrabold text-[var(--accent-primary)]">
                          {line.chordId}
                          {line.secondChordId ? `/${line.secondChordId}` : ''}
                        </span>
                        <span
                          className={`min-w-0 flex-1 leading-snug ${
                            line.isInstrumentalCue
                              ? 'italic text-[var(--text-secondary)]'
                              : isCurrent
                                ? 'font-bold text-[var(--text-primary)]'
                                : 'font-medium text-[var(--text-primary)]'
                          } ${largeText ? 'text-base sm:text-lg' : 'text-sm'}`}
                        >
                          <LyricLineContent line={line} isLarge={largeText} isActive={isCurrent} />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
