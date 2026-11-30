export type WeekdayKey =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export type LectureMode = 'recorded' | 'live';

export type ProviderId = string;

export interface StudyPlatform {
  id: string;
  name: string;
  url: string;
  icon?: string;
  isDefault: boolean;
  isHidden: boolean;
  isPinned?: boolean;
  createdAt: string;
  updatedAt: string;
  lastVisitedAt?: string;
}

export interface TimetableSlot {
  id: string;
  subject: string;
  startTime: string; // HH:mm 24-hour IST
  durationMinutes?: number;
}

export interface DaySchedule {
  isRestDay: boolean;
  slots: TimetableSlot[];
}

export interface TimetableRevision {
  id: string;
  effectiveFrom: string; // YYYY-MM-DD in IST
  mode: LectureMode;
  recordingOffsetDays: number;
  days: Record<WeekdayKey, DaySchedule>;
}

export interface DateOverride {
  isHoliday: boolean;
  reason?: string;
}

export type LectureStatus = 'pending' | 'completed' | 'cancelled';

export interface LectureInstance {
  id: string; // `${originalDate}::${slotId}`
  originalDate: string; // YYYY-MM-DD in IST
  dueDate: string; // YYYY-MM-DD in IST (planned watch date)
  slotId: string;
  subject: string;
  originalTime: string; // HH:mm 24-hour IST
  durationMinutes?: number;
  modeSnapshot: LectureMode;
  offsetDaysSnapshot: number;
  status: LectureStatus;
  completedAt: string | null;
  notes?: string;
}

export interface ProviderVisit {
  providerId: ProviderId;
  visitedAt: string;
}

export interface StudyOSState {
  schemaVersion: number;
  profile: {
    name: string;
    onboardingCompleted: boolean;
  };
  settings: {
    timezone: 'Asia/Kolkata';
    startDate: string; // YYYY-MM-DD in IST
    mode: LectureMode;
    recordingOffsetDays: number;
  };
  timetableRevisions: TimetableRevision[];
  dateOverrides: Record<string, DateOverride>;
  lectureInstances: Record<string, LectureInstance>;
  platforms: StudyPlatform[];
  providerVisits: {
    lastVisitedProviderId: ProviderId | null;
    lastVisitedAt: string | null;
    history: ProviderVisit[];
  };
  visitDates: string[]; // unique YYYY-MM-DD IST dates
  backlogSession?: {
    date: string;
    lectureIds: string[];
  } | null;
}

export type AppRoute = 'home' | 'timetable' | 'lectures' | 'progress' | 'platforms';
