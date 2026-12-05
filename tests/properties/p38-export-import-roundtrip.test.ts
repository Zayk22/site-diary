import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { exportAppData, importAppData } from "@/lib/storage/textStore";
import { appDataArb } from "../helpers/arbitraries";

describe("export then import", () => {
  // Feature: site-diary-core, Property 38: Export then import round-trips the text data
  // **Validates: Requirements 8.10, 8.14, 8.17**
  it("gives back equal sites, logs and requests", () => {
    fc.assert(
      fc.property(appDataArb, (data) => {
        const text = exportAppData(data);
        const result = importAppData(text);

        expect(result.ok).toBe(true);
        if (!result.ok) return;
        expect(result.data.sites).toEqual(data.sites);
        expect(result.data.dailyLogs).toEqual(data.dailyLogs);
        expect(result.data.materialRequests).toEqual(data.materialRequests);
        // The file does not hold the current site.
        expect(JSON.parse(text)).not.toHaveProperty("currentSiteId");
      }),
      { numRuns: 200 },
    );
  });
});
