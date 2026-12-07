// Test-only oracle for weekday and month names. It is written separately from
// lib/dateNames.ts on purpose: it counts days from 1970-01-01 (a Thursday)
// instead of using Sakamoto's method, and has its own name tables.

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTH_NAMES = [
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
];

function daysFromCivil(y: number, m: number, d: number): number {
  const yy = m <= 2 ? y - 1 : y;
  const era = Math.floor(yy / 400);
  const yoe = yy - era * 400;
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

export function oracleParts(date: string): { year: number; month: number; day: number } {
  const [y, m, d] = date.split("-").map(Number);
  return { year: y, month: m, day: d };
}

export function oracleWeekday(date: string): string {
  const { year, month, day } = oracleParts(date);
  const days = daysFromCivil(year, month, day);
  return DAY_NAMES[(((days + 4) % 7) + 7) % 7];
}

export function oracleMonth(date: string): string {
  return MONTH_NAMES[oracleParts(date).month - 1];
}

/** "Saturday 5 December 2026" */
export function oracleLongDate(date: string): string {
  const { year, day } = oracleParts(date);
  return `${oracleWeekday(date)} ${day} ${oracleMonth(date)} ${year}`;
}

export function oracleWeather(weather: "sunny" | "cloudy" | "rain"): string {
  return { sunny: "Sunny", cloudy: "Cloudy", rain: "Rain" }[weather];
}
