import React, { useState } from 'react';
import {
  CalendarIcon,
  CheckIcon,
  FlameIcon,
  LayersIcon,
  ProgressIcon,
  TrophyWreathIcon,
  VideoListIcon,
  getSubjectAccent,
} from '../components/Icons';
import { formatDisplayDate } from '../lib/date';
import {
  calculateProgress,
  getBacklogAndTodayLectures,
  getBacklogCohortProgress,
  getPeriodProgressStats,
  getStreakSummary,
} from '../lib/engine';
import { useStudyOS } from '../state/StudyOSContext';

const ProgressRingTile: React.FC<{
  label: string;
  icon: React.ReactNode;
  percentage: number;
  completed: number;
  total: number;
}> = ({ label, icon, percentage, completed, total }) => {
  const size = 128;
  const stroke = 12;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (percentage / 100) * circ;

  return (
    <section className="panel prog-ring-tile" aria-label={`${label} progress`}>
      <div className="prog-tile-head">
        {icon}
        <h2 className="prog-tile-title">{label}</h2>
      </div>
      <div
        className="prog-tile-ring-wrap"
        role="progressbar"
        aria-label={label}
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
        <div className="prog-tile-center">
          <span className="prog-tile-pct tabular">{percentage}%</span>
          <span className="prog-tile-sub tabular">
            {completed} / {total}
          </span>
        </div>
      </div>
    </section>
  );
};

export const ProgressView: React.FC = () => {
  const { state, todayIst } = useStudyOS();
  const [period, setPeriod] = useState<'week' | 'month'>('week');
  const [chartMetric, setChartMetric] = useState<'lectures' | 'percentage'>('lectures');

  const periodStats = getPeriodProgressStats(state, period, todayIst);
  const { scheduled: todayLectures } = getBacklogAndTodayLectures(
    state,
    todayIst,
    todayIst,
  );
  const todayDone = todayLectures.filter((l) => l.status === 'completed').length;
  const todayPct = calculateProgress(todayDone, todayLectures.length);

  const backlogCohort = getBacklogCohortProgress(state, todayIst);
  const streak = getStreakSummary(state, todayIst);

  const maxBarVal =
    chartMetric === 'percentage'
      ? 100
      : Math.max(4, ...periodStats.dailyBars.map((b) => b.completed));
  const yTicks =
    chartMetric === 'percentage'
      ? [100, 75, 50, 25, 0]
      : [maxBarVal, Math.round(maxBarVal * 0.75), Math.round(maxBarVal * 0.5), Math.round(maxBarVal * 0.25), 0];

  return (
    <div className="page-stack">
      <section className="ref-page-header">
        <div className="ref-header-title-group">
          <div className="ref-header-icon-tile">
            <ProgressIcon size={24} className="ref-header-icon" />
          </div>
          <div>
            <h1 className="page-heading">Progress</h1>
            <p className="page-lead">
              Track your learning, performance and consistency.
            </p>
          </div>
        </div>

        <div className="ref-mode-pill" role="group" aria-label="Time period">
          <button
            type="button"
            className={`ref-mode-btn ${period === 'week' ? 'is-active' : ''}`}
            aria-pressed={period === 'week'}
            onClick={() => setPeriod('week')}
          >
            <CalendarIcon size={14} />
            <span>This Week</span>
          </button>
          <button
            type="button"
            className={`ref-mode-btn ${period === 'month' ? 'is-active' : ''}`}
            aria-pressed={period === 'month'}
            onClick={() => setPeriod('month')}
          >
            <CalendarIcon size={14} />
            <span>This Month</span>
          </button>
        </div>
      </section>

      <div className="prog-top-grid">
        <section className="panel prog-overall-card" aria-label="Overall Progress">
          <div className="prog-overall-main">
            <div className="prog-trophy-wrap">
              <TrophyWreathIcon size={66} />
            </div>
            <div>
              <h2 className="prog-overall-label">Overall Progress</h2>
              <div className="prog-overall-pct tabular">{periodStats.percentage}%</div>
              <p className="prog-overall-sub tabular">
                {periodStats.completed} of {periodStats.total} tracked lectures completed
              </p>
            </div>
          </div>

          <div className="prog-overall-track">
            <div
              className="prog-overall-fill"
              style={{ width: `${periodStats.percentage}%` }}
            />
          </div>
        </section>

        <ProgressRingTile
          label="Today"
          icon={<CalendarIcon size={16} className="icon-muted" />}
          percentage={todayPct}
          completed={todayDone}
          total={todayLectures.length}
        />

        <ProgressRingTile
          label="Backlogs"
          icon={<LayersIcon size={16} className="icon-muted" />}
          percentage={backlogCohort.percentage}
          completed={backlogCohort.cleared}
          total={backlogCohort.total}
        />

        <section className="panel prog-stats-card" aria-label="Period statistics">
          <div className="prog-stat-row">
            <span className="prog-stat-label">
              <VideoListIcon size={16} className="icon-muted" />
              <span>Lectures Completed</span>
            </span>
            <span className="prog-stat-val tabular">{periodStats.completed}</span>
          </div>
          <div className="prog-stat-row">
            <span className="prog-stat-label">
              <VideoListIcon size={16} className="icon-muted" />
              <span>Lectures Remaining</span>
            </span>
            <span className="prog-stat-val tabular">{periodStats.remaining}</span>
          </div>
          <div className="prog-stat-row">
            <span className="prog-stat-label">
              <CheckIcon size={16} className="icon-muted" />
              <span>Completion Rate</span>
            </span>
            <span className="prog-stat-val tabular">{periodStats.percentage}%</span>
          </div>
          <div className="prog-stat-row">
            <span className="prog-stat-label">
              <FlameIcon active={streak.currentStreak > 0} size={17} />
              <span>Study Streak</span>
            </span>
            <span className="prog-stat-val tabular text-cyan">
              {streak.currentStreak} {streak.currentStreak === 1 ? 'Day' : 'Days'}
            </span>
          </div>
        </section>
      </div>

      <div className="prog-bottom-grid">
        <section className="panel" aria-label="Subject Progress">
          <div className="panel-header-row">
            <div className="panel-title-group">
              <LayersIcon size={20} className="icon-muted" />
              <h2 className="panel-title">Subject Progress</h2>
            </div>
          </div>

          {periodStats.subjects.length === 0 ? (
            <div className="empty-state-box">
              <p className="empty-state-title">No tracked subjects in this period.</p>
            </div>
          ) : (
            <div className="prog-subject-list">
              {periodStats.subjects.map((sub) => {
                const accent = getSubjectAccent(sub.subject);
                return (
                  <div
                    key={sub.subject}
                    className="prog-subject-row"
                    style={{ '--subject-accent': accent.color } as React.CSSProperties}
                  >
                    <div className="prog-subject-name">{sub.subject}</div>
                    <div className="prog-subject-bar-col">
                      <div className="prog-subject-count tabular">
                        {sub.completed} / {sub.total} ({sub.percentage}%)
                      </div>
                      <div className="prog-subject-track">
                        <div
                          className="prog-subject-fill"
                          style={{ width: `${sub.percentage}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="panel" aria-label="Period completion chart">
          <div className="panel-header-row">
            <div className="panel-title-group">
              <ProgressIcon size={20} className="icon-muted" />
              <h2 className="panel-title">
                {period === 'week' ? 'Weekly Progress' : 'Monthly Progress'}
              </h2>
            </div>

            <div className="ref-mode-pill" role="group" aria-label="Chart metric">
              <button
                type="button"
                className={`ref-mode-btn ${chartMetric === 'lectures' ? 'is-active' : ''}`}
                aria-pressed={chartMetric === 'lectures'}
                onClick={() => setChartMetric('lectures')}
              >
                Lectures
              </button>
              <button
                type="button"
                className={`ref-mode-btn ${chartMetric === 'percentage' ? 'is-active' : ''}`}
                aria-pressed={chartMetric === 'percentage'}
                onClick={() => setChartMetric('percentage')}
              >
                Completion %
              </button>
            </div>
          </div>

          <div className="prog-chart-frame">
            <div className="prog-chart-yaxis tabular" aria-hidden="true">
              {yTicks.map((t, i) => (
                <span key={i}>{chartMetric === 'percentage' ? `${t}%` : t}</span>
              ))}
            </div>
            <div
              className={`prog-chart-bars ${period === 'month' ? 'is-monthly' : ''}`}
              role="img"
              aria-label={`${period === 'week' ? 'Weekly' : 'Monthly'} lecture chart`}
            >
              {periodStats.dailyBars.map((bar) => {
                const rawVal =
                  chartMetric === 'percentage' ? bar.percentage : bar.completed;
                const heightPct =
                  maxBarVal > 0 ? Math.round((rawVal / maxBarVal) * 100) : 0;
                return (
                  <div
                    key={bar.date}
                    className="prog-bar-col"
                    title={`${formatDisplayDate(bar.date)}: ${bar.completed} / ${
                      bar.scheduled
                    } (${bar.percentage}%)`}
                  >
                    <div className="prog-bar-slot">
                      {rawVal > 0 && (
                        <div
                          className="prog-bar-fill"
                          style={{ height: `${Math.max(8, heightPct)}%` }}
                        />
                      )}
                    </div>
                    <span className="prog-bar-label tabular">{bar.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
