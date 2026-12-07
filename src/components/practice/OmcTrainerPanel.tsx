import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowsLeftRight,
  CheckCircle,
  Microphone,
  MicrophoneSlash,
  Play,
  Plus,
  Stop,
} from '@phosphor-icons/react';
import {
  buildChordTemplate,
  matchChordFromDbSpectrum,
  StableChordDetector,
} from '../../audio/dsp/chromagramChord';
import { playMetronomeClick, playRoutineChime } from '../../audio/rhythmVoice';
import { ensureAudioReady, getAudioContext } from '../../audio/audioContext';
import { CHORDS, getChordById } from '../../data/chords';
import {
  analyzeChordDiagnostics,
  buildOmcDrillRecommendations,
  formatTimerMMSS,
  getOmcMilestone,
} from '../../domain/analytics';
import { shouldIgnoreGlobalShortcut } from '../../domain/keyboardShortcuts';
import { canonicalOmcPairKey, findAnchorFingers } from '../../domain/musicTheory';
import { useMicStream } from '../../hooks/useMicStream';
import { useWakeLock } from '../../hooks/useWakeLock';
import { useAppStore } from '../../state/useAppStore';
import { ChordDiagram } from '../guitar/ChordDiagram';
import { OmcLineChart } from '../ui/SparklineChart';

interface OmcTrainerPanelProps {
  initialChordA?: string;
  initialChordB?: string;
  /** True when embedded inside Routine Runner to prevent double-logging PracticeLog minutes */
  skipPracticeLog?: boolean;
}

const RECOMMENDED_PAIRS: [string, string][] = [
  ['A', 'D'],
  ['A', 'E'],
  ['D', 'E'],
  ['G', 'C'],
  ['G', 'D'],
  ['Am', 'C'],
  ['Em', 'D'],
  ['C', 'F'],
  ['G', 'Bm'],
];

export function OmcTrainerPanel({
  initialChordA = 'A',
  initialChordB = 'D',
  skipPracticeLog = false,
}: OmcTrainerPanelProps) {
  const micBetaEnabled = useAppStore((s) => s.profile.micBetaEnabled);
  const leftHanded = useAppStore((s) => s.profile.leftHanded);
  const hydrated = useAppStore((s) => s.hydrated);
  const omcRecords = useAppStore((s) => s.omcRecords);
  const songScoreRecords = useAppStore((s) => s.songScoreRecords);
  const recordOmcResult = useAppStore((s) => s.recordOmcResult);

  const [chordAId, setChordAId] = useState(initialChordA);
  const [chordBId, setChordBId] = useState(() =>
    initialChordB === initialChordA
      ? CHORDS.find((c) => c.id !== initialChordA)?.id ?? 'D'
      : initialChordB,
  );
  const [durationSec, setDurationSec] = useState<30 | 60>(60);
  const [useMicAuto, setUseMicAuto] = useState(micBetaEnabled);
  const [phase, setPhase] = useState<'idle' | 'get-ready' | 'running' | 'review'>('idle');
  const [readyCount, setReadyCount] = useState(3);
  const [remainingSec, setRemainingSec] = useState<number>(60);
  const [count, setCount] = useState(0);
  const [countDraft, setCountDraft] = useState('0');
  const [expectedTarget, setExpectedTarget] = useState<'A' | 'B'>('A');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [roundUsedMic, setRoundUsedMic] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const userToggledMicRef = useRef(false);
  const isSavingRef = useRef(false);

  useEffect(() => {
    if (!userToggledMicRef.current && hydrated && phaseRef.current === 'idle') {
      setUseMicAuto(micBetaEnabled);
    }
  }, [hydrated, micBetaEnabled]);

  const mic = useMicStream(8192);
  const stopMic = mic.stop;
  const stableRef = useRef<StableChordDetector | null>(null);
  if (!stableRef.current) {
    stableRef.current = new StableChordDetector(3);
  }
  const lastTriggerAtRef = useRef(0);
  const expectedTargetRef = useRef<'A' | 'B'>(expectedTarget);
  expectedTargetRef.current = expectedTarget;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  useWakeLock(phase === 'running' || phase === 'get-ready');

  const chordA = getChordById(chordAId) ?? CHORDS[0];
  const chordB = getChordById(chordBId) ?? CHORDS[1];
  const anchorHints = useMemo(() => findAnchorFingers(chordA, chordB), [chordA, chordB]);
  const anchorStrings = anchorHints.map((h) => h.stringIndex);

  const pairKey = canonicalOmcPairKey(chordA.id, chordB.id);
  const pairRecords = useMemo(
    () => omcRecords.filter((r) => r.pairKey === pairKey && r.durationSeconds === durationSec),
    [omcRecords, pairKey, durationSec],
  );
  const personalBest = pairRecords.reduce((max, r) => (r.count > max ? r.count : max), 0);

  const micWeakRecommendations = useMemo(() => {
    if (songScoreRecords.length === 0) return [];
    const diag = analyzeChordDiagnostics(songScoreRecords);
    return buildOmcDrillRecommendations(diag.weakTransitions, omcRecords, 4);
  }, [songScoreRecords, omcRecords]);

  // Sync props ONLY when parent routine switches initial chord pair (never on review -> idle transition!)
  useEffect(() => {
    if (phaseRef.current === 'idle') {
      setChordAId(initialChordA);
      setChordBId(
        initialChordB === initialChordA
          ? CHORDS.find((c) => c.id !== initialChordA)?.id ?? 'D'
          : initialChordB,
      );
    }
  }, [initialChordA, initialChordB]);

  useEffect(() => {
    if (phase === 'review') {
      setCountDraft(String(Math.max(0, Math.min(250, Math.round(count)))));
    }
  }, [phase, count]);

  // Pure wall-clock countdown effects (all audio/state side effects run outside setState updaters)
  useEffect(() => {
    if (phase !== 'get-ready') return;
    let remaining = 3;
    const id = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearInterval(id);
        setReadyCount(0);
        try {
          playMetronomeClick(getAudioContext().currentTime, true, 0.7);
        } catch {
          // ignore
        }
        setPhase('running');
        return;
      }
      setReadyCount(remaining);
      try {
        playMetronomeClick(getAudioContext().currentTime, false, 0.5);
      } catch {
        // ignore
      }
    }, 1000);
    return () => clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'running') return;
    const endAtMs = Date.now() + durationSec * 1000;
    const id = setInterval(() => {
      const left = Math.max(0, Math.ceil((endAtMs - Date.now()) / 1000));
      setRemainingSec(left);
      if (left <= 0) {
        clearInterval(id);
        try {
          playRoutineChime();
        } catch {
          // ignore
        }
        stopMic();
        setPhase('review');
      }
    }, 250);
    return () => clearInterval(id);
  }, [phase, durationSec, stopMic]);

  // Spacebar increment during manual running
  useEffect(() => {
    if (phase !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (shouldIgnoreGlobalShortcut(e)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setCount((c) => c + 1);
        setExpectedTarget((t) => (t === 'A' ? 'B' : 'A'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase]);

  // Beta Mic Chromagram auto-counter alternating Chord A <-> Chord B
  const templates = useMemo(() => {
    return [buildChordTemplate(chordA), buildChordTemplate(chordB)];
  }, [chordA, chordB]);

  useEffect(() => {
    if (phase !== 'running' || !useMicAuto || !mic.isActive) return;
    stableRef.current?.reset();
    let rafId = 0;
    let lastDspAt = 0;

    const tick = (now: number) => {
      if (now - lastDspAt >= 45) {
        lastDspAt = now;
        const session = mic.sessionRef.current;
        if (!session) return;
        session.analyser.getFloatFrequencyData(session.frequencyBuffer);
        const raw = matchChordFromDbSpectrum(
          session.frequencyBuffer,
          session.sampleRate,
          session.analyser.fftSize,
          templates,
          {
            minConfidence: 0.72,
            minMargin: 0.04,
          },
        );
        const confirmed = stableRef.current?.update(raw) ?? null;
        const targetChordId = expectedTargetRef.current === 'A' ? chordA.id : chordB.id;
        if (confirmed && confirmed.chordId === targetChordId && now - lastTriggerAtRef.current > 350) {
          lastTriggerAtRef.current = now;
          setCount((c) => c + 1);
          setExpectedTarget((prev) => (prev === 'A' ? 'B' : 'A'));
          stableRef.current?.reset();
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [phase, useMicAuto, mic.isActive, mic.sessionRef, templates, chordA.id, chordB.id]);

  const handleSelectChordA = (nextA: string) => {
    if (nextA === chordBId) {
      const replacementB =
        chordAId !== nextA ? chordAId : CHORDS.find((c) => c.id !== nextA)?.id ?? chordBId;
      setChordBId(replacementB);
    }
    setChordAId(nextA);
  };

  const handleSelectChordB = (nextB: string) => {
    if (nextB === chordAId) {
      const replacementA =
        chordBId !== nextB ? chordBId : CHORDS.find((c) => c.id !== nextB)?.id ?? chordAId;
      setChordAId(replacementA);
    }
    setChordBId(nextB);
  };

  const handleStart = async () => {
    if (phaseRef.current !== 'idle') return;
    setSavedNotice(null);
    await ensureAudioReady();
    let micActiveForRound = false;
    if (useMicAuto) {
      const session = await mic.start();
      if (!session) {
        return;
      }
      micActiveForRound = true;
    }
    setRoundUsedMic(micActiveForRound);
    setCount(0);
    setCountDraft('0');
    setExpectedTarget('A');
    setReadyCount(3);
    setRemainingSec(durationSec);
    setPhase('get-ready');
  };

  const handleStopEarly = () => {
    mic.stop();
    setPhase('review');
  };

  const handleSaveResult = async () => {
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    setIsSaving(true);
    const safeCount = Math.max(0, Math.min(250, Number.isFinite(count) ? Math.round(count) : 0));
    try {
      await recordOmcResult({
        chordA: chordA.id,
        chordB: chordB.id,
        count: safeCount,
        durationSeconds: durationSec,
        mode: roundUsedMic ? 'mic' : 'manual',
        skipPracticeLog,
      });
      const savedMilestone = getOmcMilestone(safeCount, durationSec);
      setSavedNotice(`Đã lưu kết quả ${safeCount} lần (${durationSec}s) — ${savedMilestone.labelVi}.`);
      setPhase('idle');
    } finally {
      isSavingRef.current = false;
      setIsSaving(false);
    }
  };

  const milestone = getOmcMilestone(count, durationSec);

  return (
    <div className="space-y-5">
      {/* Quick Pair Chips + Selectors */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1">
            <label htmlFor="omc-chord-a" className="text-xs font-semibold text-[var(--text-secondary)]">
              Hợp âm 1
            </label>
            <select
              id="omc-chord-a"
              value={chordAId}
              disabled={phase === 'running' || phase === 'get-ready'}
              onChange={(e) => handleSelectChordA(e.target.value)}
              className="min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm font-bold text-[var(--text-primary)]"
            >
              {CHORDS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.symbol} — {c.nameVi}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            disabled={phase === 'running' || phase === 'get-ready'}
            onClick={() => {
              setChordAId(chordBId);
              setChordBId(chordAId);
            }}
            aria-label="Đảo vị trí hai hợp âm"
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] disabled:opacity-50"
          >
            <ArrowsLeftRight size={18} aria-hidden="true" />
          </button>

          <div className="flex flex-col gap-1">
            <label htmlFor="omc-chord-b" className="text-xs font-semibold text-[var(--text-secondary)]">
              Hợp âm 2
            </label>
            <select
              id="omc-chord-b"
              value={chordBId}
              disabled={phase === 'running' || phase === 'get-ready'}
              onChange={(e) => handleSelectChordB(e.target.value)}
              className="min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm font-bold text-[var(--text-primary)]"
            >
              {CHORDS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.symbol} — {c.nameVi}
                </option>
              ))}
            </select>
          </div>

          {/* 60s Official vs 30s Quick segmented control */}
          <div className="ml-auto flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5">
              {([60, 30] as const).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  disabled={phase === 'running' || phase === 'get-ready'}
                  aria-pressed={durationSec === sec}
                  onClick={() => {
                    setDurationSec(sec);
                    setRemainingSec(sec);
                  }}
                  className={`min-h-10 cursor-pointer rounded-md px-3 text-xs font-bold transition-colors ${
                    durationSec === sec
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {sec === 60 ? '60s Chính thức' : '30s Tập nhanh'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Recommended pairs quick strip */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {RECOMMENDED_PAIRS.map(([a, b]) => {
            const active = (chordAId === a && chordBId === b) || (chordAId === b && chordBId === a);
            return (
              <button
                key={`${a}-${b}`}
                type="button"
                disabled={phase === 'running' || phase === 'get-ready'}
                onClick={() => {
                  setChordAId(a);
                  setChordBId(b);
                }}
                className={`min-h-9 cursor-pointer rounded-md border px-2.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {a} ↔ {b}
              </button>
            );
          })}
        </div>

        {/* Personalized Weak Transition Suggestions from Mic Song Scores */}
        {micWeakRecommendations.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)] pt-3">
            <span className="mr-1 text-xs font-bold text-[var(--status-warn)]">
              Gợi ý từ điểm chấm Micro:
            </span>
            {micWeakRecommendations.map((rec) => {
              const active =
                (chordAId === rec.chordA && chordBId === rec.chordB) ||
                (chordAId === rec.chordB && chordBId === rec.chordA);
              return (
                <button
                  key={rec.pairKey}
                  type="button"
                  disabled={phase === 'running' || phase === 'get-ready'}
                  onClick={() => {
                    setChordAId(rec.chordA);
                    setChordBId(rec.chordB);
                  }}
                  title={`Chuyển ${rec.fromChordId} → ${rec.toChordId} đạt ${rec.accuracyPct}% (${rec.hits}/${rec.attempts})`}
                  className={`font-mono-num min-h-11 cursor-pointer rounded-md border px-3 text-xs font-bold transition-colors ${
                    active
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--status-warn)]/50 bg-[var(--status-warn-soft)] text-[var(--status-warn)] hover:border-[var(--accent-primary)]'
                  }`}
                >
                  {rec.fromChordId} → {rec.toChordId} ({rec.accuracyPct}%)
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Side-by-Side Chord Stage + Live Timer */}
      <div className="grid gap-5 lg:grid-cols-[1fr_auto_1fr] lg:items-center">
        <div
          className={`flex flex-col items-center rounded-xl border p-4 transition-colors ${
            phase === 'running' && expectedTarget === 'A'
              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/50'
              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
          }`}
        >
          <ChordDiagram
            chord={chordA}
            size="md"
            leftHanded={leftHanded}
            anchorStringIndices={anchorStrings}
            showStrumButton
          />
        </div>

        {/* Center Countdown & Counter Column */}
        <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-5 text-center">
          {phase === 'get-ready' ? (
            <>
              <span className="text-sm font-semibold text-[var(--text-secondary)]">Chuẩn bị đặt tay vào {chordA.symbol}</span>
              <div className="font-mono-num my-3 text-6xl font-extrabold text-[var(--accent-primary)]">
                {readyCount}
              </div>
            </>
          ) : (
            <>
              <div className="font-mono-num text-5xl font-extrabold text-[var(--text-primary)]">
                {formatTimerMMSS(phase === 'idle' ? durationSec : remainingSec)}
              </div>
              <div className="mt-1 text-xs font-medium text-[var(--text-secondary)]">
                Kỷ lục ({durationSec}s): <strong className="font-mono-num text-[var(--text-primary)]">{personalBest}</strong> lần
              </div>
            </>
          )}

          {phase === 'idle' && (
            <div className="mt-4 flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={handleStart}
                className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-6 text-base font-bold text-[var(--accent-on-primary)] transition-colors hover:bg-[var(--accent-primary-hover)]"
              >
                <Play size={20} weight="fill" aria-hidden="true" />
                <span>Bắt đầu bấm giờ</span>
              </button>

              <button
                type="button"
                aria-pressed={useMicAuto}
                onClick={() => {
                  userToggledMicRef.current = true;
                  setUseMicAuto((v) => !v);
                }}
                className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                  useMicAuto
                    ? 'border-[var(--accent-secondary)] bg-[var(--accent-secondary-soft)] text-[var(--accent-secondary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                {useMicAuto ? <Microphone size={16} aria-hidden="true" /> : <MicrophoneSlash size={16} aria-hidden="true" />}
                <span>{useMicAuto ? 'Micro tự đếm (Beta): BẬT' : 'Chế độ Thủ công (Mặc định)'}</span>
              </button>
            </div>
          )}

          {phase === 'running' && (
            <div className="mt-4 flex flex-col items-center gap-3">
              <div className="font-mono-num text-4xl font-extrabold text-[var(--accent-primary)]">{count}</div>
              <p className="text-xs text-[var(--text-secondary)]">
                {useMicAuto && mic.isActive
                  ? `Micro đang chờ: ${expectedTarget === 'A' ? chordA.symbol : chordB.symbol}`
                  : 'Tự đếm nhẩm trong đầu hoặc bấm Space / +1'}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCount((c) => c + 1);
                    setExpectedTarget((t) => (t === 'A' ? 'B' : 'A'));
                  }}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-4 text-sm font-bold text-[var(--text-primary)]"
                >
                  <Plus size={16} weight="bold" aria-hidden="true" />
                  <span>+1 lần</span>
                </button>
                <button
                  type="button"
                  onClick={handleStopEarly}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 text-sm font-semibold text-[var(--text-primary)]"
                >
                  <Stop size={16} weight="fill" aria-hidden="true" />
                  <span>Dừng</span>
                </button>
              </div>
            </div>
          )}

          {phase === 'review' && (
            <div className="mt-4 w-full max-w-xs space-y-3">
              <div className="text-sm font-semibold text-[var(--status-intune)]">
                Hết giờ! ({milestone.labelVi})
              </div>
              <div className="flex flex-col gap-1 text-left">
                <label htmlFor="omc-final-count" className="text-xs font-semibold text-[var(--text-secondary)]">
                  Số lần chuyển sạch bạn đạt được ({durationSec}s):
                </label>
                <input
                  id="omc-final-count"
                  type="number"
                  min={0}
                  max={250}
                  value={countDraft}
                  onChange={(e) => {
                    const raw = e.target.value;
                    setCountDraft(raw);
                    if (raw === '') {
                      setCount(0);
                      return;
                    }
                    const parsed = Number.parseInt(raw, 10);
                    if (Number.isFinite(parsed)) {
                      setCount(Math.max(0, Math.min(250, parsed)));
                    }
                  }}
                  onBlur={() => setCountDraft(String(Math.max(0, Math.min(250, Math.round(count)))))}
                  className="font-mono-num min-h-12 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 text-center text-2xl font-bold text-[var(--text-primary)]"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => void handleSaveResult()}
                  className="flex-1 min-h-11 cursor-pointer rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-bold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50"
                >
                  Lưu kỷ lục
                </button>
                <button
                  type="button"
                  onClick={() => setPhase('idle')}
                  className="min-h-11 cursor-pointer rounded-lg border border-[var(--border-strong)] px-3 text-sm font-semibold text-[var(--text-secondary)]"
                >
                  Hủy
                </button>
              </div>
            </div>
          )}
        </div>

        <div
          className={`flex flex-col items-center rounded-xl border p-4 transition-colors ${
            phase === 'running' && expectedTarget === 'B'
              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/50'
              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
          }`}
        >
          <ChordDiagram
            chord={chordB}
            size="md"
            leftHanded={leftHanded}
            anchorStringIndices={anchorStrings}
            showStrumButton
          />
        </div>
      </div>

      {mic.errorVi && (
        <div
          role="alert"
          className="rounded-lg border border-[var(--status-danger)] bg-[var(--status-danger-soft)] p-3 text-sm text-[var(--text-primary)]"
        >
          {mic.errorVi}
        </div>
      )}

      {savedNotice && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-[var(--status-intune)] bg-[var(--status-intune-soft)] px-4 py-3 text-sm font-semibold text-[var(--status-intune)]"
        >
          <CheckCircle size={18} weight="fill" aria-hidden="true" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* Anchor Finger Tip if found */}
      {anchorHints.length > 0 && (
        <div className="rounded-xl border border-[var(--accent-secondary)]/40 bg-[var(--accent-secondary-soft)] px-4 py-3 text-sm text-[var(--text-primary)]">
          <strong className="text-[var(--accent-secondary)]">Mẹo Anchor Finger:</strong>{' '}
          {anchorHints[0].descriptionVi}
        </div>
      )}

      {/* Progress Line Chart for this chord pair & duration */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            Biểu đồ tiến bộ {chordA.symbol} ↔ {chordB.symbol} ({durationSec}s)
          </h3>
          <span className="text-xs text-[var(--text-secondary)]">
            Đường đứt nét xanh = Mục tiêu {durationSec === 60 ? '60 lần/phút' : '30 lần/30s'}
          </span>
        </div>
        <OmcLineChart records={pairRecords} targetCount={durationSec === 60 ? 60 : 30} />
      </div>
    </div>
  );
}
