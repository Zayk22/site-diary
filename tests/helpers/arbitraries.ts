import fc from "fast-check";
import { MAX_PHOTOS_PER_LOG } from "@/lib/photo";
import type {
  AppData,
  DailyLog,
  MaterialRequest,
  RequestStatus,
  Site,
  Unit,
  Urgency,
  Weather,
} from "@/lib/types";

// ---- Dates -----------------------------------------------------------------
// These helpers do their own calendar math so tests do not depend on the
// module under test (lib/date.ts).

function isLeap(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) return isLeap(year) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

function pad(n: number, width: number): string {
  return String(n).padStart(width, "0");
}

function isRealDateText(text: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!m) return false;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  return month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month);
}

/** Real calendar dates as YYYY-MM-DD text, including leap days. */
export const realDateArb: fc.Arbitrary<string> = fc
  .record({
    year: fc.integer({ min: 1900, max: 2200 }),
    month: fc.integer({ min: 1, max: 12 }),
    dayIndex: fc.integer({ min: 0, max: 30 }),
  })
  .map(({ year, month, dayIndex }) => {
    const day = (dayIndex % daysInMonth(year, month)) + 1;
    return `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`;
  });

/** Strings that must not be accepted as a Log_Date. */
export const invalidDateArb: fc.Arbitrary<string> = fc.oneof(
  // Any text that is not a real date.
  fc.string({ maxLength: 16 }).filter((s) => !isRealDateText(s)),
  // Right shape, impossible values.
  fc
    .record({
      year: fc.integer({ min: 0, max: 9999 }),
      month: fc.integer({ min: 0, max: 99 }),
      day: fc.integer({ min: 0, max: 99 }),
    })
    .map(({ year, month, day }) => `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`)
    .filter((s) => !isRealDateText(s)),
  // Near misses: 29 Feb in a non-leap year, and day 31 in 30-day months.
  fc
    .integer({ min: 1901, max: 2199 })
    .filter((y) => !isLeap(y))
    .map((y) => `${pad(y, 4)}-02-29`),
  fc
    .tuple(fc.integer({ min: 1900, max: 2200 }), fc.constantFrom(4, 6, 9, 11))
    .map(([y, m]) => `${pad(y, 4)}-${pad(m, 2)}-31`),
  // Wrong separators or lengths.
  fc.constantFrom("2024/05/06", "2024-5-6", "24-05-06", "2024-05-06 ", " 2024-05-06", ""),
);

// ---- Strings ---------------------------------------------------------------

/** Empty or whitespace-only strings. */
export const whitespaceOnlyArb: fc.Arbitrary<string> = fc
  .array(
    fc.constantFrom(" ", "\t", "\n", "\r", "\u00a0", "\u2003", "\u3000", "\ufeff"),
    { maxLength: 20 },
  )
  .map((chars) => chars.join(""));

/** Text with at least one non-space character, already trimmed. */
const trimmedTextArb = (maxLength: number): fc.Arbitrary<string> =>
  fc
    .string({ minLength: 1, maxLength })
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

// ---- Enums -----------------------------------------------------------------

const weatherArb: fc.Arbitrary<Weather> = fc.constantFrom("sunny", "cloudy", "rain");
const unitArb: fc.Arbitrary<Unit> = fc.constantFrom(
  "bags",
  "pieces",
  "tonnes",
  "trips",
  "litres",
);
const urgencyArb: fc.Arbitrary<Urgency> = fc.constantFrom("today", "this week", "later");
const statusArb: fc.Arbitrary<RequestStatus> = fc.constantFrom(
  "requested",
  "ordered",
  "delivered",
);

// ---- Records ---------------------------------------------------------------

export const siteArb: fc.Arbitrary<Site> = fc.record({
  id: fc.uuid(),
  name: trimmedTextArb(30),
  location: fc.string({ maxLength: 40 }),
});

/** Quantity as integer cents divided by 100: 0.01 to 999999.00. */
export const quantityArb: fc.Arbitrary<number> = fc
  .integer({ min: 1, max: 99_999_900 })
  .map((cents) => cents / 100);

/** A Daily_Log for a given site and date (random if not given). */
export function dailyLogArb(
  siteId: fc.Arbitrary<string> = fc.uuid(),
  logDate: fc.Arbitrary<string> = realDateArb,
): fc.Arbitrary<DailyLog> {
  return fc.record({
    id: fc.uuid(),
    siteId,
    logDate,
    weather: fc.option(weatherArb, { nil: null }),
    workersPresent: fc.option(fc.integer({ min: 0, max: 9999 }), { nil: null }),
    workDone: trimmedTextArb(200),
    problems: fc.string({ maxLength: 200 }),
    photoIds: fc.uniqueArray(fc.uuid(), { maxLength: MAX_PHOTOS_PER_LOG }),
  });
}

/** Daily_Logs for one site, with unique dates (at most one per site and date). */
export function dailyLogsForSiteArb(
  siteId: string,
  maxLength = 5,
): fc.Arbitrary<DailyLog[]> {
  return fc
    .uniqueArray(realDateArb, { maxLength })
    .chain((dates) =>
      fc.tuple(...dates.map((d) => dailyLogArb(fc.constant(siteId), fc.constant(d)))),
    )
    .map((logs) => logs as DailyLog[]);
}

export function materialRequestArb(
  siteId: fc.Arbitrary<string> = fc.uuid(),
): fc.Arbitrary<MaterialRequest> {
  return fc.record({
    id: fc.uuid(),
    siteId,
    itemName: trimmedTextArb(40),
    quantity: quantityArb,
    unit: unitArb,
    urgency: urgencyArb,
    status: statusArb,
  });
}

export function materialRequestsForSiteArb(
  siteId: string,
  maxLength = 6,
): fc.Arbitrary<MaterialRequest[]> {
  return fc.array(materialRequestArb(fc.constant(siteId)), { maxLength });
}

/**
 * Consistent app data: unique site ids, every log and request points at an
 * existing site, one log per site and date, currentSiteId is null or a site.
 */
export const appDataArb: fc.Arbitrary<AppData> = fc
  .uniqueArray(siteArb, { maxLength: 4, selector: (s) => s.id })
  .chain((sites) =>
    fc.tuple(
      fc.tuple(...sites.map((s) => dailyLogsForSiteArb(s.id))),
      fc.tuple(...sites.map((s) => materialRequestsForSiteArb(s.id))),
      sites.length === 0
        ? fc.constant<string | null>(null)
        : fc.option(fc.constantFrom(...sites.map((s) => s.id)), { nil: null }),
    ).map(([logsPerSite, requestsPerSite, currentSiteId]) => ({
      sites,
      dailyLogs: (logsPerSite as DailyLog[][]).flat(),
      materialRequests: (requestsPerSite as MaterialRequest[][]).flat(),
      currentSiteId,
    })),
  );
