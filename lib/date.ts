// Date_Utils. Pure functions. All math uses the integer triple
// { year, month, day }. No UTC conversion and no Date arithmetic.
// Imports nothing.

/** YYYY-MM-DD text in the user's local calendar. */
export type LogDate = string;

export interface DateParts {
  year: number;
  month: number;
  day: number;
}

const LOG_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  return month === 4 || month === 6 || month === 9 || month === 11 ? 30 : 31;
}

function isRealDate(year: number, month: number, day: number): boolean {
  return (
    Number.isInteger(year) &&
    Number.isInteger(month) &&
    Number.isInteger(day) &&
    year >= 0 &&
    year <= 9999 &&
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= daysInMonth(year, month)
  );
}

function pad(n: number, width: number): string {
  return String(n).padStart(width, "0");
}

/**
 * Today's date on the device's local calendar. The clock is injectable so
 * tests can pass a fixed time. Uses the local getters, never UTC.
 */
export function todayLocal(clock: () => Date = () => new Date()): LogDate {
  const now = clock();
  return formatLogDate({
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  });
}

/** True only for exactly YYYY-MM-DD that names a real calendar date. */
export function isValidLogDate(value: string): value is LogDate {
  if (typeof value !== "string") return false;
  const match = LOG_DATE_PATTERN.exec(value);
  if (!match) return false;
  return isRealDate(Number(match[1]), Number(match[2]), Number(match[3]));
}

/** Splits a valid Log_Date into numbers. Throws RangeError if it is not valid. */
export function parseLogDate(value: LogDate): DateParts {
  if (!isValidLogDate(value)) {
    throw new RangeError(`Not a valid log date: ${String(value)}`);
  }
  const match = LOG_DATE_PATTERN.exec(value)!;
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

/** Builds YYYY-MM-DD text. Throws RangeError if the parts are not a real date. */
export function formatLogDate(parts: DateParts): LogDate {
  const { year, month, day } = parts;
  if (!isRealDate(year, month, day)) {
    throw new RangeError(`Not a real calendar date: ${year}-${month}-${day}`);
  }
  return `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`;
}

/** Negative if a is earlier, 0 if equal, positive if a is later. */
export function compareLogDates(a: LogDate, b: LogDate): number {
  // Fixed-width YYYY-MM-DD text sorts the same as calendar order.
  return a < b ? -1 : a > b ? 1 : 0;
}

// Day count from a fixed origin (proleptic Gregorian), integers only.
function toDayNumber({ year, month, day }: DateParts): number {
  const y = month <= 2 ? year - 1 : year;
  const era = Math.floor(y / 400);
  const yearOfEra = y - era * 400;
  const dayOfYear = Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1;
  const dayOfEra =
    yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear;
  return era * 146097 + dayOfEra - 719468;
}

function fromDayNumber(dayNumber: number): DateParts {
  const z = dayNumber + 719468;
  const era = Math.floor(z / 146097);
  const dayOfEra = z - era * 146097;
  const yearOfEra = Math.floor(
    (dayOfEra -
      Math.floor(dayOfEra / 1460) +
      Math.floor(dayOfEra / 36524) -
      Math.floor(dayOfEra / 146096)) /
      365,
  );
  const dayOfYear =
    dayOfEra - (365 * yearOfEra + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100));
  const mp = Math.floor((5 * dayOfYear + 2) / 153);
  const day = dayOfYear - Math.floor((153 * mp + 2) / 5) + 1;
  const month = mp < 10 ? mp + 3 : mp - 9;
  const year = yearOfEra + era * 400 + (month <= 2 ? 1 : 0);
  return { year, month, day };
}

/**
 * Moves a Log_Date by a whole number of calendar days (negative goes back).
 * Throws RangeError if days is not a whole number or the result is outside
 * years 0000 to 9999.
 */
export function shiftLogDate(date: LogDate, days: number): LogDate {
  if (!Number.isInteger(days)) {
    throw new RangeError(`Days must be a whole number: ${days}`);
  }
  return formatLogDate(fromDayNumber(toDayNumber(parseLogDate(date)) + days));
}
