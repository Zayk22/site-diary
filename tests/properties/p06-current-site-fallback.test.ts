import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { deleteSite } from "@/lib/appData";
import { appDataArb } from "../helpers/arbitraries";
import type { Site } from "@/lib/types";

// Same name order as the app: ignore case, then exact text, then id.
function sortsBefore(a: Site, b: Site): boolean {
  const lowerA = a.name.toLowerCase();
  const lowerB = b.name.toLowerCase();
  if (lowerA !== lowerB) return lowerA < lowerB;
  if (a.name !== b.name) return a.name < b.name;
  return a.id < b.id;
}

describe("current site fallback", () => {
  // Feature: site-diary-core, Property 6: Deleting the Current_Site falls back to the alphabetically first remaining Site
  // **Validates: Requirements 1.7**
  it("picks the remaining site whose name sorts first, or null", () => {
    fc.assert(
      fc.property(
        appDataArb.filter((d) => d.sites.length > 0),
        fc.nat(),
        (data, pick) => {
          const current = data.sites[pick % data.sites.length];
          const withCurrent = { ...data, currentSiteId: current.id };

          const next = deleteSite(withCurrent, current.id);

          expect(next.sites.some((s) => s.id === current.id)).toBe(false);
          if (next.sites.length === 0) {
            expect(next.currentSiteId).toBeNull();
            return;
          }
          const chosen = next.sites.find((s) => s.id === next.currentSiteId);
          expect(chosen).toBeDefined();
          for (const other of next.sites) {
            expect(sortsBefore(other, chosen!)).toBe(false);
          }
        },
      ),
      { numRuns: 200 },
    );
  });
});
