import { describe, it } from "vitest";
import fc from "fast-check";
import { MESSAGES, validateWorkDone } from "@/lib/validation";
import { whitespaceOnlyArb } from "../helpers/arbitraries";

describe("work done validation", () => {
  // Feature: site-diary-core, Property 8: Whitespace-only work-done text is rejected
  // **Validates: Requirements 2.6**
  it("rejects empty and whitespace-only text with the work done message", () => {
    fc.assert(
      fc.property(whitespaceOnlyArb, (s) => {
        const r = validateWorkDone(s);
        return !r.ok && r.message === MESSAGES.workDoneRequired;
      }),
      { numRuns: 200 },
    );
  });

  it("accepts text with visible characters and returns it trimmed", () => {
    fc.assert(
      fc.property(
        whitespaceOnlyArb,
        fc.string({ minLength: 1, maxLength: 100 }).filter((s) => s.trim().length > 0),
        whitespaceOnlyArb,
        (pre, core, post) => {
          const r = validateWorkDone(pre + core + post);
          return r.ok && r.value === (pre + core + post).trim();
        },
      ),
      { numRuns: 200 },
    );
  });
});
