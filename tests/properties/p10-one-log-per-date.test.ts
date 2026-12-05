import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { saveLog } from "@/lib/appData";
import { appDataArb, dailyLogArb } from "../helpers/arbitraries";

describe("one log per site and date", () => {
  // Feature: site-diary-core, Property 10: At most one Daily_Log per Site per date
  // **Validates: Requirements 2.9**
  it("replaces the log for the same site and date instead of adding a second", () => {
    fc.assert(
      fc.property(
        appDataArb.filter((d) => d.sites.length > 0),
        fc.nat(),
        dailyLogArb(),
        dailyLogArb(),
        fc.boolean(),
        fc.nat(),
        (data, sitePick, first, second, reuseExisting, logPick) => {
          const site = data.sites[sitePick % data.sites.length];
          const siteLogs = data.dailyLogs.filter((l) => l.siteId === site.id);
          const date =
            reuseExisting && siteLogs.length > 0
              ? siteLogs[logPick % siteLogs.length].logDate
              : first.logDate;

          const a = { ...first, siteId: site.id, logDate: date };
          const b = { ...second, siteId: site.id, logDate: date };

          const once = saveLog(data, a);
          const twice = saveLog(once, b);

          for (const result of [once, twice]) {
            const matches = result.dailyLogs.filter(
              (l) => l.siteId === site.id && l.logDate === date,
            );
            expect(matches).toHaveLength(1);
          }
          // The last saved log is the one that is kept.
          const kept = twice.dailyLogs.find(
            (l) => l.siteId === site.id && l.logDate === date,
          );
          expect(kept).toEqual(b);
          // Saving again never changes the count for this site and date.
          expect(twice.dailyLogs.length).toBe(once.dailyLogs.length);
        },
      ),
      { numRuns: 200 },
    );
  });
});
