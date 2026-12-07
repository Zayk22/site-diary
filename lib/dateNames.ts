// Date names. Pure functions. Weekday and month names for a Log_Date, worked
// out with integer maths on { year, month, day } (Sakamoto's method).
// No Date object, no UTC, no time zone. English names only.
// Imports only from ./date.

import { isValidLogDate, parseLogDate } from "./date";
import type { LogDate } from "./date";

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const SAKAMOTO = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4] as const;

/** 0 = Sunday ... 6 = Saturday, for a real calendar date. */
function weekdayIndex(year: number, month: number, day: number): number {
  const y = month < 3 ? year - 1 : year;
  const total =
    y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) +
    (SAKAMOTO[month - 1] ?? 0) +
    day;
  return ((total % 7) + 7) % 7;
}

/** "Saturday" for 2026-12-05. Empty text when the date is not valid. */
export function weekdayName(date: LogDate): string {
  if (!isValidLogDate(date)) return "";
  const { year, month, day } = parseLogDate(date);
  return WEEKDAYS[weekdayIndex(year, month, day)] ?? "";
}

/** "December" for 2026-12-05. Empty text when the date is not valid. */
export function monthName(date: LogDate): string {
  if (!isValidLogDate(date)) return "";
  return MONTHS[parseLogDate(date).month - 1] ?? "";
}

/**
 * "Saturday 5 December 2026". Day without a leading zero, year as a plain
 * number (year 5 prints "5"). Not valid text is returned as it is.
 */
export function formatLongDate(date: LogDate): string {
  if (!isValidLogDate(date)) return date;
  const { year, day } = parseLogDate(date);
  return `${weekdayName(date)} ${day} ${monthName(date)} ${year}`;
}

/**
 * The lowercase texts a History search can match: the YYYY-MM-DD text, the
 * full month name and the full weekday name. A valid date gives all three.
 */
export function dateSearchTexts(date: LogDate): string[] {
  const texts = [date];
  if (isValidLogDate(date)) {
    texts.push(monthName(date).toLowerCase(), weekdayName(date).toLowerCase());
  }
  return texts;
}
