import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { deleteSite } from "@/lib/appData";
import { appDataArb } from "../helpers/arbitraries";
import { createMemoryPhotoStore } from "../helpers/memoryIndexedDb";
import { seedPhotos } from "../helpers/photoHelpers";

describe("deleting a site", () => {
  // Feature: site-diary-core, Property 4: Deleting a Site cascades completely
  // **Validates: Requirements 1.5**
  it("removes the site, its logs, requests and photos, and keeps the rest", async () => {
    await fc.assert(
      fc.asyncProperty(
        appDataArb.filter((d) => d.sites.length > 0),
        fc.nat(),
        async (data, pick) => {
          const store = createMemoryPhotoStore();
          await seedPhotos(store, data);
          const site = data.sites[pick % data.sites.length];

          // What the app does: read the photo ids first, then delete.
          const doomedLogs = data.dailyLogs.filter((l) => l.siteId === site.id);
          const doomedPhotoIds = doomedLogs.flatMap((l) => l.photoIds);
          for (const photoId of doomedPhotoIds) await store.deletePhoto(photoId);
          const after = deleteSite(data, site.id);

          expect(after.sites.some((s) => s.id === site.id)).toBe(false);
          expect(after.dailyLogs.some((l) => l.siteId === site.id)).toBe(false);
          expect(after.materialRequests.some((r) => r.siteId === site.id)).toBe(false);
          for (const photoId of doomedPhotoIds) {
            expect(await store.getPhoto(photoId)).toBeUndefined();
          }

          // Every other site keeps its data and photos.
          expect(after.sites).toEqual(data.sites.filter((s) => s.id !== site.id));
          expect(after.dailyLogs).toEqual(data.dailyLogs.filter((l) => l.siteId !== site.id));
          expect(after.materialRequests).toEqual(
            data.materialRequests.filter((r) => r.siteId !== site.id),
          );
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
