import type {
  DaySchedule,
  StudyOSState,
  StudyPlatform,
  TimetableRevision,
  WeekdayKey,
} from '../types/studyos';

export const SCHEMA_VERSION = 2;
export const STORAGE_KEY = 'studyos_state_v1';
export const CORRUPT_BACKUP_KEY = 'studyos_corrupt_backup_v1';

export const WEEKDAY_ORDER: WeekdayKey[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

export const WEEKDAY_LABELS: Record<WeekdayKey, string> = {
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
  sunday: 'Sunday',
};

export const WEEKDAY_SHORT: Record<WeekdayKey, string> = {
  monday: 'Mon',
  tuesday: 'Tue',
  wednesday: 'Wed',
  thursday: 'Thu',
  friday: 'Fri',
  saturday: 'Sat',
  sunday: 'Sun',
};

export const DEFAULT_PLATFORM_SEEDS: Array<{
  id: string;
  name: string;
  url: string;
}> = [
  { id: 'learnxpw', name: 'LearnXPW', url: 'https://www.learnxpw.site/' },
  { id: 'rolexcoderz', name: 'RolexCoderz', url: 'https://rolexcoderz.com/Home/' },
  { id: 'deltastudy', name: 'Delta Study', url: 'https://www.deltastudy.in/' },
  { id: 'studybeepro', name: 'StudyBee Pro', url: 'https://studybeepro.in/' },
  { id: 'studyparcham', name: 'Study Parcham', url: 'https://studyparcham.in/' },
  { id: 'studypanda', name: 'Study Panda', url: 'https://studypanda.live/' },
];

export function createDefaultPlatforms(
  nowIso: string = new Date().toISOString(),
): StudyPlatform[] {
  return DEFAULT_PLATFORM_SEEDS.map((seed) => ({
    id: seed.id,
    name: seed.name,
    url: seed.url,
    isDefault: true,
    isHidden: false,
    createdAt: nowIso,
    updatedAt: nowIso,
  }));
}

export function createDefaultDays(): Record<WeekdayKey, DaySchedule> {
  return {
    monday: {
      isRestDay: false,
      slots: [
        { id: 'mon-1700', subject: 'Business Studies (BST)', startTime: '17:00' },
        { id: 'mon-2000', subject: 'Accountancy', startTime: '20:00' },
      ],
    },
    tuesday: {
      isRestDay: false,
      slots: [
        { id: 'tue-1700', subject: 'Economics', startTime: '17:00' },
        { id: 'tue-2000', subject: 'Applied Maths', startTime: '20:00' },
      ],
    },
    wednesday: {
      isRestDay: false,
      slots: [
        { id: 'wed-1700', subject: 'Business Studies (BST)', startTime: '17:00' },
        { id: 'wed-2000', subject: 'Accountancy', startTime: '20:00' },
      ],
    },
    thursday: {
      isRestDay: false,
      slots: [
        { id: 'thu-1700', subject: 'Economics', startTime: '17:00' },
        { id: 'thu-2000', subject: 'Applied Maths', startTime: '20:00' },
      ],
    },
    friday: {
      isRestDay: false,
      slots: [
        { id: 'fri-1700', subject: 'Business Studies (BST)', startTime: '17:00' },
        { id: 'fri-2000', subject: 'Accountancy', startTime: '20:00' },
      ],
    },
    saturday: {
      isRestDay: false,
      slots: [
        { id: 'sat-1700', subject: 'Economics', startTime: '17:00' },
        { id: 'sat-2000', subject: 'Applied Maths', startTime: '20:00' },
      ],
    },
    sunday: {
      isRestDay: true,
      slots: [],
    },
  };
}

export function createInitialRevision(
  effectiveFrom: string,
  mode: 'recorded' | 'live' = 'recorded',
  recordingOffsetDays = 1,
): TimetableRevision {
  return {
    id: `rev-${effectiveFrom}-1`,
    effectiveFrom,
    mode,
    recordingOffsetDays,
    days: createDefaultDays(),
  };
}

export function createInitialState(todayIst: string): StudyOSState {
  return {
    schemaVersion: SCHEMA_VERSION,
    profile: {
      name: '',
      onboardingCompleted: false,
    },
    settings: {
      timezone: 'Asia/Kolkata',
      startDate: todayIst,
      mode: 'recorded',
      recordingOffsetDays: 1,
    },
    timetableRevisions: [createInitialRevision(todayIst, 'recorded', 1)],
    dateOverrides: {},
    lectureInstances: {},
    platforms: createDefaultPlatforms(),
    providerVisits: {
      lastVisitedProviderId: null,
      lastVisitedAt: null,
      history: [],
    },
    visitDates: [],
  };
}
