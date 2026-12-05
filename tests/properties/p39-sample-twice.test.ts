import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { addSampleData, SAMPLE_SITE_NAME } from "@/lib/sample";
import { appDataArb, realDateArb } from "../helpers/arbitraries";

describe("loading sample data twice", () => {
  // Feature: site-diary-core, Property 39: Loading the sample data twice adds only one sample Site
  // **Validates: Requirements 9.4, 9.5**
  it("adds one sample site and leaves existing data unchanged", () => {
    fc.assert(
      fc.property(
        appDataArb.filter((d) => d.sites.every((s) => s.name !== SAMPLE_SITE_NAME)),
        realDateArb,
        (data, today) => {
          const before = structuredClone(data);
          const first = addSampleData(data, today);
          const second = addSampleData(first.data, today);

          expect(data).toEqual(before);
          expect(first.added).toBe(true);
          expect(second.added).toBe(false);
          expect(second.data).toEqual(first.data);

          const sampleSites = second.data.sites.filter((s) => s.name === SAMPLE_SITE_NAME);
          expect(sampleSites).toHaveLength(1);

          // Every pre-existing record is still there, unchanged.
          for (const site of data.sites) expect(second.data.sites).toContainEqual(site);
          for (const log of data.dailyLogs) expect(second.data.dailyLogs).toContainEqual(log);
          for (const r of data.materialRequests) {
            expect(second.data.materialRequests).toContainEqual(r);
          }

          // Ids stay unique.
          const ids = [
            ...second.data.sites.map((s) => s.id),
            ...second.data.dailyLogs.map((l) => l.id),
            ...second.data.materialRequests.map((r) => r.id),
          ];
          expect(new Set(ids).size).toBe(ids.length);
        },
      ),
      { numRuns: 200 },
    );
  });
});
