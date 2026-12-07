import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowCounterClockwise, CheckCircle, Timer } from '@phosphor-icons/react';
import {
  formatDurationCompact,
  formatElapsedClock,
  summarizeSongPlayCounts,
  toLocalDateISO,
} from '../../domain/analytics';
import type { SongPlayItemKind } from '../../domain/types';
import { useAppStore } from '../../state/useAppStore';

export interface SongPracticeTrackerBarProps {
  itemId: string;
  itemKind: SongPlayItemKind;
  itemTitle: string;
  isPlaying: boolean;
  sessionElapsedSeconds: number;
  todayTotalSeconds: number;
  compact?: boolean;
}

export function SongPracticeTrackerBar({
  itemId,
  itemKind,
  itemTitle,
  isPlaying,
  sessionElapsedSeconds,
  todayTotalSeconds,
  compact = false,
}: SongPracticeTrackerBarProps) {
  const songPlayEvents = useAppStore((s) => s.songPlayEvents);
  const recordSongPlay = useAppStore((s) => s.recordSongPlay);
  const undoLatestSongPlayToday = useAppStore((s) => s.undoLatestSongPlayToday);

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const isUpdatingRef = useRef(false);
  const statusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const todayISO = toLocalDateISO();
  const playSummary = useMemo(() => {
    const map = summarizeSongPlayCounts(songPlayEvents, todayISO);
    return map.get(itemId) ?? { total: 0, today: 0, latestTodayEventId: null };
  }, [songPlayEvents, itemId, todayISO]);

  useEffect(() => {
    return () => {
      if (statusTimerRef.current !== null) {
        clearTimeout(statusTimerRef.current);
      }
    };
  }, []);

  const flashStatus = (msg: string) => {
    if (statusTimerRef.current !== null) {
      clearTimeout(statusTimerRef.current);
    }
    setStatusMsg(msg);
    statusTimerRef.current = setTimeout(() => {
      setStatusMsg(null);
      statusTimerRef.current = null;
    }, 4000);
  };

  const handleMarkCompleted = async () => {
    if (isUpdatingRef.current) return;
    isUpdatingRef.current = true;
    setIsUpdating(true);
    try {
      await recordSongPlay({ itemId, itemKind });
      const freshTotal = summarizeSongPlayCounts(useAppStore.getState().songPlayEvents, todayISO).get(itemId)?.total ?? 1;
      flashStatus(`Đã tích hoàn thành lần thứ ${freshTotal} cho "${itemTitle}".`);
    } finally {
      isUpdatingRef.current = false;
      setIsUpdating(false);
    }
  };

  const handleUndoToday = async () => {
    if (isUpdatingRef.current) return;
    isUpdatingRef.current = true;
    setIsUpdating(true);
    try {
      const removed = await undoLatestSongPlayToday(itemId);
      if (removed) {
        flashStatus('Đã hoàn tác 1 lượt tích hôm nay.');
      }
    } finally {
      isUpdatingRef.current = false;
      setIsUpdating(false);
    }
  };

  return (
    <section
      aria-label="Theo dõi thời gian tập và số lần hoàn thành bài"
      className={`rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] ${
        compact ? 'px-3 py-2.5' : 'px-4 py-3'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Auto playback timer readout */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <div className="flex items-center gap-2">
            <Timer
              size={18}
              weight={isPlaying ? 'fill' : 'regular'}
              className={isPlaying ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'}
              aria-hidden="true"
            />
            <div className="flex flex-wrap items-baseline gap-1.5 text-xs">
              <span className="font-semibold text-[var(--text-secondary)]">Lượt này:</span>
              <span
                className={`font-mono-num text-sm font-extrabold ${
                  isPlaying ? 'text-[var(--accent-primary)]' : 'text-[var(--text-primary)]'
                }`}
              >
                {formatElapsedClock(sessionElapsedSeconds)}
              </span>
            </div>
          </div>

          <span className="hidden text-[var(--border-strong)] sm:inline" aria-hidden="true">
            |
          </span>

          <div className="flex items-baseline gap-1.5 text-xs">
            <span className="font-semibold text-[var(--text-secondary)]">Hôm nay:</span>
            <span className="font-mono-num text-sm font-extrabold text-[var(--text-primary)]">
              {formatDurationCompact(todayTotalSeconds)}
            </span>
          </div>

          {isPlaying && (
            <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--accent-primary)]">
              Đang đo tự động
            </span>
          )}
        </div>

        {/* Completion checkmark CTA + play counter + today undo */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isUpdating}
            onClick={() => void handleMarkCompleted()}
            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--status-intune)] bg-[var(--status-intune-soft)] px-3.5 text-xs font-extrabold text-[var(--status-intune)] transition-colors hover:bg-[var(--status-intune)] hover:text-[var(--accent-on-primary)] disabled:opacity-50"
          >
            <CheckCircle size={18} weight="fill" aria-hidden="true" />
            <span>Đã chơi xong</span>
          </button>

          <div className="flex items-baseline gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs">
            {playSummary.total > 0 ? (
              <>
                <span className="font-semibold text-[var(--text-secondary)]">Đã chơi:</span>
                <span className="font-mono-num text-sm font-extrabold text-[var(--text-primary)]">
                  {playSummary.total} lần
                </span>
                {playSummary.today > 0 && (
                  <span className="font-mono-num text-[11px] font-semibold text-[var(--status-intune)]">
                    (hôm nay {playSummary.today})
                  </span>
                )}
              </>
            ) : (
              <span className="font-semibold text-[var(--text-secondary)]">Chưa tích lượt nào</span>
            )}
          </div>

          {playSummary.today > 0 && (
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => void handleUndoToday()}
              title="Hoàn tác 1 lượt tích vừa bấm trong hôm nay"
              aria-label={`Hoàn tác 1 lượt tích hôm nay cho ${itemTitle}`}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2.5 text-xs font-bold text-[var(--text-secondary)] transition-colors hover:border-[var(--status-danger)] hover:text-[var(--status-danger)] disabled:opacity-50"
            >
              <ArrowCounterClockwise size={15} aria-hidden="true" />
              <span className="font-mono-num">-1</span>
            </button>
          )}
        </div>
      </div>

      {statusMsg && (
        <div
          role="status"
          aria-live="polite"
          className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-[var(--status-intune)]"
        >
          <CheckCircle size={14} weight="fill" aria-hidden="true" />
          <span>{statusMsg}</span>
        </div>
      )}
    </section>
  );
}
