import { describe, it } from "vitest";
import fc from "fast-check";
import { filterLogsByDateSearch } from "@/lib/sorting";
import { dailyLogsForSiteArb } from "../helpers/arbitraries";

/** Search text: empty, random, or a piece of a date (so matches are common). */
const searchTextArb: fc.Arbitrary<string> = fc.oneof(
  fc.constant(""),
  fc.string({ maxLength: 6 }),
  fc.constantFrom("2", "20", "-0", "-1", "-", "2024", "2024-05", "-05-", "29"),
  fc
    .tuple(fc.integer({ min: 0, max: 9 }), fc.integer({ min: 0, max: 10 }))
    .map(([start, length]) => "2024-05-06".slice(start, start + length)),
);

describe("date search", () => {
  // Feature: site-diary-core, Property 32: Date search filters by substring match
  // **Validates: Requirements 7.3, 7.4**
  it("keeps exactly the logs whose date contains the search text", () => {
    fc.assert(
      fc.property(dailyLogsForSiteArb("site-1", 10), searchTextArb, (logs, text) => {
        const found = filterLogsByDateSearch(logs, text);
        const expected = logs.filter((l) => l.logDate.includes(text));
        if (found.length !== expected.length) return false;
        if (!found.every((log, i) => log.id === expected[i].id)) return false;
        // Empty text returns all logs.
        if (text === "" && found.length !== logs.length) return false;
        return true;
      }),
      { numRuns: 200 },
    );
  });
});
