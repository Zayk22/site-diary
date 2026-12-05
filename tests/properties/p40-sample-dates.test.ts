import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { shiftLogDate } from "@/lib/date";
import { addSampleData, buildSampleData } from "@/lib/sample";
import { appDataArb, realDateArb } from "../helpers/arbitraries";

describe("sample dates", () => {
  // Feature: site-diary-core, Property 40: Sample dates are today and the two days before it
  // **Validates: Requirements 9.3**
  it("uses today and the two days before it", () => {
    fc.assert(
      fc.property(realDateArb, appDataArb, (today, data) => {
        const expected = [today, shiftLogDate(today, -1), shiftLogDate(today, -2)].sort();

        const built = buildSampleData(today);
        expect(built.dailyLogs.map((l) => l.logDate).sort()).toEqual(expected);

        const { data: loaded, added } = addSampleData(data, today);
        if (added) {
          const siteId = loaded.currentSiteId;
          const dates = loaded.dailyLogs
            .filter((l) => l.siteId === siteId)
            .map((l) => l.logDate)
            .sort();
          expect(dates).toEqual(expected);
        }
      }),
      { numRuns: 200 },
    );
  });
});
