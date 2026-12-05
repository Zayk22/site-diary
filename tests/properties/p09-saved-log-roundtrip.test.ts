import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { saveLog } from "@/lib/appData";
import { loadAppData, saveAppData } from "@/lib/storage/textStore";
import { appDataArb, dailyLogArb } from "../helpers/arbitraries";
import { createMemoryLocalStorage } from "../helpers/memoryLocalStorage";

describe("saved logs", () => {
  // Feature: site-diary-core, Property 9: Saved Daily_Logs round-trip through the Text_Store
  // **Validates: Requirements 2.8**
  it("reads back an equal log by site and date", () => {
    fc.assert(
      fc.property(
        appDataArb.filter((d) => d.sites.length > 0),
        fc.nat(),
        dailyLogArb(),
        (data, pick, log) => {
          const site = data.sites[pick % data.sites.length];
          const toSave = { ...log, siteId: site.id };
          const storage = createMemoryLocalStorage();

          saveAppData(saveLog(data, toSave), storage);
          const loaded = loadAppData(storage);

          expect(loaded.corrupted).toBe(false);
          const found = loaded.data.dailyLogs.filter(
            (l) => l.siteId === site.id && l.logDate === toSave.logDate,
          );
          expect(found).toEqual([toSave]);
        },
      ),
      { numRuns: 200 },
    );
  });
});
