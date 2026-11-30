import {
  addDays,
  diffDays,
  formatShortDate,
  formatTime12h,
  getTodayIST,
  getWeekEndSunday,
  getWeekStartMonday,
  getWeekdayKey,
} from './date';
import {
  createDefaultDays,
  createDefaultPlatforms,
  WEEKDAY_ORDER,
  WEEKDAY_SHORT,
} from './defaults';
import type {
  LectureInstance,
  LectureMode,
  ProviderId,
  StudyOSState,
  StudyPlatform,
  TimetableRevision,
} from '../types/studyos';

export function computeDueDate(
  originalDate: string,
  mode: LectureMode,
  offsetDays: number,
): string {
  if (mode === 'live') return originalDate;
  const safeOffset = Math.max(0, Math.floor(offsetDays));
  return addDays(originalDate, safeOffset);
}

export function getRevisionForDate(
  revisions: TimetableRevision[],
  originalDate: string,
): TimetableRevision {
  const sorted = [...revisions].sort((a, b) =>
    a.effectiveFrom.localeCompare(b.effectiveFrom),
  );
  let active = sorted[0];
  for (const rev of sorted) {
    if (rev.effectiveFrom <= originalDate) {
      active = rev;
    }
  }
  return active;
}

/**
 * Generates and reconciles lecture instances from settings.startDate through
 * max(todayIst + horizonDays, currentWeekSunday) without duplicating existing
 * instances or mutating completed/cancelled records.
 */
export function reconcileLectureInstances(
  state: StudyOSState,
  todayIst: string,
  horizonDays = 7,
): StudyOSState {
  const startDate = state.settings.startDate;
  const horizonEnd = addDays(todayIst, horizonDays);
  const weekEnd = getWeekEndSunday(todayIst);
  const [y, m] = todayIst.split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const monthEnd = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(
    daysInMonth,
  ).padStart(2, '0')}`;
  let endDate = horizonEnd > weekEnd ? horizonEnd : weekEnd;
  if (monthEnd > endDate) endDate = monthEnd;

  if (startDate > endDate) {
    return state;
  }

  const nextInstances: Record<string, LectureInstance> = {
    ...state.lectureInstances,
  };
  let changed = false;

  // Iterate calendar days from startDate through endDate
  const totalDays = diffDays(startDate, endDate);
  for (let i = 0; i <= totalDays; i++) {
    const originalDate = addDays(startDate, i);
    const rev = getRevisionForDate(state.timetableRevisions, originalDate);
    const weekday = getWeekdayKey(originalDate);
    const daySchedule = rev.days[weekday];
    const isHoliday = Boolean(state.dateOverrides[originalDate]?.isHoliday);

    if (!daySchedule || daySchedule.isRestDay) {
      continue;
    }

    for (const slot of daySchedule.slots) {
      const id = `${originalDate}::${slot.id}`;
      const dueDate = computeDueDate(
        originalDate,
        rev.mode,
        rev.recordingOffsetDays,
      );
      const existing = nextInstances[id];

      if (!existing) {
        nextInstances[id] = {
          id,
          originalDate,
          dueDate,
          slotId: slot.id,
          subject: slot.subject,
          originalTime: slot.startTime,
          durationMinutes: slot.durationMinutes,
          modeSnapshot: rev.mode,
          offsetDaysSnapshot: rev.mode === 'live' ? 0 : rev.recordingOffsetDays,
          status: isHoliday ? 'cancelled' : 'pending',
          completedAt: null,
        };
        changed = true;
      } else if (existing.status === 'pending' && isHoliday) {
        nextInstances[id] = {
          ...existing,
          status: 'cancelled',
        };
        changed = true;
      }
    }
  }

  const updated: StudyOSState = changed
    ? { ...state, lectureInstances: nextInstances }
    : state;

  return syncBacklogSession(updated, todayIst);
}

export function syncBacklogSession(
  state: StudyOSState,
  todayIst: string,
): StudyOSState {
  const overduePendingIds = Object.values(state.lectureInstances)
    .filter((inst) => inst.status === 'pending' && inst.dueDate < todayIst)
    .sort((a, b) => {
      const cmp = a.originalDate.localeCompare(b.originalDate);
      return cmp !== 0 ? cmp : a.originalTime.localeCompare(b.originalTime);
    })
    .map((inst) => inst.id);

  const existing = state.backlogSession;
  if (!existing || existing.date !== todayIst) {
    return {
      ...state,
      backlogSession: {
        date: todayIst,
        lectureIds: overduePendingIds,
      },
    };
  }

  // Add any newly discovered overdue pending IDs without dropping already-completed ones from today's cohort
  const known = new Set(existing.lectureIds);
  const additions = overduePendingIds.filter((id) => !known.has(id));
  if (additions.length === 0) return state;

  return {
    ...state,
    backlogSession: {
      date: todayIst,
      lectureIds: [...existing.lectureIds, ...additions],
    },
  };
}

export function applyTimetableRevision(
  state: StudyOSState,
  draft: Omit<TimetableRevision, 'id' | 'effectiveFrom'>,
  applyToTodayPending: boolean,
  todayIst: string,
): StudyOSState {
  const safeOffset = draft.mode === 'live' ? 0 : Math.max(0, Math.floor(draft.recordingOffsetDays));
  const minSourceDateForToday =
    draft.mode === 'recorded' ? addDays(todayIst, -safeOffset) : todayIst;
  const clampedTodaySource =
    minSourceDateForToday < state.settings.startDate
      ? state.settings.startDate
      : minSourceDateForToday;

  const effectiveFrom = applyToTodayPending
    ? clampedTodaySource
    : addDays(todayIst, 1);

  const newRevision: TimetableRevision = {
    ...draft,
    recordingOffsetDays: safeOffset,
    id: `rev-${effectiveFrom}-${Date.now()}`,
    effectiveFrom,
  };

  // Replace any existing revisions at or after effectiveFrom, keep earlier historical revisions
  const filteredRevisions = state.timetableRevisions.filter(
    (r) => r.effectiveFrom < effectiveFrom,
  );
  const nextRevisions = [...filteredRevisions, newRevision];

  // Preserve completed, cancelled, genuine historical backlogs (dueDate < todayIst),
  // and today's pending instances if applyToTodayPending is false.
  const cutoffDueDate = applyToTodayPending ? todayIst : addDays(todayIst, 1);
  const nextInstances: Record<string, LectureInstance> = {};
  for (const [id, inst] of Object.entries(state.lectureInstances)) {
    const mustPreserve =
      inst.status === 'completed' ||
      inst.status === 'cancelled' ||
      (inst.status === 'pending' && inst.dueDate < cutoffDueDate);

    if (mustPreserve) {
      nextInstances[id] = inst;
    }
  }

  const updated: StudyOSState = {
    ...state,
    settings: {
      ...state.settings,
      mode: draft.mode,
      recordingOffsetDays: safeOffset,
    },
    timetableRevisions: nextRevisions,
    lectureInstances: nextInstances,
  };

  return reconcileLectureInstances(updated, todayIst);
}

export function toggleHolidayOverride(
  state: StudyOSState,
  dateStr: string,
  isHoliday: boolean,
  reason = 'Holiday',
): StudyOSState {
  const nextOverrides = { ...state.dateOverrides };
  if (isHoliday) {
    nextOverrides[dateStr] = { isHoliday: true, reason };
  } else {
    delete nextOverrides[dateStr];
  }

  const nextInstances: Record<string, LectureInstance> = {};
  for (const [id, inst] of Object.entries(state.lectureInstances)) {
    if (inst.originalDate === dateStr) {
      if (isHoliday && inst.status === 'pending') {
        nextInstances[id] = { ...inst, status: 'cancelled' };
      } else if (!isHoliday && inst.status === 'cancelled') {
        nextInstances[id] = { ...inst, status: 'pending' };
      } else {
        nextInstances[id] = inst;
      }
    } else {
      nextInstances[id] = inst;
    }
  }

  return {
    ...state,
    dateOverrides: nextOverrides,
    lectureInstances: nextInstances,
  };
}

export function toggleLectureCompletion(
  state: StudyOSState,
  instanceId: string,
  nowIso: string = new Date().toISOString(),
): StudyOSState {
  const existing = state.lectureInstances[instanceId];
  if (!existing || existing.status === 'cancelled') return state;

  const isCompleted = existing.status === 'completed';
  return {
    ...state,
    lectureInstances: {
      ...state.lectureInstances,
      [instanceId]: {
        ...existing,
        status: isCompleted ? 'pending' : 'completed',
        completedAt: isCompleted ? null : nowIso,
      },
    },
  };
}

export function recordVisitDate(state: StudyOSState, todayIst: string): StudyOSState {
  if (state.visitDates.includes(todayIst)) {
    return state;
  }
  const nextDates = [...state.visitDates, todayIst].sort();
  return {
    ...state,
    visitDates: nextDates,
  };
}

export function recordProviderVisit(
  state: StudyOSState,
  providerId: ProviderId,
  nowIso: string = new Date().toISOString(),
): StudyOSState {
  const nextPlatforms = state.platforms.map((p) =>
    p.id === providerId ? { ...p, lastVisitedAt: nowIso } : p,
  );
  return {
    ...state,
    platforms: nextPlatforms,
    providerVisits: {
      lastVisitedProviderId: providerId,
      lastVisitedAt: nowIso,
      history: [...state.providerVisits.history, { providerId, visitedAt: nowIso }].slice(-100),
    },
  };
}

export function getBacklogAndTodayLectures(
  state: StudyOSState,
  selectedDateIst: string,
  todayIst: string,
): { backlog: LectureInstance[]; scheduled: LectureInstance[] } {
  const all = Object.values(state.lectureInstances).filter(
    (inst) => inst.status !== 'cancelled',
  );

  const backlog =
    selectedDateIst === todayIst
      ? all
          .filter((inst) => inst.status === 'pending' && inst.dueDate < todayIst)
          .sort((a, b) => {
            const dateCmp = a.dueDate.localeCompare(b.dueDate);
            if (dateCmp !== 0) return dateCmp;
            return a.originalTime.localeCompare(b.originalTime);
          })
      : [];

  const scheduled = all
    .filter((inst) => inst.dueDate === selectedDateIst)
    .sort((a, b) => a.originalTime.localeCompare(b.originalTime));

  return { backlog, scheduled };
}

export function getBatchProgress(
  state: StudyOSState,
  todayIst: string,
): { completed: number; total: number; percentage: number } {
  const dueInstances = Object.values(state.lectureInstances).filter(
    (inst) =>
      inst.status !== 'cancelled' &&
      inst.originalDate >= state.settings.startDate &&
      inst.dueDate <= todayIst,
  );
  const total = dueInstances.length;
  const completed = dueInstances.filter((inst) => inst.status === 'completed').length;
  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { completed, total, percentage };
}

export function getWeeklyProgress(
  state: StudyOSState,
  weekAnchorDate: string,
): {
  weekStart: string;
  weekEnd: string;
  completed: number;
  total: number;
  percentage: number;
} {
  const weekStart = getWeekStartMonday(weekAnchorDate);
  const weekEnd = getWeekEndSunday(weekAnchorDate);

  const weekInstances = Object.values(state.lectureInstances).filter(
    (inst) =>
      inst.status !== 'cancelled' &&
      inst.dueDate >= weekStart &&
      inst.dueDate <= weekEnd,
  );

  const total = weekInstances.length;
  const completed = weekInstances.filter((inst) => inst.status === 'completed').length;
  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { weekStart, weekEnd, completed, total, percentage };
}

export interface StreakDayCell {
  date: string;
  visited: boolean;
  isToday: boolean;
}

export function getStreakSummary(
  state: StudyOSState,
  todayIst: string,
): {
  currentStreak: number;
  longestStreak: number;
  last7Days: StreakDayCell[];
} {
  const visitSet = new Set(state.visitDates);

  // Current streak: count backwards from todayIst (or yesterday if today not yet recorded)
  let currentStreak = 0;
  let cursor = visitSet.has(todayIst) ? todayIst : addDays(todayIst, -1);
  while (visitSet.has(cursor)) {
    currentStreak += 1;
    cursor = addDays(cursor, -1);
  }

  // Longest streak across all recorded visitDates
  const sortedDates = [...visitSet].sort();
  let longestStreak = 0;
  let run = 0;
  for (let i = 0; i < sortedDates.length; i++) {
    if (i === 0 || diffDays(sortedDates[i - 1], sortedDates[i]) === 1) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longestStreak) longestStreak = run;
  }

  const last7Days: StreakDayCell[] = [];
  for (let offset = -6; offset <= 0; offset++) {
    const d = addDays(todayIst, offset);
    last7Days.push({
      date: d,
      visited: visitSet.has(d),
      isToday: d === todayIst,
    });
  }

  return { currentStreak, longestStreak, last7Days };
}

export function getSubjectBreakdown(
  state: StudyOSState,
  todayIst: string,
): Array<{ subject: string; completed: number; total: number; percentage: number }> {
  const map = new Map<string, { completed: number; total: number }>();

  for (const inst of Object.values(state.lectureInstances)) {
    if (inst.status === 'cancelled' || inst.dueDate > todayIst) continue;
    const entry = map.get(inst.subject) ?? { completed: 0, total: 0 };
    entry.total += 1;
    if (inst.status === 'completed') entry.completed += 1;
    map.set(inst.subject, entry);
  }

  return Array.from(map.entries())
    .map(([subject, counts]) => ({
      subject,
      completed: counts.completed,
      total: counts.total,
      percentage: counts.total === 0 ? 0 : Math.round((counts.completed / counts.total) * 100),
    }))
    .sort((a, b) => a.subject.localeCompare(b.subject));
}

export function getWeeklyHistory(
  state: StudyOSState,
  todayIst: string,
): Array<{
  weekStart: string;
  weekEnd: string;
  completed: number;
  total: number;
  percentage: number;
}> {
  const startWeek = getWeekStartMonday(state.settings.startDate);
  const currentWeek = getWeekStartMonday(todayIst);
  const weeks: Array<{
    weekStart: string;
    weekEnd: string;
    completed: number;
    total: number;
    percentage: number;
  }> = [];

  let cursor = currentWeek;
  let guard = 0;
  while (cursor >= startWeek && guard < 26) {
    weeks.push(getWeeklyProgress(state, cursor));
    cursor = addDays(cursor, -7);
    guard += 1;
  }
  return weeks;
}

export function getOrderedProviders(state: StudyOSState): StudyPlatform[] {
  const visible = (state.platforms ?? []).filter((p) => !p.isHidden);
  const lastId = state.providerVisits.lastVisitedProviderId;

  const first = lastId ? visible.find((p) => p.id === lastId) : undefined;
  const rest = visible.filter((p) => p.id !== lastId);
  const pinned = rest.filter((p) => p.isPinned);
  const unpinned = rest.filter((p) => !p.isPinned);

  return first ? [first, ...pinned, ...unpinned] : [...pinned, ...unpinned];
}

export function togglePinPlatformRecord(
  state: StudyOSState,
  platformId: string,
  nowIso: string = new Date().toISOString(),
): StudyOSState {
  return {
    ...state,
    platforms: state.platforms.map((p) =>
      p.id === platformId ? { ...p, isPinned: !p.isPinned, updatedAt: nowIso } : p,
    ),
  };
}

export function updateLectureNotesRecord(
  state: StudyOSState,
  instanceId: string,
  notes: string,
): StudyOSState {
  const existing = state.lectureInstances[instanceId];
  if (!existing) return state;
  const trimmed = notes.trim();
  return {
    ...state,
    lectureInstances: {
      ...state.lectureInstances,
      [instanceId]: {
        ...existing,
        notes: trimmed || undefined,
      },
    },
  };
}

export function restoreDefaultTimetableRecord(
  state: StudyOSState,
  todayIst: string,
): StudyOSState {
  const latest = state.timetableRevisions[state.timetableRevisions.length - 1];
  return applyTimetableRevision(
    state,
    {
      mode: latest.mode,
      recordingOffsetDays: latest.recordingOffsetDays,
      days: createDefaultDays(),
    },
    true,
    todayIst,
  );
}

export function addPlatformRecord(
  state: StudyOSState,
  payload: { name: string; url: string; icon?: string },
  nowIso: string = new Date().toISOString(),
): StudyOSState {
  const newPlatform: StudyPlatform = {
    id: `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: payload.name.trim(),
    url: payload.url,
    icon: payload.icon,
    isDefault: false,
    isHidden: false,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  return {
    ...state,
    platforms: [...state.platforms, newPlatform],
  };
}

export function updatePlatformRecord(
  state: StudyOSState,
  platformId: string,
  patch: { name?: string; url?: string; icon?: string | undefined },
  nowIso: string = new Date().toISOString(),
): StudyOSState {
  return {
    ...state,
    platforms: state.platforms.map((p) =>
      p.id === platformId
        ? {
            ...p,
            ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
            ...(patch.url !== undefined ? { url: patch.url } : {}),
            ...('icon' in patch ? { icon: patch.icon } : {}),
            updatedAt: nowIso,
          }
        : p,
    ),
  };
}

export function removePlatformRecord(
  state: StudyOSState,
  platformId: string,
  nowIso: string = new Date().toISOString(),
): StudyOSState {
  const target = state.platforms.find((p) => p.id === platformId);
  if (!target) return state;

  const nextPlatforms = target.isDefault
    ? state.platforms.map((p) =>
        p.id === platformId ? { ...p, isHidden: true, updatedAt: nowIso } : p,
      )
    : state.platforms.filter((p) => p.id !== platformId);

  let nextLastId = state.providerVisits.lastVisitedProviderId;
  let nextLastAt = state.providerVisits.lastVisitedAt;
  if (nextLastId === platformId) {
    const remainingVisited = nextPlatforms
      .filter((p) => !p.isHidden && p.lastVisitedAt)
      .sort((a, b) => (b.lastVisitedAt ?? '').localeCompare(a.lastVisitedAt ?? ''));
    nextLastId = remainingVisited[0]?.id ?? null;
    nextLastAt = remainingVisited[0]?.lastVisitedAt ?? null;
  }

  return {
    ...state,
    platforms: nextPlatforms,
    providerVisits: {
      ...state.providerVisits,
      lastVisitedProviderId: nextLastId,
      lastVisitedAt: nextLastAt,
    },
  };
}

export function restoreDefaultPlatformsRecord(
  state: StudyOSState,
  nowIso: string = new Date().toISOString(),
): StudyOSState {
  const defaults = createDefaultPlatforms(nowIso);
  const byId = new Map(state.platforms.map((p) => [p.id, p]));
  const nextPlatforms: StudyPlatform[] = [];

  for (const def of defaults) {
    const existing = byId.get(def.id);
    if (existing) {
      nextPlatforms.push({ ...existing, isHidden: false, updatedAt: nowIso });
      byId.delete(def.id);
    } else {
      nextPlatforms.push(def);
    }
  }

  // Append any custom platforms without touching them
  for (const leftover of state.platforms) {
    if (!leftover.isDefault) {
      nextPlatforms.push(leftover);
    }
  }

  return {
    ...state,
    platforms: nextPlatforms,
  };
}

export interface DailyWeekBar {
  date: string;
  dayShort: string;
  scheduled: number;
  completed: number;
}

export function getDailyWeekScheduleBars(
  state: StudyOSState,
  weekAnchorDate: string,
): DailyWeekBar[] {
  const weekStart = getWeekStartMonday(weekAnchorDate);
  const shortLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const bars: DailyWeekBar[] = [];

  for (let i = 0; i < 7; i++) {
    const date = addDays(weekStart, i);
    const dayInstances = Object.values(state.lectureInstances).filter(
      (inst) => inst.status !== 'cancelled' && inst.dueDate === date,
    );
    bars.push({
      date,
      dayShort: shortLabels[i],
      scheduled: dayInstances.length,
      completed: dayInstances.filter((inst) => inst.status === 'completed').length,
    });
  }
  return bars;
}

export interface ActivityCell {
  date: string;
  visited: boolean;
  completedCount: number;
  level: 0 | 1 | 2 | 3;
}

export function getDailyActivityCells(
  state: StudyOSState,
  todayIst: string,
  daysCount: number,
): ActivityCell[] {
  const visitSet = new Set(state.visitDates);
  const completedByDate = new Map<string, number>();

  for (const inst of Object.values(state.lectureInstances)) {
    if (inst.status === 'completed' && inst.completedAt) {
      const completedIst = getTodayIST(new Date(inst.completedAt));
      completedByDate.set(completedIst, (completedByDate.get(completedIst) ?? 0) + 1);
    }
  }

  const cells: ActivityCell[] = [];
  for (let offset = -(daysCount - 1); offset <= 0; offset++) {
    const date = addDays(todayIst, offset);
    const visited = visitSet.has(date);
    const completedCount = completedByDate.get(date) ?? 0;
    let level: 0 | 1 | 2 | 3 = 0;
    if (completedCount >= 3) level = 3;
    else if (completedCount >= 2) level = 2;
    else if (completedCount === 1) level = 1;
    cells.push({ date, visited, completedCount, level });
  }
  return cells;
}

export function getNextUpLecture(
  state: StudyOSState,
  todayIst: string,
): LectureInstance | null {
  const { backlog, scheduled } = getBacklogAndTodayLectures(state, todayIst, todayIst);
  if (backlog.length > 0) return backlog[0];
  const pendingToday = scheduled.find((l) => l.status === 'pending');
  return pendingToday ?? null;
}

export function getNextScheduledStudyDate(
  state: StudyOSState,
  todayIst: string,
): string | null {
  const futurePending = Object.values(state.lectureInstances)
    .filter((l) => l.status === 'pending' && l.dueDate > todayIst)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  return futurePending[0]?.dueDate ?? null;
}

export function getSmartStudyStatus(
  state: StudyOSState,
  todayIst: string,
): string {
  const { backlog, scheduled } = getBacklogAndTodayLectures(state, todayIst, todayIst);
  if (backlog.length > 0) {
    return `You have ${backlog.length} missed ${
      backlog.length === 1 ? 'lecture' : 'lectures'
    } to catch up on.`;
  }
  const pendingToday = scheduled.filter((l) => l.status === 'pending');
  if (pendingToday.length > 0) {
    return `You have ${pendingToday.length} ${
      pendingToday.length === 1 ? 'lecture' : 'lectures'
    } today · Next at ${formatTime12h(pendingToday[0].originalTime)}.`;
  }
  if (scheduled.length > 0) {
    return "Today's lectures are complete.";
  }
  return 'No lectures scheduled today.';
}

export function getAllTrackedLectures(state: StudyOSState): LectureInstance[] {
  return Object.values(state.lectureInstances)
    .filter((l) => l.status !== 'cancelled')
    .sort((a, b) => {
      const dateCmp = a.dueDate.localeCompare(b.dueDate);
      if (dateCmp !== 0) return dateCmp;
      return a.originalTime.localeCompare(b.originalTime);
    });
}

export function calculateProgress(completed: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((completed / total) * 100)));
}

export function getBacklogCohortProgress(
  state: StudyOSState,
  todayIst: string,
): {
  items: LectureInstance[];
  cleared: number;
  total: number;
  percentage: number;
} {
  const session = state.backlogSession;
  let cohortIds: string[];
  if (session && session.date === todayIst) {
    cohortIds = session.lectureIds;
  } else {
    cohortIds = Object.values(state.lectureInstances)
      .filter((l) => l.status === 'pending' && l.dueDate < todayIst)
      .map((l) => l.id);
  }

  const items = cohortIds
    .map((id) => state.lectureInstances[id])
    .filter((inst): inst is LectureInstance => Boolean(inst && inst.status !== 'cancelled'))
    .sort((a, b) => {
      const cmp = a.originalDate.localeCompare(b.originalDate);
      return cmp !== 0 ? cmp : a.originalTime.localeCompare(b.originalTime);
    });

  const total = items.length;
  const cleared = items.filter((inst) => inst.status === 'completed').length;
  return {
    items,
    cleared,
    total,
    percentage: calculateProgress(cleared, total),
  };
}

export function getTimetableSummaryStats(state: StudyOSState): {
  lecturesPerWeek: number;
  studyDays: number;
  restDays: number;
  restDayNames: string[];
} {
  const rev = state.timetableRevisions[state.timetableRevisions.length - 1];
  let lecturesPerWeek = 0;
  let studyDays = 0;
  let restDays = 0;
  const restDayNames: string[] = [];

  for (const dayKey of WEEKDAY_ORDER) {
    const day = rev.days[dayKey];
    if (!day || day.isRestDay || day.slots.length === 0) {
      restDays += 1;
      restDayNames.push(WEEKDAY_SHORT[dayKey]);
    } else {
      studyDays += 1;
      lecturesPerWeek += day.slots.length;
    }
  }

  return { lecturesPerWeek, studyDays, restDays, restDayNames };
}

export interface PeriodDailyBar {
  date: string;
  label: string;
  scheduled: number;
  completed: number;
  percentage: number;
}

export function getPeriodProgressStats(
  state: StudyOSState,
  period: 'week' | 'month',
  todayIst: string,
): {
  startDate: string;
  endDate: string;
  completed: number;
  total: number;
  remaining: number;
  percentage: number;
  subjects: Array<{ subject: string; completed: number; total: number; percentage: number }>;
  dailyBars: PeriodDailyBar[];
} {
  let startDate: string;
  let endDate: string;

  if (period === 'week') {
    startDate = getWeekStartMonday(todayIst);
    endDate = getWeekEndSunday(todayIst);
  } else {
    const [y, m] = todayIst.split('-').map(Number);
    const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
    startDate = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-01`;
    endDate = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(
      daysInMonth,
    ).padStart(2, '0')}`;
  }

  const periodInstances = Object.values(state.lectureInstances).filter(
    (inst) =>
      inst.status !== 'cancelled' &&
      inst.dueDate >= startDate &&
      inst.dueDate <= endDate,
  );

  const total = periodInstances.length;
  const completed = periodInstances.filter((inst) => inst.status === 'completed').length;
  const remaining = Math.max(0, total - completed);
  const percentage = calculateProgress(completed, total);

  // Subject breakdown in period (include all active timetable subjects so 0/1 also appears)
  const subjectMap = new Map<string, { completed: number; total: number }>();
  const latestRev = state.timetableRevisions[state.timetableRevisions.length - 1];
  for (const dayKey of WEEKDAY_ORDER) {
    const d = latestRev.days[dayKey];
    if (!d || d.isRestDay) continue;
    for (const slot of d.slots) {
      if (!subjectMap.has(slot.subject)) {
        subjectMap.set(slot.subject, { completed: 0, total: 0 });
      }
    }
  }
  for (const inst of periodInstances) {
    const entry = subjectMap.get(inst.subject) ?? { completed: 0, total: 0 };
    entry.total += 1;
    if (inst.status === 'completed') entry.completed += 1;
    subjectMap.set(inst.subject, entry);
  }

  const subjects = Array.from(subjectMap.entries())
    .map(([subject, counts]) => ({
      subject,
      completed: counts.completed,
      total: counts.total,
      percentage: calculateProgress(counts.completed, counts.total),
    }))
    .sort((a, b) => b.percentage - a.percentage || a.subject.localeCompare(b.subject));

  const totalDays = diffDays(startDate, endDate) + 1;
  const shortWeekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const dailyBars: PeriodDailyBar[] = [];

  for (let i = 0; i < totalDays; i++) {
    const d = addDays(startDate, i);
    const dayItems = periodInstances.filter((inst) => inst.dueDate === d);
    const daySched = dayItems.length;
    const dayComp = dayItems.filter((inst) => inst.status === 'completed').length;
    const label = period === 'week' ? shortWeekdays[i] : String(Number(d.split('-')[2]));
    dailyBars.push({
      date: d,
      label,
      scheduled: daySched,
      completed: dayComp,
      percentage: calculateProgress(dayComp, daySched),
    });
  }

  return {
    startDate,
    endDate,
    completed,
    total,
    remaining,
    percentage,
    subjects,
    dailyBars,
  };
}
export function getStudyInsights(
  state: StudyOSState,
  todayIst: string,
): string[] {
  const insights: string[] = [];
  const { backlog } = getBacklogAndTodayLectures(state, todayIst, todayIst);
  const weekly = getWeeklyProgress(state, todayIst);
  const subjects = getSubjectBreakdown(state, todayIst);

  if (backlog.length > 0) {
    insights.push(
      `Your oldest pending lecture is ${backlog[0].subject} (${formatShortDate(
        backlog[0].originalDate,
      )}).`,
    );
  } else {
    insights.push("You're currently caught up with no overdue backlog.");
  }

  if (weekly.total > 0) {
    insights.push(
      `You completed ${weekly.completed} of ${weekly.total} due lectures this week.`,
    );
  }

  const pendingBySubject = subjects
    .map((s) => ({ subject: s.subject, pending: s.total - s.completed }))
    .filter((s) => s.pending > 0)
    .sort((a, b) => b.pending - a.pending);

  if (pendingBySubject.length > 0) {
    insights.push(
      `${pendingBySubject[0].subject} has the most pending lectures (${pendingBySubject[0].pending}).`,
    );
  }

  const weekStart = getWeekStartMonday(todayIst);
  const weekEnd = getWeekEndSunday(todayIst);
  const studyDaysThisWeek = new Set(
    Object.values(state.lectureInstances)
      .filter((l) => l.status === 'completed' && l.completedAt)
      .map((l) => getTodayIST(new Date(l.completedAt!)))
      .filter((d) => d >= weekStart && d <= weekEnd),
  ).size;

  if (studyDaysThisWeek > 0) {
    insights.push(
      `You completed lectures on ${studyDaysThisWeek} ${
        studyDaysThisWeek === 1 ? 'day' : 'days'
      } this week.`,
    );
  }

  return insights;
}
