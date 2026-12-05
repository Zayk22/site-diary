import { describe, it } from "vitest";
import fc from "fast-check";
import { MESSAGES, validateItemName } from "@/lib/validation";
import { whitespaceOnlyArb } from "../helpers/arbitraries";

describe("item name validation", () => {
  // Feature: site-diary-core, Property 21: Whitespace-only item names are rejected
  // **Validates: Requirements 4.7**
  it("rejects empty and whitespace-only names with the item name message", () => {
    fc.assert(
      fc.property(whitespaceOnlyArb, (s) => {
        const r = validateItemName(s);
        return !r.ok && r.message === MESSAGES.itemNameRequired;
      }),
      { numRuns: 200 },
    );
  });

  it("accepts names with visible text and returns them trimmed", () => {
    fc.assert(
      fc.property(
        whitespaceOnlyArb,
        fc.string({ minLength: 1, maxLength: 40 }).filter((s) => s.trim().length > 0),
        whitespaceOnlyArb,
        (pre, core, post) => {
          const r = validateItemName(pre + core + post);
          return r.ok && r.value === (pre + core + post).trim();
        },
      ),
      { numRuns: 200 },
    );
  });
});
