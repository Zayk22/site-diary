import { describe, it } from "vitest";
import fc from "fast-check";
import { MESSAGES, validateWorkersPresent } from "@/lib/validation";

const validArb = fc.integer({ min: 0, max: 9999 });

const invalidNumberArb = fc.oneof(
  fc.integer({ min: -1_000_000, max: -1 }),
  fc.integer({ min: 10_000, max: 1_000_000 }),
  fc.double({ noNaN: true, noDefaultInfinity: true, min: -20000, max: 20000 }).filter(
    (n) => !Number.isInteger(n),
  ),
  fc.constantFrom(Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY),
);

const invalidStringArb = fc.oneof(
  invalidNumberArb.map((n) => String(n)),
  fc.constantFrom("", "  ", "abc", "1.5", "-1", "10000", "1e3", "12 3", "0x10"),
);

describe("workers present validation", () => {
  // Feature: site-diary-core, Property 7: Workers-present accepts exactly the valid integer range
  // **Validates: Requirements 2.4, 2.5**
  it("accepts every whole number from 0 to 9999, as a number or as text", () => {
    fc.assert(
      fc.property(validArb, (n) => {
        const a = validateWorkersPresent(n);
        const b = validateWorkersPresent(String(n));
        return a.ok && a.value === n && b.ok && b.value === n;
      }),
      { numRuns: 200 },
    );
  });

  it("rejects everything else with the range message", () => {
    fc.assert(
      fc.property(fc.oneof(invalidNumberArb, invalidStringArb), (input) => {
        const r = validateWorkersPresent(input);
        return !r.ok && r.message === MESSAGES.workersRange;
      }),
      { numRuns: 300 },
    );
  });
});
