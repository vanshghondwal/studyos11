import React, { useRef, useState } from 'react';
import {
  CalendarIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  LayersIcon,
  MoreVerticalIcon,
  PlayIcon,
  VideoListIcon,
  getSubjectAccent,
} from '../components/Icons';
import {
  addDays,
  formatShortDate,
  formatTime12h,
  getWeekStartMonday,
} from '../lib/date';
import {
  calculateProgress,
  getBacklogAndTodayLectures,
  getBacklogCohortProgress,
} from '../lib/engine';
import { useStudyOS } from '../state/StudyOSContext';
import type { LectureInstance } from '../types/studyos';

interface LecturesViewProps {
  onPlayLecture: (lecture: LectureInstance) => void;
  onSelectLecture: (lecture: LectureInstance) => void;
}

const MiniCircleRing: React.FC<{
  title: string;
  percentage: number;
  completed: number;
  total: number;
  emptyLabel?: string;
}> = ({ title, percentage, completed, total, emptyLabel }) => {
  const size = 136;
  const stroke = 13;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (percentage / 100) * circ;

  return (
    <section className="panel lec-ring-card" aria-label={title}>
      <h2 className="lec-ring-title">{title}</h2>
      <div
        className="lec-ring-wrap"
        role="progressbar"
        aria-label={title}
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="#152336"
            strokeWidth={stroke}
          />
          {percentage > 0 && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke="#00D4F5"
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={offset}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
              className="lec-ring-arc"
            />
          )}
        </svg>
        <div className="lec-ring-center">
          <span className="lec-ring-pct tabular">{percentage}%</span>
          <span className="lec-ring-sub tabular">
            {total === 0 && emptyLabel ? emptyLabel : `${completed} / ${total}`}
          </span>
        </div>
      </div>

      <svg
        className="lec-card-wave"
        viewBox="0 0 280 56"
        fill="none"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M 0 50 Q 140 16 280 42"
          stroke="rgba(0, 212, 245, 0.35)"
          strokeWidth="1.8"
          fill="none"
        />
      </svg>
    </section>
  );
};

export const LecturesView: React.FC<LecturesViewProps> = ({
  onPlayLecture,
  onSelectLecture,
}) => {
  const { state, todayIst, toggleLecture } = useStudyOS();
  const [weekAnchor, setWeekAnchor] = useState(todayIst);
  const [activeShortcut, setActiveShortcut] = useState<'today' | 'backlogs'>('today');

  const todaySectionRef = useRef<HTMLElement>(null);
  const backlogsSectionRef = useRef<HTMLElement>(null);

  const weekMonday = getWeekStartMonday(weekAnchor);
  const isCurrentWeek = weekMonday === getWeekStartMonday(todayIst);
  const targetDate = isCurrentWeek ? todayIst : weekMonday;

  const { scheduled } = getBacklogAndTodayLectures(state, targetDate, todayIst);
  const dayCompleted = scheduled.filter((l) => l.status === 'completed').length;
  const dayPct = calculateProgress(dayCompleted, scheduled.length);

  const backlogCohort = getBacklogCohortProgress(state, todayIst);
  const pendingBacklogItems = backlogCohort.items.filter(
    (item) => item.status === 'pending',
  );

  const shiftWeek = (deltaDays: number) => {
    setWeekAnchor(addDays(weekMonday, deltaDays));
  };

  const scrollToSection = (section: 'today' | 'backlogs') => {
    setActiveShortcut(section);
    const ref = section === 'today' ? todaySectionRef : backlogsSectionRef;
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const todayLabel =
    targetDate === todayIst
      ? `Today · ${formatShortDate(targetDate)}`
      : formatShortDate(targetDate);

  return (
    <div className="page-stack">
      <section className="ref-page-header">
        <div className="ref-header-title-group">
          <div className="ref-header-icon-tile">
            <VideoListIcon size={24} className="ref-header-icon" />
          </div>
          <div>
            <h1 className="page-heading">Lectures</h1>
            <p className="page-lead">Watch, track and manage your lectures.</p>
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

          <div className="ref-mode-pill" role="group" aria-label="Jump to section">
            <button
              type="button"
              className={`ref-mode-btn ${activeShortcut === 'today' ? 'is-active' : ''}`}
              onClick={() => scrollToSection('today')}
            >
              Today
            </button>
            <button
              type="button"
              className={`ref-mode-btn ${activeShortcut === 'backlogs' ? 'is-active' : ''}`}
              onClick={() => scrollToSection('backlogs')}
            >
              Backlogs
            </button>
          </div>
        </div>
      </section>

      <div className="lec-ref-layout">
        <div className="lec-left-col">
          <section
            ref={todaySectionRef}
            className="panel lec-group-panel"
            aria-label="Today's lectures"
          >
            <div className="lec-group-head">
              <div className="panel-title-group">
                <CalendarIcon size={20} className="icon-muted" />
                <h2 className="lec-group-title">{todayLabel}</h2>
              </div>
              <div className="lec-mini-progress">
                <span className="lec-mini-count tabular">
                  {dayCompleted} / {scheduled.length}
                </span>
                <div className="lec-mini-track">
                  <div className="lec-mini-fill" style={{ width: `${dayPct}%` }} />
                </div>
              </div>
            </div>

            {scheduled.length > 0 ? (
              <div className="lec-checklist">
                {scheduled.map((item) => {
                  const accent = getSubjectAccent(item.subject);
                  const isDone = item.status === 'completed';
                  return (
                    <div
                      key={item.id}
                      className="lec-check-row"
                      style={{ '--subject-accent': accent.color } as React.CSSProperties}
                    >
                      <button
                        type="button"
                        className="lec-play-tile"
                        onClick={() => onPlayLecture(item)}
                        aria-label={`Watch ${item.subject}`}
                      >
                        <PlayIcon size={17} />
                      </button>

                      <span className="lec-row-subject">{item.subject}</span>

                      <div className="lec-row-meta tabular">
                        <ClockIcon size={14} className="icon-muted" />
                        <span>{formatTime12h(item.originalTime)}</span>
                      </div>

                      <span className="lec-row-sep" aria-hidden="true" />

                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={isDone}
                        aria-label={`Mark ${item.subject} complete`}
                        className={`lec-square-check ${isDone ? 'is-checked' : ''}`}
                        onClick={() => toggleLecture(item.id)}
                      >
                        {isDone && <CheckIcon size={15} />}
                      </button>

                      <button
                        type="button"
                        className="lec-more-btn"
                        aria-label={`Details for ${item.subject}`}
                        onClick={() => onSelectLecture(item)}
                      >
                        <MoreVerticalIcon size={16} />
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty-state-box">
                <p className="empty-state-title">No lectures scheduled for this day.</p>
              </div>
            )}
          </section>

          <section
            ref={backlogsSectionRef}
            className="panel lec-group-panel"
            aria-label="Backlogs"
          >
            <div className="lec-group-head">
              <div className="panel-title-group">
                <LayersIcon size={20} className="icon-muted" />
                <h2 className="lec-group-title">Backlogs</h2>
              </div>
              <div className="lec-mini-progress">
                <span className="lec-mini-count tabular">
                  {backlogCohort.cleared} / {backlogCohort.total}
                </span>
                <div className="lec-mini-track">
                  <div
                    className="lec-mini-fill"
                    style={{ width: `${backlogCohort.percentage}%` }}
                  />
                </div>
              </div>
            </div>

            {pendingBacklogItems.length > 0 ? (
              <div className="lec-checklist">
                {pendingBacklogItems.map((item) => {
                  const accent = getSubjectAccent(item.subject);
                  const isDone = item.status === 'completed';
                  const [, mNum, dNum] = item.originalDate.split('-').map(Number);
                  const dateShort = new Intl.DateTimeFormat('en-IN', {
                    timeZone: 'UTC',
                    day: 'numeric',
                    month: 'short',
                  }).format(new Date(Date.UTC(2026, mNum - 1, dNum)));

                  return (
                    <div
                      key={item.id}
                      className="lec-check-row"
                      style={{ '--subject-accent': accent.color } as React.CSSProperties}
                    >
                      <button
                        type="button"
                        className="lec-play-tile"
                        onClick={() => onPlayLecture(item)}
                        aria-label={`Watch ${item.subject}`}
                      >
                        <PlayIcon size={17} />
                      </button>

                      <span className="lec-row-subject">{item.subject}</span>

                      <div className="lec-row-meta tabular">
                        <CalendarIcon size={14} className="icon-muted" />
                        <span>{dateShort}</span>
                      </div>

                      <span className="lec-row-sep" aria-hidden="true" />

                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={isDone}
                        aria-label={`Mark ${item.subject} backlog complete`}
                        className={`lec-square-check ${isDone ? 'is-checked' : ''}`}
                        onClick={() => toggleLecture(item.id)}
                      >
                        {isDone && <CheckIcon size={15} />}
                      </button>

                      <button
                        type="button"
                        className="lec-more-btn"
                        aria-label={`Details for ${item.subject}`}
                        onClick={() => onSelectLecture(item)}
                      >
                        <MoreVerticalIcon size={16} />
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty-state-box">
                <p className="empty-state-title">No pending backlog.</p>
                <p className="empty-state-desc">
                  All previous due lectures are cleared.
                </p>
              </div>
            )}
          </section>
        </div>

        <aside className="lec-right-col" aria-label="Lecture progress">
          <MiniCircleRing
            title="Today Progress"
            percentage={dayPct}
            completed={dayCompleted}
            total={scheduled.length}
            emptyLabel="No lectures"
          />
          <MiniCircleRing
            title="Backlog Progress"
            percentage={backlogCohort.percentage}
            completed={backlogCohort.cleared}
            total={backlogCohort.total}
            emptyLabel="0 / 0"
          />
        </aside>
      </div>
    </div>
  );
};
