import { describe, it } from "vitest";
import fc from "fast-check";
import { isValidLogDate } from "@/lib/date";
import { invalidDateArb, realDateArb } from "../helpers/arbitraries";

// Independent oracle, written differently from lib/date.ts.
function oracle(text: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const lengths = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  if (mo < 1 || mo > 12) return false;
  const max = mo === 2 && leap ? 29 : lengths[mo - 1];
  return d >= 1 && d <= max;
}

describe("date validity", () => {
  // Feature: site-diary-core, Property 12: Only real calendar dates in YYYY-MM-DD form are valid Log_Dates
  // **Validates: Requirements 2.12**
  it("accepts every real date", () => {
    fc.assert(fc.property(realDateArb, (s) => isValidLogDate(s) === true), {
      numRuns: 200,
    });
  });

  it("rejects every invalid string", () => {
    fc.assert(fc.property(invalidDateArb, (s) => isValidLogDate(s) === false), {
      numRuns: 200,
    });
  });

  it("agrees with an independent check for any string", () => {
    fc.assert(
      fc.property(
        fc.oneof(fc.string({ maxLength: 12 }), realDateArb, invalidDateArb),
        (s) => isValidLogDate(s) === oracle(s),
      ),
      { numRuns: 300 },
    );
  });
});
