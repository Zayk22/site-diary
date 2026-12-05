import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { changeLogDate } from "@/lib/appData";
import { dailyLogsForSiteArb, siteArb } from "../helpers/arbitraries";

describe("log date clash", () => {
  // Feature: site-diary-core, Property 11: A Daily_Log cannot be retargeted onto another log's date
  // **Validates: Requirements 2.10**
  it("rejects a move onto another log's date and changes nothing", () => {
    fc.assert(
      fc.property(
        siteArb.chain((site) =>
          fc.tuple(
            fc.constant(site),
            dailyLogsForSiteArb(site.id, 6).filter((logs) => logs.length >= 2),
          ),
        ),
        fc.nat(),
        fc.nat(),
        ([site, logs], pickA, offset) => {
          const i = pickA % logs.length;
          const j = (i + 1 + (offset % (logs.length - 1))) % logs.length;
          const data = {
            sites: [site],
            dailyLogs: logs,
            materialRequests: [],
            currentSiteId: site.id,
          };
          const before = structuredClone(data);

          const result = changeLogDate(data, logs[i].id, logs[j].logDate);

          expect(result.ok).toBe(false);
          if (!result.ok) {
            expect(result.reason).toContain(logs[j].logDate);
          }
          // Both logs are unchanged.
          expect(data).toEqual(before);
          expect(data.dailyLogs[i]).toEqual(before.dailyLogs[i]);
          expect(data.dailyLogs[j]).toEqual(before.dailyLogs[j]);
        },
      ),
      { numRuns: 200 },
    );
  });
});
