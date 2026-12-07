import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowCounterClockwise,
  ArrowSquareOut,
  Crosshair,
  LinkSimple,
  MagnifyingGlass,
  MusicNotes,
  SpeakerHigh,
  WarningCircle,
  YoutubeLogo,
} from '@phosphor-icons/react';
import type { LoopBounds } from '../../audio/lookaheadScheduler';
import {
  formatYouTubeErrorVi,
  loadYouTubeIframeAPI,
  YT_PLAYER_STATE,
  type YTPlayerInstance,
} from '../../audio/youtubeApiLoader';
import {
  YouTubeSyncTimeline,
  type YouTubeMediaState,
} from '../../audio/youtubeTimeline';
import { getStrummingPatternById } from '../../data/strummingPatterns';
import type { CustomYouTubeTrack, FlattenedMeasure, Song, StrummingPattern } from '../../domain/types';
import {
  extractYouTubeVideoId,
  isValidYouTubeVideoId,
  pickClosestYouTubeRate,
  type ResolvedYouTubeTrack,
} from '../../domain/youtubeTrack';

export interface YouTubeVocalController {
  play(): void;
  pause(): void;
  seekToSeconds(seconds: number): void;
  seekToBar(barIndex: number): void;
  getCurrentTime(): number;
  isReady(): boolean;
}

interface YouTubeVocalDockProps {
  song: Song;
  totalBars: number;
  measures?: FlattenedMeasure[];
  pattern: StrummingPattern;
  track: ResolvedYouTubeTrack | null;
  hasBuiltInTrack: boolean;
  tempoPercent: number;
  loop: LoopBounds | null;
  onTimelineChange: (timeline: YouTubeSyncTimeline | null) => void;
  onControllerChange: (controller: YouTubeVocalController | null) => void;
  onPlayingChange: (playing: boolean) => void;
  onPlaybackRateChange: (rate: number) => void;
  onSaveTrack: (track: CustomYouTubeTrack | null) => void;
  onSwitchToSynth: () => void;
}

function formatMMSS(sec: number): string {
  const clamped = Math.max(0, Math.floor(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function YouTubeVocalDock({
  song,
  totalBars,
  measures,
  pattern,
  track,
  hasBuiltInTrack,
  tempoPercent,
  loop,
  onTimelineChange,
  onControllerChange,
  onPlayingChange,
  onPlaybackRateChange,
  onSaveTrack,
  onSwitchToSynth,
}: YouTubeVocalDockProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const readyRef = useRef(false);
  const mediaStateRef = useRef<YouTubeMediaState>({
    currentTimeSec: 0,
    isPlaying: false,
    playbackRate: 1,
  });
  const availableRatesRef = useRef<number[]>([0.25, 0.5, 0.75, 1, 1.25, 1.5, 2]);
  const triedFallbackRef = useRef(false);

  const [activeVideoId, setActiveVideoId] = useState<string | null>(track?.videoId ?? null);
  const [playerReady, setPlayerReady] = useState(false);
  const [isPlayerPlaying, setIsPlayerPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(Boolean(track?.videoId));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [volume, setVolume] = useState(85);
  const [activeRate, setActiveRate] = useState(1);
  const [displayTime, setDisplayTime] = useState({ current: 0, duration: 0 });
  const [showUrlForm, setShowUrlForm] = useState(!track);
  const [urlInput, setUrlInput] = useState('');
  const [urlError, setUrlError] = useState<string | null>(null);

  // Sync local activeVideoId ONLY when the configured videoId actually changes
  const configuredVideoId = track?.videoId ?? null;
  useEffect(() => {
    triedFallbackRef.current = false;
    setActiveVideoId(configuredVideoId);
    setErrorMsg(null);
    setStatusNote(null);
    setIsPlayerPlaying(false);
    setDisplayTime({ current: 0, duration: 0 });
    if (!configuredVideoId) {
      setShowUrlForm(true);
    }
  }, [configuredVideoId]);

  const offsetSeconds = track?.offsetSeconds ?? 0;
  const syncBpm = track?.syncBpm ?? song.bpm;
  const wrapProgression = track?.wrapProgression ?? true;
  const [bpmDraft, setBpmDraft] = useState(String(syncBpm));

  useEffect(() => {
    setBpmDraft(String(syncBpm));
  }, [syncBpm]);

  // Create stable YouTubeSyncTimeline instance per song/pattern
  const timeline = useMemo(
    () =>
      new YouTubeSyncTimeline({
        totalBars,
        measures,
        getPatternById: getStrummingPatternById,
        pattern,
        offsetSeconds,
        syncBpm,
        wrapProgression,
        getMediaState: () => {
          const p = playerRef.current;
          if (p && readyRef.current) {
            try {
              const t = p.getCurrentTime();
              if (Number.isFinite(t)) {
                mediaStateRef.current.currentTimeSec = t;
              }
            } catch {
              // Ignore transient iframe teardown errors
            }
          }
          return mediaStateRef.current;
        },
      }),
    // Only recreate timeline when song length/measures/pattern changes; calibration updates flow via updateConfig()
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [totalBars, measures, pattern],
  );

  useEffect(() => {
    timeline.updateConfig({ offsetSeconds, syncBpm, wrapProgression });
  }, [timeline, offsetSeconds, syncBpm, wrapProgression]);

  useEffect(() => {
    onTimelineChange(activeVideoId ? timeline : null);
    return () => onTimelineChange(null);
  }, [activeVideoId, timeline, onTimelineChange]);

  // Keep latest callbacks in refs so YT.Player doesn't re-instantiate on parent re-renders
  const fallbackIdRef = useRef<string | undefined>(track?.fallbackVideoId);
  fallbackIdRef.current = track?.fallbackVideoId;
  const onPlayingChangeRef = useRef(onPlayingChange);
  onPlayingChangeRef.current = onPlayingChange;
  const onPlaybackRateChangeRef = useRef(onPlaybackRateChange);
  onPlaybackRateChangeRef.current = onPlaybackRateChange;
  const onControllerChangeRef = useRef(onControllerChange);
  onControllerChangeRef.current = onControllerChange;
  const tempoPercentRef = useRef(tempoPercent);
  tempoPercentRef.current = tempoPercent;
  const volumeRef = useRef(volume);
  volumeRef.current = volume;

  // StrictMode-safe YT.Player lifecycle: mount into an imperatively created child div
  useEffect(() => {
    const host = hostRef.current;
    if (!host || !activeVideoId) {
      readyRef.current = false;
      setPlayerReady(false);
      setIsPlayerPlaying(false);
      setIsLoading(false);
      setDisplayTime({ current: 0, duration: 0 });
      onControllerChangeRef.current(null);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setPlayerReady(false);
    setIsPlayerPlaying(false);
    setErrorMsg(null);
    setDisplayTime({ current: 0, duration: 0 });
    readyRef.current = false;
    mediaStateRef.current = { currentTimeSec: 0, isPlaying: false, playbackRate: 1 };
    timeline.resetClock(0);

    host.replaceChildren();
    const mountDiv = document.createElement('div');
    mountDiv.className = 'h-full w-full';
    host.appendChild(mountDiv);

    const applyDesiredRate = (player: YTPlayerInstance) => {
      try {
        const rates = player.getAvailablePlaybackRates?.() ?? [];
        if (rates.length > 0) availableRatesRef.current = rates;
        const target = pickClosestYouTubeRate(tempoPercentRef.current / 100, availableRatesRef.current);
        player.setPlaybackRate(target);
        mediaStateRef.current.playbackRate = target;
        setActiveRate(target);
        onPlaybackRateChangeRef.current(target);
      } catch {
        // Ignore if player is not ready yet
      }
    };

    void loadYouTubeIframeAPI()
      .then((YT) => {
        if (cancelled) return;
        const player = new YT.Player(mountDiv, {
          videoId: activeVideoId,
          width: '100%',
          height: '100%',
          playerVars: {
            playsinline: 1,
            rel: 0,
            modestbranding: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (ev) => {
              if (cancelled) return;
              readyRef.current = true;
              setPlayerReady(true);
              setIsLoading(false);
              try {
                ev.target.setVolume(volumeRef.current);
                applyDesiredRate(ev.target);
                const dur = ev.target.getDuration?.() ?? 0;
                setDisplayTime({ current: 0, duration: Number.isFinite(dur) ? dur : 0 });
              } catch {
                // Ignore transient readiness errors
              }
            },
            onStateChange: (ev) => {
              if (cancelled) return;
              const playing = ev.data === YT_PLAYER_STATE.PLAYING;
              mediaStateRef.current.isPlaying = playing;
              setIsPlayerPlaying(playing);
              try {
                const t = ev.target.getCurrentTime();
                const dur = ev.target.getDuration?.() ?? 0;
                if (Number.isFinite(t)) {
                  mediaStateRef.current.currentTimeSec = t;
                  if (!playing) timeline.resetClock(t);
                  setDisplayTime((prev) => ({
                    current: Math.max(0, Math.floor(t)),
                    duration: Number.isFinite(dur) ? Math.max(0, Math.floor(dur)) : prev.duration,
                  }));
                }
              } catch {
                // Ignore
              }
              onPlayingChangeRef.current(playing);
            },
            onPlaybackRateChange: (ev) => {
              if (cancelled) return;
              const r = Number(ev.data) || 1;
              mediaStateRef.current.playbackRate = r;
              setActiveRate(r);
              onPlaybackRateChangeRef.current(r);
            },
            onError: (ev) => {
              if (cancelled) return;
              const code = Number(ev.data);
              // Automatically try curated fallback video once if owner blocked embedded playback
              const fallbackId = fallbackIdRef.current;
              if (
                (code === 101 || code === 150) &&
                fallbackId &&
                fallbackId !== activeVideoId &&
                isValidYouTubeVideoId(fallbackId) &&
                !triedFallbackRef.current
              ) {
                triedFallbackRef.current = true;
                setStatusNote('Bản gốc chặn phát nhúng — đã tự chuyển sang bản YouTube dự phòng.');
                setActiveVideoId(fallbackId);
                return;
              }
              setIsLoading(false);
              readyRef.current = false;
              setPlayerReady(false);
              setIsPlayerPlaying(false);
              mediaStateRef.current.isPlaying = false;
              onPlayingChangeRef.current(false);
              setErrorMsg(formatYouTubeErrorVi(code));
            },
          },
        });
        playerRef.current = player;
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setIsLoading(false);
        setPlayerReady(false);
        setIsPlayerPlaying(false);
        setErrorMsg(err instanceof Error ? err.message : 'Không thể khởi tạo trình phát YouTube.');
      });

    return () => {
      cancelled = true;
      readyRef.current = false;
      mediaStateRef.current.isPlaying = false;
      onPlayingChangeRef.current(false);
      const p = playerRef.current;
      playerRef.current = null;
      if (p) {
        try {
          p.destroy();
        } catch {
          // Ignore teardown errors
        }
      }
      host.replaceChildren();
    };
  }, [activeVideoId, timeline]);

  // Expose imperative controller to SongPlayerPage (Space / R / Seek / Grid / Lyrics clicks)
  useEffect(() => {
    if (!activeVideoId) {
      onControllerChangeRef.current(null);
      return;
    }

    const controller: YouTubeVocalController = {
      play: () => {
        const p = playerRef.current;
        if (!p || !readyRef.current) return;
        try {
          p.playVideo();
        } catch {
          // Ignore
        }
      },
      pause: () => {
        const p = playerRef.current;
        if (!p || !readyRef.current) return;
        try {
          p.pauseVideo();
        } catch {
          // Ignore
        }
      },
      seekToSeconds: (seconds: number) => {
        const p = playerRef.current;
        const clamped = Math.max(0, seconds);
        mediaStateRef.current.currentTimeSec = clamped;
        timeline.resetClock(clamped);
        setDisplayTime((prev) => ({ ...prev, current: Math.max(0, Math.floor(clamped)) }));
        if (!p || !readyRef.current) return;
        try {
          p.seekTo(clamped, true);
        } catch {
          // Ignore
        }
      },
      seekToBar: (barIndex: number) => {
        const targetSec = timeline.getBarStartTimeSeconds(barIndex);
        controller.seekToSeconds(targetSec);
      },
      getCurrentTime: () => {
        const p = playerRef.current;
        if (!p || !readyRef.current) return mediaStateRef.current.currentTimeSec;
        try {
          const t = p.getCurrentTime();
          return Number.isFinite(t) ? t : mediaStateRef.current.currentTimeSec;
        } catch {
          return mediaStateRef.current.currentTimeSec;
        }
      },
      isReady: () => readyRef.current,
    };

    onControllerChangeRef.current(controller);
    return () => onControllerChangeRef.current(null);
  }, [activeVideoId, offsetSeconds, syncBpm, pattern.beatsPerBar, timeline]);

  // Sync tempo slider -> YouTube playbackRate (skip redundant initial postMessage after onReady)
  useEffect(() => {
    const p = playerRef.current;
    if (!p || !playerReady) return;
    const target = pickClosestYouTubeRate(tempoPercent / 100, availableRatesRef.current);
    if (Math.abs(mediaStateRef.current.playbackRate - target) < 0.001) return;
    try {
      p.setPlaybackRate(target);
      mediaStateRef.current.playbackRate = target;
      setActiveRate(target);
      onPlaybackRateChangeRef.current(target);
    } catch {
      // Ignore
    }
  }, [tempoPercent, playerReady]);

  // Sync volume slider -> YouTube volume
  useEffect(() => {
    const p = playerRef.current;
    if (!p || !playerReady) return;
    try {
      p.setVolume(volume);
    } catch {
      // Ignore
    }
  }, [volume, playerReady]);

  // Monitor time readout + enforce A-B Loop boundary while playing (paused when idle to save battery)
  useEffect(() => {
    if (!playerReady || !isPlayerPlaying) return;
    const id = window.setInterval(() => {
      const p = playerRef.current;
      if (!p || !readyRef.current) return;
      try {
        const curr = p.getCurrentTime();
        const dur = p.getDuration();
        const safeDur = Number.isFinite(dur) ? dur : 0;
        if (Number.isFinite(curr)) {
          mediaStateRef.current.currentTimeSec = curr;
          const wholeCurr = Math.max(0, Math.floor(curr));
          const wholeDur = Math.max(0, Math.floor(safeDur));
          setDisplayTime((prev) =>
            prev.current === wholeCurr && prev.duration === wholeDur
              ? prev
              : { current: wholeCurr, duration: wholeDur },
          );
          if (mediaStateRef.current.isPlaying && loop) {
            const wrapTarget = timeline.consumeLoopWrapTarget(curr, safeDur, loop, Date.now());
            if (wrapTarget !== null) {
              p.seekTo(wrapTarget, true);
              mediaStateRef.current.currentTimeSec = wrapTarget;
              timeline.resetClock(wrapTarget);
            }
          }
        }
      } catch {
        // Ignore transient player reads
      }
    }, 100);
    return () => clearInterval(id);
  }, [playerReady, isPlayerPlaying, loop, timeline]);

  const persistCalibration = useCallback(
    (patch: Partial<CustomYouTubeTrack>) => {
      const vid = patch.videoId ?? activeVideoId;
      if (!vid) return;
      onSaveTrack({
        videoId: vid,
        offsetSeconds: patch.offsetSeconds ?? offsetSeconds,
        syncBpm: patch.syncBpm ?? syncBpm,
        wrapProgression: patch.wrapProgression ?? wrapProgression,
      });
    },
    [activeVideoId, offsetSeconds, syncBpm, wrapProgression, onSaveTrack],
  );

  const handleSetBeatOneNow = () => {
    const p = playerRef.current;
    let currentSec = mediaStateRef.current.currentTimeSec;
    if (p && readyRef.current) {
      try {
        const t = p.getCurrentTime();
        if (Number.isFinite(t)) currentSec = t;
      } catch {
        // Ignore
      }
    }
    const rounded = Math.max(0, Math.round(currentSec * 20) / 20);
    persistCalibration({ offsetSeconds: rounded });
    setStatusNote(`Đã khóa Ô #1 tại ${rounded.toFixed(2)}s — Chord Highway đã căn khớp ngay!`);
  };

  const handleApplyUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const extracted = extractYouTubeVideoId(urlInput);
    if (!extracted) {
      setUrlError('Link YouTube chưa hợp lệ. Hãy dán dạng youtube.com/watch?v=... hoặc youtu.be/...');
      return;
    }
    setUrlError(null);
    setErrorMsg(null);
    triedFallbackRef.current = false;
    onSaveTrack({
      videoId: extracted,
      offsetSeconds: track ? offsetSeconds : 0,
      syncBpm: track ? syncBpm : song.bpm,
      wrapProgression: track ? wrapProgression : true,
    });
    setActiveVideoId(extracted);
    setUrlInput('');
    setShowUrlForm(false);
    setStatusNote('Đã gắn video YouTube mới và lưu cục bộ cho bài hát này.');
  };

  const searchQuery = encodeURIComponent(`${song.titleVi.replace(/\([^)]*\)/g, '').trim()} official audio`);
  const rateMismatch = Math.round(activeRate * 100) !== tempoPercent;

  return (
    <section
      aria-label="Trình phát giọng ca sĩ từ YouTube đồng bộ theo nhịp"
      className="space-y-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--accent-primary)]">
            <YoutubeLogo size={18} weight="fill" aria-hidden="true" />
            <span>Giọng ca sĩ (YouTube)</span>
          </span>
          {track && (
            <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-bold text-[var(--text-primary)]">
              {track.artistLabel}
            </span>
          )}
          {displayTime.duration > 0 && (
            <span className="font-mono-num text-xs text-[var(--text-secondary)]">
              {formatMMSS(displayTime.current)} / {formatMMSS(displayTime.duration)}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-expanded={showUrlForm}
            onClick={() => {
              setShowUrlForm((v) => !v);
              setUrlError(null);
            }}
            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs font-bold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)]"
          >
            <LinkSimple size={15} aria-hidden="true" />
            <span>{track ? 'Đổi link YouTube' : 'Dán link YouTube'}</span>
          </button>

          {track?.isCustom && hasBuiltInTrack && (
            <button
              type="button"
              onClick={() => {
                onSaveTrack(null);
                setShowUrlForm(false);
                setStatusNote('Đã khôi phục video YouTube gốc và thông số nhịp mặc định.');
              }}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs font-bold text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
            >
              <ArrowCounterClockwise size={15} aria-hidden="true" />
              <span>Mặc định</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline Paste Custom YouTube URL Form */}
      {showUrlForm && (
        <form
          onSubmit={handleApplyUrl}
          className="space-y-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3"
        >
          <label htmlFor="yt-custom-url-input" className="block text-xs font-bold text-[var(--text-primary)]">
            {track
              ? 'Dán đường dẫn YouTube mới (bản gốc, acoustic, live hoặc karaoke):'
              : 'Bài luyện tập gốc này chưa gắn sẵn video YouTube. Dán link YouTube bất kỳ để tập cùng giọng hát thật:'}
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              id="yt-custom-url-input"
              type="text"
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                setUrlError(null);
              }}
              placeholder="https://www.youtube.com/watch?v=... hoặc https://youtu.be/..."
              className="min-h-11 min-w-52 flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
            />
            <button
              type="submit"
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 text-xs font-bold text-[var(--accent-on-primary)] transition-colors hover:bg-[var(--accent-primary-hover)]"
            >
              <span>Áp dụng video</span>
            </button>
            <a
              href={`https://www.youtube.com/results?search_query=${searchQuery}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-bold text-[var(--text-primary)] no-underline hover:border-[var(--accent-primary)]"
            >
              <MagnifyingGlass size={15} aria-hidden="true" />
              <span>Tìm trên YouTube</span>
              <ArrowSquareOut size={13} aria-hidden="true" />
            </a>
          </div>
          {urlError && (
            <p role="alert" className="text-xs font-semibold text-[var(--status-danger)]">
              {urlError}
            </p>
          )}
        </form>
      )}

      {/* Status / Error Feedback */}
      {statusNote && !errorMsg && (
        <div
          role="status"
          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--accent-soft)]/50 px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
        >
          {statusNote}
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="space-y-2.5 rounded-lg border border-[var(--status-danger)] bg-[var(--status-danger-soft)] p-3 text-xs text-[var(--text-primary)]"
        >
          <div className="flex items-start gap-2 font-semibold">
            <WarningCircle size={17} weight="fill" className="mt-0.5 shrink-0 text-[var(--status-danger)]" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowUrlForm(true)}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 text-xs font-bold text-[var(--accent-on-primary)]"
            >
              <LinkSimple size={14} aria-hidden="true" />
              <span>Đổi link YouTube khác</span>
            </button>
            {activeVideoId && (
              <a
                href={`https://www.youtube.com/watch?v=${encodeURIComponent(activeVideoId)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-bold text-[var(--text-primary)] no-underline"
              >
                <span>Mở trên YouTube</span>
                <ArrowSquareOut size={14} aria-hidden="true" />
              </a>
            )}
            <button
              type="button"
              onClick={onSwitchToSynth}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-bold text-[var(--text-primary)]"
            >
              <MusicNotes size={14} aria-hidden="true" />
              <span>Quay về Nhạc đệm Synth</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Split Body: Visible 16:9 YouTube Player (ToS Compliant) + Sync Calibration Panel */}
      {activeVideoId ? (
        <div className="grid gap-4 md:grid-cols-[260px_1fr] lg:grid-cols-[296px_1fr]">
          {/* Visible 16:9 Embedded Player */}
          <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-[var(--border-strong)] bg-black">
            <div ref={hostRef} className="h-full w-full" />
            {isLoading && !errorMsg && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/70 text-xs font-semibold text-white">
                Đang tải trình phát YouTube...
              </div>
            )}
          </div>

          {/* Sync Calibration & Playback Controls */}
          <div className="flex flex-col justify-between gap-3">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  Nhạc đệm Synth đã tự tắt để bạn nghe rõ giọng ca sĩ. Nếu thấy Chord Highway lệch nhẹ so với bản thu, bấm{' '}
                  <strong>Đặt vị trí hiện tại làm Ô #1</strong> ngay khi nghe phách đầu tiên.
                </p>
              </div>

              {/* 1-Click Beat-1 Alignment + Fine Offset Nudgers */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={!playerReady}
                  onClick={handleSetBeatOneNow}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--accent-secondary)] bg-[var(--accent-secondary-soft)] px-3.5 text-xs font-bold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Crosshair size={16} className="text-[var(--accent-secondary)]" aria-hidden="true" />
                  <span>Đặt vị trí hiện tại làm Ô #1</span>
                </button>

                <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1">
                  <span className="px-1.5 text-xs font-bold text-[var(--text-secondary)]">Offset:</span>
                  {([-0.5, -0.1, 0.1, 0.5] as const).map((delta) => (
                    <button
                      key={delta}
                      type="button"
                      onClick={() => {
                        const next = Math.max(0, Math.min(600, Math.round((offsetSeconds + delta) * 100) / 100));
                        persistCalibration({ offsetSeconds: next });
                      }}
                      className="font-mono-num min-h-10 min-w-11 cursor-pointer rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                    >
                      {delta > 0 ? `+${delta}s` : `${delta}s`}
                    </button>
                  ))}
                  <span className="font-mono-num px-2 text-xs font-extrabold text-[var(--accent-primary)]">
                    {offsetSeconds.toFixed(2)}s
                  </span>
                </div>
              </div>

              {/* Sync BPM + Volume */}
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-1.5">
                  <label htmlFor="yt-sync-bpm-input" className="text-xs font-bold text-[var(--text-secondary)]">
                    BPM YouTube
                  </label>
                  <button
                    type="button"
                    aria-label="Giảm BPM YouTube đi 1"
                    onClick={() => persistCalibration({ syncBpm: Math.max(40, syncBpm - 1) })}
                    className="font-mono-num inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-sm font-extrabold text-[var(--text-primary)]"
                  >
                    −
                  </button>
                  <input
                    id="yt-sync-bpm-input"
                    type="number"
                    min={40}
                    max={240}
                    value={bpmDraft}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setBpmDraft(raw);
                      if (raw.trim() === '') return;
                      const v = Number(raw);
                      if (Number.isFinite(v) && v >= 40 && v <= 240) {
                        persistCalibration({ syncBpm: Math.round(v) });
                      }
                    }}
                    onBlur={() => {
                      const v = Number(bpmDraft);
                      if (bpmDraft.trim() !== '' && Number.isFinite(v)) {
                        const clamped = Math.max(40, Math.min(240, Math.round(v)));
                        persistCalibration({ syncBpm: clamped });
                        setBpmDraft(String(clamped));
                      } else {
                        setBpmDraft(String(syncBpm));
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        (e.currentTarget as HTMLInputElement).blur();
                      }
                    }}
                    className="font-mono-num min-h-10 w-16 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2 text-center text-sm font-extrabold text-[var(--text-primary)]"
                  />
                  <button
                    type="button"
                    aria-label="Tăng BPM YouTube thêm 1"
                    onClick={() => persistCalibration({ syncBpm: Math.min(240, syncBpm + 1) })}
                    className="font-mono-num inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-sm font-extrabold text-[var(--text-primary)]"
                  >
                    +
                  </button>
                </div>

                <label className="flex min-w-44 flex-1 max-w-xs items-center gap-2 text-xs font-bold text-[var(--text-secondary)]">
                  <SpeakerHigh size={16} aria-hidden="true" />
                  <span>Âm lượng</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={volume}
                    onChange={(e) => setVolume(Number(e.target.value))}
                    className="flex-1 cursor-pointer"
                  />
                  <span className="font-mono-num w-9 text-right text-[var(--text-primary)]">{volume}%</span>
                </label>
              </div>
            </div>

            {/* Bottom Row: Wrap Progression Toggle & Playback Rate Notice */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-xs">
              <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={wrapProgression}
                  onChange={(e) => persistCalibration({ wrapProgression: e.target.checked })}
                  className="h-4 w-4"
                />
                <span>Tự lặp vòng hợp âm khi video dài hơn sơ đồ mẫu</span>
              </label>

              {rateMismatch && playerReady && (
                <span className="font-mono-num font-semibold text-[var(--status-warn)]">
                  YouTube đang phát ở {Math.round(activeRate * 100)}% (mức chuẩn gần nhất)
                </span>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
          <span>Bạn chưa gắn link YouTube cho bài này. Dán link phía trên hoặc quay lại chế độ nhạc đệm offline.</span>
          <button
            type="button"
            onClick={onSwitchToSynth}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 text-xs font-bold text-[var(--text-primary)]"
          >
            <MusicNotes size={14} aria-hidden="true" />
            <span>Dùng Nhạc đệm Synth</span>
          </button>
        </div>
      )}
    </section>
  );
}
