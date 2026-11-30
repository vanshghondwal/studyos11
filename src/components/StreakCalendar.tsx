import React from 'react';
import { formatDisplayDate, formatSingleLetterDay } from '../lib/date';
import { getStreakSummary } from '../lib/engine';
import { useStudyOS } from '../state/StudyOSContext';
import { FlameIcon } from './Icons';

export const StreakCalendar: React.FC = () => {
  const { state, todayIst } = useStudyOS();
  const { currentStreak, longestStreak, last7Days } = getStreakSummary(state, todayIst);

  return (
    <section className="panel streak-panel" aria-label="Study streak">
      <div className="streak-header">
        <div className="streak-title-row">
          <FlameIcon active={currentStreak > 0} size={22} />
          <h2 className="streak-count tabular">
            {currentStreak} day streak
          </h2>
        </div>
        {longestStreak > 1 && (
          <span className="streak-best tabular">Best: {longestStreak}d</span>
        )}
      </div>
      <p className="streak-subtitle">Open every day to build your streak.</p>

      <div className="streak-days-grid" role="list" aria-label="Last 7 calendar days">
        {last7Days.map((cell) => (
          <div
            key={cell.date}
            role="listitem"
            className="streak-day-col"
            title={`${formatDisplayDate(cell.date)}${cell.visited ? ' (Visited)' : ' (Missed)'}`}
          >
            <div
              className={`streak-cell ${cell.visited ? 'is-active' : 'is-inactive'} ${
                cell.isToday ? 'is-today' : ''
              }`}
              aria-label={`${formatDisplayDate(cell.date)}: ${
                cell.visited ? 'visited' : 'not visited'
              }`}
            >
              <FlameIcon active={cell.visited} size={20} />
            </div>
            <span className={`streak-day-letter ${cell.isToday ? 'is-today-text' : ''}`}>
              {formatSingleLetterDay(cell.date)}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
};
