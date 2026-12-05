import { describe, it } from "vitest";
import fc from "fast-check";
import { formatLogDate, parseLogDate } from "@/lib/date";
import { realDateArb } from "../helpers/arbitraries";

describe("date round-trip", () => {
  // Feature: site-diary-core, Property 13: Log_Date formatting round-trips
  // **Validates: Requirements 2.13**
  it("formatting the parsed date gives the original text", () => {
    fc.assert(
      fc.property(realDateArb, (s) => formatLogDate(parseLogDate(s)) === s),
      { numRuns: 200 },
    );
  });
});
