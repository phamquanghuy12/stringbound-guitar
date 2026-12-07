import type { CustomYouTubeTrack, Song } from './types';

export interface BuiltInYouTubeTrack {
  videoId: string;
  fallbackVideoId?: string;
  artistLabel: string;
  defaultOffsetSeconds: number;
  defaultSyncBpm: number;
}

export interface ResolvedYouTubeTrack {
  videoId: string;
  fallbackVideoId?: string;
  artistLabel: string;
  offsetSeconds: number;
  syncBpm: number;
  wrapProgression: boolean;
  isCustom: boolean;
}

const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const ALLOWED_YT_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
  'youtu.be',
]);

export function isValidYouTubeVideoId(id: string): boolean {
  return YOUTUBE_ID_RE.test(id);
}

/**
 * Extracts a validated 11-character YouTube video ID from common YouTube URL formats
 * (`watch?v=`, `youtu.be/`, `music.youtube.com`, `embed/`, `shorts/`, `live/`) or a raw ID.
 * Rejects non-YouTube domains and malformed/unsafe strings.
 */
export function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (YOUTUBE_ID_RE.test(trimmed)) {
    return trimmed;
  }

  let url: URL;
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    url = new URL(withProto);
  } catch {
    return null;
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  const host = url.hostname.toLowerCase();
  if (!ALLOWED_YT_HOSTS.has(host)) return null;

  if (host === 'youtu.be') {
    const seg = url.pathname.split('/').filter(Boolean)[0] ?? '';
    return YOUTUBE_ID_RE.test(seg) ? seg : null;
  }

  const vParam = url.searchParams.get('v');
  if (vParam && YOUTUBE_ID_RE.test(vParam)) {
    return vParam;
  }

  const parts = url.pathname.split('/').filter(Boolean);
  if (parts.length >= 2 && (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live')) {
    return YOUTUBE_ID_RE.test(parts[1]) ? parts[1] : null;
  }

  return null;
}

export function resolveYouTubeTrackConfig(
  song: Song,
  builtIn?: BuiltInYouTubeTrack,
  custom?: CustomYouTubeTrack,
): ResolvedYouTubeTrack | null {
  if (custom && isValidYouTubeVideoId(custom.videoId)) {
    return {
      videoId: custom.videoId,
      fallbackVideoId:
        builtIn && builtIn.videoId === custom.videoId ? builtIn.fallbackVideoId : undefined,
      artistLabel:
        builtIn && builtIn.videoId === custom.videoId
          ? builtIn.artistLabel
          : 'Video YouTube cá nhân',
      offsetSeconds: Math.max(0, Math.min(600, custom.offsetSeconds)),
      syncBpm: Math.max(40, Math.min(240, Math.round(custom.syncBpm || song.bpm))),
      wrapProgression: custom.wrapProgression,
      isCustom: true,
    };
  }

  if (builtIn && isValidYouTubeVideoId(builtIn.videoId)) {
    return {
      videoId: builtIn.videoId,
      fallbackVideoId: builtIn.fallbackVideoId,
      artistLabel: builtIn.artistLabel,
      offsetSeconds: Math.max(0, Math.min(600, builtIn.defaultOffsetSeconds)),
      syncBpm: Math.max(40, Math.min(240, Math.round(builtIn.defaultSyncBpm))),
      wrapProgression: true,
      isCustom: false,
    };
  }

  return null;
}

export function getBarDurationForSync(syncBpm: number, beatsPerBar: number): number {
  const safeBpm = Math.max(40, Math.min(240, syncBpm));
  const safeBeats = Math.max(1, beatsPerBar);
  return (60 / safeBpm) * safeBeats;
}

export function getBarStartTimeSeconds(
  offsetSeconds: number,
  barDurationSeconds: number,
  barIndex: number,
): number {
  return Math.max(0, offsetSeconds + Math.max(0, barIndex) * barDurationSeconds);
}

export function getLoopTimeBounds(
  offsetSeconds: number,
  barDurationSeconds: number,
  loop: { startBar: number; endBar: number },
): { startSeconds: number; endSeconds: number } {
  const startBar = Math.max(0, Math.min(loop.startBar, loop.endBar));
  const endBar = Math.max(startBar, Math.max(loop.startBar, loop.endBar));
  return {
    startSeconds: getBarStartTimeSeconds(offsetSeconds, barDurationSeconds, startBar),
    endSeconds: getBarStartTimeSeconds(offsetSeconds, barDurationSeconds, endBar + 1),
  };
}

const DEFAULT_YT_RATES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2];

export function pickClosestYouTubeRate(
  desiredRate: number,
  availableRates: readonly number[] = DEFAULT_YT_RATES,
): number {
  const pool = availableRates.length > 0 ? availableRates : DEFAULT_YT_RATES;
  let best = pool[0];
  let bestDiff = Math.abs(desiredRate - best);
  for (let i = 1; i < pool.length; i++) {
    const diff = Math.abs(desiredRate - pool[i]);
    if (diff < bestDiff) {
      best = pool[i];
      bestDiff = diff;
    }
  }
  return best;
}
