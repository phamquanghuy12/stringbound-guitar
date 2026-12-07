import { useState } from 'react';
import { Pause, Play } from '@phosphor-icons/react';
import { getStrummingPatternById } from '../../data/strummingPatterns';
import { useMetronomeEngine } from '../../hooks/useMetronomeEngine';
import { StrummingStepStrip } from './StrummingStepStrip';

interface StrummingStripProps {
  patternId: string;
  initialBpm?: number;
  demoChordId?: string | null;
}

export function StrummingStrip({
  patternId,
  initialBpm = 80,
  demoChordId = 'G',
}: StrummingStripProps) {
  const pattern = getStrummingPatternById(patternId);
  const [bpm, setBpm] = useState(initialBpm);
  const { isPlaying, activeStep, togglePlay } = useMetronomeEngine({
    bpm,
    patternId,
    chordId: demoChordId,
    accentBeatOne: true,
    playStrumAudio: true,
  });

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[var(--text-primary)]">{pattern.nameVi}</h3>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">{pattern.descriptionVi}</p>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
            <span>BPM</span>
            <input
              type="range"
              min={50}
              max={140}
              step={2}
              value={bpm}
              onChange={(e) => setBpm(Number(e.target.value))}
              aria-label="Điều chỉnh tốc độ BPM mẫu quạt"
              className="w-24 cursor-pointer"
            />
            <span className="font-mono-num w-9 text-right font-bold text-[var(--text-primary)]">{bpm}</span>
          </label>

          <button
            type="button"
            onClick={togglePlay}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--accent-on-primary)] transition-colors hover:bg-[var(--accent-primary-hover)]"
          >
            {isPlaying ? (
              <>
                <Pause size={18} weight="fill" aria-hidden="true" />
                <span>Dừng mẫu</span>
              </>
            ) : (
              <>
                <Play size={18} weight="fill" aria-hidden="true" />
                <span>Nghe mẫu</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Beat & arrow cells */}
      <StrummingStepStrip pattern={pattern} activeStep={activeStep} highlightAccents />
    </div>
  );
}
