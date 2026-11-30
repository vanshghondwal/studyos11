import React from 'react';
import { formatDisplayDate, getGreetingPeriod } from '../lib/date';
import { CalendarIcon, ChevronRightIcon, EditIcon, GraduationCapIcon } from './Icons';
import { DigitalClockPill, LiveClockWidget } from './LiveClockWidget';

interface GreetingPanelProps {
  name: string;
  selectedDate: string;
  todayIst: string;
  onChangeDate: (date: string) => void;
  onEditTimetable: () => void;
}

export const GreetingPanel: React.FC<GreetingPanelProps> = ({
  name,
  selectedDate,
  todayIst,
  onChangeDate,
  onEditTimetable,
}) => {
  const greeting = getGreetingPeriod();
  const isToday = selectedDate === todayIst;

  return (
    <section className="panel greeting-panel" aria-label="Welcome and quick actions">
      <svg
        className="hero-orbital-svg"
        viewBox="0 0 820 420"
        fill="none"
        preserveAspectRatio="xMaxYMid slice"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="planetBody" cx="78%" cy="82%" r="65%">
            <stop offset="0%" stopColor="#0D213B" />
            <stop offset="55%" stopColor="#071120" />
            <stop offset="100%" stopColor="#040B15" />
          </radialGradient>
          <radialGradient id="atmoScatter" cx="72%" cy="54%" r="48%">
            <stop offset="0%" stopColor="#00D4F5" stopOpacity="0.28" />
            <stop offset="42%" stopColor="#2196FF" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#040B15" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="horizonEdge" x1="330" y1="425" x2="825" y2="120" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2196FF" stopOpacity="0" />
            <stop offset="28%" stopColor="#2196FF" stopOpacity="0.65" />
            <stop offset="56%" stopColor="#13E1FF" stopOpacity="1" />
            <stop offset="85%" stopColor="#2196FF" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#040B15" stopOpacity="0" />
          </linearGradient>
          <filter id="horizonGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="16" />
          </filter>
          <filter id="horizonSharpGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="4" />
          </filter>
        </defs>

        {/* Atmospheric scatter */}
        <rect width="820" height="420" fill="url(#atmoScatter)" />

        {/* Planet body silhouette on lower-right */}
        <path
          d="M 335 435 Q 505 205 830 140 L 830 435 Z"
          fill="url(#planetBody)"
        />

        {/* Soft outer horizon bloom */}
        <path
          d="M 335 435 Q 505 205 830 140"
          stroke="url(#horizonEdge)"
          strokeWidth="22"
          strokeLinecap="round"
          filter="url(#horizonGlow)"
        />
        {/* Tight cyan rim bloom */}
        <path
          d="M 335 435 Q 505 205 830 140"
          stroke="url(#horizonEdge)"
          strokeWidth="6"
          strokeLinecap="round"
          filter="url(#horizonSharpGlow)"
        />
        {/* Crisp illuminated planetary edge */}
        <path
          d="M 335 435 Q 505 205 830 140"
          stroke="url(#horizonEdge)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>

      <div className="greeting-content-row">
        <div className="greeting-main">
          <div className="greeting-top">
            <p className="greeting-kicker">
              <GraduationCapIcon size={16} className="icon-muted" />
              <span>Class 11 · Commerce</span>
            </p>
            <h1 className="greeting-heading">
              {greeting},
              <br />
              <span className="hero-name">{name}</span>
            </h1>
            <p className="greeting-subtitle">
              Let's continue your batch and stay consistent.
            </p>
          </div>

          <div className="greeting-actions-group">
            <div className="greeting-actions">
              <div className="date-pill-control">
                <CalendarIcon size={17} className="icon-muted" />
                <label htmlFor="dashboard-date-picker" className="sr-only">
                  Select schedule date
                </label>
                <input
                  id="dashboard-date-picker"
                  type="date"
                  className="date-native-input"
                  value={selectedDate}
                  onChange={(e) => {
                    if (e.target.value) onChangeDate(e.target.value);
                  }}
                  aria-label={`Selected date: ${formatDisplayDate(selectedDate)}`}
                />
                <span className="date-display-text tabular">
                  {formatDisplayDate(selectedDate)}
                </span>
                <ChevronRightIcon size={15} className="icon-muted" />
              </div>

              {!isToday && (
                <button
                  type="button"
                  className="btn-secondary btn-pill"
                  onClick={() => onChangeDate(todayIst)}
                >
                  Today
                </button>
              )}

              <button
                type="button"
                className="btn-secondary btn-pill"
                onClick={onEditTimetable}
              >
                <EditIcon size={15} />
                <span>Edit Timetable</span>
              </button>
            </div>

            <div className="greeting-clock-row">
              <DigitalClockPill />
            </div>
          </div>
        </div>

        <LiveClockWidget />
      </div>
    </section>
  );
};
