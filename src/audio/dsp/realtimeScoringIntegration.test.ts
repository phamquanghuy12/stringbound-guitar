import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CHORD_MAP } from '../../data/chords';
import { getRiffById } from '../../data/riffs';
import { getSongById } from '../../data/songs';
import { getChordPlayableStrings, getStringFretFrequency } from '../../domain/musicTheory';
import { buildChordTemplate, matchChordChromagram } from './chromagramChord';
import { RealtimeChordScorer } from './realtimeChordScorer';
import { RealtimeNoteScorer, WaitModeNoteChecker } from './realtimeNoteScorer';
import { computeRms, detectPitchYIN } from './yinPitch';

let mockAudioTime = 0;

vi.mock('../audioContext', () => ({
  getAudioContext: () => ({ currentTime: mockAudioTime, sampleRate: 44100, state: 'running' }),
  ensureAudioReady: async () => ({ currentTime: mockAudioTime, sampleRate: 44100, state: 'running' }),
}));

vi.mock('../guitarVoice', () => ({
  guitarVoice: {
    pluckString: vi.fn(),
    prewarmChords: vi.fn(),
    strumChord: vi.fn(),
    playMutedChuck: vi.fn(),
    setMasterGain: vi.fn(),
  },
}));

vi.mock('../rhythmVoice', () => ({
  playKick: vi.fn(),
  playSnareBrush: vi.fn(),
  playHiHat: vi.fn(),
  playBassPulse: vi.fn(),
  playMetronomeClick: vi.fn(),
}));

import { startMicSession } from '../micManager';
import { RiffPlaybackEngine } from '../riffPlaybackEngine';
import { SongPlaybackEngine } from '../songPlaybackEngine';

function synthesizeGuitarPcm(freqHz: number, amplitude = 0.35, sampleRate = 44100, len = 4096): Float32Array {
  const buf = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const t = i / sampleRate;
    buf[i] =
      amplitude *
      (0.58 * Math.sin(2 * Math.PI * freqHz * t) +
        0.27 * Math.sin(2 * Math.PI * freqHz * 2 * t) +
        0.11 * Math.sin(2 * Math.PI * freqHz * 3 * t));
  }
  return buf;
}

function synthesizeChordFft(chordId: string, capo = 0, sampleRate = 44100, fftSize = 8192): Float32Array {
  const chord = CHORD_MAP[chordId];
  const bins = new Float32Array(fftSize / 2);
  const binHz = sampleRate / fftSize;
  const strings = getChordPlayableStrings(chord.frets, capo);
  for (const s of strings) {
    for (const [mult, amp] of [
      [1, 1.0],
      [2, 0.45],
      [3, 0.2],
    ] as const) {
      const bin = Math.round((s.frequency * mult) / binHz);
      if (bin > 0 && bin < bins.length) bins[bin] += amp;
    }
  }
  return bins;
}

describe('End-to-End Audio-to-Score Integration', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockAudioTime = 0;
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('scores Seven Nation Army at 100% accuracy from synthesized PCM waveforms via RiffPlaybackEngine + YIN + RealtimeNoteScorer', async () => {
    const riff = getRiffById('riff-seven-nation-army')!; // 7 notes including repeated 7->7 on A string
    const scorer = new RealtimeNoteScorer(riff, { latencyOffsetMs: 40 });
    const scheduledTimes: { expectedAudioTime: number; freqHz: number }[] = [];

    const engine = new RiffPlaybackEngine(riff, {
      onNoteScheduled: (evt) => {
        scorer.registerScheduledNote({
          loopIteration: evt.loopIteration,
          stepIndex: evt.stepIndex,
          stringIndex: evt.note.stringIndex,
          fret: evt.note.fret,
          expectedAudioTime: evt.expectedAudioTime,
          stepDurationSec: evt.stepDurationSec,
        });
        scheduledTimes.push({
          expectedAudioTime: evt.expectedAudioTime,
          freqHz: getStringFretFrequency(evt.note.stringIndex, evt.note.fret),
        });
      },
    });
    engine.configure({ tempoMultiplier: 1, loopEnabled: false, playGuitar: false, playDrums: true });

    await engine.play(false);

    // Step through 4.5s at 30ms DSP frames (matching RiffTabPlayer's ~33Hz rAF polling)
    const sampleRate = 44100;
    const silence = new Float32Array(4096);
    for (let ms = 0; ms <= 4600; ms += 30) {
      mockAudioTime = ms / 1000;
      vi.advanceTimersByTime(30);

      // Simulate guitarist plucking each scheduled note with realistic 40ms mic latency & envelope
      const activeNote = scheduledTimes.find((n) => {
        const dt = mockAudioTime - (n.expectedAudioTime + 0.04);
        return dt >= 0 && dt <= 0.14;
      });

      let samples: Float32Array = silence;
      if (activeNote) {
        const dt = mockAudioTime - (activeNote.expectedAudioTime + 0.04);
        // Realistic pluck envelope: strong initial attack then gentle decay
        const amp = dt < 0.05 ? 0.36 : 0.18;
        samples = synthesizeGuitarPcm(activeNote.freqHz, amp, sampleRate);
      }

      const rms = computeRms(samples);
      const pitch = detectPitchYIN(samples, sampleRate, { minRms: 0.012 });
      scorer.feedAudioFrame({
        audioTime: engine.getCurrentAudioTime(),
        frequency: pitch ? pitch.frequency : null,
        confidence: pitch ? pitch.confidence : 0,
        rms,
      });
    }

    scorer.flushOnStop(engine.getCurrentAudioTime());
    const summary = scorer.getSummary();

    expect(summary.totalFinalized).toBe(7);
    expect(summary.perfectCount).toBe(7);
    expect(summary.accuracyPct).toBe(100);
    expect(summary.bestStreak).toBe(7);
    expect(summary.completedPasses).toHaveLength(1);
    expect(summary.completedPasses[0].accuracyPct).toBe(100);
    engine.dispose();
  });

  it('walks all 7 Seven Nation Army notes in WaitModeNoteChecker using real YIN pitch detection on PCM waveforms', () => {
    const riff = getRiffById('riff-seven-nation-army')!;
    const checker = new WaitModeNoteChecker(riff, { requiredStableFrames: 2, toleranceCents: 40 });
    const sampleRate = 44100;
    const silence = new Float32Array(4096);

    for (let i = 0; i < riff.notes.length; i++) {
      const n = riff.notes[i];
      const freq = getStringFretFrequency(n.stringIndex, n.fret);

      // Brief gap before each pluck
      const sPitch = detectPitchYIN(silence, sampleRate);
      checker.feedAudioFrame({ frequency: sPitch?.frequency ?? null, confidence: 0, rms: 0 });

      // Two stable PCM frames of the target guitar note
      const pcm = synthesizeGuitarPcm(freq, 0.34, sampleRate);
      const rms = computeRms(pcm);
      const pitch = detectPitchYIN(pcm, sampleRate)!;
      expect(pitch).not.toBeNull();

      checker.feedAudioFrame({ frequency: pitch.frequency, confidence: pitch.confidence, rms });
      const res = checker.feedAudioFrame({
        frequency: pitch.frequency,
        confidence: pitch.confidence,
        rms: rms * 0.9,
      });
      expect(res.advanced).toBe(true);
    }

    expect(checker.getSnapshot().completedLoops).toBe(1);
    expect(checker.getSnapshot().currentIndex).toBe(0);
  });

  it('scores a full Play-Along Song with Capo 2 at 100% accuracy and 3 suggested stars via SongPlaybackEngine + Chromagram + RealtimeChordScorer', async () => {
    const song = getSongById('g1-m1-dance-night-away')!; // D & A chords
    const capo = 2;
    const scorer = new RealtimeChordScorer({ latencyOffsetMs: 40, requiredFrames: 2 });
    const scheduledSlots: { startAudioTime: number; endAudioTime: number; chordId: string }[] = [];

    const templates = Array.from(new Set([...song.requiredChordIds, 'G', 'C', 'Em', 'Am'])).map((id) =>
      buildChordTemplate(CHORD_MAP[id], capo),
    );

    const engine = new SongPlaybackEngine(song, {
      capo,
      mixer: { guitar: 0, drums: 0.7, click: 0.3 },
      onChordSlotScheduled: (evt) => {
        scorer.registerScheduledSlot(evt);
        scheduledSlots.push({
          startAudioTime: evt.startAudioTime,
          endAudioTime: evt.endAudioTime,
          chordId: evt.chordId,
        });
      },
    });
    // Loop first 4 bars (D, D, A, A) so test finishes quickly
    engine.setLoop({ startBar: 0, endBar: 3 });

    await engine.play(false);
    // At 76 BPM 4/4, 1 bar = ~3.158s, 4 bars = ~12.63s
    for (let ms = 0; ms <= 13000; ms += 40) {
      mockAudioTime = ms / 1000;
      vi.advanceTimersByTime(40);

      const activeSlot = scheduledSlots.find(
        (s) => mockAudioTime >= s.startAudioTime + 0.08 && mockAudioTime <= s.startAudioTime + 0.45,
      );

      const spectrum = activeSlot
        ? synthesizeChordFft(activeSlot.chordId, capo)
        : new Float32Array(4096);
      const match = activeSlot ? matchChordChromagram(spectrum, 44100, 8192, templates) : null;

      scorer.feedChordFrame({
        audioTime: engine.getCurrentAudioTime(),
        match,
        rms: activeSlot ? 0.16 : 0.002,
      });
    }

    scorer.flushOnStop(engine.getCurrentAudioTime());
    const summary = scorer.getSummary();
    expect(summary.totalFinalized).toBeGreaterThanOrEqual(4);
    expect(summary.accuracyPct).toBe(100);
    expect(summary.suggestedStars).toBe(3);
    expect(summary.weakChords).toHaveLength(0);
    engine.dispose();
  });

  it('returns clear Vietnamese error states from startMicSession on permission denied or missing mic', async () => {
    vi.stubGlobal('navigator', {
      mediaDevices: {
        getUserMedia: vi.fn().mockRejectedValue(new DOMException('denied', 'NotAllowedError')),
      },
    });
    const denied = await startMicSession(4096);
    expect(denied.ok).toBe(false);
    if (!denied.ok) {
      expect(denied.status).toBe('denied');
      expect(denied.messageVi).toContain('Quyền truy cập Micro');
    }

    vi.stubGlobal('navigator', {
      mediaDevices: {
        getUserMedia: vi.fn().mockRejectedValue(new DOMException('not found', 'NotFoundError')),
      },
    });
    const missing = await startMicSession(4096);
    expect(missing.ok).toBe(false);
    if (!missing.ok) {
      expect(missing.status).toBe('unavailable');
      expect(missing.messageVi).toContain('Không tìm thấy thiết bị Micro');
    }
  });
});
