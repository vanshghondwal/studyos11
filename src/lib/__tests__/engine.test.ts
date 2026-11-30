import { describe, expect, it } from 'vitest';
import {
  format12PartsToTime24,
  formatTime12h,
  parseTime24To12Parts,
} from '../date';
import { createInitialState } from '../defaults';
import {
  addPlatformRecord,
  applyTimetableRevision,
  calculateProgress,
  getAllTrackedLectures,
  getBacklogAndTodayLectures,
  getBacklogCohortProgress,
  getBatchProgress,
  getDailyActivityCells,
  getNextUpLecture,
  getOrderedProviders,
  getPeriodProgressStats,
  getSmartStudyStatus,
  getStreakSummary,
  getStudyInsights,
  getTimetableSummaryStats,
  getWeeklyProgress,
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
} from '../engine';
import {
  isDuplicatePlatformUrl,
  normalizeAndValidatePlatformUrl,
} from '../platforms';
import { exportStateJson, importStateJson } from '../storage';

describe('StudyOS Lecture & Progress Engine (PRD Acceptance Tests)', () => {
  it('AT-2: Monday live schedule yields BST 17:00 and Accountancy 20:00; recorded offset 1 maps to Tuesday', () => {
    // 2026-11-23 is a Monday
    const monday = '2026-11-23';
    const tuesday = '2026-11-24';

    // Live mode
    const liveState = createInitialState(monday);
    liveState.settings.mode = 'live';
    liveState.settings.recordingOffsetDays = 0;
    liveState.timetableRevisions[0].mode = 'live';
    liveState.timetableRevisions[0].recordingOffsetDays = 0;

    const reconciledLive = reconcileLectureInstances(liveState, monday);
    const mondayLive = getBacklogAndTodayLectures(reconciledLive, monday, monday);
    expect(mondayLive.scheduled.map((s) => `${s.subject}@${s.originalTime}`)).toEqual([
      'Business Studies (BST)@17:00',
      'Accountancy@20:00',
    ]);

    // Recorded mode (offset 1)
    const recState = createInitialState(monday);
    const reconciledRec = reconcileLectureInstances(recState, tuesday);
    const mondayRec = getBacklogAndTodayLectures(reconciledRec, monday, monday);
    expect(mondayRec.scheduled).toHaveLength(0);

    const tuesdayRec = getBacklogAndTodayLectures(reconciledRec, tuesday, tuesday);
    expect(tuesdayRec.scheduled.map((s) => `${s.subject}@${s.originalDate}`)).toEqual([
      `Business Studies (BST)@${monday}`,
      `Accountancy@${monday}`,
    ]);
  });

  it('AT-3: Missed Monday-due lecture appears once in backlog before Tuesday-due lectures and clears on completion', () => {
    const sundayStart = '2026-11-22';
    const monday = '2026-11-23';
    const tuesday = '2026-11-24';
    const wednesday = '2026-11-25';

    // Live mode so Monday classes are due Monday
    let state = createInitialState(sundayStart);
    state.settings.mode = 'live';
    state.settings.recordingOffsetDays = 0;
    state.timetableRevisions[0].mode = 'live';
    state.timetableRevisions[0].recordingOffsetDays = 0;

    state = reconcileLectureInstances(state, wednesday);
    const wedView = getBacklogAndTodayLectures(state, wednesday, wednesday);

    // Backlog should have Monday (2) then Tuesday (2), 4 total, no duplicates
    expect(wedView.backlog).toHaveLength(4);
    expect(wedView.backlog[0].dueDate).toBe(monday);
    expect(wedView.backlog[2].dueDate).toBe(tuesday);

    // Complete first Monday lecture
    const firstId = wedView.backlog[0].id;
    state = toggleLectureCompletion(state, firstId, '2026-11-25T10:00:00Z');
    const afterComplete = getBacklogAndTodayLectures(state, wednesday, wednesday);
    expect(afterComplete.backlog).toHaveLength(3);
    expect(afterComplete.backlog.find((l) => l.id === firstId)).toBeUndefined();
  });

  it('AT-4: Saturday recordings appear Sunday with offset 1; no invented Sunday original class', () => {
    const saturday = '2026-11-28';
    const sunday = '2026-11-29';

    const state = reconcileLectureInstances(createInitialState(saturday), sunday);
    const sundayView = getBacklogAndTodayLectures(state, sunday, sunday);

    expect(sundayView.scheduled).toHaveLength(2);
    expect(sundayView.scheduled.every((l) => l.originalDate === saturday)).toBe(true);
    expect(
      Object.values(state.lectureInstances).some((l) => l.originalDate === sunday),
    ).toBe(false);
  });

  it('AT-5: Completion updates batch and weekly counts; undo reverses counts', () => {
    const monday = '2026-11-23';
    let state = createInitialState(monday);
    state.settings.mode = 'live';
    state.settings.recordingOffsetDays = 0;
    state.timetableRevisions[0].mode = 'live';
    state.timetableRevisions[0].recordingOffsetDays = 0;

    state = reconcileLectureInstances(state, monday);
    const beforeBatch = getBatchProgress(state, monday);
    const beforeWeek = getWeeklyProgress(state, monday);

    expect(beforeBatch).toEqual({ completed: 0, total: 2, percentage: 0 });
    expect(beforeWeek.completed).toBe(0);
    expect(beforeWeek.total).toBe(12);

    const firstId = Object.keys(state.lectureInstances)[0];
    state = toggleLectureCompletion(state, firstId);

    expect(getBatchProgress(state, monday)).toEqual({
      completed: 1,
      total: 2,
      percentage: 50,
    });
    expect(getWeeklyProgress(state, monday).completed).toBe(1);

    // Undo
    state = toggleLectureCompletion(state, firstId);
    expect(getBatchProgress(state, monday)).toEqual({
      completed: 0,
      total: 2,
      percentage: 0,
    });
    expect(getWeeklyProgress(state, monday).completed).toBe(0);
  });

  it('AT-6: Launch provider B then A moves A first and tags only A as Last Visited', () => {
    let state = createInitialState('2026-11-28');
    state = recordProviderVisit(state, 'rolexcoderz', '2026-11-28T10:00:00Z');
    state = recordProviderVisit(state, 'learnxpw', '2026-11-28T11:00:00Z');

    const ordered = getOrderedProviders(state);
    expect(ordered[0].id).toBe('learnxpw');
    expect(state.providerVisits.lastVisitedProviderId).toBe('learnxpw');
  });

  it('AT-7: Timetable edit preserves past completion and does not duplicate instances', () => {
    const monday = '2026-11-23';
    const tuesday = '2026-11-24';

    let state = createInitialState(monday);
    state.settings.mode = 'live';
    state.settings.recordingOffsetDays = 0;
    state.timetableRevisions[0].mode = 'live';
    state.timetableRevisions[0].recordingOffsetDays = 0;
    state = reconcileLectureInstances(state, tuesday);

    const monBst = `${monday}::mon-1700`;
    state = toggleLectureCompletion(state, monBst);

    const latestRev = state.timetableRevisions[0];
    const updatedDays = structuredClone(latestRev.days);
    updatedDays.wednesday.slots[0].subject = 'BST Revision';

    state = applyTimetableRevision(
      state,
      { mode: 'live', recordingOffsetDays: 0, days: updatedDays },
      false,
      tuesday,
    );

    expect(state.lectureInstances[monBst].status).toBe('completed');
    const ids = Object.keys(state.lectureInstances);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('AT-8: Seven consecutive visit dates yield 7-day streak; repeated same-day opens do not increment; gap resets', () => {
    let state = createInitialState('2026-11-20');
    const days = [
      '2026-11-20',
      '2026-11-21',
      '2026-11-22',
      '2026-11-23',
      '2026-11-24',
      '2026-11-25',
      '2026-11-26',
    ];
    for (const d of days) {
      state = recordVisitDate(state, d);
      state = recordVisitDate(state, d); // duplicate same-day open
    }
    expect(state.visitDates).toHaveLength(7);
    expect(getStreakSummary(state, '2026-11-26').currentStreak).toBe(7);

    // Skip 2026-11-27, open on 2026-11-28 -> resets to 1
    state = recordVisitDate(state, '2026-11-28');
    expect(getStreakSummary(state, '2026-11-28').currentStreak).toBe(1);
    expect(getStreakSummary(state, '2026-11-28').longestStreak).toBe(7);
  });

  it('AT-10 & Holiday: Export/import restores state; invalid JSON fails safely; holiday cancels only uncompleted', () => {
    const monday = '2026-11-23';
    let state = createInitialState(monday);
    state.profile.name = 'Vansh';
    state.profile.onboardingCompleted = true;
    state.settings.mode = 'live';
    state.settings.recordingOffsetDays = 0;
    state.timetableRevisions[0].mode = 'live';
    state.timetableRevisions[0].recordingOffsetDays = 0;
    state = reconcileLectureInstances(state, monday);
    state = toggleLectureCompletion(state, `${monday}::mon-1700`);
    state = toggleHolidayOverride(state, monday, true);

    expect(state.lectureInstances[`${monday}::mon-1700`].status).toBe('completed');
    expect(state.lectureInstances[`${monday}::mon-2000`].status).toBe('cancelled');

    const exported = exportStateJson(state);
    const imported = importStateJson(exported);
    expect(imported.ok).toBe(true);
    if (imported.ok) {
      expect(imported.state.profile.name).toBe('Vansh');
      expect(imported.state.lectureInstances[`${monday}::mon-1700`].status).toBe(
        'completed',
      );
    }

    const invalid = importStateJson('{"bad": true}');
    expect(invalid.ok).toBe(false);
  });

  it('Platform CRUD, URL validation, duplicate rejection, and v1->v2 migration', () => {
    expect(normalizeAndValidatePlatformUrl('javascript:alert(1)').ok).toBe(false);
    expect(normalizeAndValidatePlatformUrl('data:text/html,hi').ok).toBe(false);
    const norm = normalizeAndValidatePlatformUrl('example.com/Home/');
    expect(norm.ok).toBe(true);
    if (norm.ok) {
      expect(norm.url).toBe('https://example.com/Home/');
    }

    let state = createInitialState('2026-11-28');
    expect(isDuplicatePlatformUrl(state.platforms, 'https://rolexcoderz.com/Home')).toBe(true);

    // Add custom platform
    state = addPlatformRecord(state, {
      name: 'My Custom Site',
      url: 'https://mycustomstudy.in/',
    });
    const custom = state.platforms.find((p) => p.name === 'My Custom Site')!;
    expect(custom).toBeDefined();
    expect(custom.isDefault).toBe(false);

    // Edit platform
    state = updatePlatformRecord(state, custom.id, { name: 'Edited Study Site' });
    expect(state.platforms.find((p) => p.id === custom.id)?.name).toBe('Edited Study Site');

    // Visit custom then remove it -> lastVisitedProviderId safely cleared
    state = recordProviderVisit(state, custom.id, '2026-11-28T12:00:00Z');
    expect(getOrderedProviders(state)[0].id).toBe(custom.id);
    state = removePlatformRecord(state, custom.id);
    expect(state.providerVisits.lastVisitedProviderId).toBeNull();

    // Hide a default platform, add a custom one, then restore defaults without losing custom
    state = addPlatformRecord(state, { name: 'Keep Me', url: 'https://keepme.in/' });
    state = removePlatformRecord(state, 'learnxpw');
    expect(getOrderedProviders(state).some((p) => p.id === 'learnxpw')).toBe(false);
    state = restoreDefaultPlatformsRecord(state);
    expect(getOrderedProviders(state).some((p) => p.id === 'learnxpw')).toBe(true);
    expect(getOrderedProviders(state).some((p) => p.name === 'Keep Me')).toBe(true);

    // Migrate v1 backup safely
    const v1State = { ...state, schemaVersion: 1 } as Record<string, unknown>;
    delete v1State.platforms;
    const migrated = importStateJson(JSON.stringify(v1State));
    expect(migrated.ok).toBe(true);
    if (migrated.ok) {
      expect(migrated.state.schemaVersion).toBe(2);
      expect(migrated.state.platforms.length).toBeGreaterThanOrEqual(6);
    }
  });

  it('V3 Engine: completedAt activity heatmap, Next Up, Smart Status, Pinning, Notes, and Restore Default Timetable', () => {
    const monday = '2026-11-23';
    const wednesday = '2026-11-25';

    let state = createInitialState(monday);
    state.settings.mode = 'live';
    state.settings.recordingOffsetDays = 0;
    state.timetableRevisions[0].mode = 'live';
    state.timetableRevisions[0].recordingOffsetDays = 0;
    state = reconcileLectureInstances(state, wednesday);

    // Next Up should pick oldest incomplete overdue lecture (Monday 17:00 BST)
    const nextUp = getNextUpLecture(state, wednesday);
    expect(nextUp?.id).toBe(`${monday}::mon-1700`);
    expect(getSmartStudyStatus(state, wednesday)).toContain('4 missed lectures');

    // Complete Monday BST on Wednesday -> weekly progress credits Monday's week, activity credits Wednesday
    state = toggleLectureCompletion(state, `${monday}::mon-1700`, '2026-11-25T14:00:00.000Z');
    const cells = getDailyActivityCells(state, wednesday, 7);
    const wedCell = cells.find((c) => c.date === wednesday);
    const monCell = cells.find((c) => c.date === monday);
    expect(wedCell?.completedCount).toBe(1);
    expect(monCell?.completedCount).toBe(0);

    // Lecture notes & All history
    state = updateLectureNotesRecord(state, `${monday}::mon-1700`, 'Revise chapter 1');
    expect(state.lectureInstances[`${monday}::mon-1700`].notes).toBe('Revise chapter 1');
    expect(getAllTrackedLectures(state).length).toBeGreaterThanOrEqual(12);

    // Study insights
    const insights = getStudyInsights(state, wednesday);
    expect(insights.length).toBeGreaterThan(0);

    // Pinning: last visited first, then pinned, then unpinned
    state = recordProviderVisit(state, 'learnxpw', '2026-11-25T10:00:00Z');
    state = togglePinPlatformRecord(state, 'studypanda');
    const ordered = getOrderedProviders(state);
    expect(ordered[0].id).toBe('learnxpw');
    expect(ordered[1].id).toBe('studypanda');

    // Restore default timetable preserves past completion
    state = restoreDefaultTimetableRecord(state, wednesday);
    expect(state.lectureInstances[`${monday}::mon-1700`].status).toBe('completed');
  });

  it('12-hour AM/PM time formatting and roundtrip conversion', () => {
    expect(formatTime12h('17:00')).toBe('5:00 PM');
    expect(formatTime12h('20:00')).toBe('8:00 PM');
    expect(formatTime12h('09:30')).toBe('9:30 AM');
    expect(formatTime12h('00:00')).toBe('12:00 AM');
    expect(formatTime12h('12:00')).toBe('12:00 PM');

    const parts = parseTime24To12Parts('17:00');
    expect(parts).toEqual({ hour12: 5, minute: 0, period: 'PM' });
    expect(format12PartsToTime24(parts.hour12, parts.minute, parts.period)).toBe('17:00');
    expect(format12PartsToTime24(12, 0, 'AM')).toBe('00:00');
    expect(format12PartsToTime24(12, 0, 'PM')).toBe('12:00');
  });

  it('Scenario G & H & F: Backlog cohort denominator stability, full-month period stats, and empty weekday stays empty', () => {
    const monday = '2026-11-23';
    const wednesday = '2026-11-25';

    let state = createInitialState(monday);
    state.settings.mode = 'live';
    state.settings.recordingOffsetDays = 0;
    state.timetableRevisions[0].mode = 'live';
    state.timetableRevisions[0].recordingOffsetDays = 0;
    state = reconcileLectureInstances(state, wednesday);

    // Complete 1 of 4 Monday+Tuesday lectures before Wednesday's cohort sync? No, complete 1 on Tuesday so 3 remain overdue on Wednesday
    state = toggleLectureCompletion(state, `${monday}::mon-1700`, '2026-11-24T12:00:00Z');
    state = syncForTest(state, wednesday);

    const initialCohort = getBacklogCohortProgress(state, wednesday);
    expect(initialCohort.total).toBe(3);
    expect(initialCohort.cleared).toBe(0);
    expect(initialCohort.percentage).toBe(0);

    // Complete 1 backlog item -> 1/3 (33%), denominator stays 3 after reconcile
    state = toggleLectureCompletion(state, initialCohort.items[0].id, '2026-11-25T10:00:00Z');
    state = reconcileLectureInstances(state, wednesday);
    const afterOne = getBacklogCohortProgress(state, wednesday);
    expect(afterOne.total).toBe(3);
    expect(afterOne.cleared).toBe(1);
    expect(afterOne.percentage).toBe(33);

    // Complete remaining 2 -> 3/3 (100%) and 0 pending backlogs
    state = toggleLectureCompletion(state, initialCohort.items[1].id, '2026-11-25T11:00:00Z');
    state = toggleLectureCompletion(state, initialCohort.items[2].id, '2026-11-25T12:00:00Z');
    const afterAll = getBacklogCohortProgress(state, wednesday);
    expect(afterAll.total).toBe(3);
    expect(afterAll.cleared).toBe(3);
    expect(afterAll.percentage).toBe(100);
    expect(getBacklogAndTodayLectures(state, wednesday, wednesday).backlog).toHaveLength(0);

    // Full month generation on Dec 1
    let decState = createInitialState('2026-12-01');
    decState = reconcileLectureInstances(decState, '2026-12-01');
    const monthStats = getPeriodProgressStats(decState, 'month', '2026-12-01');
    expect(monthStats.dailyBars).toHaveLength(31);
    expect(monthStats.total).toBeGreaterThan(20);
    expect(calculateProgress(0, 0)).toBe(0);

    // Empty weekday stays empty
    const editedDays = structuredClone(decState.timetableRevisions[0].days);
    editedDays.tuesday.slots = [];
    decState = applyTimetableRevision(
      decState,
      { mode: 'recorded', recordingOffsetDays: 1, days: editedDays },
      true,
      '2026-12-01',
    );
    const summary = getTimetableSummaryStats(decState);
    expect(summary.lecturesPerWeek).toBe(10);
    expect(summary.studyDays).toBe(5);
    expect(summary.restDays).toBe(2);
  });

  it('Timetable Sync Regression Tests A-I: Remove one, Remove all, Add, Complete, Edit, Preserve history, Empty week, Recorded Sunday, Repeated edits', () => {
    const friday = '2026-11-27';
    const saturday = '2026-11-28';
    const sunday = '2026-11-29';

    // Start on Friday in Live mode; complete Friday BST, leave Friday Accountancy as genuine backlog
    let state = createInitialState(friday);
    state.settings.mode = 'live';
    state.settings.recordingOffsetDays = 0;
    state.timetableRevisions[0].mode = 'live';
    state.timetableRevisions[0].recordingOffsetDays = 0;
    state = reconcileLectureInstances(state, saturday);
    state = toggleLectureCompletion(state, `${friday}::fri-1700`, '2026-11-27T13:00:00Z');

    // TEST A: On Saturday (Economics 5 PM, Applied Maths 8 PM), remove Economics
    const daysRemoveOne = structuredClone(state.timetableRevisions[0].days);
    daysRemoveOne.saturday.slots = daysRemoveOne.saturday.slots.filter(
      (s) => s.id !== 'sat-1700',
    );
    state = applyTimetableRevision(
      state,
      { mode: 'live', recordingOffsetDays: 0, days: daysRemoveOne },
      true,
      saturday,
    );
    const satViewA = getBacklogAndTodayLectures(state, saturday, saturday);
    expect(satViewA.scheduled.map((l) => l.subject)).toEqual(['Applied Maths']);
    expect(satViewA.backlog.map((l) => l.id)).toEqual([`${friday}::fri-2000`]); // no fake Economics backlog

    // TEST B: Remove all classes from Saturday
    const daysRemoveAll = structuredClone(state.timetableRevisions[state.timetableRevisions.length - 1].days);
    daysRemoveAll.saturday.slots = [];
    state = applyTimetableRevision(
      state,
      { mode: 'live', recordingOffsetDays: 0, days: daysRemoveAll },
      true,
      saturday,
    );
    const satViewB = getBacklogAndTodayLectures(state, saturday, saturday);
    expect(satViewB.scheduled).toHaveLength(0);

    // TEST C & D: Add Business Studies 6:00 PM on Saturday, then complete it
    const daysAddOne = structuredClone(state.timetableRevisions[state.timetableRevisions.length - 1].days);
    daysAddOne.saturday.slots = [
      { id: 'sat-custom-1', subject: 'Business Studies', startTime: '18:00' },
    ];
    state = applyTimetableRevision(
      state,
      { mode: 'live', recordingOffsetDays: 0, days: daysAddOne },
      true,
      saturday,
    );
    const satViewC = getBacklogAndTodayLectures(state, saturday, saturday);
    expect(satViewC.scheduled).toHaveLength(1);
    expect(satViewC.scheduled[0].subject).toBe('Business Studies');
    expect(satViewC.scheduled[0].status).toBe('pending');

    state = toggleLectureCompletion(state, satViewC.scheduled[0].id, '2026-11-28T13:00:00Z');
    expect(getBacklogAndTodayLectures(state, saturday, saturday).scheduled[0].status).toBe('completed');

    // TEST E: Edit a future/pending class (Monday BST 5 PM -> Accountancy 7 PM)
    const daysEditMon = structuredClone(state.timetableRevisions[state.timetableRevisions.length - 1].days);
    daysEditMon.monday.slots[0] = {
      ...daysEditMon.monday.slots[0],
      subject: 'Accountancy',
      startTime: '19:00',
    };
    state = applyTimetableRevision(
      state,
      { mode: 'live', recordingOffsetDays: 0, days: daysEditMon },
      true,
      saturday,
    );
    const monLectures = getBacklogAndTodayLectures(state, '2026-11-30', saturday).scheduled;
    expect(monLectures[0].subject).toBe('Accountancy');
    expect(monLectures[0].originalTime).toBe('19:00');
    expect(monLectures.filter((l) => l.id === '2026-11-30::mon-1700')).toHaveLength(1);

    // TEST F & G: Clear all 7 days -> historical completed & genuine backlog preserved, 0 current/future generated
    const emptyDays = structuredClone(state.timetableRevisions[state.timetableRevisions.length - 1].days);
    for (const k of Object.keys(emptyDays) as Array<keyof typeof emptyDays>) {
      emptyDays[k] = { isRestDay: false, slots: [] };
    }
    state = applyTimetableRevision(
      state,
      { mode: 'live', recordingOffsetDays: 0, days: emptyDays },
      true,
      saturday,
    );
    expect(state.lectureInstances[`${friday}::fri-1700`].status).toBe('completed');
    expect(getBacklogAndTodayLectures(state, saturday, saturday).backlog).toHaveLength(1);
    expect(getBacklogAndTodayLectures(state, '2026-11-30', saturday).scheduled).toHaveLength(0);
    expect(getTimetableSummaryStats(state).lecturesPerWeek).toBe(0);

    // TEST H: Recorded mode (+1) on Sunday -> add Saturday class, Sunday immediately receives it
    const daysRecSat = structuredClone(emptyDays);
    daysRecSat.saturday.slots = [
      { id: 'sat-rec-1', subject: 'Economics', startTime: '17:00' },
    ];
    state = applyTimetableRevision(
      state,
      { mode: 'recorded', recordingOffsetDays: 1, days: daysRecSat },
      true,
      sunday,
    );
    const sunViewH = getBacklogAndTodayLectures(state, sunday, sunday);
    expect(sunViewH.scheduled).toHaveLength(1);
    expect(sunViewH.scheduled[0].subject).toBe('Economics');
    expect(sunViewH.scheduled[0].originalDate).toBe(saturday);
    expect(sunViewH.scheduled[0].dueDate).toBe(sunday);
  });

  it('Dynamic Scale Tests A, B, F, H, I: 5 lectures/day, 12 & 50 backlogs, 3x same subject, 5->6->4 recorded Sunday', () => {
    // Test A & F: 5 lectures on Monday including 3x Accountancy at different times
    const monday = '2026-11-23';
    let state = createInitialState(monday);
    state.settings.mode = 'live';
    state.settings.recordingOffsetDays = 0;
    state.timetableRevisions[0].mode = 'live';
    state.timetableRevisions[0].recordingOffsetDays = 0;
    state.timetableRevisions[0].days.monday.slots = [
      { id: 'm-1', subject: 'Accountancy', startTime: '16:00' },
      { id: 'm-2', subject: 'Business Studies', startTime: '17:00' },
      { id: 'm-3', subject: 'Accountancy', startTime: '18:00' },
      { id: 'm-4', subject: 'Economics', startTime: '19:00' },
      { id: 'm-5', subject: 'Accountancy', startTime: '20:00' },
    ];
    state = reconcileLectureInstances(state, monday);

    const monView = getBacklogAndTodayLectures(state, monday, monday);
    expect(monView.scheduled).toHaveLength(5);

    // Complete 2 (1 Accountancy + 1 Economics) -> 40%, other 2 Accountancy stay pending
    state = toggleLectureCompletion(state, `${monday}::m-1`, '2026-11-23T12:00:00Z');
    state = toggleLectureCompletion(state, `${monday}::m-4`, '2026-11-23T13:00:00Z');
    const batchA = getBatchProgress(state, monday);
    expect(batchA).toEqual({ completed: 2, total: 5, percentage: 40 });
    expect(state.lectureInstances[`${monday}::m-3`].status).toBe('pending');
    expect(state.lectureInstances[`${monday}::m-5`].status).toBe('pending');

    // Test B: 12 genuine overdue lectures (4 Mon + 5 Tue + 3 Wed) -> Thursday shows 12/12
    const thursday = '2026-11-26';
    let bState = createInitialState(monday);
    bState.settings.mode = 'live';
    bState.settings.recordingOffsetDays = 0;
    bState.timetableRevisions[0].mode = 'live';
    bState.timetableRevisions[0].recordingOffsetDays = 0;
    bState.timetableRevisions[0].days.monday.slots = [1, 2, 3, 4].map((n) => ({
      id: `mon-${n}`,
      subject: 'Business Studies',
      startTime: `${15 + n}:00`,
    }));
    bState.timetableRevisions[0].days.tuesday.slots = [1, 2, 3, 4, 5].map((n) => ({
      id: `tue-${n}`,
      subject: 'Economics',
      startTime: `${14 + n}:00`,
    }));
    bState.timetableRevisions[0].days.wednesday.slots = [1, 2, 3].map((n) => ({
      id: `wed-${n}`,
      subject: 'Accountancy',
      startTime: `${16 + n}:00`,
    }));
    bState = reconcileLectureInstances(bState, thursday);

    const cohort12 = getBacklogCohortProgress(bState, thursday);
    expect(cohort12.total).toBe(12);
    expect(cohort12.cleared).toBe(0);
    expect(cohort12.percentage).toBe(0);

    // Complete 3 -> 3/12 (25%), denominator stays 12 after reconcile
    bState = toggleLectureCompletion(bState, cohort12.items[0].id);
    bState = toggleLectureCompletion(bState, cohort12.items[1].id);
    bState = toggleLectureCompletion(bState, cohort12.items[2].id);
    bState = reconcileLectureInstances(bState, thursday);
    const cohortAfter3 = getBacklogCohortProgress(bState, thursday);
    expect(cohortAfter3.total).toBe(12);
    expect(cohortAfter3.cleared).toBe(3);
    expect(cohortAfter3.percentage).toBe(25);
    expect(cohortAfter3.items.filter((i) => i.status === 'pending')).toHaveLength(9);

    // Test H: 5 Saturday lectures -> Sunday Recorded (+1) shows 5; add 1 -> 6; remove 2 -> 4
    const saturday = '2026-11-28';
    const sunday = '2026-11-29';
    let hState = createInitialState(saturday);
    hState.timetableRevisions[0].days.saturday.slots = [1, 2, 3, 4, 5].map((n) => ({
      id: `sat-${n}`,
      subject: 'Economics',
      startTime: `${14 + n}:00`,
    }));
    hState = reconcileLectureInstances(hState, sunday);
    expect(getBacklogAndTodayLectures(hState, sunday, sunday).scheduled).toHaveLength(5);

    const hDays6 = structuredClone(hState.timetableRevisions[0].days);
    hDays6.saturday.slots.push({ id: 'sat-6', subject: 'Applied Maths', startTime: '20:00' });
    hState = applyTimetableRevision(
      hState,
      { mode: 'recorded', recordingOffsetDays: 1, days: hDays6 },
      true,
      sunday,
    );
    expect(getBacklogAndTodayLectures(hState, sunday, sunday).scheduled).toHaveLength(6);

    const hDays4 = structuredClone(hDays6);
    hDays4.saturday.slots = hDays4.saturday.slots.slice(0, 4);
    hState = applyTimetableRevision(
      hState,
      { mode: 'recorded', recordingOffsetDays: 1, days: hDays4 },
      true,
      sunday,
    );
    expect(getBacklogAndTodayLectures(hState, sunday, sunday).scheduled).toHaveLength(4);

    // Test I: Large backlog of 50+ genuine overdue lectures
    let largeState = createInitialState('2026-10-29');
    largeState.settings.mode = 'live';
    largeState.settings.recordingOffsetDays = 0;
    largeState.timetableRevisions[0].mode = 'live';
    largeState.timetableRevisions[0].recordingOffsetDays = 0;
    // 2 lectures/day * 25 weekdays in Nov 1..Nov 29 = 50 lectures
    largeState = reconcileLectureInstances(largeState, '2026-11-30');
    const largeCohort = getBacklogCohortProgress(largeState, '2026-11-30');
    expect(largeCohort.total).toBeGreaterThanOrEqual(50);
    for (let i = 0; i < 10; i++) {
      largeState = toggleLectureCompletion(largeState, largeCohort.items[i].id);
    }
    const largeAfter10 = getBacklogCohortProgress(largeState, '2026-11-30');
    expect(largeAfter10.cleared).toBe(10);
    expect(largeAfter10.total).toBe(largeCohort.total);
  });

  it('switches global study mode without duplicating lectures or erasing historical completions', () => {
    // 2026-11-28 is Saturday (Economics + Applied Maths in default timetable)
    // 2026-11-26 is Thursday (Business Studies (BST) + Accountancy in default timetable)
    const todayIst = '2026-11-28';
    const base = createInitialState('2026-11-24');

    // Start in Live mode while preserving a non-zero recordingOffsetDays preference
    const liveState = reconcileLectureInstances(
      {
        ...base,
        settings: {
          ...base.settings,
          mode: 'live',
          recordingOffsetDays: 2,
        },
        timetableRevisions: base.timetableRevisions.map((r) => ({
          ...r,
          effectiveFrom: '2026-11-24',
          mode: 'live',
          recordingOffsetDays: 2,
        })),
      },
      todayIst,
      7
    );

    expect(liveState.settings.recordingOffsetDays).toBe(2);

    // Complete one past lecture (2026-11-27 Business Studies (BST)) and leave Accountancy as genuine backlog
    const pastBs = Object.values(liveState.lectureInstances).find(
      (l) => l.originalDate === '2026-11-27' && l.subject === 'Business Studies (BST)'
    );
    expect(pastBs).toBeDefined();

    const withCompleted = toggleLectureCompletion(
      liveState,
      pastBs!.id,
      '2026-11-27T14:00:00.000Z'
    );

    const beforeSwitch = getBacklogAndTodayLectures(withCompleted, todayIst, todayIst);
    expect(beforeSwitch.backlog.some((l) => l.originalDate === '2026-11-27' && l.subject === 'Accountancy')).toBe(true);
    expect(beforeSwitch.scheduled.length).toBe(2); // Sat 2026-11-28 Economics + Applied Maths in Live mode

    // Switch global mode from Live -> Recorded (+1 day) via applyTimetableRevision (same path as Settings)
    const activeRev = withCompleted.timetableRevisions[withCompleted.timetableRevisions.length - 1];
    const afterRevision = applyTimetableRevision(
      {
        ...withCompleted,
        settings: {
          ...withCompleted.settings,
          mode: 'recorded',
          recordingOffsetDays: 1,
        },
      },
      {
        mode: 'recorded',
        recordingOffsetDays: 1,
        days: activeRev.days,
      },
      true,
      todayIst
    );
    const recordedState = reconcileLectureInstances(afterRevision, todayIst, 7);

    // No duplicate ${originalDate}::${slotId} records
    const recordedList = Object.values(recordedState.lectureInstances);
    const keys = recordedList.map((l) => `${l.originalDate}::${l.slotId}`);
    expect(new Set(keys).size).toBe(keys.length);

    // Historical completion is preserved
    const preservedBs = recordedState.lectureInstances[pastBs!.id];
    expect(preservedBs?.status).toBe('completed');
    expect(preservedBs?.completedAt).toBe('2026-11-27T14:00:00.000Z');

    // Genuine past pending backlog (2026-11-27 Accountancy) remains in backlog
    const afterSwitch = getBacklogAndTodayLectures(recordedState, todayIst, todayIst);
    expect(afterSwitch.backlog.some((l) => l.originalDate === '2026-11-27' && l.subject === 'Accountancy')).toBe(true);

    // Saturday 2026-11-28 pending lectures shift dueDate to Sunday 2026-11-29 in Recorded (+1) mode
    const satLectures = recordedList.filter((l) => l.originalDate === '2026-11-28');
    expect(satLectures.length).toBe(2);
    expect(satLectures.every((l) => l.dueDate === '2026-11-29')).toBe(true);
  });
});

function syncForTest(state: ReturnType<typeof createInitialState>, day: string) {
  const s = { ...state, backlogSession: null };
  return reconcileLectureInstances(s, day);
}
