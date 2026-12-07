import type { Song } from '../domain/types';

let cachedSongsPromise: Promise<Song[]> | null = null;
let cachedSongs: Song[] | null = null;
let cachedSongMap: Record<string, Song> | null = null;

function buildMap(songs: Song[]): Record<string, Song> {
  return Object.fromEntries(songs.map((s) => [s.id, s]));
}

export function loadJustinReSongs(): Promise<Song[]> {
  if (cachedSongs) return Promise.resolve(cachedSongs);
  if (!cachedSongsPromise) {
    cachedSongsPromise = fetch('/data/justin-re-songs.json')
      .then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status} loading song catalog`);
        }
        return res.json() as Promise<Song[]>;
      })
      .then((songs) => {
        cachedSongs = songs;
        cachedSongMap = buildMap(songs);
        return songs;
      })
      .catch((err) => {
        cachedSongsPromise = null;
        throw err;
      });
  }
  return cachedSongsPromise;
}

export function getLoadedJustinReSongById(id: string): Song | undefined {
  if (!cachedSongMap) return undefined;
  return Object.prototype.hasOwnProperty.call(cachedSongMap, id) ? cachedSongMap[id] : undefined;
}

export function __resetJustinSongsLoaderCacheForTests(): void {
  cachedSongsPromise = null;
  cachedSongs = null;
  cachedSongMap = null;
}
