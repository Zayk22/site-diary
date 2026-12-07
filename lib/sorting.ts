// Sorting and search. Pure functions. They never change their input:
// every function returns a new array.

import { compareLogDates } from "./date";
import { dateSearchTexts } from "./dateNames";
import type { DailyLog, MaterialRequest, Urgency } from "./types";

const URGENCY_RANK: Record<Urgency, number> = {
  today: 0,
  "this week": 1,
  later: 2,
};

function groupRank(request: MaterialRequest): number {
  return request.status === "delivered" ? 1 : 0;
}

/**
 * Open requests (requested or ordered) first, then delivered. Within each
 * group: today, then this week, then later. Equal requests keep their order.
 */
export function sortMaterialRequests(requests: MaterialRequest[]): MaterialRequest[] {
  return [...requests].sort(
    (a, b) =>
      groupRank(a) - groupRank(b) || URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency],
  );
}

/** Newest Log_Date first. */
export function sortDailyLogsNewestFirst(logs: DailyLog[]): DailyLog[] {
  return [...logs].sort((a, b) => compareLogDates(b.logDate, a.logDate));
}

/**
 * Keeps the logs that match the search text. The original order is kept.
 *
 * Rule: the text is trimmed and lowercased. If nothing is left (empty or only
 * spaces) all logs are kept. Otherwise a log matches when that text is a
 * substring of its YYYY-MM-DD text, its full month name or its full weekday
 * name (names in lowercase). This is a substring match, so "dec" finds
 * December and "sat" finds Saturday only. "day" matches every weekday (all
 * seven names end in "day"), and "u" matches several names. That is expected.
 *
 * Choice: one trimmed text is used for the date text and the names, so a
 * trailing space added by a phone keyboard after a word does not hide results.
 * Numeric searches such as "2026-12" or "-12-" behave as before. The only
 * change from the old rule is that spaces around the text are ignored.
 */
export function filterLogsByDateSearch(logs: DailyLog[], searchText: string): DailyLog[] {
  const needle = searchText.trim().toLowerCase();
  if (needle === "") return [...logs];
  return logs.filter((log) => dateSearchTexts(log.logDate).some((text) => text.includes(needle)));
}
