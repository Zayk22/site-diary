// Interface helper: splits a Log_Date into the pieces the date block shows.
// Integer maths on the year, month and day only. No Date object, no UTC.

import { isValidLogDate, parseLogDate } from '@/lib/date';

const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const SAKAMOTO = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4] as const;

/** 0 = Sunday ... 6 = Saturday, for a real calendar date (Sakamoto's method). */
export function weekdayIndex(year: number, month: number, day: number): number {
  const y = month < 3 ? year - 1 : year;
  const offset = SAKAMOTO[month - 1] ?? 0;
  const total =
    y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) + offset + day;
  return ((total % 7) + 7) % 7;
}

export interface DateDisplay {
  day: string;
  weekday: string;
  monthYear: string;
}

export function describeLogDate(logDate: string): DateDisplay {
  if (!isValidLogDate(logDate)) {
    return { day: '--', weekday: 'No date', monthYear: '' };
  }
  const { year, month, day } = parseLogDate(logDate);
  return {
    day: String(day),
    weekday: WEEKDAYS[weekdayIndex(year, month, day)] ?? '',
    monthYear: `${MONTHS[month - 1] ?? ''} ${year}`,
  };
}
