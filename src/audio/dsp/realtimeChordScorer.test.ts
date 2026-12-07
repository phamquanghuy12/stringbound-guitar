import { describe, expect, it } from 'vitest';
import type { ChordMatchResult } from './chromagramChord';
import { RealtimeChordScorer } from './realtimeChordScorer';

function makeMatch(chordId: string, confidence = 0.88): ChordMatchResult {
  return {
    chordId,
    confidence,
    margin: 0.14,
    chroma: new Float32Array(12),
  };
}

describe('RealtimeChordScorer', () => {
  it('grades an on-time chord hit as perfect and a late transition inside the bar as good', () => {
    const scorer = new RealtimeChordScorer({ latencyOffsetMs: 0, requiredFrames: 2 });

    // Bar 0: D (1.0s .. 3.0s), Bar 1: A (3.0s .. 5.0s)
    scorer.registerScheduledSlot({
      loopIteration: 0,
      barIndex: 0,
      part: 'full',
      chordId: 'D',
      startAudioTime: 1.0,
      endAudioTime: 3.0,
    });
    scorer.registerScheduledSlot({
      loopIteration: 0,
      barIndex: 1,
      part: 'full',
      chordId: 'A',
      startAudioTime: 3.0,
      endAudioTime: 5.0,
    });

    // Hit D promptly at 1.10s and 1.15s -> perfect
    scorer.feedChordFrame({ audioTime: 1.1, match: makeMatch('D'), rms: 0.14 });
    const bar0Res = scorer.feedChordFrame({ audioTime: 1.15, match: makeMatch('D'), rms: 0.13 });
    expect(bar0Res.changed).toBe(true);
    expect(bar0Res.latestSlot?.grade).toBe('perfect');

    // Slow transition into Bar 1 (A): still lingering D at 3.15s, then lands on A at 4.35s & 4.40s -> good (late)
    scorer.feedChordFrame({ audioTime: 3.15, match: makeMatch('D'), rms: 0.08 });
    scorer.feedChordFrame({ audioTime: 4.35, match: makeMatch('A'), rms: 0.15 });
    const bar1Res = scorer.feedChordFrame({ audioTime: 4.4, match: makeMatch('A'), rms: 0.14 });
    expect(bar1Res.changed).toBe(true);
    expect(bar1Res.latestSlot?.grade).toBe('good');
    expect(bar1Res.latestSlot?.timing).toBe('late');

    const summary = scorer.getSummary();
    expect(summary.perfectCount).toBe(1);
    expect(summary.goodCount).toBe(1);
    expect(summary.accuracyPct).toBe(100);
    expect(summary.bestStreak).toBe(2);
  });

  it('supports split-bar measures with independent first and second chord slots', () => {
    const scorer = new RealtimeChordScorer({ latencyOffsetMs: 0, requiredFrames: 2 });

    scorer.registerScheduledSlot({
      loopIteration: 0,
      barIndex: 2,
      part: 'first',
      chordId: 'G',
      startAudioTime: 4.0,
      endAudioTime: 5.0,
    });
    scorer.registerScheduledSlot({
      loopIteration: 0,
      barIndex: 2,
      part: 'second',
      chordId: 'D',
      startAudioTime: 5.0,
      endAudioTime: 6.0,
    });

    scorer.feedChordFrame({ audioTime: 4.1, match: makeMatch('G'), rms: 0.16 });
    scorer.feedChordFrame({ audioTime: 4.15, match: makeMatch('G'), rms: 0.15 });

    // Miss second half (silence past 6.2s)
    scorer.feedChordFrame({ audioTime: 6.25, match: null, rms: 0.002 });

    const barMap = scorer.getBarGradeMap();
    const bar2 = barMap.get(2);
    expect(bar2).toBeDefined();
    expect(bar2!.firstSlot?.grade).toBe('perfect');
    expect(bar2!.secondSlot?.grade).toBe('miss');
  });

  it('distinguishes a genuine wrong chord from lingering previous-bar sustain', () => {
    const scorer = new RealtimeChordScorer({ latencyOffsetMs: 0, requiredFrames: 2 });

    scorer.registerScheduledSlot({
      loopIteration: 0,
      barIndex: 0,
      part: 'full',
      chordId: 'G',
      startAudioTime: 1.0,
      endAudioTime: 3.0,
    });
    scorer.registerScheduledSlot({
      loopIteration: 0,
      barIndex: 1,
      part: 'full',
      chordId: 'C',
      startAudioTime: 3.0,
      endAudioTime: 5.0,
    });
    scorer.registerScheduledSlot({
      loopIteration: 0,
      barIndex: 2,
      part: 'full',
      chordId: 'D',
      startAudioTime: 5.0,
      endAudioTime: 7.0,
    });

    // Hit Bar 0 (G)
    scorer.feedChordFrame({ audioTime: 1.1, match: makeMatch('G'), rms: 0.16 });
    scorer.feedChordFrame({ audioTime: 1.15, match: makeMatch('G'), rms: 0.15 });

    // In Bar 1 (C): only previous chord G lingers briefly then silence -> should be 'miss', NOT 'wrong'
    scorer.feedChordFrame({ audioTime: 3.1, match: makeMatch('G'), rms: 0.09 });
    scorer.feedChordFrame({ audioTime: 3.15, match: makeMatch('G'), rms: 0.08 });
    scorer.feedChordFrame({ audioTime: 5.2, match: null, rms: 0.002 });

    // In Bar 2 (D): player clearly plays Em (neither D nor previous C) -> should finalize as 'wrong'
    scorer.feedChordFrame({ audioTime: 5.3, match: makeMatch('Em', 0.9), rms: 0.18 });
    scorer.feedChordFrame({ audioTime: 5.36, match: makeMatch('Em', 0.89), rms: 0.17 });
    scorer.feedChordFrame({ audioTime: 5.42, match: makeMatch('Em', 0.88), rms: 0.16 });
    scorer.feedChordFrame({ audioTime: 7.25, match: null, rms: 0.002 });

    const barMap = scorer.getBarGradeMap();
    expect(barMap.get(0)?.firstSlot?.grade).toBe('perfect');
    expect(barMap.get(1)?.firstSlot?.grade).toBe('miss');
    expect(barMap.get(2)?.firstSlot?.grade).toBe('wrong');
    expect(barMap.get(2)?.firstSlot?.detectedChordId).toBe('Em');
  });

  it('computes weakChords and suggestedStars accurately across a 4+ bar session', () => {
    const scorer = new RealtimeChordScorer({ latencyOffsetMs: 0, requiredFrames: 2 });
    const chords = ['G', 'D', 'Em', 'C'];
    chords.forEach((cid, i) => {
      scorer.registerScheduledSlot({
        loopIteration: 0,
        barIndex: i,
        part: 'full',
        chordId: cid,
        startAudioTime: 1.0 + i * 2.0,
        endAudioTime: 3.0 + i * 2.0,
      });
    });

    // Hit G, D, Em; miss C
    for (let i = 0; i < 3; i++) {
      scorer.feedChordFrame({ audioTime: 1.1 + i * 2.0, match: makeMatch(chords[i]), rms: 0.15 });
      scorer.feedChordFrame({ audioTime: 1.15 + i * 2.0, match: makeMatch(chords[i]), rms: 0.14 });
    }
    scorer.feedChordFrame({ audioTime: 9.3, match: null, rms: 0.002 });

    const summary = scorer.getSummary();
    expect(summary.accuracyPct).toBe(75);
    expect(summary.suggestedStars).toBe(2);
    expect(summary.weakChords).toHaveLength(1);
    expect(summary.weakChords[0].chordId).toBe('C');
  });

  it('tracks full chordStats and contiguous chord transitions while ignoring self-transitions and pause/seek gaps', () => {
    const scorer = new RealtimeChordScorer({ latencyOffsetMs: 0, requiredFrames: 2 });

    // Contiguous loop: Bar 0 C -> Bar 1 C (self, ignored) -> Bar 2 G (miss!) -> Bar 3 C (perfect)
    const seq = [
      { bar: 0, chord: 'C', start: 1.0, end: 3.0, hit: 'perfect' as const },
      { bar: 1, chord: 'C', start: 3.0, end: 5.0, hit: 'perfect' as const },
      { bar: 2, chord: 'G', start: 5.0, end: 7.0, hit: 'miss' as const },
      { bar: 3, chord: 'C', start: 7.0, end: 9.0, hit: 'late' as const },
    ];

    for (const s of seq) {
      scorer.registerScheduledSlot({
        loopIteration: 0,
        barIndex: s.bar,
        part: 'full',
        chordId: s.chord,
        startAudioTime: s.start,
        endAudioTime: s.end,
      });
      if (s.hit === 'perfect') {
        scorer.feedChordFrame({ audioTime: s.start + 0.1, match: makeMatch(s.chord), rms: 0.15 });
        scorer.feedChordFrame({ audioTime: s.start + 0.15, match: makeMatch(s.chord), rms: 0.15 });
      } else if (s.hit === 'late') {
        scorer.feedChordFrame({ audioTime: s.start + 1.3, match: makeMatch(s.chord), rms: 0.15 });
        scorer.feedChordFrame({ audioTime: s.start + 1.35, match: makeMatch(s.chord), rms: 0.15 });
      }
    }
    scorer.flushOnStop(9.5);

    // Pause / seek gap (> 0.35s) before resuming on Bar 4 Em -> should NOT create C->Em transition
    scorer.registerScheduledSlot({
      loopIteration: 1,
      barIndex: 4,
      part: 'full',
      chordId: 'Em',
      startAudioTime: 14.0,
      endAudioTime: 16.0,
    });
    scorer.feedChordFrame({ audioTime: 14.1, match: makeMatch('Em'), rms: 0.15 });
    scorer.feedChordFrame({ audioTime: 14.15, match: makeMatch('Em'), rms: 0.15 });

    const summary = scorer.getSummary();
    // Full chordStats includes 100% chords (C and Em) as well as G
    const cStat = summary.chordStats.find((c) => c.chordId === 'C');
    const gStat = summary.chordStats.find((c) => c.chordId === 'G');
    const emStat = summary.chordStats.find((c) => c.chordId === 'Em');
    expect(cStat).toEqual({ chordId: 'C', perfect: 2, good: 1, wrong: 0, miss: 0 });
    expect(gStat).toEqual({ chordId: 'G', perfect: 0, good: 0, wrong: 0, miss: 1 });
    expect(emStat).toEqual({ chordId: 'Em', perfect: 1, good: 0, wrong: 0, miss: 0 });

    // Transitions: C->G (1 miss), G->C (1 good/late), NO C->C, NO C->Em across pause gap
    expect(summary.transitionStats).toHaveLength(2);
    expect(summary.transitionStats.find((t) => t.fromChordId === 'C' && t.toChordId === 'G')).toEqual({
      fromChordId: 'C',
      toChordId: 'G',
      perfect: 0,
      good: 0,
      wrong: 0,
      miss: 1,
    });
    expect(summary.transitionStats.find((t) => t.fromChordId === 'G' && t.toChordId === 'C')).toEqual({
      fromChordId: 'G',
      toChordId: 'C',
      perfect: 0,
      good: 1,
      wrong: 0,
      miss: 0,
    });
    expect(summary.transitionStats.find((t) => t.toChordId === 'Em')).toBeUndefined();

    // Weak transitions prioritized worst-first (C->G 0% before anything else)
    expect(summary.weakTransitions[0].fromChordId).toBe('C');
    expect(summary.weakTransitions[0].toChordId).toBe('G');
    expect(summary.weakTransitions[0].accuracyPct).toBe(0);
  });

  it('drops pending slots and suppresses transition across markDiscontinuity() even when timestamps overlap', () => {
    const scorer = new RealtimeChordScorer({ latencyOffsetMs: 0, requiredFrames: 2 });
    scorer.registerScheduledSlot({
      loopIteration: 0,
      barIndex: 0,
      part: 'full',
      chordId: 'A',
      startAudioTime: 1.0,
      endAudioTime: 3.0,
    });
    scorer.feedChordFrame({ audioTime: 1.1, match: makeMatch('A'), rms: 0.15 });
    scorer.feedChordFrame({ audioTime: 1.15, match: makeMatch('A'), rms: 0.15 });

    // Bar 1 starts scheduling, then user seeks away before Bar 1 finishes
    scorer.registerScheduledSlot({
      loopIteration: 0,
      barIndex: 1,
      part: 'full',
      chordId: 'D',
      startAudioTime: 3.0,
      endAudioTime: 5.0,
    });
    scorer.markDiscontinuity();

    // New target bar starts right at 3.05s (within 0.35s of Bar 0's end)
    scorer.registerScheduledSlot({
      loopIteration: 1,
      barIndex: 5,
      part: 'full',
      chordId: 'E',
      startAudioTime: 3.05,
      endAudioTime: 5.05,
    });
    scorer.feedChordFrame({ audioTime: 3.15, match: makeMatch('E'), rms: 0.15 });
    scorer.feedChordFrame({ audioTime: 3.2, match: makeMatch('E'), rms: 0.15 });

    const summary = scorer.getSummary();
    expect(summary.totalFinalized).toBe(2); // pending Bar 1 was dropped, not missed
    expect(summary.transitionStats).toHaveLength(0); // no fake A->E transition across seek
  });

  it('lets an on-time next-bar chord win during overlap instead of letting a missed bar steal its frames, and clamps constructor latency', () => {
    const clamped = new RealtimeChordScorer({ latencyOffsetMs: 999 });
    expect(clamped.getLatencyOffsetMs()).toBe(300);

    const scorer = new RealtimeChordScorer({ latencyOffsetMs: 0, requiredFrames: 2 });
    scorer.registerScheduledSlot({
      loopIteration: 0,
      barIndex: 0,
      part: 'full',
      chordId: 'C',
      startAudioTime: 1.0,
      endAudioTime: 3.0,
    });
    scorer.registerScheduledSlot({
      loopIteration: 0,
      barIndex: 1,
      part: 'full',
      chordId: 'G',
      startAudioTime: 3.0,
      endAudioTime: 5.0,
    });

    // Player missed Bar 0 (C) and strums Bar 1 (G) right on beat at 3.02s & 3.07s
    // (both fall inside Bar 0's +140ms lateAllowance overlap!).
    scorer.feedChordFrame({ audioTime: 3.02, match: makeMatch('G'), rms: 0.16 });
    const hitRes = scorer.feedChordFrame({ audioTime: 3.07, match: makeMatch('G'), rms: 0.15 });

    expect(hitRes.changed).toBe(true);
    expect(hitRes.latestSlot?.barIndex).toBe(1);
    expect(hitRes.latestSlot?.grade).toBe('perfect');

    const map = scorer.getBarGradeMap();
    expect(map.get(0)?.overallGrade).toBe('miss');
    expect(map.get(1)?.overallGrade).toBe('perfect');
  });
});
