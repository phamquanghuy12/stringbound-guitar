import { useEffect, useState } from 'react';
import { Headphones, SlidersHorizontal } from '@phosphor-icons/react';
import type { MicSensitivity } from '../../domain/types';

export interface MicLevelChannel {
  setLevel: (level: number) => void;
  subscribe: (listener: (level: number) => void) => () => void;
  getLevel: () => number;
}

export function createMicLevelChannel(initial = 0): MicLevelChannel {
  let current = initial;
  const listeners = new Set<(level: number) => void>();
  return {
    setLevel(level: number) {
      if (Math.abs(level - current) < 0.004) return;
      current = level;
      for (const cb of listeners) cb(level);
    },
    subscribe(listener: (level: number) => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getLevel() {
      return current;
    },
  };
}

interface MicLevelBarProps {
  /** Normalized 0..1 level from computeInputMeterLevel(rms) */
  level: number;
  label?: string;
}

export function MicLevelBar({ level, label = 'Tín hiệu Micro' }: MicLevelBarProps) {
  const pct = Math.round(Math.max(0, Math.min(1, level)) * 100);
  const fillColor =
    pct >= 88
      ? 'bg-[var(--status-danger)]'
      : pct >= 22
        ? 'bg-[var(--status-intune)]'
        : 'bg-[var(--accent-primary)]';

  return (
    <div className="flex items-center gap-2">
      <span className="text-[11px] font-semibold text-[var(--text-secondary)]">{label}</span>
      <div
        aria-hidden="true"
        className="h-2.5 w-24 overflow-hidden rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
      >
        <div
          className={`h-full rounded-full ${fillColor}`}
          style={{ width: `${pct}%`, transition: 'width 60ms linear' }}
        />
      </div>
      <span className="font-mono-num w-8 text-[11px] font-semibold text-[var(--text-secondary)]">
        {pct}%
      </span>
    </div>
  );
}

interface LiveMicLevelBarProps {
  channel: MicLevelChannel;
  label?: string;
}

/** Subscribes directly to high-frequency audio frames without re-rendering parent routes */
export function LiveMicLevelBar({ channel, label }: LiveMicLevelBarProps) {
  const [level, setLevel] = useState(() => channel.getLevel());

  useEffect(() => {
    setLevel(channel.getLevel());
    return channel.subscribe(setLevel);
  }, [channel]);

  return <MicLevelBar level={level} label={label} />;
}

interface MicCalibrationPanelProps {
  sensitivity: MicSensitivity;
  latencyMs: number;
  autoMuteGuitar: boolean;
  muteLabel: string;
  onChangeSensitivity: (val: MicSensitivity) => void;
  onChangeLatencyMs: (val: number) => void;
  onToggleAutoMuteGuitar: (val: boolean) => void;
}

export function MicCalibrationPanel({
  sensitivity,
  latencyMs,
  autoMuteGuitar,
  muteLabel,
  onChangeSensitivity,
  onChangeLatencyMs,
  onToggleAutoMuteGuitar,
}: MicCalibrationPanelProps) {
  return (
    <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-[var(--text-primary)]">
          <input
            type="checkbox"
            checked={autoMuteGuitar}
            onChange={(e) => onToggleAutoMuteGuitar(e.target.checked)}
            className="h-4 w-4"
          />
          <span>{muteLabel}</span>
        </label>
        <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
          <Headphones size={14} aria-hidden="true" />
          <span>Dùng tai nghe để vừa nghe đàn mẫu vừa chấm chuẩn nhất</span>
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-3">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-[var(--text-secondary)]">Độ nhạy Micro:</span>
          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5">
            {(
              [
                { id: 'low', label: 'Thấp' },
                { id: 'medium', label: 'Vừa' },
                { id: 'high', label: 'Cao' },
              ] as const
            ).map((opt) => {
              const active = sensitivity === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangeSensitivity(opt.id)}
                  className={`min-h-8 cursor-pointer rounded-md px-2.5 text-xs font-bold transition-colors ${
                    active
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <label className="flex items-center gap-2.5 font-semibold text-[var(--text-secondary)]">
          <SlidersHorizontal size={14} aria-hidden="true" />
          <span>Bù trễ Micro:</span>
          <input
            type="range"
            min={-100}
            max={250}
            step={10}
            value={latencyMs}
            onChange={(e) => onChangeLatencyMs(Number(e.target.value))}
            aria-label="Điều chỉnh bù trễ Micro tính bằng mili giây"
            className="w-28 cursor-pointer"
          />
          <span className="font-mono-num w-14 text-right font-bold text-[var(--text-primary)]">
            {latencyMs > 0 ? `+${latencyMs}` : latencyMs} ms
          </span>
        </label>
      </div>
    </div>
  );
}
