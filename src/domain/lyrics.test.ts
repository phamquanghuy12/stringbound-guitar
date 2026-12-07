import { describe, expect, it } from 'vitest';
import { SONGS } from '../data/songs';
import {
  formatLyricsForBulkEditor,
  getNextLyricTarget,
  groupLyricsBySection,
  parseBulkLyricsText,
  resolveSongLyrics,
  sanitizeCustomLyricsArray,
  type BuiltInSongLyrics,
} from './lyrics';
import { flattenSongMeasures } from './analytics';

describe('lyrics domain utilities', () => {
  const sampleSong = SONGS[0]; // g1-m0-beat-one-pulse (16 bars)
  const sampleMeasures = flattenSongMeasures(sampleSong);

  it('resolves built-in lyrics aligned 1-to-1 with flattened measures and tags instrumental cues', () => {
    const builtIn: BuiltInSongLyrics = {
      kind: 'original-song',
      lines: sampleMeasures.map((_, i) => (i < 4 ? '(Dạo nhạc giữ nhịp)' : `Câu hát ô ${i + 1}`)),
    };

    const resolved = resolveSongLyrics(sampleSong, builtIn);
    expect(resolved.source).toBe('original-song');
    expect(resolved.lines).toHaveLength(sampleMeasures.length);
    expect(resolved.lines[0].isInstrumentalCue).toBe(true);
    expect(resolved.lines[0].sectionLabel).toBe(sampleMeasures[0].sectionLabel);
    expect(resolved.lines[0].chordId).toBe(sampleMeasures[0].chordId);
    expect(resolved.lines[4].isInstrumentalCue).toBe(false);
    expect(resolved.lines[4].text).toBe('Câu hát ô 5');
  });

  it('prefers non-empty custom lyrics over built-in lyrics and falls back when custom lines are all blank', () => {
    const builtIn: BuiltInSongLyrics = {
      kind: 'practice-adaptation',
      lines: sampleMeasures.map((_, i) => `Lời gốc ${i + 1}`),
    };

    const withCustom = resolveSongLyrics(sampleSong, builtIn, ['Lời tự nhập ô 1', '', 'Lời tự nhập ô 3']);
    expect(withCustom.source).toBe('custom');
    expect(withCustom.lines[0].text).toBe('Lời tự nhập ô 1');
    expect(withCustom.lines[0].isInstrumentalCue).toBe(false);
    expect(withCustom.lines[1].text).toBe('');
    expect(withCustom.lines[1].isInstrumentalCue).toBe(true);
    expect(withCustom.lines[2].text).toBe('Lời tự nhập ô 3');
    expect(withCustom.lines).toHaveLength(sampleMeasures.length);

    const blankCustom = resolveSongLyrics(sampleSong, builtIn, ['   ', '']);
    expect(blankCustom.source).toBe('practice-adaptation');
    expect(blankCustom.lines[0].text).toBe('Lời gốc 1');
  });

  it('computes upcoming lyric bar target across normal playback, end-of-song, and A-B loops', () => {
    expect(getNextLyricTarget(0, 16, null)).toEqual({ barIndex: 1, wrapsLoop: false });
    expect(getNextLyricTarget(15, 16, null)).toBeNull();
    expect(getNextLyricTarget(0, 0, null)).toBeNull();

    // Inside A-B loop (bars 4..7)
    expect(getNextLyricTarget(4, 16, { startBar: 4, endBar: 7 })).toEqual({ barIndex: 5, wrapsLoop: false });
    expect(getNextLyricTarget(7, 16, { startBar: 4, endBar: 7 })).toEqual({ barIndex: 4, wrapsLoop: true });

    // Single-bar loop
    expect(getNextLyricTarget(3, 16, { startBar: 3, endBar: 3 })).toEqual({ barIndex: 3, wrapsLoop: true });
  });

  it('parses bulk pasted lyrics ignoring [Section] headers and empty separators while respecting dash cues', () => {
    const raw = `
      [Intro]
      -
      (Dạo đàn)

      [Verse]
      Dòng hát số một
      Dòng hát số hai
    `;
    const parsed = parseBulkLyricsText(raw, 6);
    expect(parsed).toEqual(['', '(Dạo đàn)', 'Dòng hát số một', 'Dòng hát số hai', '', '']);
  });

  it('clamps overly long lines and sanitizes custom lyrics arrays safely', () => {
    const huge = 'a'.repeat(400);
    const cleaned = sanitizeCustomLyricsArray([`  ${huge}  `, ''], 3);
    expect(cleaned).not.toBeNull();
    expect(cleaned!).toHaveLength(3);
    expect(cleaned![0].length).toBeLessThanOrEqual(200);
    expect(cleaned![2]).toBe('');

    expect(sanitizeCustomLyricsArray(['  ', ''], 4)).toBeNull();
  });

  it('formats resolved lyrics cleanly for bulk editing and round-trips through parseBulkLyricsText', () => {
    const builtIn: BuiltInSongLyrics = {
      kind: 'original-song',
      lines: sampleMeasures.map((_, i) => (i === 0 ? '' : `Ô ${i + 1}`)),
    };
    const resolved = resolveSongLyrics(sampleSong, builtIn);
    const formatted = formatLyricsForBulkEditor(resolved.lines);
    expect(formatted).toContain(`[${sampleMeasures[0].sectionLabel}]`);
    const roundTripped = parseBulkLyricsText(formatted, sampleMeasures.length);
    expect(roundTripped).toEqual(builtIn.lines);

    const grouped = groupLyricsBySection(resolved.lines);
    expect(grouped.length).toBeGreaterThanOrEqual(1);
    expect(grouped.reduce((acc, g) => acc + g.lines.length, 0)).toBe(sampleMeasures.length);
  });
});
