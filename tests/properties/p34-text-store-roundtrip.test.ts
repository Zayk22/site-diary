import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { loadAppData, saveAppData } from "@/lib/storage/textStore";
import { appDataArb } from "../helpers/arbitraries";
import { createMemoryLocalStorage } from "../helpers/memoryLocalStorage";

describe("Text_Store round-trip", () => {
  // Feature: site-diary-core, Property 34: App data round-trips through the Text_Store
  // **Validates: Requirements 8.3, 8.4**
  it("loads back exactly what was saved", () => {
    fc.assert(
      fc.property(appDataArb, (data) => {
        const before = structuredClone(data);
        const storage = createMemoryLocalStorage();

        expect(saveAppData(data, storage)).toEqual({ ok: true });
        const loaded = loadAppData(storage);

        expect(loaded.corrupted).toBe(false);
        expect(loaded.data).toEqual(data);
        // Saving does not change the data that was passed in.
        expect(data).toEqual(before);
      }),
      { numRuns: 200 },
    );
  });
});
