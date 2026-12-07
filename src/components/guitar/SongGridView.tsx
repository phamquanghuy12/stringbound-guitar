import { PencilSimple } from '@phosphor-icons/react';
import type { BarGradeSnapshot } from '../../audio/dsp/realtimeChordScorer';
import type { LoopBounds } from '../../audio/lookaheadScheduler';
import type { ResolvedSongLyrics } from '../../domain/lyrics';
import type { Song } from '../../domain/types';

interface SongGridViewProps {
  song: Song;
  activeBarIndex: number;
  activeLoop: LoopBounds | null;
  resolvedLyrics: ResolvedSongLyrics;
  barGradesState: Map<number, BarGradeSnapshot>;
  showLyrics: boolean;
  onSeekToBar: (barIndex: number) => void;
  onOpenEditor: () => void;
}

export function SongGridView({
  song,
  activeBarIndex,
  activeLoop,
  resolvedLyrics,
  barGradesState,
  showLyrics,
  onSeekToBar,
  onOpenEditor,
}: SongGridViewProps) {
  return (
    <section
      aria-label="Sơ đồ tổng quan toàn bộ ô nhịp bài hát"
      className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-[var(--text-secondary)]">
          Bấm vào ô nhịp bất kỳ để nhảy tới đó ngay lập tức. Bật nút <strong>Lặp A–B</strong> bên dưới để tập đi tập lại đoạn khó.
        </p>
        {showLyrics && (
          <button
            type="button"
            onClick={onOpenEditor}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
          >
            <PencilSimple size={15} aria-hidden="true" />
            <span>Sửa lời</span>
          </button>
        )}
      </div>
      {song.sections.map((section, sIdx) => {
        const startOffset = song.sections
          .slice(0, sIdx)
          .reduce((acc, sec) => acc + sec.measures.length, 0);
        return (
          <div key={`${section.label}-${sIdx}`} className="space-y-1.5">
            <h2 className="text-xs font-bold text-[var(--text-secondary)]">{section.label}</h2>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {section.measures.map((m, mIdx) => {
                const globalBar = startOffset + mIdx;
                const isCurrent = globalBar === activeBarIndex;
                const inLoop = activeLoop && globalBar >= activeLoop.startBar && globalBar <= activeLoop.endBar;
                const barLyric = resolvedLyrics.lines[globalBar];
                const barGrade = barGradesState.get(globalBar)?.overallGrade ?? 'pending';
                const gradeBadge =
                  barGrade === 'perfect'
                    ? { label: '✓', cls: 'bg-[var(--status-intune-soft)] text-[var(--status-intune)]' }
                    : barGrade === 'good'
                      ? { label: '~', cls: 'bg-[var(--status-warn-soft)] text-[var(--status-warn)]' }
                      : barGrade === 'wrong' || barGrade === 'miss'
                        ? { label: '✗', cls: 'bg-[var(--status-danger-soft)] text-[var(--status-danger)]' }
                        : null;
                return (
                  <button
                    key={globalBar}
                    type="button"
                    onClick={() => onSeekToBar(globalBar)}
                    className={`flex min-h-14 cursor-pointer flex-col justify-between gap-1.5 rounded-lg border px-3 py-2 text-left transition-colors ${
                      isCurrent
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                        : barGrade === 'perfect'
                          ? 'border-[var(--status-intune)] bg-[var(--status-intune-soft)]/50 text-[var(--text-primary)]'
                          : barGrade === 'good'
                            ? 'border-[var(--status-warn)] bg-[var(--status-warn-soft)]/50 text-[var(--text-primary)]'
                            : barGrade === 'wrong' || barGrade === 'miss'
                              ? 'border-[var(--status-danger)] bg-[var(--status-danger-soft)]/50 text-[var(--text-primary)]'
                              : inLoop
                                ? 'border-[var(--accent-secondary)] bg-[var(--accent-secondary-soft)] text-[var(--text-primary)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span className="text-xl font-extrabold">
                        {m.chordId}
                        {m.secondChordId ? ` / ${m.secondChordId}` : ''}
                      </span>
                      <div className="flex items-center gap-1">
                        {gradeBadge && (
                          <span className={`font-mono-num rounded px-1.5 py-0.5 text-[11px] font-extrabold ${gradeBadge.cls}`}>
                            {gradeBadge.label}
                          </span>
                        )}
                        <span className="font-mono-num text-xs text-[var(--text-secondary)]">
                          #{globalBar + 1}
                        </span>
                      </div>
                    </div>
                    {showLyrics && barLyric && (
                      <span
                        className={`line-clamp-2 text-xs leading-snug ${
                          barLyric.isInstrumentalCue
                            ? 'italic text-[var(--text-secondary)]'
                            : 'font-medium text-[var(--text-secondary)]'
                        }`}
                      >
                        {barLyric.text ? barLyric.text.replace(/\s*\|\s*/g, ' · ') : '♪ Nhạc dạo'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </section>
  );
}
