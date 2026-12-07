/**
 * Lightweight, zero-dependency, lazy singleton loader for the official YouTube IFrame Player API.
 * Only touches the network when the learner explicitly activates "Giọng ca sĩ (YouTube)",
 * keeping Stringbound 100% offline-ready in Synth mode.
 */

export const YT_PLAYER_STATE = {
  UNSTARTED: -1,
  ENDED: 0,
  PLAYING: 1,
  PAUSED: 2,
  BUFFERING: 3,
  CUED: 5,
} as const;

export interface YTPlayerInstance {
  playVideo(): void;
  pauseVideo(): void;
  stopVideo(): void;
  seekTo(seconds: number, allowSeekAhead?: boolean): void;
  loadVideoById(videoId: string, startSeconds?: number): void;
  cueVideoById(videoId: string, startSeconds?: number): void;
  setVolume(volume: number): void;
  getVolume(): number;
  setPlaybackRate(suggestedRate: number): void;
  getPlaybackRate(): number;
  getAvailablePlaybackRates(): number[];
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  destroy(): void;
}

export interface YTPlayerOptions {
  videoId?: string;
  width?: string | number;
  height?: string | number;
  playerVars?: Record<string, string | number>;
  events?: {
    onReady?: (event: { target: YTPlayerInstance }) => void;
    onStateChange?: (event: { target: YTPlayerInstance; data: number }) => void;
    onPlaybackRateChange?: (event: { target: YTPlayerInstance; data: number }) => void;
    onError?: (event: { target: YTPlayerInstance; data: number }) => void;
  };
}

export interface YTNamespace {
  Player: new (element: HTMLElement | string, options: YTPlayerOptions) => YTPlayerInstance;
  PlayerState?: typeof YT_PLAYER_STATE;
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<YTNamespace> | null = null;

export function loadYouTubeIframeAPI(timeoutMs = 7000): Promise<YTNamespace> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('YouTube IFrame API chỉ khả dụng trên trình duyệt.'));
  }

  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return Promise.reject(
      new Error('Thiết bị đang ngoại tuyến (Offline). Hãy kết nối mạng để phát YouTube hoặc chuyển sang Nhạc đệm Synth.'),
    );
  }

  if (apiPromise) return apiPromise;

  apiPromise = new Promise<YTNamespace>((resolve, reject) => {
    let settled = false;
    let injectedScript: HTMLScriptElement | null = null;
    const prevReady = window.onYouTubeIframeAPIReady;

    const restoreReadyCallback = () => {
      if (window.onYouTubeIframeAPIReady === handleReady) {
        window.onYouTubeIframeAPIReady = prevReady;
      }
    };

    const finishResolve = (yt: YTNamespace) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      restoreReadyCallback();
      resolve(yt);
    };
    const finishReject = (err: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      restoreReadyCallback();
      if (injectedScript) {
        injectedScript.remove();
        injectedScript = null;
      }
      apiPromise = null; // allow clean retry later if user comes back online
      reject(err);
    };

    const timer = window.setTimeout(() => {
      finishReject(
        new Error('Tải trình phát YouTube quá thời gian chờ. Hãy kiểm tra kết nối mạng hoặc trình chặn quảng cáo.'),
      );
    }, timeoutMs);

    const handleReady = () => {
      try {
        prevReady?.();
      } catch {
        // Ignore third-party callback errors so Stringbound player still resolves
      }
      if (window.YT?.Player) {
        finishResolve(window.YT);
      } else {
        finishReject(new Error('YouTube API khởi tạo không đầy đủ.'));
      }
    };
    window.onYouTubeIframeAPIReady = handleReady;

    if (window.YT?.Player) {
      finishResolve(window.YT);
      return;
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src^="https://www.youtube.com/iframe_api"]',
    );
    if (!existingScript) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.referrerPolicy = 'strict-origin-when-cross-origin';
      script.onerror = () => {
        finishReject(
          new Error('Không thể tải YouTube IFrame API (kiểm tra kết nối Internet hoặc tiện ích chặn YouTube).'),
        );
      };
      injectedScript = script;
      document.head.appendChild(script);
    }
  });

  return apiPromise;
}

export function formatYouTubeErrorVi(code: number): string {
  switch (code) {
    case 2:
      return 'Mã video YouTube không hợp lệ. Hãy kiểm tra lại đường dẫn video.';
    case 5:
      return 'Trình duyệt không thể giải mã video HTML5 từ YouTube. Hãy thử tải lại hoặc đổi video khác.';
    case 100:
      return 'Video YouTube này đã bị xóa hoặc đặt ở chế độ riêng tư. Hãy dán link YouTube khác.';
    case 101:
    case 150:
      return 'Chủ sở hữu video này đang chặn phát nhúng (Embedded Player). Hãy bấm "Đổi link YouTube" để chọn bản Acoustic/Lyrics khác hoặc mở trên YouTube.';
    default:
      return `Trình phát YouTube gặp lỗi (mã ${code}). Bạn có thể đổi sang link YouTube khác hoặc dùng Nhạc đệm Synth offline.`;
  }
}
