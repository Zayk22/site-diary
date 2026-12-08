import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { MAX_PHOTOS_PER_LOG, planPhotoAdds } from "@/lib/photo";

describe("Photo limit", () => {
  // Feature: site-diary-core, Property 18: Adding photos never exceeds the photo limit (MAX_PHOTOS_PER_LOG)
  // **Validates: Requirements 3.2, 3.13**
  it("adds the smaller of the chosen count and the free slots, and reports the rest", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: MAX_PHOTOS_PER_LOG }),
        fc.integer({ min: 0, max: MAX_PHOTOS_PER_LOG + 5 }),
        (existing, chosen) => {
          const plan = planPhotoAdds(existing, chosen);
          return (
            plan.toAdd === Math.min(chosen, MAX_PHOTOS_PER_LOG - existing) &&
            plan.toAdd + plan.notAdded === chosen &&
            plan.notAdded >= 0 &&
            existing + plan.toAdd <= MAX_PHOTOS_PER_LOG
          );
        },
      ),
      { numRuns: 200 },
    );
  });

  it("the limit is 10", () => {
    expect(MAX_PHOTOS_PER_LOG).toBe(10);
  });

  it("handles the counts just below, at and just above the limit", () => {
    const limit = MAX_PHOTOS_PER_LOG;
    // One free slot, then exactly one, then one too many.
    expect(planPhotoAdds(limit - 1, 1)).toEqual({ toAdd: 1, notAdded: 0 });
    expect(planPhotoAdds(limit - 1, 2)).toEqual({ toAdd: 1, notAdded: 1 });
    // Already full.
    expect(planPhotoAdds(limit, 1)).toEqual({ toAdd: 0, notAdded: 1 });
    // More chosen than the free space.
    expect(planPhotoAdds(0, limit + 1)).toEqual({ toAdd: limit, notAdded: 1 });
    expect(planPhotoAdds(3, limit + 4)).toEqual({ toAdd: limit - 3, notAdded: 4 + 3 });
    // Over the limit already (should not happen): adds nothing.
    expect(planPhotoAdds(limit + 2, 3)).toEqual({ toAdd: 0, notAdded: 3 });
  });
});
