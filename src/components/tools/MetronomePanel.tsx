import { useEffect, useId, useRef, useState } from 'react';
import { HandTap, Minus, Pause, Play, Plus } from '@phosphor-icons/react';
import { CHORDS, getChordById } from '../../data/chords';
import { getStrummingPatternById, STRUMMING_PATTERNS } from '../../data/strummingPatterns';
import { useMetronomeEngine } from '../../hooks/useMetronomeEngine';
import { StrummingStepStrip } from '../guitar/StrummingStepStrip';

interface MetronomePanelProps {
  initialBpm?: number;
  initialPatternId?: string;
  initialChordId?: string | null;
  compact?: boolean;
}

export function MetronomePanel({
  initialBpm = 80,
  initialPatternId = 'old-faithful',
  initialChordId = 'G',
  compact = false,
}: MetronomePanelProps) {
  const resolvedInitialChordId = initialChordId ? getChordById(initialChordId)?.id ?? '' : undefined;
  const [bpm, setBpm] = useState(initialBpm);
  const [patternId, setPatternId] = useState(initialPatternId);
  const [chordId, setChordId] = useState<string>(resolvedInitialChordId ?? '');
  const [playStrumAudio, setPlayStrumAudio] = useState(true);
  const [accentBeatOne, setAccentBeatOne] = useState(true);

  useEffect(() => {
    if (initialPatternId) setPatternId(initialPatternId);
  }, [initialPatternId]);

  useEffect(() => {
    if (resolvedInitialChordId !== undefined) setChordId(resolvedInitialChordId);
  }, [resolvedInitialChordId]);

  const bpmRangeId = useId();
  const patternSelectId = useId();
  const chordSelectId = useId();

  const tapTimesRef = useRef<number[]>([]);
  const pattern = getStrummingPatternById(patternId);
  const { isPlaying, activeStep, togglePlay } = useMetronomeEngine({
    bpm,
    patternId,
    chordId: chordId || null,
    accentBeatOne,
    playStrumAudio,
  });

  const handleTapTempo = () => {
    const now = performance.now();
    const recent = tapTimesRef.current.filter((t) => now - t < 2500);
    recent.push(now);
    tapTimesRef.current = recent.slice(-5);
    if (recent.length >= 2) {
      let sum = 0;
      for (let i = 1; i < recent.length; i++) sum += recent[i] - recent[i - 1];
      const avgMs = sum / (recent.length - 1);
      const nextBpm = Math.max(40, Math.min(220, Math.round(60000 / avgMs)));
      setBpm(nextBpm);
    }
  };

  return (
    <div className="space-y-4">
      {/* Main BPM Control + Play/Tap */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setBpm((b) => Math.max(40, b - 2))}
              aria-label="Giảm 2 BPM"
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)]"
            >
              <Minus size={18} aria-hidden="true" />
            </button>
            <div className="min-w-24 text-center">
              <div className="font-mono-num text-4xl font-extrabold text-[var(--text-primary)]">{bpm}</div>
              <div className="text-xs font-medium text-[var(--text-secondary)]">BPM ({pattern.timeSignature})</div>
            </div>
            <button
              type="button"
              onClick={() => setBpm((b) => Math.min(220, b + 2))}
              aria-label="Tăng 2 BPM"
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)]"
            >
              <Plus size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleTapTempo}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)]"
            >
              <HandTap size={18} aria-hidden="true" />
              <span>Tap Tempo</span>
            </button>

            <button
              type="button"
              onClick={togglePlay}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-5 text-sm font-semibold text-[var(--accent-on-primary)] transition-colors hover:bg-[var(--accent-primary-hover)]"
            >
              {isPlaying ? (
                <>
                  <Pause size={18} weight="fill" aria-hidden="true" />
                  <span>Dừng nhịp</span>
                </>
              ) : (
                <>
                  <Play size={18} weight="fill" aria-hidden="true" />
                  <span>Bắt đầu</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="mt-4">
          <label htmlFor={bpmRangeId} className="sr-only">
            Thanh trượt điều chỉnh tốc độ BPM từ 40 đến 220
          </label>
          <input
            id={bpmRangeId}
            type="range"
            min={40}
            max={220}
            value={bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
            className="w-full cursor-pointer"
          />
          <div className="font-mono-num mt-1 flex justify-between text-xs text-[var(--text-secondary)]">
            <span>40 BPM</span>
            <span>100 BPM</span>
            <span>160 BPM</span>
            <span>220 BPM</span>
          </div>
        </div>
      </div>

      {/* Pattern & Demo Chord Options */}
      <div className={`grid gap-3 ${compact ? 'grid-cols-1' : 'sm:grid-cols-2'}`}>
        <div className="flex flex-col gap-1">
          <label htmlFor={patternSelectId} className="text-sm font-semibold text-[var(--text-primary)]">
            Mẫu nhịp &amp; điệu quạt
          </label>
          <select
            id={patternSelectId}
            value={patternId}
            onChange={(e) => setPatternId(e.target.value)}
            className="min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
          >
            {STRUMMING_PATTERNS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nameVi} ({p.timeSignature})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor={chordSelectId} className="text-sm font-semibold text-[var(--text-primary)]">
            Tiếng đệm kèm theo
          </label>
          <select
            id={chordSelectId}
            value={chordId}
            onChange={(e) => setChordId(e.target.value)}
            className="min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
          >
            <option value="">Chỉ tiếng quạt câm (Percussive Mute)</option>
            {CHORDS.map((c) => (
              <option key={c.id} value={c.id}>
                Hợp âm {c.symbol} — {c.nameVi}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 text-sm">
        <label className="inline-flex cursor-pointer items-center gap-2 text-[var(--text-primary)]">
          <input
            type="checkbox"
            checked={accentBeatOne}
            onChange={(e) => setAccentBeatOne(e.target.checked)}
            className="h-4 w-4"
          />
          <span>Nhấn mạnh phách 1</span>
        </label>
        <label className="inline-flex cursor-pointer items-center gap-2 text-[var(--text-primary)]">
          <input
            type="checkbox"
            checked={playStrumAudio}
            onChange={(e) => setPlayStrumAudio(e.target.checked)}
            className="h-4 w-4"
          />
          <span>Phát tiếng quạt đàn theo mẫu</span>
        </label>
      </div>

      {/* Live Beat Strip */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
        <StrummingStepStrip
          pattern={pattern}
          activeStep={activeStep}
          highlightAccents={false}
          compact
        />
        <p className="mt-2.5 text-xs text-[var(--text-secondary)]">{pattern.descriptionVi}</p>
      </div>
    </div>
  );
}
