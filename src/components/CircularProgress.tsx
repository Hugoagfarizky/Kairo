import React from 'react';

interface RingProgressProps {
  percent: number;
  label?: string;
  size?: number;
  strokeWidth?: number;
  variant?: 'on-dark' | 'on-light';
}

export const RingProgress: React.FC<RingProgressProps> = ({
  percent,
  label,
  size = 42,
  strokeWidth = 3.5,
  variant = 'on-dark',
}) => {
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const trackStroke =
    variant === 'on-dark' ? 'rgba(255, 255, 255, 0.18)' : 'var(--border-strong)';
  const activeStroke = variant === 'on-dark' ? '#FFFFFF' : 'var(--accent-solid)';
  const textColor = variant === 'on-dark' ? '#F8F9FB' : 'var(--text-primary)';

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      aria-label={`Progres ${clamped}%`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackStroke}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={activeStroke}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 320ms ease' }}
        />
      </svg>
      {label !== undefined && (
        <span
          className="absolute text-[10px] font-semibold tracking-tight leading-none"
          style={{ color: textColor }}
        >
          {label}
        </span>
      )}
    </div>
  );
};

interface ConcentricProgressRingProps {
  outerPercent: number;  // Sub-task selesai
  middlePercent: number; // Repo selesai
  innerPercent: number;  // Rencana siap
  centerPercent: number;
  size?: number;
}

export const ConcentricProgressRing: React.FC<ConcentricProgressRingProps> = ({
  outerPercent,
  middlePercent,
  innerPercent,
  centerPercent,
  size = 132,
}) => {
  const cx = size / 2;
  const cy = size / 2;

  const outerR = Math.max(24, size / 2 - 5);
  const middleR = Math.max(18, outerR - 8.5);
  const innerR = Math.max(12, middleR - 8.5);

  const rings = [
    { r: outerR, pct: outerPercent, stroke: 'var(--accent-solid)', width: 5 },
    { r: middleR, pct: middlePercent, stroke: 'var(--accent-ramp-2)', width: 4.5 },
    { r: innerR, pct: innerPercent, stroke: 'var(--accent-ramp-3)', width: 4 },
  ];

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      aria-label={`Progres keseluruhan ${centerPercent}%`}
    >
      <svg width={size} height={size} className="-rotate-90">
        {rings.map((ring, idx) => {
          const c = 2 * Math.PI * ring.r;
          const clamped = Math.max(0, Math.min(100, ring.pct));
          const offset = c - (clamped / 100) * c;
          return (
            <g key={idx}>
              <circle
                cx={cx}
                cy={cy}
                r={ring.r}
                fill="none"
                stroke="var(--border-subtle)"
                strokeWidth={ring.width}
              />
              <circle
                cx={cx}
                cy={cy}
                r={ring.r}
                fill="none"
                stroke={ring.stroke}
                strokeWidth={ring.width}
                strokeDasharray={c}
                strokeDashoffset={offset}
                strokeLinecap="round"
                style={{ transition: 'stroke-dashoffset 400ms ease' }}
              />
            </g>
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-lg font-bold tracking-tight leading-none">
          {centerPercent}%
        </span>
        <span className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
          progres
        </span>
      </div>
    </div>
  );
};
