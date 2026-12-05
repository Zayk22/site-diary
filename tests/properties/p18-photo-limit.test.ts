import { describe, it } from "vitest";
import fc from "fast-check";
import { planPhotoAdds } from "@/lib/photo";

describe("Photo limit", () => {
  // Feature: site-diary-core, Property 18: Adding photos never exceeds the 6-photo limit
  // **Validates: Requirements 3.2, 3.13**
  it("adds the smaller of the chosen count and the free slots, and reports the rest", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 6 }), fc.integer({ min: 0, max: 10 }), (existing, chosen) => {
        const plan = planPhotoAdds(existing, chosen);
        return (
          plan.toAdd === Math.min(chosen, 6 - existing) &&
          plan.toAdd + plan.notAdded === chosen &&
          plan.notAdded >= 0 &&
          existing + plan.toAdd <= 6
        );
      }),
      { numRuns: 200 },
    );
  });
});
