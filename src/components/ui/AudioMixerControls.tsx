import type { AudioMixerSettings } from '../../domain/types';

export interface MixerChannelOption {
  key: keyof AudioMixerSettings;
  label: string;
}

const DEFAULT_MIXER_CHANNELS: readonly MixerChannelOption[] = [
  { key: 'guitar', label: 'Đàn guitar đệm' },
  { key: 'drums', label: 'Trống & Bass giữ nhịp' },
  { key: 'click', label: 'Tiếng Click Metronome' },
];

interface AudioMixerControlsProps {
  mixer: AudioMixerSettings;
  onChangeMixer: (patch: Partial<AudioMixerSettings>) => void;
  channels?: readonly MixerChannelOption[];
  compactLabelGap?: boolean;
}

export function AudioMixerControls({
  mixer,
  onChangeMixer,
  channels = DEFAULT_MIXER_CHANNELS,
  compactLabelGap = false,
}: AudioMixerControlsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {channels.map((ch) => (
        <label
          key={ch.key}
          className={`flex flex-col text-xs font-semibold text-[var(--text-secondary)] ${
            compactLabelGap ? 'gap-1' : 'gap-1.5'
          }`}
        >
          <div className="flex justify-between">
            <span>{ch.label}</span>
            <span className="font-mono-num text-[var(--text-primary)]">
              {Math.round(mixer[ch.key] * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(mixer[ch.key] * 100)}
            onChange={(e) => onChangeMixer({ [ch.key]: Number(e.target.value) / 100 })}
            className="cursor-pointer"
          />
        </label>
      ))}
    </div>
  );
}
