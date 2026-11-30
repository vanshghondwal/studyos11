import React from 'react';
import { formatShortDate } from '../lib/date';
import type { LectureInstance } from '../types/studyos';
import { VideoListIcon } from './Icons';
import { LectureRow } from './LectureRow';

interface LectureListProps {
  selectedDate: string;
  todayIst: string;
  backlog: LectureInstance[];
  scheduled: LectureInstance[];
  isHoliday: boolean;
  onPlay: (lecture: LectureInstance) => void;
  onToggleComplete: (id: string) => void;
}

export const LectureList: React.FC<LectureListProps> = ({
  selectedDate,
  todayIst,
  backlog,
  scheduled,
  isHoliday,
  onPlay,
  onToggleComplete,
}) => {
  const isToday = selectedDate === todayIst;
  const heading = isToday ? "Today's Lectures" : `Lectures · ${formatShortDate(selectedDate)}`;
  const totalCount = scheduled.length + backlog.length;

  return (
    <section className="panel lectures-panel" aria-label={heading}>
      <div className="panel-header-row">
        <div className="panel-title-group">
          <VideoListIcon size={24} className="icon-muted" />
          <h2 className="panel-title">{heading}</h2>
        </div>
        <span className="count-pill tabular">
          {totalCount} {totalCount === 1 ? 'Class' : 'Classes'}
        </span>
      </div>

      {backlog.length > 0 && (
        <div className="lecture-group">
          <div className="lecture-group-header">
            <h3 className="lecture-group-title is-backlog-title">Backlog</h3>
            <span className="lecture-group-count tabular">{backlog.length} pending</span>
          </div>
          <div className="lecture-rows">
            {backlog.map((item) => (
              <LectureRow
                key={item.id}
                lecture={item}
                isBacklog
                onPlay={onPlay}
                onToggleComplete={onToggleComplete}
              />
            ))}
          </div>
        </div>
      )}

      <div className="lecture-group">
        {backlog.length > 0 && (
          <div className="lecture-group-header">
            <h3 className="lecture-group-title">{heading}</h3>
            <span className="lecture-group-count tabular">{scheduled.length} scheduled</span>
          </div>
        )}

        {scheduled.length > 0 ? (
          <div className="lecture-rows">
            {scheduled.map((item) => (
              <LectureRow
                key={item.id}
                lecture={item}
                onPlay={onPlay}
                onToggleComplete={onToggleComplete}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state-box">
            <p className="empty-state-title">
              {isHoliday
                ? 'Holiday marked for this date.'
                : backlog.length === 0 && isToday
                  ? "You're all caught up."
                  : isToday
                    ? 'No lectures scheduled today.'
                    : 'No lectures scheduled for this date.'}
            </p>
            <p className="empty-state-desc">
              {isHoliday
                ? 'Scheduled classes on this date were cancelled.'
                : 'Use Timetable to adjust slots or switch dates to view other classes.'}
            </p>
          </div>
        )}
      </div>
    </section>
  );
};
