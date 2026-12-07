import type { DailyPracticePoint } from '../../domain/analytics';
import type { OmcRecord, SongMicScoreRecord } from '../../domain/types';

interface OmcLineChartProps {
  records: OmcRecord[]; // chronological or reverse-chronological; will be sorted oldest->newest
  targetCount: number;
}

export function OmcLineChart({ records, targetCount }: OmcLineChartProps) {
  const ordered = [...records].sort((a, b) => a.createdAt - b.createdAt).slice(-14);
  if (ordered.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-[var(--text-secondary)]">
        Chưa có dữ liệu biểu đồ cho cặp hợp âm và thời lượng này. Hãy hoàn thành 1 lượt bấm giờ để bắt đầu theo dõi.
      </p>
    );
  }

  const width = 420;
  const height = 148;
  const padL = 32;
  const padR = 16;
  const padT = 16;
  const padB = 24;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxVal = Math.max(targetCount, ...ordered.map((r) => r.count), 10);
  const toX = (idx: number) =>
    ordered.length === 1 ? padL + plotW / 2 : padL + (idx / (ordered.length - 1)) * plotW;
  const toY = (val: number) => padT + plotH - (val / maxVal) * plotH;

  const pointsStr = ordered.map((r, i) => `${toX(i)},${toY(r.count)}`).join(' ');
  const targetY = toY(targetCount);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-36 w-full"
      role="img"
      aria-label={`Biểu đồ tiến bộ ${ordered.length} lượt One-Minute Changes gần nhất`}
    >
      {/* Target goal dashed line */}
      <line
        x1={padL}
        y1={targetY}
        x2={width - padR}
        y2={targetY}
        stroke="var(--status-intune)"
        strokeDasharray="4 4"
        strokeWidth={1.25}
      />
      <text
        x={padL - 4}
        y={targetY + 3}
        textAnchor="end"
        fill="var(--status-intune)"
        fontSize={10}
        className="font-mono-num"
      >
        {targetCount}
      </text>

      {/* Baseline */}
      <line
        x1={padL}
        y1={padT + plotH}
        x2={width - padR}
        y2={padT + plotH}
        stroke="var(--border-subtle)"
        strokeWidth={1}
      />

      {/* Trend polyline */}
      {ordered.length > 1 && (
        <polyline
          fill="none"
          stroke="var(--accent-primary)"
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
          points={pointsStr}
        />
      )}

      {/* Data points */}
      {ordered.map((r, i) => {
        const cx = toX(i);
        const cy = toY(r.count);
        return (
          <g key={r.id}>
            <circle cx={cx} cy={cy} r={4} fill="var(--accent-primary)" />
            <text
              x={cx}
              y={cy - 8}
              textAnchor="middle"
              fill="var(--text-primary)"
              fontSize={10}
              fontWeight={700}
              className="font-mono-num"
            >
              {r.count}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

interface WeeklyBarChartProps {
  points: DailyPracticePoint[];
  goalMinutes: number;
}

export function WeeklyBarChart({ points, goalMinutes }: WeeklyBarChartProps) {
  const maxMin = Math.max(goalMinutes, ...points.map((p) => p.minutes), 10);

  return (
    <div className="w-full" role="img" aria-label="Biểu đồ số phút luyện tập 7 ngày gần nhất">
      <div className="flex h-36 items-end justify-between gap-2 pt-4">
        {points.map((pt) => {
          const pct = Math.min(100, Math.round((pt.minutes / maxMin) * 100));
          const hitGoal = pt.minutes >= goalMinutes;
          return (
            <div key={pt.dateISO} className="flex flex-1 flex-col items-center gap-1.5">
              <span className="font-mono-num text-[11px] font-semibold text-[var(--text-secondary)]">
                {pt.minutes > 0 ? `${Math.round(pt.minutes)}p` : '–'}
              </span>
              <div className="flex h-24 w-full max-w-10 items-end rounded-md bg-[var(--bg-subtle)] p-0.5">
                <div
                  className={`w-full rounded-sm transition-[height] duration-200 ${
                    hitGoal
                      ? 'bg-[var(--status-intune)]'
                      : pt.minutes > 0
                        ? 'bg-[var(--accent-primary)]'
                        : 'bg-transparent'
                  }`}
                  style={{ height: `${Math.max(pt.minutes > 0 ? 10 : 0, pct)}%` }}
                />
              </div>
              <span className="text-xs font-medium text-[var(--text-secondary)]">{pt.labelVi}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface SongAccuracyChartProps {
  records: SongMicScoreRecord[];
}

export function SongAccuracyChart({ records }: SongAccuracyChartProps) {
  const ordered = [...records].sort((a, b) => a.createdAt - b.createdAt).slice(-14);
  if (ordered.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-[var(--text-secondary)]">
        Chưa có lượt chấm Micro nào được lưu cho bài hát này.
      </p>
    );
  }

  const width = 460;
  const height = 166;
  const padL = 38;
  const padR = 18;
  const innerPadX = 20;
  const padT = 20;
  const padB = 28;
  const plotW = width - padL - padR - innerPadX * 2;
  const plotH = height - padT - padB;

  const toX = (idx: number) =>
    ordered.length === 1
      ? padL + innerPadX + plotW / 2
      : padL + innerPadX + (idx / (ordered.length - 1)) * plotW;
  const toY = (pct: number) => padT + plotH - (Math.max(0, Math.min(100, pct)) / 100) * plotH;

  const pointsStr = ordered.map((r, i) => `${toX(i)},${toY(r.accuracyPct)}`).join(' ');
  const target90Y = toY(90);
  const target75Y = toY(75);
  const showCompactTempo = ordered.length <= 10;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-40 w-full"
      role="img"
      aria-label={`Biểu đồ tiến bộ độ chính xác Micro qua ${ordered.length} lượt gần nhất`}
    >
      {/* 90% (3-star) dashed reference */}
      <line
        x1={padL}
        y1={target90Y}
        x2={width - padR}
        y2={target90Y}
        stroke="var(--status-intune)"
        strokeDasharray="4 4"
        strokeWidth={1.25}
      />
      <text
        x={padL - 5}
        y={target90Y + 3}
        textAnchor="end"
        fill="var(--status-intune)"
        fontSize={10}
        className="font-mono-num"
      >
        90%
      </text>

      {/* 75% (2-star) subtle reference */}
      <line
        x1={padL}
        y1={target75Y}
        x2={width - padR}
        y2={target75Y}
        stroke="var(--border-strong)"
        strokeDasharray="2 4"
        strokeWidth={1}
      />
      <text
        x={padL - 5}
        y={target75Y + 3}
        textAnchor="end"
        fill="var(--text-secondary)"
        fontSize={9}
        className="font-mono-num"
      >
        75%
      </text>

      {/* 0% baseline */}
      <line
        x1={padL}
        y1={padT + plotH}
        x2={width - padR}
        y2={padT + plotH}
        stroke="var(--border-subtle)"
        strokeWidth={1}
      />
      <text
        x={padL - 5}
        y={padT + plotH + 3}
        textAnchor="end"
        fill="var(--text-secondary)"
        fontSize={9}
        className="font-mono-num"
      >
        0%
      </text>

      {/* Trend polyline */}
      {ordered.length > 1 && (
        <polyline
          fill="none"
          stroke="var(--accent-primary)"
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
          points={pointsStr}
        />
      )}

      {/* Data points */}
      {ordered.map((r, i) => {
        const cx = toX(i);
        const cy = toY(r.accuracyPct);
        const subLabel = r.isLoopRun
          ? r.tempoPercent !== 100
            ? `${r.tempoPercent}%·L`
            : 'Lặp'
          : r.tempoPercent !== 100
            ? `${r.tempoPercent}%`
            : '';
        return (
          <g key={r.id}>
            <title>
              {`${r.dateISO} · ${r.accuracyPct}% (${r.tempoPercent}% tốc độ, ${r.effectiveBpm} BPM${
                r.isLoopRun ? ', lặp đoạn' : ''
              })`}
            </title>
            <circle
              cx={cx}
              cy={cy}
              r={4.5}
              fill={r.isLoopRun ? 'var(--bg-surface)' : 'var(--accent-primary)'}
              stroke={r.isLoopRun ? 'var(--accent-secondary)' : 'var(--bg-surface)'}
              strokeWidth={r.isLoopRun ? 2.25 : 1.5}
            />
            <text
              x={cx}
              y={Math.max(11, cy - 8)}
              textAnchor="middle"
              fill="var(--text-primary)"
              fontSize={10}
              fontWeight={700}
              className="font-mono-num"
            >
              {r.accuracyPct}%
            </text>
            {showCompactTempo && subLabel && (
              <text
                x={cx}
                y={padT + plotH + 14}
                textAnchor="middle"
                fill="var(--text-secondary)"
                fontSize={9}
                className="font-mono-num"
              >
                {subLabel}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
