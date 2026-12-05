import { describe, it } from "vitest";
import fc from "fast-check";
import { computeResizedDimensions } from "@/lib/photo";

const sizeArb = fc.record({
  width: fc.integer({ min: 1, max: 20000 }),
  height: fc.integer({ min: 1, max: 20000 }),
});

describe("Photo dimensions", () => {
  // Feature: site-diary-core, Property 15: Photo width is capped at 1280px and aspect ratio is preserved
  // **Validates: Requirements 3.4, 3.5**
  it("caps the width at 1280 and keeps the aspect ratio within one pixel", () => {
    fc.assert(
      fc.property(sizeArb, (original) => {
        const out = computeResizedDimensions(original, 1280);
        const expectedWidth = Math.min(original.width, 1280);
        const exactHeight = (original.height * expectedWidth) / original.width;
        return out.width === expectedWidth && out.height >= 1 && Math.abs(out.height - exactHeight) <= 1;
      }),
      { numRuns: 200 },
    );
  });

  // **Validates: Requirements 3.5**
  it("leaves images 1280 wide or narrower unchanged", () => {
    fc.assert(
      fc.property(
        fc.record({
          width: fc.integer({ min: 1, max: 1280 }),
          height: fc.integer({ min: 1, max: 20000 }),
        }),
        (original) => {
          const out = computeResizedDimensions(original, 1280);
          return out.width === original.width && out.height === original.height;
        },
      ),
      { numRuns: 100 },
    );
  });
});
