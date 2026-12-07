import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle, Pause, Play, Plus, Stop } from '@phosphor-icons/react';
import { formatTimerMMSS } from '../../domain/analytics';
import { useWakeLock } from '../../hooks/useWakeLock';
import { getActiveRoutineItem, useRoutineSessionStore } from '../../state/useRoutineSessionStore';

/**
 * Global floating Routine Timer bar mounted in AppShell whenever a Practice Routine
 * session is active. Lets `kind: 'song'` steps run full-screen on `/songs/:songId`
 * with zero loss of music-stand legibility and no Spacebar shortcut conflict.
 */
export function RoutineTimerBar() {
  const navigate = useNavigate();
  const location = useLocation();

  const activeRoutine = useRoutineSessionStore((s) => s.activeRoutine);
  const currentIndex = useRoutineSessionStore((s) => s.currentIndex);
  const remainingSeconds = useRoutineSessionStore((s) => s.remainingSeconds);
  const isRunning = useRoutineSessionStore((s) => s.isRunning);
  const itemFinished = useRoutineSessionStore((s) => s.itemFinished);
  const syncElapsed = useRoutineSessionStore((s) => s.syncElapsed);
  const togglePause = useRoutineSessionStore((s) => s.togglePause);
  const extendOneMinute = useRoutineSessionStore((s) => s.extendOneMinute);
  const goToNextItem = useRoutineSessionStore((s) => s.goToNextItem);
  const finishEarly = useRoutineSessionStore((s) => s.finishEarly);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const currentItem = useRoutineSessionStore(getActiveRoutineItem);

  useWakeLock(Boolean(activeRoutine && isRunning));

  // Wall-clock countdown sync (keeps ticking accurately even across background browser tab throttling)
  useEffect(() => {
    if (!activeRoutine || !isRunning || itemFinished) return;
    const id = setInterval(() => {
      syncElapsed();
    }, 500);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncElapsed();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [activeRoutine, isRunning, itemFinished, syncElapsed]);

  if (!activeRoutine || !currentItem) return null;

  const isLast = currentIndex >= activeRoutine.items.length - 1;
  const targetSongPath = currentItem.kind === 'song' && currentItem.config.songId
    ? `/songs/${currentItem.config.songId}`
    : null;
  const currentRiffPath = currentItem.kind === 'riff' && currentItem.config.riffId
    ? `/riffs/${currentItem.config.riffId}`
    : null;
  const needsSongNav = targetSongPath !== null && location.pathname !== targetSongPath;
  const needsPracticeNav =
    targetSongPath === null &&
    location.pathname !== '/practice' &&
    (currentRiffPath === null || location.pathname !== currentRiffPath);

  const handleNext = async () => {
    if (isTransitioning) return;
    setIsTransitioning(true);
    try {
      const nextItem = activeRoutine.items[currentIndex + 1];
      await goToNextItem();
      if (nextItem) {
        if (nextItem.kind === 'song' && nextItem.config.songId) {
          navigate(`/songs/${nextItem.config.songId}`);
        } else {
          navigate('/practice?tab=routines');
        }
      } else {
        navigate('/practice?tab=routines');
      }
    } finally {
      setIsTransitioning(false);
    }
  };

  const handleStop = async () => {
    if (isTransitioning) return;
    setIsTransitioning(true);
    try {
      await finishEarly();
      navigate('/practice?tab=routines');
    } finally {
      setIsTransitioning(false);
    }
  };

  return (
    <div
      role="region"
      aria-label="Thanh đếm ngược buổi tập đang chạy"
      className={`border-b px-4 py-2.5 transition-colors ${
        itemFinished
          ? 'border-[var(--status-intune)] bg-[var(--status-intune-soft)]'
          : 'border-[var(--accent-primary)]/40 bg-[var(--accent-soft)]'
      }`}
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <span className="font-mono-num rounded-md bg-[var(--bg-surface)] px-2.5 py-1 text-base font-extrabold text-[var(--text-primary)]">
            {formatTimerMMSS(remainingSeconds)}
          </span>
          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-[var(--text-primary)]">
              Mục {currentIndex + 1}/{activeRoutine.items.length}: {currentItem.title}
            </div>
            <div className="truncate text-xs text-[var(--text-secondary)]">
              {itemFinished ? 'Hết giờ mục này — bạn có thể chuyển tiếp hoặc tập thêm 1 phút.' : activeRoutine.name}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {needsSongNav && targetSongPath && (
            <button
              type="button"
              onClick={() => navigate(targetSongPath)}
              className="min-h-9 cursor-pointer rounded-md bg-[var(--accent-secondary)] px-3 text-xs font-bold text-white"
            >
              Mở bài Play-Along
            </button>
          )}
          {needsPracticeNav && (
            <button
              type="button"
              onClick={() => navigate('/practice?tab=routines')}
              className="min-h-9 cursor-pointer rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-bold text-[var(--text-primary)]"
            >
              Về màn hình tập
            </button>
          )}

          {!itemFinished && (
            <button
              type="button"
              onClick={togglePause}
              aria-label={isRunning ? 'Tạm dừng đồng hồ buổi tập' : 'Tiếp tục đồng hồ buổi tập'}
              className="inline-flex min-h-9 min-w-9 cursor-pointer items-center justify-center rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--text-primary)]"
            >
              {isRunning ? <Pause size={15} weight="fill" aria-hidden="true" /> : <Play size={15} weight="fill" aria-hidden="true" />}
            </button>
          )}

          <button
            type="button"
            onClick={extendOneMinute}
            className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--text-primary)]"
          >
            <Plus size={13} aria-hidden="true" />
            <span>1p</span>
          </button>

          <button
            type="button"
            disabled={isTransitioning}
            onClick={() => void handleNext()}
            className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-md bg-[var(--accent-primary)] px-3 text-xs font-bold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50"
          >
            {isLast ? (
              <>
                <CheckCircle size={15} weight="fill" aria-hidden="true" />
                <span>Hoàn thành</span>
              </>
            ) : (
              <>
                <span>Mục tiếp</span>
                <ArrowRight size={14} weight="bold" aria-hidden="true" />
              </>
            )}
          </button>

          <button
            type="button"
            disabled={isTransitioning}
            onClick={() => void handleStop()}
            aria-label="Kết thúc buổi tập sớm"
            className="inline-flex min-h-9 min-w-9 cursor-pointer items-center justify-center rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 text-xs font-semibold text-[var(--status-danger)] disabled:opacity-50"
          >
            <Stop size={15} weight="fill" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
