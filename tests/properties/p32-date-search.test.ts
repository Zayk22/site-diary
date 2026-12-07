import { describe, it } from "vitest";
import fc from "fast-check";
import { filterLogsByDateSearch } from "@/lib/sorting";
import { dailyLogsForSiteArb } from "../helpers/arbitraries";
import { oracleMonth, oracleWeekday } from "../helpers/dateOracle";

/**
 * Search text: empty, spaces, random, a piece of a date, or a piece of a
 * month or weekday name in mixed case (so matches are common).
 */
const searchTextArb: fc.Arbitrary<string> = fc.oneof(
  fc.constant(""),
  fc.constant("   "),
  fc.string({ maxLength: 6 }),
  fc.constantFrom("2", "20", "-0", "-1", "-", "2024", "2024-05", "-05-", "29"),
  fc
    .tuple(fc.integer({ min: 0, max: 9 }), fc.integer({ min: 0, max: 10 }))
    .map(([start, length]) => "2024-05-06".slice(start, start + length)),
  fc.constantFrom("dec", "DEC", "December", "may", "May", "sat", "SATURDAY", "Sun", "day", "u", "mon", " jan "),
  fc
    .tuple(
      fc.constantFrom("January", "May", "December", "Monday", "Saturday", "Wednesday"),
      fc.integer({ min: 0, max: 5 }),
      fc.integer({ min: 1, max: 9 }),
      fc.boolean(),
    )
    .map(([name, start, length, upper]) => {
      const piece = name.slice(start, start + length);
      return upper ? piece.toUpperCase() : piece.toLowerCase();
    }),
);

/** The rule, written separately: trim and lowercase, then look in the date, month and weekday. */
function oracleMatches(logDate: string, text: string): boolean {
  const needle = text.trim().toLowerCase();
  if (needle === "") return true;
  return (
    logDate.includes(needle) ||
    oracleMonth(logDate).toLowerCase().includes(needle) ||
    oracleWeekday(logDate).toLowerCase().includes(needle)
  );
}

describe("date search", () => {
  // Feature: site-diary-core, Property 32: Date search matches the date text, the month name and the weekday name
  // **Validates: Requirements 7.3, 7.4**
  it("keeps exactly the logs whose date text, month name or weekday name contains the text", () => {
    fc.assert(
      fc.property(dailyLogsForSiteArb("site-1", 10), searchTextArb, (logs, text) => {
        const found = filterLogsByDateSearch(logs, text);
        const expected = logs.filter((l) => oracleMatches(l.logDate, text));
        if (found.length !== expected.length) return false;
        if (!found.every((log, i) => log.id === expected[i].id)) return false;
        return true;
      }),
      { numRuns: 200 },
    );
  });

  // Feature: site-diary-core, Property 32: Date search filters by substring match (empty text)
  // **Validates: Requirements 7.3, 7.4**
  it("returns all logs for empty text", () => {
    fc.assert(
      fc.property(dailyLogsForSiteArb("site-1", 10), (logs) => {
        const found = filterLogsByDateSearch(logs, "");
        return found.length === logs.length && found.every((log, i) => log === logs[i]);
      }),
      { numRuns: 100 },
    );
  });
});
