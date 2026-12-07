import type { BuiltInYouTubeTrack } from '../domain/youtubeTrack';

/**
 * Curated official/verified YouTube video mappings for the 18 classic songs in Stringbound.
 * Every videoId and fallbackVideoId was verified via YouTube's official oEmbed API (HTTP 200).
 * Users can override any song (including the 16 original practice songs) with their own YouTube URL
 * and fine-tuned Beat-1 offset / BPM calibration stored locally in IndexedDB.
 */
export const SONG_YOUTUBE_TRACKS: Record<string, BuiltInYouTubeTrack> = {
  // Module 1
  'g1-m1-dance-night-away': {
    videoId: 'TMgcQUD-oxM',
    artistLabel: 'The Mavericks — Dance The Night Away',
    defaultOffsetSeconds: 0.5,
    defaultSyncBpm: 141,
  },
  'g1-two-chord-groove': {
    videoId: 'EPhWR4d3FJQ',
    artistLabel: 'Bruce Springsteen — Born in the U.S.A.',
    defaultOffsetSeconds: 1.0,
    defaultSyncBpm: 122,
  },

  // Module 2
  'g1-m2-for-what-its-worth': {
    videoId: 'CXvyq4SyDwU',
    fallbackVideoId: 'JBHeei22Vhw',
    artistLabel: "Buffalo Springfield — For What It's Worth",
    defaultOffsetSeconds: 0.5,
    defaultSyncBpm: 98,
  },
  'g1-m2-three-little-birds': {
    videoId: 'HNBCVM4KbUM',
    fallbackVideoId: '9qqDuEP4okw',
    artistLabel: 'Bob Marley & The Wailers — Three Little Birds',
    defaultOffsetSeconds: 1.0,
    defaultSyncBpm: 74,
  },
  'g1-three-chord-rock': {
    videoId: 'gSWInYFVksg',
    artistLabel: 'The Troggs — Wild Thing',
    defaultOffsetSeconds: 0.5,
    defaultSyncBpm: 104,
  },

  // Module 3
  'g1-m3-sing-groove': {
    videoId: 'iEPTlhBmwRg',
    artistLabel: 'Maroon 5 — Moves Like Jagger',
    defaultOffsetSeconds: 1.0,
    defaultSyncBpm: 128,
  },
  'g1-m3-use-me': {
    videoId: 'NuYDKzky4z0',
    artistLabel: 'Bill Withers — Use Me',
    defaultOffsetSeconds: 0.5,
    defaultSyncBpm: 77,
  },

  // Module 4
  'g1-m4-505-minor': {
    videoId: 'qU9mHegkTc4',
    artistLabel: 'Arctic Monkeys — 505',
    defaultOffsetSeconds: 0.5,
    defaultSyncBpm: 140,
  },
  'g1-m4-aint-no-sunshine': {
    videoId: 'YuKfiH0Scao',
    artistLabel: "Bill Withers — Ain't No Sunshine",
    defaultOffsetSeconds: 0.5,
    defaultSyncBpm: 78,
  },
  'g1-m4-leaving-jet-plane': {
    videoId: 'SneCkM0bJq0',
    artistLabel: 'John Denver — Leaving On A Jet Plane',
    defaultOffsetSeconds: 0.5,
    defaultSyncBpm: 102,
  },

  // Module 5
  'g1-m5-eleanor-rigby': {
    videoId: 'HuS5NuXRb5Y',
    artistLabel: 'The Beatles — Eleanor Rigby',
    defaultOffsetSeconds: 0.5,
    defaultSyncBpm: 138,
  },
  'g1-m5-get-lucky': {
    videoId: '5NV6Rdv1a3I',
    artistLabel: 'Daft Punk — Get Lucky',
    defaultOffsetSeconds: 0.5,
    defaultSyncBpm: 116,
  },
  'g1-m5-love-again': {
    videoId: 'BC19kwABFwc',
    artistLabel: 'Dua Lipa — Love Again',
    defaultOffsetSeconds: 1.0,
    defaultSyncBpm: 116,
  },

  // Module 6
  'g1-island-sunshine': {
    videoId: 'tKJwvQfraY8',
    fallbackVideoId: 'uiqbJ0Gtb44',
    artistLabel: 'Creedence Clearwater Revival — Bad Moon Rising',
    defaultOffsetSeconds: 0.5,
    defaultSyncBpm: 90,
  },
  'g1-m6-this-years-love': {
    videoId: '6zN4_7hq77g',
    artistLabel: "David Gray — This Year's Love",
    defaultOffsetSeconds: 1.0,
    defaultSyncBpm: 66,
  },
  'g1-m6-hey-joe': {
    videoId: 'rXwMrBb2x1Q',
    artistLabel: 'The Jimi Hendrix Experience — Hey Joe',
    defaultOffsetSeconds: 1.0,
    defaultSyncBpm: 82,
  },

  // Module 7
  'g1-fifties-ballad': {
    videoId: 'TJx9E-rUqhg',
    fallbackVideoId: 'hwZNL7QVJjE',
    artistLabel: 'Ben E. King — Stand By Me',
    defaultOffsetSeconds: 0.5,
    defaultSyncBpm: 118,
  },
  'g1-m7-brown-eyed-girl': {
    videoId: 'EenLudN85rw',
    fallbackVideoId: 'kqXSBe-qMGo',
    artistLabel: 'Van Morrison — Brown Eyed Girl',
    defaultOffsetSeconds: 0.5,
    defaultSyncBpm: 150,
  },
};

export function getBuiltInYouTubeTrack(songId: string): BuiltInYouTubeTrack | undefined {
  return SONG_YOUTUBE_TRACKS[songId];
}
