export interface BandSongClockEntry {
  /** Number of leading bars in `clock` before Song measure #0 */
  s: number;
  /** Index inside `clock` where visible beat count-in begins (-1 if none) */
  c: number;
  /** Bar boundary timestamps (seconds at 1.0x BEFORE stream `margin` offset) */
  t: number[];
}

export type BandClockMap = Record<string, BandSongClockEntry>;

let cachedPromise: Promise<BandClockMap> | null = null;
let cachedMap: BandClockMap | null = null;

export function loadBandClocks(): Promise<BandClockMap> {
  if (cachedMap) return Promise.resolve(cachedMap);
  if (!cachedPromise) {
    cachedPromise = fetch('/data/band-clocks.json')
      .then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status} loading band clocks`);
        }
        return res.json() as Promise<BandClockMap>;
      })
      .then((map) => {
        cachedMap = map;
        return map;
      })
      .catch((err) => {
        cachedPromise = null;
        throw err;
      });
  }
  return cachedPromise;
}

export function getLoadedBandClockBySongId(
  songId: number | string | null | undefined,
): BandSongClockEntry | null {
  if (!cachedMap || songId === null || songId === undefined) return null;
  const key = String(songId);
  return Object.prototype.hasOwnProperty.call(cachedMap, key) ? cachedMap[key] : null;
}

export function __resetBandClocksLoaderCacheForTests(): void {
  cachedPromise = null;
  cachedMap = null;
}
