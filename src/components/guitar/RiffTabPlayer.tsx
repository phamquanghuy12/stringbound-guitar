import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowClockwise,
  ArrowDown,
  ArrowUp,
  Check,
  FastForward,
  Flame,
  Microphone,
  MicrophoneSlash,
  Pause,
  Play,
  Repeat,
  SlidersHorizontal,
  SpeakerHigh,
  Trophy,
  X,
} from '@phosphor-icons/react';
import {
  RealtimeNoteScorer,
  type NoteScoringSummary,
  type ScoredNoteEvent,
  WaitModeNoteChecker,
  type WaitModeSnapshot,
} from '../../audio/dsp/realtimeNoteScorer';
import {
  computeInputMeterLevel,
  computeRms,
  detectPitchYIN,
  sensitivityToMinRms,
} from '../../audio/dsp/yinPitch';
import { guitarVoice } from '../../audio/guitarVoice';
import { RiffPlaybackEngine } from '../../audio/riffPlaybackEngine';
import { shouldIgnoreGlobalShortcut } from '../../domain/keyboardShortcuts';
import {
  frequencyToPitchInfo,
  getStringFretMidi,
  midiToNoteLabel,
  NOTE_NAMES_SHARP,
  STRING_DISPLAY_NUMBERS,
} from '../../domain/musicTheory';
import type { MicSensitivity, RiffDefinition, RiffNote } from '../../domain/types';
import { useActivePlaybackTimer } from '../../hooks/useActivePlaybackTimer';
import { useMicStream } from '../../hooks/useMicStream';
import { useWakeLock } from '../../hooks/useWakeLock';
import { useAppStore } from '../../state/useAppStore';
import {
  createMicLevelChannel,
  LiveMicLevelBar,
  MicCalibrationPanel,
} from './MicCalibrationBar';
import { SongPracticeTrackerBar } from './SongPracticeTrackerBar';

interface RiffTabPlayerProps {
  riff: RiffDefinition;
  compact?: boolean;
  enableKeyboardShortcuts?: boolean;
}

type MicScoringMode = 'realtime' | 'wait';

interface LivePitchReadout {
  noteLabel: string;
  cents: number;
  frequency: number;
}

interface LiveFeedbackBadge {
  tone: 'perfect' | 'good' | 'wrong' | 'miss';
  text: string;
}

/** Display strings top-to-bottom in standard TAB order: High e (5) down to Low E (0) */
const TAB_STRING_ROWS = [
  { stringIndex: 5, label: 'e', num: 1 },
  { stringIndex: 4, label: 'B', num: 2 },
  { stringIndex: 3, label: 'G', num: 3 },
  { stringIndex: 2, label: 'D', num: 4 },
  { stringIndex: 1, label: 'A', num: 5 },
  { stringIndex: 0, label: 'E', num: 6 },
] as const;

function formatNoteFeedback(ev: ScoredNoteEvent): LiveFeedbackBadge {
  if (ev.grade === 'perfect') {
    const delta = ev.timingDeltaMs ?? 0;
    const sign = delta > 0 ? '+' : '';
    return { tone: 'perfect', text: `Chuẩn! ${ev.targetNoteLabel} (${sign}${delta}ms)` };
  }
  if (ev.grade === 'good') {
    const delta = ev.timingDeltaMs ?? 0;
    if (ev.timing === 'early') {
      return { tone: 'good', text: `Hơi sớm ${delta}ms (${ev.targetNoteLabel})` };
    }
    if (ev.timing === 'late') {
      return { tone: 'good', text: `Hơi trễ +${delta}ms (${ev.targetNoteLabel})` };
    }
    const c = ev.centsOffset ?? 0;
    return {
      tone: 'good',
      text: `Đạt · Cao độ ${c > 0 ? '+' : ''}${c}¢ (${ev.targetNoteLabel})`,
    };
  }
  if (ev.grade === 'wrong') {
    return {
      tone: 'wrong',
      text: `Sai nốt: nghe ${ev.detectedNoteLabel ?? '?'} thay vì ${ev.targetNoteLabel}`,
    };
  }
  return { tone: 'miss', text: `Bỏ lỡ ${ev.targetNoteLabel}` };
}

function getTimingAdviceVi(avgDeltaMs: number | null): string {
  if (avgDeltaMs === null) return 'Chưa đủ dữ liệu nhịp để phân tích độ lệch thời gian.';
  if (Math.abs(avgDeltaMs) <= 30) {
    return `Nhịp rất chắc! Độ lệch trung bình chỉ ${avgDeltaMs > 0 ? '+' : ''}${avgDeltaMs}ms so với phách chuẩn.`;
  }
  if (avgDeltaMs < -30) {
    return `Xu hướng đánh hơi sớm (${avgDeltaMs}ms) — thử thả lỏng tay phải và bám chắc tiếng trống/click hơn.`;
  }
  return `Xu hướng vào hơi trễ (+${avgDeltaMs}ms) — thử giảm tốc độ xuống 75% hoặc tăng mục Bù trễ Micro.`;
}

export function RiffTabPlayer({
  riff,
  compact = false,
  enableKeyboardShortcuts = false,
}: RiffTabPlayerProps) {
  const leftHanded = useAppStore((s) => s.profile.leftHanded);
  const micSensitivity: MicSensitivity = useAppStore((s) => s.profile.micSensitivity ?? 'medium');
  const micLatencyMs = useAppStore((s) => s.profile.micLatencyMs ?? 40);
  const updateProfile = useAppStore((s) => s.updateProfile);

  const mic = useMicStream(4096);
  const inputLevelChannel = useMemo(() => createMicLevelChannel(0), []);

  const [isPlaying, setIsPlaying] = useState(false);
  const [tempoPercent, setTempoPercent] = useState(85);
  const [loopEnabled, setLoopEnabled] = useState(true);
  const [playGuitar, setPlayGuitar] = useState(true);
  const [playDrums, setPlayDrums] = useState(true);
  const [playClick, setPlayClick] = useState(false);
  const [showFingers, setShowFingers] = useState(true);
  const [activeStep, setActiveStep] = useState(-1);
  const [countInBeat, setCountInBeat] = useState<number | null>(null);
  const [lastPreviewNote, setLastPreviewNote] = useState<string | null>(null);

  // Realtime Mic Scoring State
  const [scoringMode, setScoringMode] = useState<MicScoringMode>('realtime');
  const [autoMuteGuitar, setAutoMuteGuitar] = useState(true);
  const [showCalibration, setShowCalibration] = useState(false);
  const [livePitch, setLivePitch] = useState<LivePitchReadout | null>(null);
  const [lastFeedback, setLastFeedback] = useState<LiveFeedbackBadge | null>(null);
  const [cellGrades, setCellGrades] = useState<Map<string, ScoredNoteEvent>>(() => new Map());
  const [scoringSummary, setScoringSummary] = useState<NoteScoringSummary | null>(null);
  const [showSummaryCard, setShowSummaryCard] = useState(false);

  const engineRef = useRef<RiffPlaybackEngine | null>(null);
  const scorerRef = useRef<RealtimeNoteScorer | null>(null);
  const getScorer = () => {
    if (!scorerRef.current) {
      scorerRef.current = new RealtimeNoteScorer(riff, { latencyOffsetMs: micLatencyMs });
    }
    return scorerRef.current;
  };
  const waitCheckerRef = useRef<WaitModeNoteChecker | null>(null);
  const getWaitChecker = () => {
    if (!waitCheckerRef.current) {
      waitCheckerRef.current = new WaitModeNoteChecker(riff);
    }
    return waitCheckerRef.current;
  };
  const [waitSnapshot, setWaitSnapshot] = useState<WaitModeSnapshot>(() => getWaitChecker().getSnapshot());

  const savedPlayGuitarBeforeMicRef = useRef<boolean | null>(null);
  const activeLoopIterRef = useRef<number>(0);

  // Refs for fresh closure access inside engine callbacks & rAF DSP loop
  const micActiveRef = useRef(mic.isActive);
  micActiveRef.current = mic.isActive;
  const scoringModeRef = useRef<MicScoringMode>(scoringMode);
  scoringModeRef.current = scoringMode;
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;
  const sensitivityRef = useRef<MicSensitivity>(micSensitivity);
  sensitivityRef.current = micSensitivity;

  useWakeLock(isPlaying || mic.isActive);

  const playbackTimer = useActivePlaybackTimer({
    itemId: riff.id,
    itemKind: 'riff',
    title: `Easy Riff: ${riff.titleVi}`,
    isPlaying,
  });

  const stepsPerBar = riff.beatsPerBar * riff.subdivision;
  const totalSteps = stepsPerBar * riff.totalBars;
  const effectiveBpm = Math.round((riff.bpm * tempoPercent) / 100);

  // Reset scorers whenever riff changes
  useEffect(() => {
    const nextScorer = new RealtimeNoteScorer(riff, { latencyOffsetMs: micLatencyMs });
    scorerRef.current = nextScorer;
    const nextWait = new WaitModeNoteChecker(riff);
    waitCheckerRef.current = nextWait;
    setWaitSnapshot(nextWait.getSnapshot());
    setCellGrades(new Map());
    setScoringSummary(null);
    setShowSummaryCard(false);
    setLastFeedback(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [riff]);

  useEffect(() => {
    getScorer().setLatencyOffsetMs(micLatencyMs);
  }, [micLatencyMs]);

  // Build fast lookup: "stringIndex:stepIndex" -> RiffNote
  const noteLookup = useMemo(() => {
    const map = new Map<string, RiffNote>();
    for (const n of riff.notes) {
      map.set(`${n.stringIndex}:${n.stepIndex}`, n);
    }
    return map;
  }, [riff.notes]);

  const stepPickLookup = useMemo(() => {
    const map = new Map<number, 'D' | 'U'>();
    for (const n of riff.notes) {
      if (n.pickDirection && !map.has(n.stepIndex)) {
        map.set(n.stepIndex, n.pickDirection);
      }
    }
    return map;
  }, [riff.notes]);

  // Manage engine cleanly in useEffect (React 19 StrictMode safe!)
  useEffect(() => {
    const engine = new RiffPlaybackEngine(riff, {
      onNoteScheduled: (evt) => {
        if (micActiveRef.current && scoringModeRef.current === 'realtime') {
          getScorer().registerScheduledNote({
            loopIteration: evt.loopIteration,
            stepIndex: evt.stepIndex,
            stringIndex: evt.note.stringIndex,
            fret: evt.note.fret,
            expectedAudioTime: evt.expectedAudioTime,
            stepDurationSec: evt.stepDurationSec,
          });
        }
      },
      onStateChange: (playing) => {
        setIsPlaying(playing);
        if (!playing) {
          setActiveStep(-1);
          setCountInBeat(null);
          if (micActiveRef.current && scoringModeRef.current === 'realtime') {
            getScorer().flushOnStop(engine.getCurrentAudioTime());
            const summary = getScorer().getSummary();
            setScoringSummary(summary);
            setCellGrades(getScorer().getDisplayGradesForPass(activeLoopIterRef.current));
            if (summary.totalFinalized > 0) {
              setShowSummaryCard(true);
            }
          }
        }
      },
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [riff]);

  useEffect(() => {
    engineRef.current?.configure({
      tempoMultiplier: tempoPercent / 100,
      loopEnabled,
      playGuitar,
      playDrums,
      playClick,
    });
  }, [tempoPercent, loopEnabled, playGuitar, playDrums, playClick]);

  // Poll visual playhead step ONLY when activeStep / countInBeat / loopIteration changes
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastStep = -99;
    let lastCountIn: number | null = null;
    let lastLoopIter = -1;

    const tick = (ts: number) => {
      const snap = engineRef.current?.getVisualSnapshot(ts);
      if (snap) {
        const nextCountIn = snap.isCountIn ? snap.countInBeat : null;
        if (nextCountIn !== lastCountIn) {
          lastCountIn = nextCountIn;
          setCountInBeat(nextCountIn);
        }
        if (snap.activeStepIndex !== lastStep) {
          lastStep = snap.activeStepIndex;
          setActiveStep(snap.activeStepIndex);
        }
        if (snap.loopIteration !== lastLoopIter) {
          lastLoopIter = snap.loopIteration;
          activeLoopIterRef.current = snap.loopIteration;
          if (micActiveRef.current && scoringModeRef.current === 'realtime') {
            setCellGrades(getScorer().getDisplayGradesForPass(snap.loopIteration));
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  // Dedicated Realtime Mic DSP Loop (~33Hz pitch analysis, throttled HUD meter updates)
  useEffect(() => {
    if (!mic.isActive) {
      inputLevelChannel.setLevel(0);
      setLivePitch(null);
      return;
    }

    let rafId = 0;
    let lastDspAt = 0;
    let lastMeterAt = 0;
    let lastPitchLabel: string | null = null;
    let lastPitchCents: number | null = null;
    let lastSoundAt = 0;

    const tick = (now: number) => {
      if (now - lastDspAt >= 30) {
        lastDspAt = now;
        const session = mic.sessionRef.current;
        if (!session) return;

        session.analyser.getFloatTimeDomainData(session.timeDomainBuffer);
        const rms = computeRms(session.timeDomainBuffer);
        const minRms = sensitivityToMinRms(sensitivityRef.current);
        const pitch = detectPitchYIN(session.timeDomainBuffer, session.sampleRate, { minRms });

        if (now - lastMeterAt >= 70) {
          lastMeterAt = now;
          inputLevelChannel.setLevel(computeInputMeterLevel(rms));
        }

        if (pitch) {
          lastSoundAt = now;
          const info = frequencyToPitchInfo(pitch.frequency);
          if (info.label !== lastPitchLabel || Math.abs(info.cents - (lastPitchCents ?? 999)) >= 3) {
            lastPitchLabel = info.label;
            lastPitchCents = info.cents;
            setLivePitch({ noteLabel: info.label, cents: info.cents, frequency: pitch.frequency });
          }
        } else if (lastPitchLabel !== null && now - lastSoundAt > 750) {
          lastPitchLabel = null;
          lastPitchCents = null;
          setLivePitch(null);
        }

        if (scoringModeRef.current === 'realtime') {
          if (isPlayingRef.current && engineRef.current) {
            const scorer = getScorer();
            const res = scorer.feedAudioFrame({
              audioTime: engineRef.current.getCurrentAudioTime(),
              frequency: pitch ? pitch.frequency : null,
              confidence: pitch ? pitch.confidence : 0,
              rms,
            });
            if (res.changed) {
              setCellGrades(scorer.getDisplayGradesForPass(activeLoopIterRef.current));
              setScoringSummary(scorer.getSummary());
              if (res.latestEvent) {
                setLastFeedback(formatNoteFeedback(res.latestEvent));
              }
            }
          }
        } else {
          // Wait Mode: step-by-step interactive waiting for the exact target TAB note
          const waitChecker = getWaitChecker();
          const prevSnap = waitChecker.getSnapshot();
          const res = waitChecker.feedAudioFrame({
            frequency: pitch ? pitch.frequency : null,
            confidence: pitch ? pitch.confidence : 0,
            rms,
          });
          if (
            res.advanced ||
            res.snapshot.lastDetectedNote !== prevSnap.lastDetectedNote ||
            res.snapshot.lastCents !== prevSnap.lastCents
          ) {
            setWaitSnapshot(res.snapshot);
          }
          if (res.advanced) {
            setLastFeedback({
              tone: 'perfect',
              text: res.loopCompleted
                ? `Xuất sắc! Hoàn thành trọn vòng ${res.snapshot.completedLoops}!`
                : 'Đúng nốt! Chuyển sang nốt kế tiếp',
            });
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [mic.isActive, mic.sessionRef]);

  const handleToggleMicScoring = useCallback(async () => {
    if (mic.isActive) {
      mic.stop();
      if (savedPlayGuitarBeforeMicRef.current !== null) {
        setPlayGuitar(savedPlayGuitarBeforeMicRef.current);
        savedPlayGuitarBeforeMicRef.current = null;
      }
      return;
    }

    const session = await mic.start();
    if (!session) return;

    const scorer = getScorer();
    scorer.reset();
    setCellGrades(new Map());
    setScoringSummary(scorer.getSummary());
    setShowSummaryCard(false);
    setLastFeedback(null);
    setWaitSnapshot(getWaitChecker().reset());

    if (autoMuteGuitar) {
      savedPlayGuitarBeforeMicRef.current = playGuitar;
      setPlayGuitar(false);
    }
  }, [mic, autoMuteGuitar, playGuitar]);

  const handleSelectScoringMode = useCallback((mode: MicScoringMode) => {
    scoringModeRef.current = mode;
    setScoringMode(mode);
    setLastFeedback(null);
    if (mode === 'wait') {
      engineRef.current?.stop();
      setWaitSnapshot(getWaitChecker().reset());
      setShowSummaryCard(false);
    } else {
      const scorer = getScorer();
      scorer.reset();
      setCellGrades(new Map());
      setScoringSummary(scorer.getSummary());
    }
  }, []);

  const handleToggleAutoMute = useCallback(
    (enabled: boolean) => {
      setAutoMuteGuitar(enabled);
      if (mic.isActive) {
        if (enabled) {
          if (savedPlayGuitarBeforeMicRef.current === null) {
            savedPlayGuitarBeforeMicRef.current = playGuitar;
          }
          setPlayGuitar(false);
        } else {
          setPlayGuitar(savedPlayGuitarBeforeMicRef.current ?? true);
          savedPlayGuitarBeforeMicRef.current = null;
        }
      }
    },
    [mic.isActive, playGuitar],
  );

  const handleTogglePlay = useCallback(async () => {
    const eng = engineRef.current;
    if (!eng) return;
    if (isPlaying) {
      eng.stop();
    } else {
      if (mic.isActive && scoringModeRef.current === 'wait') {
        scoringModeRef.current = 'realtime';
        setScoringMode('realtime');
      }
      if (mic.isActive) {
        const scorer = getScorer();
        scorer.reset();
        activeLoopIterRef.current = 0;
        setCellGrades(new Map());
        setScoringSummary(scorer.getSummary());
        setShowSummaryCard(false);
        setLastFeedback(null);
      }
      await eng.play(true);
    }
  }, [isPlaying, mic.isActive]);

  const handleRestart = useCallback(async () => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.stop();
    if (mic.isActive && scoringModeRef.current === 'wait') {
      scoringModeRef.current = 'realtime';
      setScoringMode('realtime');
    }
    if (mic.isActive) {
      const scorer = getScorer();
      scorer.reset();
      activeLoopIterRef.current = 0;
      setCellGrades(new Map());
      setScoringSummary(scorer.getSummary());
      setShowSummaryCard(false);
      setLastFeedback(null);
    }
    await eng.play(true);
  }, [mic.isActive]);

  useEffect(() => {
    if (!enableKeyboardShortcuts) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (shouldIgnoreGlobalShortcut(e)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        void handleTogglePlay();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        void handleRestart();
      } else if (e.key === 'l' || e.key === 'L') {
        e.preventDefault();
        setLoopEnabled((v) => !v);
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        void handleToggleMicScoring();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enableKeyboardShortcuts, handleTogglePlay, handleRestart, handleToggleMicScoring]);

  const handleClickNote = (note: RiffNote) => {
    guitarVoice.pluckString(note.stringIndex, note.fret, undefined, {
      velocity: 0.9,
      palmMute: note.technique === 'pm',
    });
    const midi = getStringFretMidi(note.stringIndex, note.fret);
    const noteName = NOTE_NAMES_SHARP[midi % 12];
    const oct = Math.floor(midi / 12) - 1;
    setLastPreviewNote(
      `Dây ${STRING_DISPLAY_NUMBERS[note.stringIndex]} · Ngăn ${note.fret} (${noteName}${oct})${
        note.finger ? ` · Ngón ${note.finger}` : ' · Dây buông'
      }`,
    );
  };

  // Active note details for live Fret/Finger cue bar
  const activeStepNotes = useMemo(
    () => (activeStep >= 0 ? riff.notes.filter((n) => n.stepIndex === activeStep) : []),
    [riff.notes, activeStep],
  );

  // Split long riffs (e.g. 4 bars) into 2-bar rows so TAB stays super readable without excessive scrolling
  const barsPerRow = riff.totalBars >= 4 ? 2 : riff.totalBars;
  const rowCount = Math.ceil(riff.totalBars / barsPerRow);

  const passedWaitKeySet = useMemo(() => new Set(waitSnapshot.passedCellKeys), [waitSnapshot.passedCellKeys]);
  const waitTargetKey = waitSnapshot.currentNote
    ? `${waitSnapshot.currentNote.stringIndex}:${waitSnapshot.currentNote.stepIndex}`
    : null;

  return (
    <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
      {/* Header & Transport Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleTogglePlay()}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-5 text-sm font-bold text-[var(--accent-on-primary)] transition-colors hover:bg-[var(--accent-primary-hover)]"
          >
            {isPlaying ? (
              <>
                <Pause size={18} weight="fill" aria-hidden="true" />
                <span>Dừng Riff</span>
              </>
            ) : (
              <>
                <Play size={18} weight="fill" aria-hidden="true" />
                <span>{enableKeyboardShortcuts ? 'Phát Riff (Space)' : 'Nghe & Tập Riff'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => void handleRestart()}
            aria-label="Phát lại câu Riff từ đầu"
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
          >
            <ArrowClockwise size={18} aria-hidden="true" />
          </button>

          <button
            type="button"
            aria-pressed={loopEnabled}
            onClick={() => setLoopEnabled((v) => !v)}
            className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-bold transition-colors ${
              loopEnabled
                ? 'border-[var(--accent-secondary)] bg-[var(--accent-secondary)] text-white'
                : 'border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-primary)]'
            }`}
          >
            <Repeat size={15} aria-hidden="true" />
            <span>Lặp vòng</span>
          </button>

          <button
            type="button"
            aria-pressed={mic.isActive}
            onClick={() => void handleToggleMicScoring()}
            className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3.5 text-xs font-bold transition-colors ${
              mic.isActive
                ? 'border-[var(--status-intune)] bg-[var(--status-intune-soft)] text-[var(--status-intune)]'
                : 'border-[var(--accent-secondary)] bg-[var(--accent-secondary-soft)] text-[var(--accent-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]'
            }`}
          >
            {mic.isActive ? (
              <>
                <MicrophoneSlash size={16} weight="bold" aria-hidden="true" />
                <span>Tắt chấm Micro{enableKeyboardShortcuts ? ' (M)' : ''}</span>
              </>
            ) : (
              <>
                <Microphone size={16} weight="fill" aria-hidden="true" />
                <span>Chấm nốt Micro{enableKeyboardShortcuts ? ' (M)' : ''}</span>
              </>
            )}
          </button>
        </div>

        {/* Tempo 50% - 125% */}
        <div className="flex min-w-48 items-center gap-2.5">
          <label htmlFor={`riff-tempo-${riff.id}`} className="text-xs font-bold text-[var(--text-secondary)]">
            Tốc độ
          </label>
          <input
            id={`riff-tempo-${riff.id}`}
            type="range"
            min={50}
            max={125}
            step={5}
            value={tempoPercent}
            onChange={(e) => setTempoPercent(Number(e.target.value))}
            className="w-28 cursor-pointer sm:w-32"
          />
          <span className="font-mono-num text-xs font-extrabold text-[var(--text-primary)]">
            {tempoPercent}% ({effectiveBpm} BPM)
          </span>
        </div>
      </div>

      {/* Mic Permission / Device Error Alert */}
      {mic.errorVi && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--status-danger)] bg-[var(--status-danger-soft)] p-3 text-sm text-[var(--text-primary)]"
        >
          {mic.errorVi}
        </div>
      )}

      {/* Realtime Mic Scoring HUD Strip */}
      {mic.isActive && (
        <section
          aria-label="Bảng chấm nốt Micro thời gian thực"
          className="space-y-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-3.5 sm:p-4"
        >
          {/* Mode Switch + Input Meter + Calibration Trigger */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5">
              <button
                type="button"
                aria-pressed={scoringMode === 'realtime'}
                onClick={() => handleSelectScoringMode('realtime')}
                className={`min-h-9 cursor-pointer rounded-md px-3 text-xs font-bold transition-colors ${
                  scoringMode === 'realtime'
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Theo nhạc (Realtime)
              </button>
              <button
                type="button"
                aria-pressed={scoringMode === 'wait'}
                onClick={() => handleSelectScoringMode('wait')}
                className={`min-h-9 cursor-pointer rounded-md px-3 text-xs font-bold transition-colors ${
                  scoringMode === 'wait'
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Chờ bấm đúng nốt
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <LiveMicLevelBar channel={inputLevelChannel} />
              <button
                type="button"
                aria-expanded={showCalibration}
                onClick={() => setShowCalibration((v) => !v)}
                className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                  showCalibration
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                    : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                }`}
              >
                <SlidersHorizontal size={14} aria-hidden="true" />
                <span>Tùy chỉnh Micro</span>
              </button>
            </div>
          </div>

          {showCalibration && (
            <MicCalibrationPanel
              sensitivity={micSensitivity}
              latencyMs={micLatencyMs}
              autoMuteGuitar={autoMuteGuitar}
              muteLabel="Tự tắt tiếng đàn mẫu khi chấm (chỉ giữ trống/click tránh lọt loa)"
              onChangeSensitivity={(val) => void updateProfile({ micSensitivity: val })}
              onChangeLatencyMs={(val) => void updateProfile({ micLatencyMs: val })}
              onToggleAutoMuteGuitar={handleToggleAutoMute}
            />
          )}

          {/* Live Readout & Metrics: Realtime Play-Along vs Wait Mode */}
          {scoringMode === 'realtime' ? (
            <div className="space-y-2.5">
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
                  <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Đang nghe</div>
                  <div className="mt-0.5 flex items-baseline gap-1.5 text-base font-extrabold text-[var(--text-primary)]">
                    {livePitch ? (
                      <>
                        <span className="font-mono-num">{livePitch.noteLabel}</span>
                        <span className="font-mono-num text-xs font-semibold text-[var(--text-secondary)]">
                          {livePitch.cents > 0 ? `+${livePitch.cents}` : livePitch.cents}¢
                        </span>
                      </>
                    ) : (
                      <span className="text-xs font-semibold text-[var(--text-secondary)]">Đang lắng nghe…</span>
                    )}
                  </div>
                </div>

                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
                  <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Độ chính xác</div>
                  <div className="font-mono-num mt-0.5 text-lg font-extrabold text-[var(--status-intune)]">
                    {scoringSummary && scoringSummary.totalFinalized > 0 ? `${scoringSummary.accuracyPct}%` : '—'}
                  </div>
                </div>

                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
                  <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Chuỗi chuẩn</div>
                  <div className="font-mono-num mt-0.5 flex items-center gap-1 text-lg font-extrabold text-[var(--accent-primary)]">
                    <Flame size={17} weight="fill" aria-hidden="true" />
                    <span>{scoringSummary?.currentStreak ?? 0}</span>
                    {scoringSummary && scoringSummary.bestStreak > 0 && (
                      <span className="ml-1 text-[11px] font-semibold text-[var(--text-secondary)]">
                        (Max {scoringSummary.bestStreak})
                      </span>
                    )}
                  </div>
                </div>

                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
                  <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Chuẩn / Đạt / Lỡ</div>
                  <div className="font-mono-num mt-0.5 flex items-center gap-2 text-sm font-extrabold">
                    <span className="text-[var(--status-intune)]">{scoringSummary?.perfectCount ?? 0}</span>
                    <span className="text-[var(--text-secondary)]">/</span>
                    <span className="text-[var(--status-warn)]">{scoringSummary?.goodCount ?? 0}</span>
                    <span className="text-[var(--text-secondary)]">/</span>
                    <span className="text-[var(--status-danger)]">
                      {(scoringSummary?.wrongCount ?? 0) + (scoringSummary?.missCount ?? 0)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div aria-live="polite" className="min-h-6">
                  {lastFeedback ? (
                    <span
                      className={`inline-flex items-center rounded-md px-2.5 py-1 font-bold ${
                        lastFeedback.tone === 'perfect'
                          ? 'bg-[var(--status-intune-soft)] text-[var(--status-intune)]'
                          : lastFeedback.tone === 'good'
                            ? 'bg-[var(--status-warn-soft)] text-[var(--status-warn)]'
                            : 'bg-[var(--status-danger-soft)] text-[var(--status-danger)]'
                      }`}
                    >
                      {lastFeedback.text}
                    </span>
                  ) : (
                    <span className="text-[var(--text-secondary)]">
                      {isPlaying
                        ? 'Hãy đánh đàn khớp theo từng cột nốt đang sáng trên TAB!'
                        : 'Bấm "Phát Riff" để bắt đầu chấm nốt theo nhịp nhạc.'}
                    </span>
                  )}
                </div>

                {scoringSummary && scoringSummary.completedPasses.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {scoringSummary.completedPasses.slice(-4).map((p) => (
                      <span
                        key={p.passNumber}
                        className="font-mono-num rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-bold text-[var(--text-primary)]"
                      >
                        Vòng {p.passNumber}: {p.accuracyPct}%
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Wait Mode Cue Bar */
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs">
              <div className="space-y-0.5">
                {waitSnapshot.currentNote && (
                  <div className="text-sm font-extrabold text-[var(--text-primary)]">
                    Đang chờ nốt {waitSnapshot.currentIndex + 1}/{waitSnapshot.totalNotes}:{' '}
                    <span className="font-mono-num text-[var(--accent-primary)]">
                      Dây {STRING_DISPLAY_NUMBERS[waitSnapshot.currentNote.stringIndex]} · Ngăn{' '}
                      {waitSnapshot.currentNote.fret} ({waitSnapshot.targetNoteLabel})
                    </span>
                    {waitSnapshot.currentNote.finger ? ` · Ngón ${waitSnapshot.currentNote.finger}` : ' · Dây buông'}
                  </div>
                )}
                <div aria-live="polite" className="text-[var(--text-secondary)]">
                  {livePitch ? (
                    <>
                      Đang nghe:{' '}
                      <strong className="font-mono-num text-[var(--text-primary)]">
                        {livePitch.noteLabel} ({livePitch.cents > 0 ? `+${livePitch.cents}` : livePitch.cents}¢)
                      </strong>
                    </>
                  ) : (
                    'Gảy đúng nốt đang nổi bật màu cam trên TAB — hệ thống sẽ tự nhảy sang nốt tiếp theo.'
                  )}
                  {waitSnapshot.completedLoops > 0 && (
                    <span className="font-mono-num ml-2 font-bold text-[var(--status-intune)]">
                      · Đã xong {waitSnapshot.completedLoops} vòng
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {waitSnapshot.currentNote && (
                  <button
                    type="button"
                    onClick={() => handleClickNote(waitSnapshot.currentNote!)}
                    className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2.5 font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                  >
                    <SpeakerHigh size={14} aria-hidden="true" />
                    <span>Nghe nốt</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setWaitSnapshot(getWaitChecker().skipCurrentNote())}
                  className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <FastForward size={14} aria-hidden="true" />
                  <span>Bỏ qua</span>
                </button>
                <button
                  type="button"
                  onClick={() => setWaitSnapshot(getWaitChecker().reset())}
                  className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <ArrowClockwise size={14} aria-hidden="true" />
                  <span>Đặt lại</span>
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Audio & Display Toggles */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-[var(--border-subtle)] py-2.5 text-xs">
        <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[var(--text-primary)]">
          <input
            type="checkbox"
            checked={playGuitar}
            onChange={(e) => {
              const checked = e.target.checked;
              setPlayGuitar(checked);
              if (mic.isActive && checked) {
                setAutoMuteGuitar(false);
                savedPlayGuitarBeforeMicRef.current = null;
              }
            }}
            className="h-4 w-4"
          />
          <span>Tiếng đàn mẫu</span>
        </label>
        <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[var(--text-primary)]">
          <input type="checkbox" checked={playDrums} onChange={(e) => setPlayDrums(e.target.checked)} className="h-4 w-4" />
          <span>Trống giữ nhịp</span>
        </label>
        <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[var(--text-primary)]">
          <input type="checkbox" checked={playClick} onChange={(e) => setPlayClick(e.target.checked)} className="h-4 w-4" />
          <span>Click Metronome</span>
        </label>
        <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[var(--text-primary)]">
          <input type="checkbox" checked={showFingers} onChange={(e) => setShowFingers(e.target.checked)} className="h-4 w-4" />
          <span>Hiện số ngón tay</span>
        </label>

        {countInBeat !== null && (
          <span className="font-mono-num ml-auto rounded-md bg-[var(--accent-soft)] px-2.5 py-1 text-sm font-extrabold text-[var(--accent-primary)]">
            Đếm vào: {countInBeat}
          </span>
        )}
      </div>

      {/* Interactive 6-String TAB Notation with Live Per-Note Grading */}
      <div className="space-y-4">
        {Array.from({ length: rowCount }).map((_, rowIdx) => {
          const rowStartBar = rowIdx * barsPerRow;
          const rowEndBar = Math.min(riff.totalBars, rowStartBar + barsPerRow);
          const rowStartStep = rowStartBar * stepsPerBar;
          const rowStepCount = (rowEndBar - rowStartBar) * stepsPerBar;
          const rowSteps = Array.from({ length: rowStepCount }, (_, k) => rowStartStep + k);

          return (
            <div
              key={`tab-row-${rowIdx}`}
              className="overflow-x-auto rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-3"
            >
              <div className="min-w-[540px]">
                {/* Beat count strip */}
                <div
                  className="mb-1 grid items-center"
                  style={{ gridTemplateColumns: `36px repeat(${rowStepCount}, minmax(28px, 1fr))` }}
                >
                  <span className="font-mono-num text-[10px] font-bold text-[var(--text-secondary)]">TAB</span>
                  {rowSteps.map((globalStep) => {
                    const localStep = globalStep % stepsPerBar;
                    const isBeat = localStep % riff.subdivision === 0;
                    const beatNum = Math.floor(localStep / riff.subdivision) + 1;
                    const isCurrent = activeStep === globalStep;
                    return (
                      <div
                        key={`beat-${globalStep}`}
                        className={`font-mono-num text-center text-[11px] ${
                          isCurrent
                            ? 'font-extrabold text-[var(--accent-primary)]'
                            : isBeat
                              ? 'font-bold text-[var(--text-primary)]'
                              : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {isBeat ? beatNum : '&'}
                      </div>
                    );
                  })}
                </div>

                {/* 6 Horizontal Guitar Strings */}
                <div className="space-y-0.5">
                  {TAB_STRING_ROWS.map((str, visualIdx) => {
                    const lineThickness = 1 + visualIdx * 0.28;
                    return (
                      <div
                        key={str.stringIndex}
                        className="relative grid h-9 items-center"
                        style={{ gridTemplateColumns: `36px repeat(${rowStepCount}, minmax(28px, 1fr))` }}
                      >
                        {/* String name label */}
                        <span className="font-mono-num text-xs font-extrabold text-[var(--text-secondary)]">
                          {str.label}
                          <span className="ml-0.5 text-[10px] opacity-70">{str.num}</span>
                        </span>

                        {/* Continuous horizontal string line */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute right-0 left-9 top-1/2 -translate-y-1/2 bg-[var(--border-strong)]"
                          style={{ height: `${lineThickness}px` }}
                        />

                        {rowSteps.map((globalStep) => {
                          const isBarBoundary = globalStep > rowStartStep && globalStep % stepsPerBar === 0;
                          const cellKey = `${str.stringIndex}:${globalStep}`;
                          const note = noteLookup.get(cellKey);
                          const isCurrentCol = activeStep === globalStep;

                          // Determine grading visual state
                          const isWaitTarget = mic.isActive && scoringMode === 'wait' && waitTargetKey === cellKey;
                          const isWaitPassed = mic.isActive && scoringMode === 'wait' && passedWaitKeySet.has(cellKey);
                          const scored = scoringMode === 'realtime' ? cellGrades.get(cellKey) : undefined;

                          let noteClass =
                            'border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]';
                          let gradeTag: 'ok' | 'bad' | null = null;
                          let gradeTitle: string | undefined;

                          if (isWaitTarget) {
                            noteClass =
                              'bg-[var(--accent-primary)] text-[var(--accent-on-primary)] ring-2 ring-[var(--accent-primary)] ring-offset-1 ring-offset-[var(--bg-canvas)]';
                          } else if (isWaitPassed || scored?.grade === 'perfect') {
                            noteClass =
                              'border border-[var(--status-intune)] bg-[var(--status-intune)] text-white';
                            gradeTag = 'ok';
                            gradeTitle = scored ? formatNoteFeedback(scored).text : 'Đúng nốt';
                          } else if (scored?.grade === 'good') {
                            noteClass =
                              'border-2 border-[var(--status-warn)] bg-[var(--status-warn-soft)] text-[var(--status-warn)]';
                            gradeTitle = formatNoteFeedback(scored).text;
                          } else if (scored?.grade === 'wrong' || scored?.grade === 'miss') {
                            noteClass =
                              'border-2 border-[var(--status-danger)] bg-[var(--status-danger-soft)] text-[var(--status-danger)]';
                            gradeTag = 'bad';
                            gradeTitle = formatNoteFeedback(scored).text;
                          } else if (isCurrentCol) {
                            noteClass = 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]';
                          }

                          return (
                            <div
                              key={`cell-${str.stringIndex}-${globalStep}`}
                              className={`relative flex h-9 items-center justify-center ${
                                isBarBoundary ? 'border-l-2 border-[var(--border-strong)]' : ''
                              } ${isCurrentCol ? 'bg-[var(--accent-soft)]/55' : ''}`}
                            >
                              {note && (
                                <button
                                  type="button"
                                  title={gradeTitle}
                                  onClick={() => handleClickNote(note)}
                                  aria-label={`Nghe dây ${str.num} ngăn ${note.fret}${
                                    note.finger ? `, ngón ${note.finger}` : ', dây buông'
                                  }${gradeTitle ? ` — ${gradeTitle}` : ''}`}
                                  className={`font-mono-num relative z-10 inline-flex h-7 min-w-7 cursor-pointer items-center justify-center gap-0.5 rounded-md px-1.5 text-xs font-extrabold transition-colors ${noteClass}`}
                                >
                                  <span>{note.fret}</span>
                                  {showFingers && note.finger !== undefined && note.finger > 0 && !gradeTag && (
                                    <span className="text-[9px] font-semibold opacity-75">({note.finger})</span>
                                  )}
                                  {gradeTag === 'ok' && <Check size={10} weight="bold" aria-hidden="true" />}
                                  {gradeTag === 'bad' && <X size={10} weight="bold" aria-hidden="true" />}
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>

                {/* Pick Direction Row (↓ / ↑) */}
                <div
                  className="mt-1 grid items-center"
                  style={{ gridTemplateColumns: `36px repeat(${rowStepCount}, minmax(28px, 1fr))` }}
                >
                  <span className="text-[10px] font-semibold text-[var(--text-secondary)]">Gảy</span>
                  {rowSteps.map((globalStep) => {
                    const dir = stepPickLookup.get(globalStep);
                    const isCurrent = activeStep === globalStep;
                    return (
                      <div
                        key={`pick-${globalStep}`}
                        className={`flex h-5 items-center justify-center ${
                          isCurrent ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {dir === 'D' && <ArrowDown size={13} weight="bold" aria-hidden="true" />}
                        {dir === 'U' && <ArrowUp size={13} weight="bold" aria-hidden="true" />}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* End-of-Run Mic Scoring Summary Card */}
      {showSummaryCard && scoringSummary && scoringSummary.totalFinalized > 0 && (
        <section
          aria-label="Bảng tổng kết chấm nốt câu Riff"
          className="space-y-3 rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--bg-subtle)] p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-[var(--text-primary)]">
              <Trophy size={18} weight="fill" className="text-[var(--accent-primary)]" aria-hidden="true" />
              <span>Tổng kết chấm nốt ({tempoPercent}% tốc độ · {effectiveBpm} BPM)</span>
            </h3>
            <button
              type="button"
              onClick={() => setShowSummaryCard(false)}
              className="min-h-8 cursor-pointer rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--text-secondary)]"
            >
              Đóng
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-lg bg-[var(--bg-surface)] p-2.5">
              <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Độ chính xác</div>
              <div className="font-mono-num text-xl font-extrabold text-[var(--status-intune)]">
                {scoringSummary.accuracyPct}%
              </div>
            </div>
            <div className="rounded-lg bg-[var(--bg-surface)] p-2.5">
              <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Điểm số</div>
              <div className="font-mono-num text-xl font-extrabold text-[var(--text-primary)]">
                {scoringSummary.score}
              </div>
            </div>
            <div className="rounded-lg bg-[var(--bg-surface)] p-2.5">
              <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Chuỗi chuẩn nhất</div>
              <div className="font-mono-num text-xl font-extrabold text-[var(--accent-primary)]">
                {scoringSummary.bestStreak}
              </div>
            </div>
            <div className="rounded-lg bg-[var(--bg-surface)] p-2.5">
              <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Chi tiết nốt</div>
              <div className="font-mono-num text-xs font-bold text-[var(--text-primary)]">
                <span className="text-[var(--status-intune)]">{scoringSummary.perfectCount} chuẩn</span> ·{' '}
                <span className="text-[var(--status-warn)]">{scoringSummary.goodCount} đạt</span> ·{' '}
                <span className="text-[var(--status-danger)]">
                  {scoringSummary.wrongCount + scoringSummary.missCount} lỡ
                </span>
              </div>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            {getTimingAdviceVi(scoringSummary.avgTimingDeltaMs)}
          </p>

          {scoringSummary.weakNotes.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[var(--text-primary)]">
                Nốt hay bị lỡ nhất (bấm để nghe cao độ chuẩn):
              </div>
              <div className="flex flex-wrap gap-2">
                {scoringSummary.weakNotes.map((w) => {
                  const targetNote = noteLookup.get(`${w.stringIndex}:${w.stepIndex}`);
                  return (
                    <button
                      key={`${w.stringIndex}:${w.stepIndex}`}
                      type="button"
                      onClick={() => {
                        if (targetNote) handleClickNote(targetNote);
                        else guitarVoice.pluckString(w.stringIndex, w.fret, undefined, { velocity: 0.9 });
                      }}
                      className="font-mono-num inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--status-danger)]/50 bg-[var(--bg-surface)] px-2.5 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                    >
                      <SpeakerHigh size={13} aria-hidden="true" />
                      <span>
                        Dây {STRING_DISPLAY_NUMBERS[w.stringIndex]} · Ngăn {w.fret} ({midiToNoteLabel(getStringFretMidi(w.stringIndex, w.fret))})
                      </span>
                      <span className="text-[var(--status-danger)]">
                        (lỡ {w.misses}/{w.attempts})
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => void handleRestart()}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 text-xs font-bold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)]"
            >
              <ArrowClockwise size={15} aria-hidden="true" />
              <span>Chơi lại lượt mới</span>
            </button>
          </div>
        </section>
      )}

      {/* Auto Playback Timer & Completion Checkmark Counter */}
      <SongPracticeTrackerBar
        itemId={riff.id}
        itemKind="riff"
        itemTitle={riff.titleVi}
        isPlaying={isPlaying}
        sessionElapsedSeconds={playbackTimer.sessionElapsedSeconds}
        todayTotalSeconds={playbackTimer.todayTotalSeconds}
        compact={compact}
      />

      {/* Live Note Indicator + Tip */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text-secondary)]">
        <div>
          {activeStepNotes.length > 0 ? (
            <span>
              Đang đánh:{' '}
              <strong className="font-mono-num text-[var(--accent-primary)]">
                {activeStepNotes
                  .map(
                    (n) =>
                      `Dây ${STRING_DISPLAY_NUMBERS[n.stringIndex]} ngăn ${n.fret}${
                        n.finger ? ` (ngón ${n.finger})` : ' (buông)'
                      }`,
                  )
                  .join(' + ')}
              </strong>
            </span>
          ) : lastPreviewNote ? (
            <span>
              Nghe thử: <strong className="font-mono-num text-[var(--text-primary)]">{lastPreviewNote}</strong>
            </span>
          ) : (
            <span>
              Chạm vào bất kỳ con số nào trên 6 dòng TAB để nghe cao độ nốt đó. Tổng {totalSteps} bước ({riff.totalBars} ô nhịp)
              {leftHanded ? ' · Đã bật thuận tay trái' : ''}.
            </span>
          )}
        </div>
      </div>

      {!compact && (
        <div className="grid gap-3 border-t border-[var(--border-subtle)] pt-3 sm:grid-cols-2">
          <div className="rounded-xl bg-[var(--bg-subtle)] p-3.5 text-xs leading-relaxed text-[var(--text-primary)]">
            <strong className="block text-[var(--accent-primary)]">Mẹo bấm &amp; gảy phím</strong>
            <span className="mt-1 block text-[var(--text-secondary)]">{riff.pickingTipVi}</span>
          </div>
          <div className="rounded-xl bg-[var(--bg-subtle)] p-3.5 text-xs leading-relaxed text-[var(--text-primary)]">
            <strong className="block text-[var(--accent-secondary)]">Vì sao câu Riff này quan trọng?</strong>
            <span className="mt-1 block text-[var(--text-secondary)]">{riff.whyImportantVi}</span>
          </div>
        </div>
      )}
    </div>
  );
}
