import React from 'react';

interface ProgressRingProps {
  completed: number;
  total: number;
  percentage: number;
  size?: number;
}

export const ProgressRing: React.FC<ProgressRingProps> = ({
  completed,
  total,
  percentage,
  size = 176,
}) => {
  const strokeWidth = 16;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percentage));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="progress-ring-card">
      <div
        className="progress-ring-wrap"
        role="progressbar"
        aria-label="Batch progress"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <svg
          className="progress-ring-svg"
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
        >
          <defs>
            <linearGradient id="ringBlueCyan" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#439CFF" />
              <stop offset="100%" stopColor="#67D8FF" />
            </linearGradient>
            <filter id="ringArcGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#439CFF" floodOpacity="0.45" />
            </filter>
          </defs>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#0A0F18"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#1A2435"
            strokeWidth={strokeWidth - 2}
          />
          {clamped > 0 && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="url(#ringBlueCyan)"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
              filter="url(#ringArcGlow)"
              className="progress-ring-arc"
            />
          )}
        </svg>
        <div className="progress-ring-center">
          <span className="progress-ring-pct tabular">{clamped}%</span>
          <span className="progress-ring-label">Tracked Progress</span>
        </div>
      </div>
      <p className="progress-ring-count tabular">
        <span className="text-accent">{completed}</span> of {total} tracked
      </p>
    </div>
  );
};
