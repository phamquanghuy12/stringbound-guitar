import { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';

interface VimeoHlsPlayerProps {
  /** Signed HLS playlist URL (`player.vimeo.com/external/<id>.m3u8?s=<secret>`). */
  src: string;
  /** Fallback embed URL used when HLS playback is unsupported/fails. */
  fallbackEmbedSrc?: string;
  title: string;
}

/**
 * Plays Justin Guitar course videos straight from Vimeo's signed HLS CDN
 * (hls.js). The official iframe embed shows "Private Video / Sign in" for
 * several lessons, while the signed playlist used by the mobile app works
 * for all of them.
 */
export function VimeoHlsPlayer({ src, fallbackEmbedSrc, title }: VimeoHlsPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hlsFailed, setHlsFailed] = useState(false);
  const [playBlocked, setPlayBlocked] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || hlsFailed) return;
    setPlayBlocked(false);

    let hls: Hls | null = null;
    const tryAutoplay = () => {
      video.play().catch(() => setPlayBlocked(true));
    };

    if (Hls.isSupported()) {
      hls = new Hls({ enableWorker: true, capLevelToPlayerSize: true });
      hls.loadSource(src);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, tryAutoplay);
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          setHlsFailed(true);
          hls?.destroy();
          hls = null;
        }
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      // Native HLS (Safari)
      video.src = src;
      video.addEventListener('loadedmetadata', tryAutoplay, { once: true });
      video.addEventListener('error', () => setHlsFailed(true), { once: true });
    } else {
      setHlsFailed(true);
    }

    return () => {
      hls?.destroy();
      video.removeAttribute('src');
      video.load();
    };
  }, [src, hlsFailed]);

  if (hlsFailed && fallbackEmbedSrc) {
    return (
      <iframe
        src={fallbackEmbedSrc}
        title={title}
        allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
        allowFullScreen
        loading="lazy"
        className="aspect-video w-full rounded-xl border border-[var(--border-subtle)] bg-black"
      />
    );
  }

  if (hlsFailed) {
    return (
      <div className="flex aspect-video w-full items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-6 text-center text-sm text-[var(--text-secondary)]">
        Không phát được video này — trình duyệt không hỗ trợ HLS.
      </div>
    );
  }

  return (
    <div className="relative">
      <video
        ref={videoRef}
        controls
        playsInline
        className="aspect-video w-full rounded-xl border border-[var(--border-subtle)] bg-black"
      />
      {playBlocked && (
        <button
          type="button"
          onClick={() => {
            videoRef.current?.play().then(() => setPlayBlocked(false)).catch(() => undefined);
          }}
          aria-label={`Phát video: ${title}`}
          className="absolute inset-0 flex cursor-pointer items-center justify-center rounded-xl bg-black/40"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--accent-primary)] text-[var(--accent-on-primary)]">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
        </button>
      )}
    </div>
  );
}
