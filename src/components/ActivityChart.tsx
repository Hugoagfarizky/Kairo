import React from 'react';
import type { DailyActivityPoint } from '../types/repo';

interface ActivityChartProps {
  data: DailyActivityPoint[];
}

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midX = (p0.x + p1.x) / 2;
    d += ` C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export const ActivityChart: React.FC<ActivityChartProps> = ({ data }) => {
  const width = 280;
  const height = 108;
  const padX = 14;
  const padTop = 22;
  const padBottom = 10;

  const maxVal = Math.max(
    3,
    ...data.map((d) => Math.max(d.tasksCompleted, d.reposTouched))
  );

  const stepX = data.length > 1 ? (width - padX * 2) / (data.length - 1) : 0;

  const taskPoints = data.map((d, i) => ({
    x: padX + i * stepX,
    y: height - padBottom - (d.tasksCompleted / maxVal) * (height - padTop - padBottom),
  }));

  const repoPoints = data.map((d, i) => ({
    x: padX + i * stepX,
    y: height - padBottom - (d.reposTouched / maxVal) * (height - padTop - padBottom),
  }));

  const taskPath = buildSmoothPath(taskPoints);
  const repoPath = buildSmoothPath(repoPoints);

  const totalWeekTasks = data.reduce((acc, d) => acc + d.tasksCompleted, 0);
  const peakIdx = data.reduce(
    (bestIdx, item, idx, arr) =>
      item.tasksCompleted >= arr[bestIdx].tasksCompleted ? idx : bestIdx,
    data.length - 1
  );
  const peakPt = taskPoints[peakIdx] ?? { x: width - 30, y: 30 };

  return (
    <div className="flex flex-col justify-between h-full">
      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-[112px] overflow-visible"
          role="img"
          aria-label="Grafik aktivitas checklist 7 hari terakhir"
        >
          {/* Baseline subtle guide */}
          <line
            x1={padX}
            y1={height - padBottom}
            x2={width - padX}
            y2={height - padBottom}
            stroke="var(--border-subtle)"
            strokeWidth="1"
          />

          {/* Secondary smooth line (Repos touched) */}
          <path
            d={repoPath}
            fill="none"
            stroke="var(--text-muted)"
            strokeWidth="1.75"
            strokeOpacity="0.6"
            strokeLinecap="round"
          />

          {/* Primary smooth line (Checklist tasks completed) */}
          <path
            d={taskPath}
            fill="none"
            stroke="var(--text-primary)"
            strokeWidth="2.2"
            strokeLinecap="round"
          />

          {/* Peak dot + pill badge */}
          <circle
            cx={peakPt.x}
            cy={peakPt.y}
            r="3.5"
            fill="var(--accent-solid)"
          />
          <g transform={`translate(${Math.min(width - 52, Math.max(8, peakPt.x - 24))}, ${Math.max(2, peakPt.y - 24)})`}>
            <rect
              x="0"
              y="0"
              width="52"
              height="18"
              rx="6"
              fill="var(--accent-solid)"
            />
            <text
              x="26"
              y="12.5"
              textAnchor="middle"
              fontSize="9.5"
              fontWeight="600"
              fill="var(--accent-solid-text)"
            >
              +{totalWeekTasks} task
            </text>
          </g>
        </svg>
      </div>

      {/* Day labels matching reference bottom strip */}
      <div className="grid grid-cols-7 gap-1 mt-1 text-center">
        {data.map((d, idx) => {
          const isToday = idx === data.length - 1;
          return (
            <div key={d.dateKey} className="flex items-center justify-center">
              <span
                className="inline-flex items-center justify-center w-7 h-7 rounded-full text-[11px] font-medium transition-colors"
                style={
                  isToday
                    ? {
                        background: 'var(--accent-solid)',
                        color: 'var(--accent-solid-text)',
                      }
                    : {
                        color: 'var(--text-secondary)',
                      }
                }
                title={`${d.label}: ${d.tasksCompleted} sub-task selesai, ${d.reposTouched} repo diubah`}
              >
                {d.label.slice(0, 1)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
