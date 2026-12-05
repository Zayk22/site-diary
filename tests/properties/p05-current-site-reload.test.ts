import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { setCurrentSite } from "@/lib/appData";
import { loadAppData, saveAppData } from "@/lib/storage/textStore";
import { appDataArb } from "../helpers/arbitraries";
import { createMemoryLocalStorage } from "../helpers/memoryLocalStorage";

describe("current site after a reload", () => {
  // Feature: site-diary-core, Property 5: Current_Site survives a reload
  // **Validates: Requirements 1.6**
  it("loads the same current site id that was saved", () => {
    fc.assert(
      fc.property(
        appDataArb.filter((d) => d.sites.length > 0),
        fc.nat(),
        (data, pick) => {
          const site = data.sites[pick % data.sites.length];
          const storage = createMemoryLocalStorage();

          saveAppData(setCurrentSite(data, site.id), storage);
          const loaded = loadAppData(storage);

          expect(loaded.corrupted).toBe(false);
          expect(loaded.data.currentSiteId).toBe(site.id);
        },
      ),
      { numRuns: 200 },
    );
  });
});
