import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { renameSite } from "@/lib/appData";
import { appDataArb, siteArb } from "../helpers/arbitraries";

describe("site rename", () => {
  // Feature: site-diary-core, Property 2: Renaming a Site preserves its logs and requests
  // **Validates: Requirements 1.2**
  it("keeps every log and request when a site is renamed", () => {
    fc.assert(
      fc.property(
        appDataArb.filter((d) => d.sites.length > 0),
        fc.nat(),
        siteArb,
        (data, pick, replacement) => {
          const target = data.sites[pick % data.sites.length];

          const next = renameSite(data, target.id, {
            name: replacement.name,
            location: replacement.location,
          });

          // Logs and requests are unchanged and still linked to the same site id.
          expect(next.dailyLogs).toEqual(data.dailyLogs);
          expect(next.materialRequests).toEqual(data.materialRequests);
          expect(next.currentSiteId).toBe(data.currentSiteId);

          // The site keeps its id and gets the new values.
          expect(next.sites.map((s) => s.id)).toEqual(data.sites.map((s) => s.id));
          const renamed = next.sites.find((s) => s.id === target.id)!;
          expect(renamed.name).toBe(replacement.name);
          expect(renamed.location).toBe(replacement.location);

          // Other sites are unchanged.
          expect(next.sites.filter((s) => s.id !== target.id)).toEqual(
            data.sites.filter((s) => s.id !== target.id),
          );
        },
      ),
      { numRuns: 200 },
    );
  });
});
