import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { addSite } from "@/lib/appData";
import { appDataArb, siteArb } from "../helpers/arbitraries";

describe("site creation", () => {
  // Feature: site-diary-core, Property 1: Site creation stores what was submitted
  // **Validates: Requirements 1.1**
  it("adds exactly one site with the submitted name and location", () => {
    fc.assert(
      fc.property(
        appDataArb,
        siteArb,
        (data, site) => {
          fc.pre(!data.sites.some((s) => s.id === site.id));

          const next = addSite(data, site);

          expect(next.sites).toHaveLength(data.sites.length + 1);
          const added = next.sites.filter((s) => s.id === site.id);
          expect(added).toHaveLength(1);
          expect(added[0].name).toBe(site.name);
          expect(added[0].location).toBe(site.location);
          // Existing sites are kept.
          expect(next.sites.slice(0, data.sites.length)).toEqual(data.sites);
        },
      ),
      { numRuns: 200 },
    );
  });
});
