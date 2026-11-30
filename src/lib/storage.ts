import {
  CORRUPT_BACKUP_KEY,
  SCHEMA_VERSION,
  STORAGE_KEY,
  createDefaultPlatforms,
  createInitialState,
} from './defaults';
import { isValidDateString } from './date';
import type { StudyOSState, StudyPlatform } from '../types/studyos';

export interface LoadResult {
  state: StudyOSState;
  recoveryNotice: string | null;
}

export interface SaveResult {
  ok: boolean;
  error: string | null;
}

export function isValidStudyOSState(raw: unknown): raw is StudyOSState {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.schemaVersion !== 'number') return false;
  if (!obj.profile || typeof obj.profile !== 'object') return false;
  const profile = obj.profile as Record<string, unknown>;
  if (typeof profile.name !== 'string' || typeof profile.onboardingCompleted !== 'boolean') {
    return false;
  }
  if (!obj.settings || typeof obj.settings !== 'object') return false;
  const settings = obj.settings as Record<string, unknown>;
  if (
    typeof settings.startDate !== 'string' ||
    !isValidDateString(settings.startDate) ||
    (settings.mode !== 'recorded' && settings.mode !== 'live') ||
    typeof settings.recordingOffsetDays !== 'number'
  ) {
    return false;
  }
  if (!Array.isArray(obj.timetableRevisions) || obj.timetableRevisions.length === 0) {
    return false;
  }
  if (!obj.dateOverrides || typeof obj.dateOverrides !== 'object') return false;
  if (!obj.lectureInstances || typeof obj.lectureInstances !== 'object') return false;
  if (!obj.providerVisits || typeof obj.providerVisits !== 'object') return false;
  if (!Array.isArray(obj.visitDates)) return false;
  return true;
}

function migrateStateToLatest(raw: StudyOSState): StudyOSState {
  let platforms: StudyPlatform[] = Array.isArray(raw.platforms)
    ? raw.platforms
    : createDefaultPlatforms();

  // Backfill lastVisitedAt on matching platform if migrating from v1
  const lastId = raw.providerVisits?.lastVisitedProviderId;
  const lastAt = raw.providerVisits?.lastVisitedAt;
  if (lastId && lastAt) {
    platforms = platforms.map((p) =>
      p.id === lastId && !p.lastVisitedAt ? { ...p, lastVisitedAt: lastAt } : p,
    );
  }

  return {
    ...raw,
    schemaVersion: SCHEMA_VERSION,
    platforms,
  };
}

export function loadState(todayIst: string): LoadResult {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { state: createInitialState(todayIst), recoveryNotice: null };
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isValidStudyOSState(parsed)) {
      window.localStorage.setItem(CORRUPT_BACKUP_KEY, raw);
      return {
        state: createInitialState(todayIst),
        recoveryNotice:
          'Saved data had an invalid structure and was backed up for recovery. Started with clean defaults.',
      };
    }
    return {
      state: migrateStateToLatest(parsed),
      recoveryNotice: null,
    };
  } catch {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        window.localStorage.setItem(CORRUPT_BACKUP_KEY, raw);
      }
    } catch {
      // Ignore storage error during backup
    }
    return {
      state: createInitialState(todayIst),
      recoveryNotice:
        'Could not read saved browser storage. Started with a fresh session.',
    };
  }
}

export function saveState(state: StudyOSState): SaveResult {
  try {
    const serialized = JSON.stringify(state);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    return { ok: true, error: null };
  } catch (err) {
    const message =
      err instanceof Error
        ? `Unable to save changes (${err.name}: ${err.message}). Export a backup JSON to avoid losing data.`
        : 'Unable to save changes to browser storage. Export a backup JSON to avoid losing data.';
    return { ok: false, error: message };
  }
}

export function exportStateJson(state: StudyOSState): string {
  return JSON.stringify(state, null, 2);
}

export function importStateJson(
  rawText: string,
): { ok: true; state: StudyOSState } | { ok: false; error: string } {
  try {
    const parsed: unknown = JSON.parse(rawText);
    if (!isValidStudyOSState(parsed)) {
      return {
        ok: false,
        error: 'Invalid StudyOS backup file. Existing data was not modified.',
      };
    }
    return { ok: true, state: migrateStateToLatest(parsed) };
  } catch {
    return {
      ok: false,
      error: 'Could not parse JSON file. Existing data was not modified.',
    };
  }
}

export function clearAllState(todayIst: string): StudyOSState {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
  return createInitialState(todayIst);
}
