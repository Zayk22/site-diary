import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { deleteLog } from "@/lib/appData";
import { appDataArb } from "../helpers/arbitraries";
import { createMemoryPhotoStore } from "../helpers/memoryIndexedDb";
import { seedPhotos } from "../helpers/photoHelpers";

describe("deleting a daily log", () => {
  // Feature: site-diary-core, Property 14: Deleting a Daily_Log cascades to its Photos
  // **Validates: Requirements 2.14**
  it("removes the log and its photos and leaves other logs' photos alone", async () => {
    await fc.assert(
      fc.asyncProperty(
        appDataArb.filter((d) => d.dailyLogs.length > 0),
        fc.nat(),
        async (data, pick) => {
          const store = createMemoryPhotoStore();
          await seedPhotos(store, data);
          const log = data.dailyLogs[pick % data.dailyLogs.length];

          // What the app does: read the photo ids first, then delete.
          for (const photoId of log.photoIds) await store.deletePhoto(photoId);
          const after = deleteLog(data, log.id);

          expect(after.dailyLogs.some((l) => l.id === log.id)).toBe(false);
          expect(after.dailyLogs).toEqual(data.dailyLogs.filter((l) => l.id !== log.id));
          expect(after.sites).toEqual(data.sites);
          expect(after.materialRequests).toEqual(data.materialRequests);
          for (const photoId of log.photoIds) {
            expect(await store.getPhoto(photoId)).toBeUndefined();
          }

          const keptPhotoIds = after.dailyLogs.flatMap((l) => l.photoIds);
          for (const photoId of keptPhotoIds) {
            expect(await store.getPhoto(photoId)).toBeDefined();
          }
          expect([...store.ids()].sort()).toEqual([...keptPhotoIds].sort());
        },
      ),
      { numRuns: 100 },
    );
  });
});
