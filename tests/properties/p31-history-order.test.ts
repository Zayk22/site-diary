import { describe, it } from "vitest";
import fc from "fast-check";
import { sortDailyLogsNewestFirst } from "@/lib/sorting";
import { dailyLogsForSiteArb } from "../helpers/arbitraries";

describe("history ordering", () => {
  // Feature: site-diary-core, Property 31: History_View orders Daily_Logs newest-first with no duplicates
  // **Validates: Requirements 7.1, 7.8**
  it("orders logs strictly newest first and keeps each log once", () => {
    fc.assert(
      fc.property(dailyLogsForSiteArb("site-1", 10), (logs) => {
        const before = JSON.stringify(logs);
        const sorted = sortDailyLogsNewestFirst(logs);

        // Input is not changed.
        if (JSON.stringify(logs) !== before) return false;

        // Every log appears exactly once.
        if (sorted.length !== logs.length) return false;
        const ids = (list: typeof logs) => list.map((l) => l.id).sort().join();
        if (ids(sorted) !== ids(logs)) return false;

        // Strictly descending (dates are unique per site).
        for (let i = 1; i < sorted.length; i++) {
          if (!(sorted[i - 1].logDate > sorted[i].logDate)) return false;
        }
        return true;
      }),
      { numRuns: 200 },
    );
  });
});
