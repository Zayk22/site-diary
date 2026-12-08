import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { MAX_PHOTOS_PER_LOG } from "@/lib/photo";
import { createMemoryPhotoStore } from "../helpers/memoryIndexedDb";
import { bytesArb, bytesOf, photoFor } from "../helpers/photoHelpers";

describe("photo removal", () => {
  // Feature: site-diary-core, Property 17: Removing a Photo leaves the others unchanged
  // **Validates: Requirements 3.9**
  it("removes exactly one photo and leaves the others as they were", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.uuid(),
        fc.uniqueArray(fc.tuple(fc.uuid(), bytesArb), {
          minLength: 1,
          maxLength: MAX_PHOTOS_PER_LOG,
          selector: ([id]) => id,
        }),
        fc.nat(),
        async (logId, entries, pick) => {
          const store = createMemoryPhotoStore();
          for (const [id, bytes] of entries) {
            await store.putPhoto(photoFor(id, logId, bytes));
          }
          const removed = entries[pick % entries.length];
          const kept = entries.filter((e) => e[0] !== removed[0]);

          await store.deletePhoto(removed[0]);

          expect(store.ids()).toHaveLength(entries.length - 1);
          expect(await store.getPhoto(removed[0])).toBeUndefined();
          for (const [id, bytes] of kept) {
            const read = await store.getPhoto(id);
            expect(read).toBeDefined();
            expect(read!.dailyLogId).toBe(logId);
            expect(await bytesOf(read!.blob)).toEqual([...bytes]);
          }
        },
      ),
      { numRuns: 100 },
    );
  });
});
