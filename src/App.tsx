import React, { useEffect, useState } from 'react';
import {
  BellIcon,
  CalendarIcon,
  HomeIcon,
  LayersIcon,
  ProgressIcon,
  StudyOSLogoIcon,
  VideoListIcon,
  WifiOffIcon,
} from './components/Icons';
import { LectureDetailDrawer } from './components/LectureDetailDrawer';
import { Onboarding } from './components/Onboarding';
import { PlatformFormModal } from './components/PlatformFormModal';
import { ProfileMenu } from './components/ProfileMenu';
import { ProviderPicker } from './components/ProviderPicker';
import { TimetableEditor } from './components/TimetableEditor';
import { getBacklogAndTodayLectures } from './lib/engine';
import { StudyOSProvider, useStudyOS } from './state/StudyOSContext';
import type { AppRoute, LectureInstance } from './types/studyos';
import { HomeView } from './views/HomeView';
import { LecturesView } from './views/LecturesView';
import { PlatformsView } from './views/PlatformsView';
import { ProgressView } from './views/ProgressView';
import { TimetableView } from './views/TimetableView';

const NAV_ITEMS: Array<{ id: AppRoute; label: string; Icon: React.FC<{ size?: number }> }> = [
  { id: 'home', label: 'Home', Icon: HomeIcon },
  { id: 'timetable', label: 'Timetable', Icon: CalendarIcon },
  { id: 'lectures', label: 'Lectures', Icon: VideoListIcon },
  { id: 'progress', label: 'Progress', Icon: ProgressIcon },
  { id: 'platforms', label: 'Platforms', Icon: LayersIcon },
];

const AppShell: React.FC = () => {
  const {
    state,
    todayIst,
    route,
    setRoute,
    isOnline,
    saveError,
    recoveryNotice,
    dismissRecoveryNotice,
    statusMessage,
    toastMessage,
  } = useStudyOS();

  const [timetableOpen, setTimetableOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [addPlatformOpen, setAddPlatformOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [activeLecture, setActiveLecture] = useState<LectureInstance | null>(null);
  const [detailLecture, setDetailLecture] = useState<LectureInstance | null>(null);

  // Sync URL hash with route for browser back/forward navigation
  useEffect(() => {
    const syncFromHash = () => {
      const h = window.location.hash.replace('#', '') as AppRoute;
      if (['home', 'timetable', 'lectures', 'progress', 'platforms'].includes(h)) {
        setRoute(h);
      }
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, [setRoute]);

  const navigateTo = (nextRoute: AppRoute) => {
    setRoute(nextRoute);
    if (window.location.hash !== `#${nextRoute}`) {
      window.history.pushState(null, '', `#${nextRoute}`);
    }
  };

  if (!state.profile.onboardingCompleted) {
    return <Onboarding />;
  }

  const initial = state.profile.name.trim().charAt(0).toUpperCase() || 'S';
  const { backlog, scheduled } = getBacklogAndTodayLectures(state, todayIst, todayIst);
  const pendingTodayCount = scheduled.filter((l) => l.status === 'pending').length;
  const hasNotifications = backlog.length > 0 || pendingTodayCount > 0;

  return (
    <div className="app-shell">
      <header className="top-header">
        <div className="top-header-inner">
          <button
            type="button"
            className="brand-btn"
            onClick={() => navigateTo('home')}
            aria-label="StudyOS Home"
          >
            <StudyOSLogoIcon size={32} />
            <span className="brand-wordmark">
              Study<span className="brand-accent">OS</span>
            </span>
          </button>

          <nav className="desktop-nav" aria-label="Primary navigation">
            {NAV_ITEMS.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                className={`nav-pill ${route === id ? 'is-active' : ''}`}
                aria-current={route === id ? 'page' : undefined}
                onClick={() => navigateTo(id)}
              >
                <Icon size={18} />
                <span>{label}</span>
              </button>
            ))}
          </nav>

          <div className="header-right">
            {!isOnline && (
              <span className="offline-pill" title="Offline mode active">
                <WifiOffIcon size={14} />
                <span>Offline</span>
              </span>
            )}
            <div className="notif-wrap">
              <button
                type="button"
                className="notif-btn"
                aria-label="Lecture notifications"
                aria-expanded={notifOpen}
                onClick={() => setNotifOpen((o) => !o)}
              >
                <BellIcon size={18} />
                {hasNotifications && <span className="notif-dot" aria-hidden="true" />}
              </button>
              {notifOpen && (
                <div className="notif-popover" role="dialog" aria-label="Lecture summary">
                  <p className="notif-title">Study Summary</p>
                  {hasNotifications ? (
                    <div className="notif-items">
                      {pendingTodayCount > 0 && (
                        <button
                          type="button"
                          className="notif-item-btn"
                          onClick={() => {
                            setNotifOpen(false);
                            navigateTo('lectures');
                          }}
                        >
                          {pendingTodayCount} pending{' '}
                          {pendingTodayCount === 1 ? 'lecture' : 'lectures'} today
                        </button>
                      )}
                      {backlog.length > 0 && (
                        <button
                          type="button"
                          className="notif-item-btn is-warning"
                          onClick={() => {
                            setNotifOpen(false);
                            navigateTo('lectures');
                          }}
                        >
                          {backlog.length} overdue{' '}
                          {backlog.length === 1 ? 'lecture' : 'lectures'} in backlog
                        </button>
                      )}
                    </div>
                  ) : (
                    <p className="notif-empty">You're all caught up.</p>
                  )}
                </div>
              )}
            </div>
            <button
              type="button"
              className="profile-btn"
              onClick={() => setProfileOpen(true)}
              aria-label={`Open profile and settings (${state.profile.name})`}
            >
              {initial}
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        {(saveError || recoveryNotice) && (
          <div className="banners-stack">
            {saveError && (
              <div className="alert-banner is-danger" role="alert">
                <span>{saveError}</span>
              </div>
            )}
            {recoveryNotice && (
              <div className="alert-banner is-warning" role="status">
                <span>{recoveryNotice}</span>
                <button
                  type="button"
                  className="btn-secondary btn-compact"
                  onClick={dismissRecoveryNotice}
                >
                  Dismiss
                </button>
              </div>
            )}
          </div>
        )}

        {route === 'home' && (
          <HomeView
            onOpenTimetableEditor={() => setTimetableOpen(true)}
            onPlayLecture={(lec) => setActiveLecture(lec)}
            onSelectLecture={(lec) => setDetailLecture(lec)}
          />
        )}
        {route === 'timetable' && (
          <TimetableView onOpenTimetableEditor={() => setTimetableOpen(true)} />
        )}
        {route === 'lectures' && (
          <LecturesView
            onPlayLecture={(lec) => setActiveLecture(lec)}
            onSelectLecture={(lec) => setDetailLecture(lec)}
          />
        )}
        {route === 'progress' && <ProgressView />}
        {route === 'platforms' && <PlatformsView />}
      </main>

      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        {NAV_ITEMS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            className={`mobile-nav-item ${route === id ? 'is-active' : ''}`}
            aria-current={route === id ? 'page' : undefined}
            onClick={() => navigateTo(id)}
          >
            <Icon size={18} />
            <span className="mobile-nav-label">{label}</span>
          </button>
        ))}
      </nav>

      <TimetableEditor
        open={timetableOpen}
        onClose={() => setTimetableOpen(false)}
      />
      <ProviderPicker
        lecture={activeLecture}
        onClose={() => setActiveLecture(null)}
      />
      <LectureDetailDrawer
        lecture={detailLecture}
        onClose={() => setDetailLecture(null)}
        onWatch={(lec) => setActiveLecture(lec)}
      />
      <PlatformFormModal
        open={addPlatformOpen}
        editingPlatform={null}
        onClose={() => setAddPlatformOpen(false)}
      />
      <ProfileMenu open={profileOpen} onClose={() => setProfileOpen(false)} />

      {toastMessage && (
        <div className="toast-pill" role="status" aria-live="polite">
          {toastMessage}
        </div>
      )}

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {statusMessage ?? ''}
      </div>
    </div>
  );
};

export function App() {
  return (
    <StudyOSProvider>
      <AppShell />
    </StudyOSProvider>
  );
}

export default App;
