import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { exportAppData, importAppData, saveAppData, loadAppData, STORAGE_KEY } from "@/lib/storage/textStore";
import { appDataArb } from "../helpers/arbitraries";
import { createMemoryLocalStorage } from "../helpers/memoryLocalStorage";
import type { AppData } from "@/lib/types";

type Json = Record<string, unknown>;

/** A valid file changed in one way so that it must be rejected. */
function brokenFileArb(data: AppData): fc.Arbitrary<string> {
  const valid = (): Json => JSON.parse(exportAppData(data)) as Json;
  const options: fc.Arbitrary<string>[] = [
    // Wrong version.
    fc
      .oneof(
        fc.integer().filter((n) => n !== 1),
        fc.string(),
        fc.constant(null),
      )
      .map((version) => JSON.stringify({ ...valid(), version })),
    // One required top-level field missing.
    fc.constantFrom("version", "sites", "dailyLogs", "materialRequests").map((key) => {
      const file = valid();
      delete file[key];
      return JSON.stringify(file);
    }),
    // Cut short, so it is not valid JSON.
    fc.nat().map((cut) => {
      const text = exportAppData(data);
      return text.slice(0, cut % text.length);
    }),
  ];
  if (data.materialRequests.length > 0) {
    options.push(
      fc.constantFrom("boxes", "", "BAGS").map((unit) => {
        const file = valid();
        const requests = file.materialRequests as Json[];
        requests[0] = { ...requests[0], unit };
        return JSON.stringify(file);
      }),
    );
  }
  if (data.dailyLogs.length > 0) {
    options.push(
      fc.constantFrom("snow", "", "Sunny").map((weather) => {
        const file = valid();
        const logs = file.dailyLogs as Json[];
        logs[0] = { ...logs[0], weather };
        return JSON.stringify(file);
      }),
    );
  }
  return fc.oneof(...options);
}

describe("invalid import files", () => {
  // Feature: site-diary-core, Property 37: Invalid import files never change existing data
  // **Validates: Requirements 8.12, 8.13**
  it("rejects broken files with a reason and changes nothing", () => {
    fc.assert(
      fc.property(
        appDataArb,
        appDataArb.chain((other) =>
          fc.oneof(fc.string({ maxLength: 100 }), brokenFileArb(other)),
        ),
        (existing, text) => {
          const storage = createMemoryLocalStorage();
          saveAppData(existing, storage);
          const rawBefore = storage.getItem(STORAGE_KEY);

          const result = importAppData(text);

          expect(result.ok).toBe(false);
          if (!result.ok) expect(result.reason.length).toBeGreaterThan(0);
          expect(storage.getItem(STORAGE_KEY)).toBe(rawBefore);
          expect(loadAppData(storage).data).toEqual(existing);
        },
      ),
      { numRuns: 200 },
    );
  });
});
