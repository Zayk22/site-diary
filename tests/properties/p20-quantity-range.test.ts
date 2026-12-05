import { describe, it } from "vitest";
import fc from "fast-check";
import { MESSAGES, validateQuantity } from "@/lib/validation";
import { quantityArb } from "../helpers/arbitraries";

// Thousandths that are not whole hundredths: more than 2 decimal places.
const tooPreciseArb = fc
  .integer({ min: 1, max: 999_999_000 })
  .filter((t) => t % 10 !== 0)
  .map((t) => t / 1000);

const invalidNumberArb = fc.oneof(
  fc.constant(0),
  fc.integer({ min: -1_000_000, max: -1 }),
  fc.integer({ min: 1, max: 1_000_000 }).map((c) => -c / 100),
  // Above 999999 (999999.01 and up).
  fc.integer({ min: 99_999_901, max: 200_000_000 }).map((c) => c / 100),
  tooPreciseArb,
  fc.constantFrom(Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY),
);

const invalidStringArb = fc.oneof(
  fc.constantFrom("", "  ", "abc", "0", "0.00", "-1", "1.234", "1,5", "1e3", "1000000"),
  invalidNumberArb
    .filter((n) => Number.isFinite(n))
    .map((n) => n.toFixed(3)),
);

describe("quantity validation", () => {
  // Feature: site-diary-core, Property 20: Quantity is accepted exactly within its valid range and precision
  // **Validates: Requirements 4.5, 4.6**
  it("accepts 0.01 to 999999 with up to 2 decimals, as a number or as text", () => {
    fc.assert(
      fc.property(quantityArb, (q) => {
        const a = validateQuantity(q);
        const b = validateQuantity(String(q));
        return a.ok && a.value === q && b.ok && b.value === q;
      }),
      { numRuns: 300 },
    );
  });

  it("rejects values out of range or with more than 2 decimals", () => {
    fc.assert(
      fc.property(invalidNumberArb, (n) => {
        const r = validateQuantity(n);
        return !r.ok && r.message === MESSAGES.quantityRange;
      }),
      { numRuns: 300 },
    );
  });

  it("rejects text that is out of range or has more than 2 decimals", () => {
    fc.assert(
      fc.property(invalidStringArb, (s) => {
        const r = validateQuantity(s);
        return !r.ok && r.message === MESSAGES.quantityRange;
      }),
      { numRuns: 300 },
    );
  });
});
