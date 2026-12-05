// Sorting and search. Pure functions. They never change their input:
// every function returns a new array.

import { compareLogDates } from "./date";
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
 * Keeps the logs whose Log_Date contains the search text. Empty text keeps
 * all logs. The original order is kept.
 */
export function filterLogsByDateSearch(logs: DailyLog[], searchText: string): DailyLog[] {
  if (searchText === "") return [...logs];
  return logs.filter((log) => log.logDate.includes(searchText));
}
