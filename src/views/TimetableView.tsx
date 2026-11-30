import React, { useState } from 'react';
import {
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  CoffeeIcon,
  EditIcon,
  GraduationCapIcon,
  SubjectIcon,
  getSubjectAccent,
} from '../components/Icons';
import {
  addDays,
  formatShortDate,
  formatTime12h,
  getWeekStartMonday,
  getWeekdayKey,
} from '../lib/date';
import { WEEKDAY_LABELS, WEEKDAY_ORDER, WEEKDAY_SHORT } from '../lib/defaults';
import { getTimetableSummaryStats } from '../lib/engine';
import { useStudyOS } from '../state/StudyOSContext';

interface TimetableViewProps {
  onOpenTimetableEditor: () => void;
}

export const TimetableView: React.FC<TimetableViewProps> = ({ onOpenTimetableEditor }) => {
  const { state, todayIst } = useStudyOS();
  const [weekAnchor, setWeekAnchor] = useState(todayIst);
  const [selectedDate, setSelectedDate] = useState(todayIst);

  const rev = state.timetableRevisions[state.timetableRevisions.length - 1];
  const isRecorded = state.settings.mode === 'recorded';
  const offset = isRecorded ? state.settings.recordingOffsetDays : 0;
  const weekMonday = getWeekStartMonday(weekAnchor);
  const summary = getTimetableSummaryStats(state);

  const shiftWeek = (deltaDays: number) => {
    const nextMonday = addDays(weekMonday, deltaDays);
    setWeekAnchor(nextMonday);
    setSelectedDate(nextMonday);
  };

  // For selectedDate, compute scheduled lectures based on Live or Recorded offset
  const sourceDate = isRecorded ? addDays(selectedDate, -offset) : selectedDate;
  const sourceWeekday = getWeekdayKey(sourceDate);
  const sourceSched = rev.days[sourceWeekday];
  const isHoliday = Boolean(state.dateOverrides[sourceDate]?.isHoliday);
  const selectedDayLectures =
    !isHoliday && sourceSched && !sourceSched.isRestDay ? sourceSched.slots : [];

  const fullSelectedHeading = (() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'UTC',
      weekday: 'long',
      day: 'numeric',
      month: 'short',
    }).format(new Date(Date.UTC(y, m - 1, d)));
  })();

  return (
    <div className="page-stack">
      <section className="ref-page-header">
        <div className="ref-header-title-group">
          <div className="ref-header-icon-tile">
            <CalendarIcon size={24} className="ref-header-icon" />
          </div>
          <div>
            <div className="tt-heading-row">
              <h1 className="page-heading">Timetable</h1>
              <span className="tt-mode-badge">
                {isRecorded
                  ? `Recorded (+${offset} ${offset === 1 ? 'day' : 'days'})`
                  : 'Live Classes'}
              </span>
            </div>
            <p className="page-lead">Your weekly class schedule.</p>
          </div>
        </div>

        <div className="ref-header-controls">
          <div className="ref-week-pill" role="group" aria-label="Week navigation">
            <button
              type="button"
              className="ref-week-arrow"
              onClick={() => shiftWeek(-7)}
              aria-label="Previous week"
            >
              <ChevronLeftIcon size={16} />
            </button>
            <CalendarIcon size={15} className="icon-muted" />
            <span className="ref-week-text tabular">
              {formatShortDate(weekMonday)} – {formatShortDate(addDays(weekMonday, 6))}
            </span>
            <button
              type="button"
              className="ref-week-arrow"
              onClick={() => shiftWeek(7)}
              aria-label="Next week"
            >
              <ChevronRightIcon size={16} />
            </button>
          </div>

          <button
            type="button"
            className="btn-primary btn-pill"
            onClick={onOpenTimetableEditor}
          >
            <EditIcon size={15} />
            <span>Edit Timetable</span>
          </button>
        </div>
      </section>

      <div className="tt-ref-layout">
        <section className="panel tt-main-panel" aria-label="Weekly schedule">
          <div className="tt-day-tabs" role="tablist" aria-label="Select weekday">
            {WEEKDAY_ORDER.map((day, idx) => {
              const colDate = addDays(weekMonday, idx);
              const isSelected = colDate === selectedDate;
              const isToday = colDate === todayIst;
              const [, mNum, dNum] = colDate.split('-').map(Number);
              const shortMonth = new Intl.DateTimeFormat('en-IN', {
                timeZone: 'UTC',
                month: 'short',
              }).format(new Date(Date.UTC(2026, mNum - 1, dNum)));

              return (
                <button
                  key={day}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`tt-day-tile ${isSelected ? 'is-selected' : ''} ${
                    isToday ? 'is-today' : ''
                  }`}
                  onClick={() => setSelectedDate(colDate)}
                >
                  <span className="tt-tile-name">{WEEKDAY_SHORT[day]}</span>
                  <span className="tt-tile-date tabular">
                    {dNum} {shortMonth}
                  </span>
                  {isSelected && <span className="tt-tile-dot" aria-hidden="true" />}
                </button>
              );
            })}
          </div>

          <div className="tt-selected-box">
            <div className="tt-selected-header">
              <h2 className="tt-selected-title">{fullSelectedHeading}</h2>
              <span className="tt-count-pill tabular">
                {selectedDayLectures.length}{' '}
                {selectedDayLectures.length === 1 ? 'Lecture' : 'Lectures'}
              </span>
            </div>

            {selectedDayLectures.length > 0 ? (
              <div className="tt-selected-rows">
                {selectedDayLectures.map((slot) => {
                  const accent = getSubjectAccent(slot.subject);
                  return (
                    <div
                      key={slot.id}
                      className="tt-slot-row"
                      style={{ '--subject-accent': accent.color } as React.CSSProperties}
                    >
                      <div className="tt-time-badge tabular">
                        <ClockIcon size={14} className="icon-muted" />
                        <span>{formatTime12h(slot.startTime)}</span>
                      </div>
                      <span className="tt-row-divider" aria-hidden="true" />
                      <span
                        className="tt-subject-tile"
                        style={{
                          color: accent.color,
                          backgroundColor: `${accent.color}1C`,
                          borderColor: `${accent.color}38`,
                        }}
                      >
                        <SubjectIcon subject={slot.subject} size={18} />
                      </span>
                      <div className="tt-row-text">
                        <span className="tt-row-subject">{slot.subject}</span>
                        {isRecorded && (
                          <span className="tt-row-origin">
                            Original class: {WEEKDAY_LABELS[sourceWeekday]}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="tt-rest-empty">
                <CoffeeIcon size={24} className="icon-muted" />
                <p className="tt-rest-empty-title">
                  {isHoliday ? 'Holiday' : 'Rest Day'}
                </p>
                <p className="tt-rest-empty-desc">
                  {isHoliday
                    ? 'Classes cancelled for this date.'
                    : 'No lectures scheduled for this day.'}
                </p>
              </div>
            )}
          </div>
        </section>

        <aside className="panel tt-summary-panel" aria-label="Batch summary">
          <div className="tt-summary-head">
            <GraduationCapIcon size={22} className="icon-muted" />
            <h2 className="tt-summary-title">Class 11 · Commerce</h2>
          </div>

          <ul className="tt-summary-list">
            <li className="tt-summary-item">
              <CalendarIcon size={17} className="icon-muted" />
              <span className="tabular">
                <strong>{summary.lecturesPerWeek}</strong> Lectures / Week
              </span>
            </li>
            <li className="tt-summary-item">
              <SubjectIcon subject="economics" size={17} className="icon-muted" />
              <span className="tabular">
                <strong>{summary.studyDays}</strong> Study Days
              </span>
            </li>
            <li className="tt-summary-item">
              <CoffeeIcon size={17} className="icon-muted" />
              <span className="tabular">
                <strong>{summary.restDays}</strong>{' '}
                {summary.restDays === 1 ? 'Rest Day' : 'Rest Days'}
                {summary.restDayNames.length > 0
                  ? ` (${summary.restDayNames.join(', ')})`
                  : ''}
              </span>
            </li>
          </ul>

          <svg
            className="tt-summary-horizon"
            viewBox="0 0 320 110"
            fill="none"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="ttHorizon" x1="20" y1="100" x2="310" y2="20" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#2196FF" stopOpacity="0" />
                <stop offset="50%" stopColor="#00D4F5" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#2196FF" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M 10 105 Q 160 35 315 55"
              stroke="url(#ttHorizon)"
              strokeWidth="2.5"
              fill="none"
            />
          </svg>
        </aside>
      </div>
    </div>
  );
};
