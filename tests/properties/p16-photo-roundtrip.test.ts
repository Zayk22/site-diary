import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { createMemoryPhotoStore } from "../helpers/memoryIndexedDb";
import { bytesArb, bytesOf, photoFor } from "../helpers/photoHelpers";

describe("photo round-trip", () => {
  // Feature: site-diary-core, Property 16: Saved Photos round-trip through the Photo_Store
  // **Validates: Requirements 3.7**
  it("reads back the same id, log link and image bytes", async () => {
    await fc.assert(
      fc.asyncProperty(fc.uuid(), fc.uuid(), bytesArb, async (id, logId, bytes) => {
        const store = createMemoryPhotoStore();
        const result = await store.putPhoto(photoFor(id, logId, bytes));
        expect(result).toEqual({ ok: true });

        const read = await store.getPhoto(id);
        expect(read).toBeDefined();
        expect(read!.id).toBe(id);
        expect(read!.dailyLogId).toBe(logId);
        expect(await bytesOf(read!.blob)).toEqual([...bytes]);
      }),
      { numRuns: 100 },
    );
  });
});
