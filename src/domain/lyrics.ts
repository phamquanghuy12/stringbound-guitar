import { flattenSongMeasures } from './analytics';
import type { Song } from './types';

export type LyricSourceKind = 'original-song' | 'practice-adaptation' | 'custom';

export interface BuiltInSongLyrics {
  /**
   * 'original-song': original Stringbound practice song lyrics.
   * 'practice-adaptation': copyright-safe original Vietnamese practice lyrics written to match a classic progression.
   */
  kind: 'original-song' | 'practice-adaptation';
  /** 1-to-1 array with flattenSongMeasures(song) */
  lines: string[];
  /** Optional explicit bar indices that act as instrumental/count cues rather than sung lines */
  cueBars?: number[];
}

export interface ResolvedLyricLine {
  barIndex: number;
  sectionLabel: string;
  isSectionStart: boolean;
  chordId: string;
  secondChordId?: string;
  text: string;
  isInstrumentalCue: boolean;
}

export interface ResolvedSongLyrics {
  source: LyricSourceKind;
  lines: ResolvedLyricLine[];
}

export interface UpcomingLyricTarget {
  barIndex: number;
  wrapsLoop: boolean;
}

export const MAX_LYRIC_LINE_LENGTH = 200;

export function isCueLineText(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length === 0) return true;
  if (trimmed.startsWith('♪')) return true;
  if (trimmed.startsWith('(') && trimmed.endsWith(')')) return true;
  return false;
}

export function sanitizeCustomLyricsArray(
  lines: readonly string[],
  measureCount: number,
): string[] | null {
  const safeCount = Math.max(0, measureCount);
  const normalized: string[] = [];
  let hasContent = false;

  for (let i = 0; i < safeCount; i++) {
    const raw = lines[i] ?? '';
    const trimmed = raw.trim().slice(0, MAX_LYRIC_LINE_LENGTH);
    if (trimmed.length > 0) hasContent = true;
    normalized.push(trimmed);
  }

  return hasContent ? normalized : null;
}

export function resolveSongLyrics(
  song: Song,
  builtIn?: BuiltInSongLyrics,
  customLines?: readonly string[],
): ResolvedSongLyrics {
  const measures = flattenSongMeasures(song);
  const cleanedCustom = customLines ? sanitizeCustomLyricsArray(customLines, measures.length) : null;

  if (cleanedCustom) {
    return {
      source: 'custom',
      lines: measures.map((m, idx) => {
        const text = cleanedCustom[idx] ?? '';
        return {
          barIndex: m.barIndex,
          sectionLabel: m.sectionLabel,
          isSectionStart: m.isSectionStart,
          chordId: m.chordId,
          secondChordId: m.secondChordId,
          text,
          isInstrumentalCue: isCueLineText(text),
        };
      }),
    };
  }

  const cueSet = new Set(builtIn?.cueBars ?? []);
  return {
    source: builtIn?.kind ?? 'original-song',
    lines: measures.map((m, idx) => {
      const text = (builtIn?.lines[idx] ?? '').trim();
      return {
        barIndex: m.barIndex,
        sectionLabel: m.sectionLabel,
        isSectionStart: m.isSectionStart,
        chordId: m.chordId,
        secondChordId: m.secondChordId,
        text,
        isInstrumentalCue: cueSet.has(idx) || isCueLineText(text),
      };
    }),
  };
}

export function getNextLyricTarget(
  currentBarIndex: number,
  totalBars: number,
  loop: { startBar: number; endBar: number } | null,
): UpcomingLyricTarget | null {
  if (totalBars <= 0) return null;

  if (loop) {
    const start = Math.max(0, Math.min(totalBars - 1, Math.min(loop.startBar, loop.endBar)));
    const end = Math.max(start, Math.min(totalBars - 1, Math.max(loop.startBar, loop.endBar)));
    if (currentBarIndex >= start && currentBarIndex <= end) {
      if (currentBarIndex < end) {
        return { barIndex: currentBarIndex + 1, wrapsLoop: false };
      }
      return { barIndex: start, wrapsLoop: true };
    }
  }

  if (currentBarIndex + 1 < totalBars) {
    return { barIndex: currentBarIndex + 1, wrapsLoop: false };
  }

  return null;
}

const SECTION_HEADER_RE = /^\s*\[[^\]]+\]\s*$/;

/**
 * Parses raw multi-line text pasted by the user into a fixed-length measure-aligned array.
 * - Lines like `[Verse]` or `[Chorus]` are ignored as structural section headers.
 * - Blank separator lines are skipped; use `-` on its own line to represent an explicit empty/instrumental bar.
 */
export function parseBulkLyricsText(rawText: string, measureCount: number): string[] {
  const safeCount = Math.max(0, measureCount);
  const extracted: string[] = [];

  for (const rawLine of rawText.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    if (SECTION_HEADER_RE.test(trimmed)) continue;
    if (trimmed === '-' || trimmed === '—') {
      extracted.push('');
    } else {
      extracted.push(trimmed.slice(0, MAX_LYRIC_LINE_LENGTH));
    }
    if (extracted.length >= safeCount) break;
  }

  while (extracted.length < safeCount) {
    extracted.push('');
  }

  return extracted;
}

export function formatLyricsForBulkEditor(lines: readonly ResolvedLyricLine[]): string {
  const out: string[] = [];
  for (const line of lines) {
    if (line.isSectionStart) {
      if (out.length > 0) out.push('');
      out.push(`[${line.sectionLabel}]`);
    }
    out.push(line.text.trim().length > 0 ? line.text.trim() : '-');
  }
  return out.join('\n');
}

export interface LyricSectionGroup {
  label: string;
  lines: ResolvedLyricLine[];
}

export function groupLyricsBySection(lines: readonly ResolvedLyricLine[]): LyricSectionGroup[] {
  const grouped: LyricSectionGroup[] = [];
  for (const line of lines) {
    if (line.isSectionStart || grouped.length === 0) {
      grouped.push({ label: line.sectionLabel, lines: [line] });
    } else {
      grouped[grouped.length - 1].lines.push(line);
    }
  }
  return grouped;
}
