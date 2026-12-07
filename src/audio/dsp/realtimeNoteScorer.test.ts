import { describe, expect, it } from 'vitest';
import { getRiffById } from '../../data/riffs';
import { getStringFretFrequency } from '../../domain/musicTheory';
import { RealtimeNoteScorer, WaitModeNoteChecker } from './realtimeNoteScorer';

describe('RealtimeNoteScorer', () => {
  it('grades an on-time, in-tune note as perfect and increments streak & accuracy', () => {
    const riff = getRiffById('riff-seven-nation-army')!;
    const scorer = new RealtimeNoteScorer(riff, { latencyOffsetMs: 0 });
    const firstNote = riff.notes[0]; // string 1, fret 7 (E3)
    const targetHz = getStringFretFrequency(firstNote.stringIndex, firstNote.fret);

    scorer.registerScheduledNote({
      loopIteration: 0,
      stepIndex: firstNote.stepIndex,
      stringIndex: firstNote.stringIndex,
      fret: firstNote.fret,
      expectedAudioTime: 1.0,
      stepDurationSec: 0.25,
    });

    const res = scorer.feedAudioFrame({
      audioTime: 1.02, // +20ms
      frequency: targetHz,
      confidence: 0.94,
      rms: 0.12,
    });

    expect(res.changed).toBe(true);
    expect(res.latestEvent?.grade).toBe('perfect');
    expect(res.latestEvent?.timing).toBe('on-time');
    expect(res.latestEvent?.timingDeltaMs).toBe(20);

    const summary = scorer.getSummary();
    expect(summary.perfectCount).toBe(1);
    expect(summary.currentStreak).toBe(1);
    expect(summary.accuracyPct).toBe(100);
    expect(summary.score).toBe(100);
  });

  it('applies latencyOffsetMs compensation so a mic delayed by 50ms still grades perfect', () => {
    const riff = getRiffById('riff-seven-nation-army')!;
    const scorer = new RealtimeNoteScorer(riff, { latencyOffsetMs: 50 });
    const note = riff.notes[0];
    const targetHz = getStringFretFrequency(note.stringIndex, note.fret);

    scorer.registerScheduledNote({
      loopIteration: 0,
      stepIndex: note.stepIndex,
      stringIndex: note.stringIndex,
      fret: note.fret,
      expectedAudioTime: 2.0,
      stepDurationSec: 0.25,
    });

    // Arrives at audioTime 2.06 -> compensated 2.01 (+10ms!)
    const res = scorer.feedAudioFrame({
      audioTime: 2.06,
      frequency: targetHz,
      confidence: 0.92,
      rms: 0.14,
    });

    expect(res.latestEvent?.grade).toBe('perfect');
    expect(res.latestEvent?.timingDeltaMs).toBe(10);
  });

  it('grades early and late hits as good with directional timing feedback', () => {
    const riff = getRiffById('riff-smoke-on-the-water')!;
    const scorer = new RealtimeNoteScorer(riff, { latencyOffsetMs: 0 });
    const n0 = riff.notes[0]; // step 0, D3
    const n1 = riff.notes[1]; // step 2, F3

    scorer.registerScheduledNote({
      loopIteration: 0,
      stepIndex: n0.stepIndex,
      stringIndex: n0.stringIndex,
      fret: n0.fret,
      expectedAudioTime: 1.0,
      stepDurationSec: 0.35,
    });
    scorer.registerScheduledNote({
      loopIteration: 0,
      stepIndex: n1.stepIndex,
      stringIndex: n1.stringIndex,
      fret: n1.fret,
      expectedAudioTime: 1.7,
      stepDurationSec: 0.35,
    });

    // Early by -145ms (outside perfect ~126ms, inside early window)
    const earlyRes = scorer.feedAudioFrame({
      audioTime: 0.855,
      frequency: getStringFretFrequency(n0.stringIndex, n0.fret),
      confidence: 0.93,
      rms: 0.15,
    });
    expect(earlyRes.latestEvent?.grade).toBe('good');
    expect(earlyRes.latestEvent?.timing).toBe('early');

    // Late by +160ms
    const lateRes = scorer.feedAudioFrame({
      audioTime: 1.86,
      frequency: getStringFretFrequency(n1.stringIndex, n1.fret),
      confidence: 0.93,
      rms: 0.15,
    });
    expect(lateRes.latestEvent?.grade).toBe('good');
    expect(lateRes.latestEvent?.timing).toBe('late');
  });

  it('requires a fresh pluck onset for repeated identical notes (does not auto-credit sustained ring)', () => {
    const riff = getRiffById('riff-peter-gunn')!;
    const scorer = new RealtimeNoteScorer(riff, { latencyOffsetMs: 0 });
    const n0 = riff.notes[0]; // E2 step 0
    const n1 = riff.notes[1]; // E2 step 1
    const e2Hz = getStringFretFrequency(0, 0);

    scorer.registerScheduledNote({
      loopIteration: 0,
      stepIndex: n0.stepIndex,
      stringIndex: n0.stringIndex,
      fret: n0.fret,
      expectedAudioTime: 1.0,
      stepDurationSec: 0.28,
    });
    scorer.registerScheduledNote({
      loopIteration: 0,
      stepIndex: n1.stepIndex,
      stringIndex: n1.stringIndex,
      fret: n1.fret,
      expectedAudioTime: 1.28,
      stepDurationSec: 0.28,
    });

    // Pluck 1 hits n0
    const hit0 = scorer.feedAudioFrame({ audioTime: 1.01, frequency: e2Hz, confidence: 0.95, rms: 0.2 });
    expect(hit0.latestEvent?.grade).toBe('perfect');

    // Just letting string decay smoothly across n1 must NOT credit n1
    const decay1 = scorer.feedAudioFrame({ audioTime: 1.15, frequency: e2Hz, confidence: 0.92, rms: 0.14 });
    expect(decay1.changed).toBe(false);
    const decay2 = scorer.feedAudioFrame({ audioTime: 1.28, frequency: e2Hz, confidence: 0.9, rms: 0.11 });
    expect(decay2.changed).toBe(false);

    // Fresh pluck onset (RMS rises sharply from 0.11 -> 0.22) DOES hit n1!
    const hit1 = scorer.feedAudioFrame({ audioTime: 1.31, frequency: e2Hz, confidence: 0.94, rms: 0.22 });
    expect(hit1.changed).toBe(true);
    expect(hit1.latestEvent?.stepIndex).toBe(1);
    expect(hit1.latestEvent?.grade).toBe('perfect');
  });

  it('ignores lingering sustain of the previous note and only grades wrong/miss after window closes', () => {
    const riff = getRiffById('riff-seven-nation-army')!;
    const scorer = new RealtimeNoteScorer(riff, { latencyOffsetMs: 0 });
    const e3Hz = getStringFretFrequency(1, 7); // step 3
    const g3Hz = getStringFretFrequency(1, 10); // step 4
    const f3Hz = getStringFretFrequency(1, 8); // wrong pitch

    scorer.registerScheduledNote({
      loopIteration: 0,
      stepIndex: 3,
      stringIndex: 1,
      fret: 7,
      expectedAudioTime: 1.0,
      stepDurationSec: 0.25,
    });
    scorer.registerScheduledNote({
      loopIteration: 0,
      stepIndex: 4,
      stringIndex: 1,
      fret: 10,
      expectedAudioTime: 1.25,
      stepDurationSec: 0.25,
    });

    scorer.feedAudioFrame({ audioTime: 1.0, frequency: e3Hz, confidence: 0.95, rms: 0.18 });
    // Previous note E3 still decaying softly inside step 4's early window
    scorer.feedAudioFrame({ audioTime: 1.18, frequency: e3Hz, confidence: 0.9, rms: 0.12 });
    // Player plucks G3 on time at 1.26 -> must STILL grade perfect!
    const res = scorer.feedAudioFrame({ audioTime: 1.26, frequency: g3Hz, confidence: 0.94, rms: 0.19 });
    expect(res.latestEvent?.stepIndex).toBe(4);
    expect(res.latestEvent?.grade).toBe('perfect');

    // Now test genuine wrong pitch on a 3rd note
    scorer.registerScheduledNote({
      loopIteration: 0,
      stepIndex: 6,
      stringIndex: 1,
      fret: 7,
      expectedAudioTime: 1.75,
      stepDurationSec: 0.25,
    });
    // Pluck wrong note F3 with fresh onset during window
    scorer.feedAudioFrame({ audioTime: 1.72, frequency: f3Hz, confidence: 0.93, rms: 0.21 });
    scorer.feedAudioFrame({ audioTime: 1.76, frequency: f3Hz, confidence: 0.92, rms: 0.19 });
    // Advance past late window
    const expired = scorer.feedAudioFrame({ audioTime: 2.05, frequency: null, confidence: 0, rms: 0.002 });
    expect(expired.changed).toBe(true);
    expect(expired.latestEvent?.grade).toBe('wrong');
    expect(expired.latestEvent?.detectedNoteLabel).toBe('F3');
  });

  it('tracks completed loop passes, best accuracy, and weak notes across multiple iterations', () => {
    const riff = getRiffById('riff-peter-gunn')!; // 8 notes in 1 bar
    const scorer = new RealtimeNoteScorer(riff, { latencyOffsetMs: 0 });

    // Schedule full pass 0 (all 8 notes)
    riff.notes.forEach((n, i) => {
      scorer.registerScheduledNote({
        loopIteration: 0,
        stepIndex: n.stepIndex,
        stringIndex: n.stringIndex,
        fret: n.fret,
        expectedAudioTime: 1.0 + i * 0.3,
        stepDurationSec: 0.3,
      });
    });

    // Hit 6 notes, miss notes at index 6 and 7
    let passCompleted = null;
    for (let i = 0; i < 6; i++) {
      const n = riff.notes[i];
      // Brief dip before pluck so repeated E2 notes have onset
      scorer.feedAudioFrame({ audioTime: 1.0 + i * 0.3 - 0.06, frequency: null, confidence: 0, rms: 0.003 });
      scorer.feedAudioFrame({
        audioTime: 1.0 + i * 0.3,
        frequency: getStringFretFrequency(n.stringIndex, n.fret),
        confidence: 0.95,
        rms: 0.2,
      });
    }
    // Silence through end of pass 0
    const endRes = scorer.feedAudioFrame({ audioTime: 3.8, frequency: null, confidence: 0, rms: 0.002 });
    passCompleted = endRes.completedPass;

    expect(passCompleted).not.toBeNull();
    expect(passCompleted!.passNumber).toBe(1);
    expect(passCompleted!.hitCount).toBe(6);
    expect(passCompleted!.missCount).toBe(2);
    expect(passCompleted!.accuracyPct).toBe(75);

    const summary = scorer.getSummary();
    expect(summary.completedPasses).toHaveLength(1);
    expect(summary.bestPassAccuracyPct).toBe(75);
    expect(summary.weakNotes.length).toBeGreaterThanOrEqual(2);
    expect(summary.weakNotes[0].fret).toBe(5); // step 6 fret 5
  });

  it('flushOnStop finalizes already-reached pending notes without penalizing future unreached lookahead notes', () => {
    const riff = getRiffById('riff-seven-nation-army')!;
    const scorer = new RealtimeNoteScorer(riff, { latencyOffsetMs: 0 });
    scorer.registerScheduledNote({
      loopIteration: 0,
      stepIndex: 0,
      stringIndex: 1,
      fret: 7,
      expectedAudioTime: 1.0,
      stepDurationSec: 0.25,
    });
    scorer.registerScheduledNote({
      loopIteration: 0,
      stepIndex: 3,
      stringIndex: 1,
      fret: 7,
      expectedAudioTime: 1.75,
      stepDurationSec: 0.25,
    });
    // Stop at audioTime 1.05: step 0 already reached -> miss; step 3 is future -> dropped
    scorer.flushOnStop(1.05);
    const summary = scorer.getSummary();
    expect(summary.totalFinalized).toBe(1);
    expect(summary.missCount).toBe(1);
    const grades = scorer.getDisplayGradesForPass(0);
    expect(grades.get('1:0')?.grade).toBe('miss');
    expect(grades.has('1:3')).toBe(false);
  });
});

describe('WaitModeNoteChecker', () => {
  it('advances step-by-step on stable target pitch and requires onset for repeated identical notes', () => {
    const riff = getRiffById('riff-peter-gunn')!;
    const checker = new WaitModeNoteChecker(riff, { requiredStableFrames: 2, toleranceCents: 40 });
    const e2Hz = getStringFretFrequency(0, 0);
    const fSharp2Hz = getStringFretFrequency(0, 2);

    expect(checker.getSnapshot().currentNote?.stepIndex).toBe(0);

    // Frame 1 on E2 -> not yet advanced
    expect(checker.feedAudioFrame({ frequency: e2Hz, confidence: 0.93, rms: 0.2 }).advanced).toBe(false);
    // Frame 2 on E2 -> advances to step 1 (also E2!)
    const step1Res = checker.feedAudioFrame({ frequency: e2Hz, confidence: 0.92, rms: 0.18 });
    expect(step1Res.advanced).toBe(true);
    expect(step1Res.snapshot.currentNote?.stepIndex).toBe(1);

    // Sustained decay of E2 must NOT auto-advance step 1
    expect(checker.feedAudioFrame({ frequency: e2Hz, confidence: 0.9, rms: 0.13 }).advanced).toBe(false);
    expect(checker.feedAudioFrame({ frequency: e2Hz, confidence: 0.88, rms: 0.11 }).advanced).toBe(false);

    // Fresh pluck on E2 advances to step 2 (F#2)
    checker.feedAudioFrame({ frequency: e2Hz, confidence: 0.94, rms: 0.24 });
    const step2Res = checker.feedAudioFrame({ frequency: e2Hz, confidence: 0.93, rms: 0.21 });
    expect(step2Res.advanced).toBe(true);
    expect(step2Res.snapshot.currentNote?.stepIndex).toBe(2);

    // Different pitch (F#2) advances cleanly without needing silence gap
    checker.feedAudioFrame({ frequency: fSharp2Hz, confidence: 0.94, rms: 0.19 });
    const step3Res = checker.feedAudioFrame({ frequency: fSharp2Hz, confidence: 0.92, rms: 0.17 });
    expect(step3Res.advanced).toBe(true);
    expect(step3Res.snapshot.currentNote?.stepIndex).toBe(3);
  });

  it('rejects <= 0 Hz and NaN inputs instead of grading them as 0-cent perfect hits, and lets missed note hand off to next beat', () => {
    const riff = getRiffById('riff-smoke-on-the-water')!;
    const scorer = new RealtimeNoteScorer(riff, { latencyOffsetMs: 0 });
    const n0 = riff.notes[0]; // step 0 (D3)
    const n1 = riff.notes[1]; // step 2 (F3)
    const f3Hz = getStringFretFrequency(n1.stringIndex, n1.fret);

    scorer.registerScheduledNote({
      loopIteration: 0,
      stepIndex: n0.stepIndex,
      stringIndex: n0.stringIndex,
      fret: n0.fret,
      expectedAudioTime: 1.0,
      stepDurationSec: 0.25,
    });
    scorer.registerScheduledNote({
      loopIteration: 0,
      stepIndex: n1.stepIndex,
      stringIndex: n1.stringIndex,
      fret: n1.fret,
      expectedAudioTime: 1.25,
      stepDurationSec: 0.25,
    });

    // Zero or negative frequency must NEVER grade as hit!
    expect(scorer.feedAudioFrame({ audioTime: 1.01, frequency: 0, confidence: 0.95, rms: 0.2 }).changed).toBe(false);
    expect(scorer.feedAudioFrame({ audioTime: 1.02, frequency: -146, confidence: 0.95, rms: 0.2 }).changed).toBe(false);

    // Player misses n0 (D3) and plays n1 (F3) right on beat at 1.25s (still inside n0's +0.04s tail overlap):
    // n0 must finalize as missed and n1 must be credited!
    const res = scorer.feedAudioFrame({ audioTime: 1.25, frequency: f3Hz, confidence: 0.95, rms: 0.22 });
    expect(res.changed).toBe(true);
    expect(res.latestEvent?.stepIndex).toBe(n1.stepIndex);
    expect(res.latestEvent?.grade).toBe('perfect');

    const grades = scorer.getDisplayGradesForPass(0);
    expect(grades.get(`${n0.stringIndex}:${n0.stepIndex}`)?.grade).toBe('miss');
    expect(grades.get(`${n1.stringIndex}:${n1.stepIndex}`)?.grade).toBe('perfect');

    // WaitModeNoteChecker also must reject <= 0 Hz and NaN RMS
    const wait = new WaitModeNoteChecker(riff, { requiredStableFrames: 1 });
    expect(wait.feedAudioFrame({ frequency: 0, confidence: 0.95, rms: 0.2 }).advanced).toBe(false);
    expect(wait.feedAudioFrame({ frequency: Number.NaN, confidence: 0.95, rms: Number.NaN }).advanced).toBe(false);
  });
});
