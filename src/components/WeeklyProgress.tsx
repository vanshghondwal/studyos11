import React from 'react';
import { addDays, formatShortDate } from '../lib/date';
import { getWeeklyProgress } from '../lib/engine';
import { useStudyOS } from '../state/StudyOSContext';
import { ChevronLeftIcon, ChevronRightIcon, ProgressIcon } from './Icons';

interface WeeklyProgressProps {
  weekAnchorDate: string;
  onChangeWeek: (newAnchorDate: string) => void;
}

export const WeeklyProgress: React.FC<WeeklyProgressProps> = ({
  weekAnchorDate,
  onChangeWeek,
}) => {
  const { state, todayIst } = useStudyOS();
  const weekly = getWeeklyProgress(state, weekAnchorDate);
  const currentWeek = getWeeklyProgress(state, todayIst);
  const isCurrentWeek = weekly.weekStart === currentWeek.weekStart;

  const weekLabel = isCurrentWeek
    ? 'This Week'
    : `${formatShortDate(weekly.weekStart)} - ${formatShortDate(weekly.weekEnd)}`;

  return (
    <section className="panel weekly-panel" aria-label="Weekly progress">
      <div className="weekly-header">
        <div className="panel-title-group">
          <ProgressIcon size={22} className="icon-muted" />
          <h2 className="panel-title-sm">Weekly Progress</h2>
        </div>
        <div className="week-switcher">
          <button
            type="button"
            className="icon-btn-sm"
            onClick={() => onChangeWeek(addDays(weekly.weekStart, -7))}
            aria-label="Previous week"
          >
            <ChevronLeftIcon size={15} />
          </button>
          <span className="week-label">{weekLabel}</span>
          <button
            type="button"
            className="icon-btn-sm"
            onClick={() => onChangeWeek(addDays(weekly.weekStart, 7))}
            aria-label="Next week"
          >
            <ChevronRightIcon size={15} />
          </button>
        </div>
      </div>

      <div className="weekly-bar-row">
        <div
          className="weekly-track"
          role="progressbar"
          aria-label="Weekly lecture completion"
          aria-valuenow={weekly.percentage}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="weekly-fill"
            style={{ width: `${weekly.percentage}%` }}
          />
        </div>
        <span className="weekly-count tabular">
          <strong className="text-accent">{weekly.completed}</strong> / {weekly.total} Lectures
        </span>
      </div>
    </section>
  );
};
