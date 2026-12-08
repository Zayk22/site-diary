import { describe, it } from "vitest";
import fc from "fast-check";
import type { Unit } from "@/lib/types";
import { unitLabel } from "@/lib/units";
import { quantityArb } from "../helpers/arbitraries";

// Test-local table of words (independent of lib/units.ts).
const TABLE: Record<Unit, { one: string; many: string }> = {
  bags: { one: "bag", many: "bags" },
  pieces: { one: "piece", many: "pieces" },
  tonnes: { one: "tonne", many: "tonnes" },
  trips: { one: "trip", many: "trips" },
  litres: { one: "litre", many: "litres" },
};

const unitArb: fc.Arbitrary<Unit> = fc.constantFrom("bags", "pieces", "tonnes", "trips", "litres");
const anyQuantityArb: fc.Arbitrary<number> = fc.oneof(quantityArb, fc.constant(1));

describe("unit singular and plural", () => {
  // Feature: site-diary-core, Property 41: The unit word is singular exactly when the quantity is 1
  // **Validates: Requirements 5.6, 4.2**
  it("uses the singular word iff the quantity is exactly 1, and is never empty", () => {
    fc.assert(
      fc.property(unitArb, anyQuantityArb, (unit, quantity) => {
        const label = unitLabel(unit, quantity);
        const expected = quantity === 1 ? TABLE[unit].one : TABLE[unit].many;
        return label === expected && label.length > 0;
      }),
      { numRuns: 200 },
    );
  });
});
