import React, { useState } from 'react';
import { GreetingPanel } from '../components/GreetingPanel';
import { LectureRow } from '../components/LectureRow';
import { ProgressRing } from '../components/ProgressRing';
import { ProviderGrid } from '../components/ProviderGrid';
import { StreakCalendar } from '../components/StreakCalendar';
import { WeeklyProgress } from '../components/WeeklyProgress';
import { VideoListIcon } from '../components/Icons';
import { formatShortDate } from '../lib/date';
import { getBacklogAndTodayLectures, getBatchProgress } from '../lib/engine';
import { useStudyOS } from '../state/StudyOSContext';
import type { LectureInstance } from '../types/studyos';

interface HomeViewProps {
  onOpenTimetableEditor: () => void;
  onPlayLecture: (lecture: LectureInstance) => void;
  onSelectLecture: (lecture: LectureInstance) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  onOpenTimetableEditor,
  onPlayLecture,
  onSelectLecture,
}) => {
  const { state, todayIst, setRoute, toggleLecture } = useStudyOS();
  const [selectedDate, setSelectedDate] = useState(todayIst);
  const [weekAnchor, setWeekAnchor] = useState(todayIst);

  React.useEffect(() => {
    setSelectedDate((prev) => (prev < todayIst ? todayIst : prev));
    setWeekAnchor((prev) => (prev < todayIst ? todayIst : prev));
  }, [todayIst]);

  const batch = getBatchProgress(state, todayIst);
  const { backlog, scheduled } = getBacklogAndTodayLectures(
    state,
    selectedDate,
    todayIst,
  );
  const isHoliday = Boolean(state.dateOverrides[selectedDate]?.isHoliday);
  const combinedCount = backlog.length + scheduled.length;

  return (
    <div className="dashboard-grid">
      <div className="area-greeting">
        <GreetingPanel
          name={state.profile.name}
          selectedDate={selectedDate}
          todayIst={todayIst}
          onChangeDate={setSelectedDate}
          onEditTimetable={onOpenTimetableEditor}
        />
      </div>

      <div className="area-metrics">
        <div className="metrics-top-row">
          <div className="panel ring-panel">
            <ProgressRing
              completed={batch.completed}
              total={batch.total}
              percentage={batch.percentage}
            />
          </div>
          <StreakCalendar />
        </div>
        <WeeklyProgress
          weekAnchorDate={weekAnchor}
          onChangeWeek={setWeekAnchor}
        />
      </div>

      <div className="area-lectures">
        <section className="panel" aria-label="Today's Lectures">
          <div className="panel-header-row">
            <div className="panel-title-group">
              <VideoListIcon size={22} className="icon-muted" />
              <h2 className="panel-title">
                {selectedDate === todayIst
                  ? "Today's Lectures"
                  : `Lectures · ${formatShortDate(selectedDate)}`}
              </h2>
            </div>
            <span className="count-pill tabular">
              {combinedCount} {combinedCount === 1 ? 'Class' : 'Classes'}
            </span>
          </div>

          {backlog.length > 0 && (
            <div className="lecture-group">
              <div className="lecture-group-header">
                <h3 className="lecture-group-title is-backlog-title">Backlog</h3>
                <span className="lecture-group-count tabular">
                  {backlog.length} overdue
                </span>
              </div>
              <div className="lecture-rows">
                {backlog.map((item) => (
                  <LectureRow
                    key={item.id}
                    lecture={item}
                    isBacklog
                    onPlay={onPlayLecture}
                    onSelect={onSelectLecture}
                    onToggleComplete={toggleLecture}
                  />
                ))}
              </div>
            </div>
          )}

          {scheduled.length > 0 ? (
            <div className="lecture-rows">
              {scheduled.map((item) => (
                <LectureRow
                  key={item.id}
                  lecture={item}
                  onPlay={onPlayLecture}
                  onSelect={onSelectLecture}
                  onToggleComplete={toggleLecture}
                />
              ))}
            </div>
          ) : (
            backlog.length === 0 && (
              <div className="empty-state-box">
                <p className="empty-state-title">
                  {isHoliday
                    ? 'Holiday marked for this date.'
                    : 'No lectures scheduled today.'}
                </p>
                <p className="empty-state-desc">
                  Use Timetable to edit slots or select another date.
                </p>
              </div>
            )
          )}
        </section>
      </div>

      <div className="area-providers">
        <ProviderGrid
          onOpenPlatformsRoute={() => setRoute('platforms')}
          showHeaderAction
        />
      </div>
    </div>
  );
};
