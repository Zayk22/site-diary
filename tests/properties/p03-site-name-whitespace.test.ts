import { describe, it } from "vitest";
import fc from "fast-check";
import { MESSAGES, validateSiteName } from "@/lib/validation";
import { whitespaceOnlyArb } from "../helpers/arbitraries";

describe("site name validation", () => {
  // Feature: site-diary-core, Property 3: Whitespace-only Site names are rejected
  // **Validates: Requirements 1.3**
  it("rejects empty and whitespace-only names with the site name message", () => {
    fc.assert(
      fc.property(whitespaceOnlyArb, (s) => {
        const r = validateSiteName(s);
        return !r.ok && r.message === MESSAGES.siteNameRequired;
      }),
      { numRuns: 200 },
    );
  });

  it("accepts names with visible text and returns them trimmed", () => {
    fc.assert(
      fc.property(
        whitespaceOnlyArb,
        fc.string({ minLength: 1, maxLength: 30 }).filter((s) => s.trim().length > 0),
        whitespaceOnlyArb,
        (pre, core, post) => {
          const r = validateSiteName(pre + core + post);
          return r.ok && r.value === (pre + core + post).trim();
        },
      ),
      { numRuns: 200 },
    );
  });
});
