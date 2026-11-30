import type { WeekdayKey } from '../types/studyos';

const IST_TIMEZONE = 'Asia/Kolkata';

const istDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: IST_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const istHourFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: IST_TIMEZONE,
  hour: 'numeric',
  hour12: false,
});

export function getTodayIST(now: Date = new Date()): string {
  const parts = istDateFormatter.formatToParts(now);
  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

export function getGreetingPeriod(now: Date = new Date()): 'Good Morning' | 'Good Afternoon' | 'Good Evening' {
  const hourStr = istHourFormatter.format(now);
  const hour = Number.parseInt(hourStr, 10) % 24;
  if (hour >= 5 && hour < 12) return 'Good Morning';
  if (hour >= 12 && hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export function parseDateParts(dateStr: string): { year: number; month: number; day: number } {
  const [y, m, d] = dateStr.split('-').map((v) => Number.parseInt(v, 10));
  return { year: y, month: m, day: d };
}

export function formatDateParts(year: number, month: number, day: number): string {
  const y = String(year).padStart(4, '0');
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Pure calendar arithmetic in YYYY-MM-DD without local/UTC timezone drift.
 */
export function addDays(dateStr: string, deltaDays: number): string {
  const { year, month, day } = parseDateParts(dateStr);
  const utc = Date.UTC(year, month - 1, day + deltaDays);
  const dt = new Date(utc);
  return formatDateParts(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function diffDays(fromDate: string, toDate: string): number {
  const a = parseDateParts(fromDate);
  const b = parseDateParts(toDate);
  const utcA = Date.UTC(a.year, a.month - 1, a.day);
  const utcB = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((utcB - utcA) / 86_400_000);
}

export function getWeekdayKey(dateStr: string): WeekdayKey {
  const { year, month, day } = parseDateParts(dateStr);
  const dayIdx = new Date(Date.UTC(year, month - 1, day)).getUTCDay(); // 0=Sun..6=Sat
  const map: WeekdayKey[] = [
    'sunday',
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
    'saturday',
  ];
  return map[dayIdx];
}

export function getWeekStartMonday(dateStr: string): string {
  const { year, month, day } = parseDateParts(dateStr);
  const dayIdx = new Date(Date.UTC(year, month - 1, day)).getUTCDay(); // 0=Sun..6=Sat
  const offset = dayIdx === 0 ? -6 : 1 - dayIdx;
  return addDays(dateStr, offset);
}

export function getWeekEndSunday(dateStr: string): string {
  return addDays(getWeekStartMonday(dateStr), 6);
}

export function formatDisplayDate(dateStr: string): string {
  const { year, month, day } = parseDateParts(dateStr);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'UTC',
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(dt);
}

export function formatShortDate(dateStr: string): string {
  const { year, month, day } = parseDateParts(dateStr);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(dt);
}

export function formatSingleLetterDay(dateStr: string): string {
  const { year, month, day } = parseDateParts(dateStr);
  const dayIdx = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return ['S', 'M', 'T', 'W', 'T', 'F', 'S'][dayIdx];
}

export function formatTime12h(time24: string): string {
  const [hStr, mStr] = time24.split(':');
  const h = Number.parseInt(hStr, 10);
  const m = Number.parseInt(mStr ?? '0', 10);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

export function parseTime24To12Parts(time24: string): {
  hour12: number;
  minute: number;
  period: 'AM' | 'PM';
} {
  const [hStr, mStr] = time24.split(':');
  const h = Number.isNaN(Number.parseInt(hStr, 10)) ? 17 : Number.parseInt(hStr, 10) % 24;
  const m = Number.isNaN(Number.parseInt(mStr ?? '0', 10)) ? 0 : Number.parseInt(mStr ?? '0', 10) % 60;
  const period: 'AM' | 'PM' = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return { hour12, minute: m, period };
}

export function format12PartsToTime24(
  hour12: number,
  minute: number,
  period: 'AM' | 'PM',
): string {
  let h24 = hour12 % 12;
  if (period === 'PM') h24 += 12;
  return `${String(h24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function isValidDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const { year, month, day } = parseDateParts(value);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() + 1 === month &&
    dt.getUTCDate() === day
  );
}
