import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getTodayIST } from '../lib/date';
import { STORAGE_KEY, createInitialState } from '../lib/defaults';
import {
  addPlatformRecord,
  applyTimetableRevision,
  reconcileLectureInstances,
  recordProviderVisit,
  recordVisitDate,
  removePlatformRecord,
  restoreDefaultPlatformsRecord,
  restoreDefaultTimetableRecord,
  toggleHolidayOverride,
  toggleLectureCompletion,
  togglePinPlatformRecord,
  updateLectureNotesRecord,
  updatePlatformRecord,
} from '../lib/engine';
import { clearAllState, importStateJson, loadState, saveState } from '../lib/storage';
import type {
  AppRoute,
  LectureMode,
  ProviderId,
  StudyOSState,
  TimetableRevision,
} from '../types/studyos';

interface StudyOSContextValue {
  state: StudyOSState;
  todayIst: string;
  route: AppRoute;
  setRoute: (route: AppRoute) => void;
  isOnline: boolean;
  saveError: string | null;
  recoveryNotice: string | null;
  dismissRecoveryNotice: () => void;
  statusMessage: string | null;
  toastMessage: string | null;
  announceStatus: (msg: string, showToast?: boolean) => void;
  completeOnboarding: (payload: {
    name: string;
    startDate: string;
    mode: LectureMode;
    recordingOffsetDays: number;
    days: TimetableRevision['days'];
  }) => void;
  updateProfileName: (name: string) => void;
  updateTrackingSettings: (payload: {
    startDate: string;
    mode: LectureMode;
    recordingOffsetDays: number;
  }) => void;
  toggleLecture: (instanceId: string) => void;
  launchProvider: (providerId: ProviderId, url: string) => void;
  saveTimetable: (
    draft: Omit<TimetableRevision, 'id' | 'effectiveFrom'>,
    applyToTodayPending: boolean,
  ) => void;
  setHoliday: (dateStr: string, isHoliday: boolean, reason?: string) => void;
  addPlatform: (payload: { name: string; url: string; icon?: string }) => void;
  editPlatform: (
    platformId: string,
    patch: { name?: string; url?: string; icon?: string | undefined },
  ) => void;
  removePlatform: (platformId: string) => void;
  restoreDefaultPlatforms: () => void;
  restoreDefaultTimetable: () => void;
  updateLectureNotes: (instanceId: string, notes: string) => void;
  togglePinPlatform: (platformId: string) => void;
  importBackup: (rawText: string) => { ok: boolean; error?: string };
  resetAll: () => void;
}

const StudyOSContext = createContext<StudyOSContextValue | null>(null);

function bootstrapState(todayIst: string): {
  state: StudyOSState;
  recoveryNotice: string | null;
} {
  const loaded = loadState(todayIst);
  let next = loaded.state;
  if (next.profile.onboardingCompleted) {
    next = recordVisitDate(next, todayIst);
    next = reconcileLectureInstances(next, todayIst);
    saveState(next);
  }
  return { state: next, recoveryNotice: loaded.recoveryNotice };
}

export const StudyOSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [todayIst, setTodayIst] = useState<string>(() => getTodayIST());
  const [boot] = useState(() => bootstrapState(getTodayIST()));
  const [state, setState] = useState<StudyOSState>(boot.state);
  const [recoveryNotice, setRecoveryNotice] = useState<string | null>(boot.recoveryNotice);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [route, setRoute] = useState<AppRoute>('home');
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const announceStatus = useCallback((msg: string, showToast = false) => {
    setStatusMessage(msg);
    if (showToast) {
      setToastMessage(msg);
    }
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 2800);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const commitMutation = useCallback(
    (mutator: (latest: StudyOSState, currentTodayIst: string) => StudyOSState) => {
      const currentToday = getTodayIST();
      setTodayIst(currentToday);

      setState((prev) => {
        const next = mutator(prev, currentToday);
        const res = saveState(next);
        setSaveError(res.ok ? null : res.error);
        return next;
      });
    },
    [],
  );

  const reconcileOnReturn = useCallback(() => {
    const currentToday = getTodayIST();
    setTodayIst(currentToday);
    setState((prev) => {
      if (!prev.profile.onboardingCompleted) return prev;
      let next = recordVisitDate(prev, currentToday);
      next = reconcileLectureInstances(next, currentToday);
      if (next !== prev) {
        const res = saveState(next);
        setSaveError(res.ok ? null : res.error);
      }
      return next;
    });
  }, []);

  const reconcileBackgroundDateChange = useCallback(() => {
    const currentToday = getTodayIST();
    setTodayIst(currentToday);
    setState((prev) => {
      if (!prev.profile.onboardingCompleted) return prev;
      const next = reconcileLectureInstances(prev, currentToday);
      if (next !== prev) {
        const res = saveState(next);
        setSaveError(res.ok ? null : res.error);
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        reconcileOnReturn();
      }
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        const currentToday = getTodayIST();
        const loaded = loadState(currentToday);
        setState(loaded.state);
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('storage', handleStorage);

    const interval = window.setInterval(() => {
      const latestDay = getTodayIST();
      if (latestDay !== todayIst) {
        reconcileBackgroundDateChange();
      }
    }, 60_000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('storage', handleStorage);
      window.clearInterval(interval);
    };
  }, [reconcileOnReturn, reconcileBackgroundDateChange, todayIst]);

  const completeOnboarding = useCallback(
    (payload: {
      name: string;
      startDate: string;
      mode: LectureMode;
      recordingOffsetDays: number;
      days: TimetableRevision['days'];
    }) => {
      commitMutation((_latest, currentToday) => {
        const fresh = createInitialState(currentToday);
        const next: StudyOSState = {
          ...fresh,
          profile: {
            name: payload.name.trim(),
            onboardingCompleted: true,
          },
          settings: {
            timezone: 'Asia/Kolkata',
            startDate: payload.startDate,
            mode: payload.mode,
            recordingOffsetDays: Math.max(1, payload.recordingOffsetDays),
          },
          timetableRevisions: [
            {
              id: `rev-${payload.startDate}-1`,
              effectiveFrom: payload.startDate,
              mode: payload.mode,
              recordingOffsetDays: Math.max(1, payload.recordingOffsetDays),
              days: payload.days,
            },
          ],
          visitDates: [currentToday],
        };
        return reconcileLectureInstances(next, currentToday);
      });
    },
    [commitMutation],
  );

  const updateProfileName = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      if (!trimmed || trimmed.length > 50) return;
      commitMutation((latest) => ({
        ...latest,
        profile: { ...latest.profile, name: trimmed },
      }));
      announceStatus('Profile name updated.');
    },
    [commitMutation, announceStatus],
  );

  const updateTrackingSettings = useCallback(
    (payload: { startDate: string; mode: LectureMode; recordingOffsetDays: number }) => {
      commitMutation((latest, currentToday) => {
        const latestRev = latest.timetableRevisions[latest.timetableRevisions.length - 1];
        const safeOffset = Math.max(1, payload.recordingOffsetDays || latest.settings.recordingOffsetDays || 1);
        const nextState: StudyOSState = {
          ...latest,
          settings: {
            ...latest.settings,
            startDate: payload.startDate,
            mode: payload.mode,
            recordingOffsetDays: safeOffset,
          },
        };
        return applyTimetableRevision(
          nextState,
          {
            mode: payload.mode,
            recordingOffsetDays: safeOffset,
            days: latestRev.days,
          },
          true,
          currentToday,
        );
      });
      announceStatus('Study settings updated.', true);
    },
    [commitMutation, announceStatus],
  );

  const toggleLecture = useCallback(
    (instanceId: string) => {
      commitMutation((latest) => {
        const next = toggleLectureCompletion(latest, instanceId);
        const updated = next.lectureInstances[instanceId];
        if (updated) {
          announceStatus(
            updated.status === 'completed'
              ? `${updated.subject} marked completed.`
              : `${updated.subject} marked pending.`,
          );
        }
        return next;
      });
    },
    [commitMutation, announceStatus],
  );

  const launchProvider = useCallback(
    (providerId: ProviderId, url: string) => {
      commitMutation((latest) => recordProviderVisit(latest, providerId));
      window.open(url, '_blank', 'noopener,noreferrer');
    },
    [commitMutation],
  );

  const saveTimetable = useCallback(
    (
      draft: Omit<TimetableRevision, 'id' | 'effectiveFrom'>,
      applyToTodayPending: boolean,
    ) => {
      commitMutation((latest, currentToday) =>
        applyTimetableRevision(latest, draft, applyToTodayPending, currentToday),
      );
      announceStatus('Timetable saved.');
    },
    [commitMutation, announceStatus],
  );

  const setHoliday = useCallback(
    (dateStr: string, isHoliday: boolean, reason?: string) => {
      commitMutation((latest, currentToday) => {
        const toggled = toggleHolidayOverride(latest, dateStr, isHoliday, reason);
        return reconcileLectureInstances(toggled, currentToday);
      });
      announceStatus(isHoliday ? `Marked ${dateStr} as holiday.` : `Removed holiday for ${dateStr}.`);
    },
    [commitMutation, announceStatus],
  );

  const addPlatform = useCallback(
    (payload: { name: string; url: string; icon?: string }) => {
      commitMutation((latest) => addPlatformRecord(latest, payload));
      announceStatus(`Added ${payload.name.trim()}.`);
    },
    [commitMutation, announceStatus],
  );

  const editPlatform = useCallback(
    (
      platformId: string,
      patch: { name?: string; url?: string; icon?: string | undefined },
    ) => {
      commitMutation((latest) => updatePlatformRecord(latest, platformId, patch));
      announceStatus('Platform updated.');
    },
    [commitMutation, announceStatus],
  );

  const removePlatform = useCallback(
    (platformId: string) => {
      commitMutation((latest) => removePlatformRecord(latest, platformId));
      announceStatus('Platform removed.');
    },
    [commitMutation, announceStatus],
  );

  const restoreDefaultPlatforms = useCallback(() => {
    commitMutation((latest) => restoreDefaultPlatformsRecord(latest));
    announceStatus('Default platforms restored.', true);
  }, [commitMutation, announceStatus]);

  const restoreDefaultTimetable = useCallback(() => {
    commitMutation((latest, currentToday) =>
      restoreDefaultTimetableRecord(latest, currentToday),
    );
    announceStatus('Default timetable restored.', true);
  }, [commitMutation, announceStatus]);

  const updateLectureNotes = useCallback(
    (instanceId: string, notes: string) => {
      commitMutation((latest) => updateLectureNotesRecord(latest, instanceId, notes));
      announceStatus('Lecture notes saved.', true);
    },
    [commitMutation, announceStatus],
  );

  const togglePinPlatform = useCallback(
    (platformId: string) => {
      commitMutation((latest) => togglePinPlatformRecord(latest, platformId));
      announceStatus('Platform pin updated.');
    },
    [commitMutation, announceStatus],
  );

  const importBackup = useCallback(
    (rawText: string): { ok: boolean; error?: string } => {
      const parsed = importStateJson(rawText);
      if (!parsed.ok) {
        return { ok: false, error: parsed.error };
      }
      const currentToday = getTodayIST();
      let next = parsed.state;
      if (next.profile.onboardingCompleted) {
        next = recordVisitDate(next, currentToday);
        next = reconcileLectureInstances(next, currentToday);
      }
      const res = saveState(next);
      setSaveError(res.ok ? null : res.error);
      setState(next);
      setTodayIst(currentToday);
      announceStatus('Backup restored.');
      return { ok: true };
    },
    [announceStatus],
  );

  const resetAll = useCallback(() => {
    const currentToday = getTodayIST();
    const fresh = clearAllState(currentToday);
    setState(fresh);
    setSaveError(null);
    setRoute('home');
    announceStatus('StudyOS data reset.');
  }, [announceStatus]);

  return (
    <StudyOSContext.Provider
      value={{
        state,
        todayIst,
        route,
        setRoute,
        isOnline,
        saveError,
        recoveryNotice,
        dismissRecoveryNotice: () => setRecoveryNotice(null),
        statusMessage,
        toastMessage,
        announceStatus,
        completeOnboarding,
        updateProfileName,
        updateTrackingSettings,
        toggleLecture,
        launchProvider,
        saveTimetable,
        setHoliday,
        addPlatform,
        editPlatform,
        removePlatform,
        restoreDefaultPlatforms,
        restoreDefaultTimetable,
        updateLectureNotes,
        togglePinPlatform,
        importBackup,
        resetAll,
      }}
    >
      {children}
    </StudyOSContext.Provider>
  );
};

export function useStudyOS(): StudyOSContextValue {
  const ctx = useContext(StudyOSContext);
  if (!ctx) throw new Error('useStudyOS must be used inside StudyOSProvider');
  return ctx;
}
