import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { filterLogsByDateSearch } from "@/lib/sorting";
import type { DailyLog } from "@/lib/types";
import { realDateArb } from "./helpers/arbitraries";

function log(id: string, logDate: string): DailyLog {
  return {
    id,
    siteId: "site-1",
    logDate,
    weather: null,
    workersPresent: null,
    workDone: "Work.",
    problems: "",
    photoIds: [],
  };
}

// Weekdays and months below are fixed, known dates:
//   2026-12-05 Saturday, December     2026-12-06 Sunday, December
//   2026-11-28 Saturday, November     2024-02-29 Thursday, February (leap day)
//   2025-01-01 Wednesday, January
const LOGS: DailyLog[] = [
  log("a", "2026-12-06"),
  log("b", "2026-12-05"),
  log("c", "2026-11-28"),
  log("d", "2025-01-01"),
  log("e", "2024-02-29"),
];

const ids = (logs: DailyLog[]): string[] => logs.map((l) => l.id);

describe("History search", () => {
  it("matches a month name in any letter case", () => {
    for (const text of ["dec", "DEC", "Dec", "december", "December", "DECEMBER"]) {
      expect(ids(filterLogsByDateSearch(LOGS, text))).toEqual(["a", "b"]);
    }
  });

  it("matches a weekday name in any letter case", () => {
    for (const text of ["sat", "Sat", "saturday", "SATURDAY"]) {
      expect(ids(filterLogsByDateSearch(LOGS, text))).toEqual(["b", "c"]);
    }
    expect(ids(filterLogsByDateSearch(LOGS, "sun"))).toEqual(["a"]);
  });

  it("still matches the YYYY-MM-DD text", () => {
    expect(ids(filterLogsByDateSearch(LOGS, "2026-12"))).toEqual(["a", "b"]);
    expect(ids(filterLogsByDateSearch(LOGS, "-12-"))).toEqual(["a", "b"]);
    expect(ids(filterLogsByDateSearch(LOGS, "2025"))).toEqual(["d"]);
  });

  it("finds a log on a leap day by date, month and weekday", () => {
    expect(ids(filterLogsByDateSearch(LOGS, "02-29"))).toEqual(["e"]);
    expect(ids(filterLogsByDateSearch(LOGS, "feb"))).toEqual(["e"]);
    expect(ids(filterLogsByDateSearch(LOGS, "thursday"))).toEqual(["e"]);
  });

  it("returns nothing for a month that matches no log", () => {
    expect(filterLogsByDateSearch(LOGS, "july")).toEqual([]);
  });

  it("matches every weekday for 'day' (all weekday names end in day)", () => {
    expect(ids(filterLogsByDateSearch(LOGS, "day"))).toEqual(["a", "b", "c", "d", "e"]);
  });

  it("returns all logs for empty text or spaces only, and ignores spaces around the text", () => {
    expect(ids(filterLogsByDateSearch(LOGS, ""))).toEqual(ids(LOGS));
    expect(ids(filterLogsByDateSearch(LOGS, "   "))).toEqual(ids(LOGS));
    expect(ids(filterLogsByDateSearch(LOGS, " december "))).toEqual(["a", "b"]);
  });

  it("does not change its input and keeps the original order", () => {
    const before = JSON.stringify(LOGS);
    const found = filterLogsByDateSearch(LOGS, "dec");
    expect(JSON.stringify(LOGS)).toBe(before);
    expect(found).not.toBe(LOGS);
    expect(found.every((l) => LOGS.includes(l))).toBe(true);
    const positions = found.map((l) => LOGS.indexOf(l));
    expect(positions).toEqual([...positions].sort((x, y) => x - y));
  });

  // Feature: site-diary-core, Property 33: Search results are always a subset that doesn't grow (names)
  // **Validates: Requirements 7.3, 7.9**
  it("results are an ordered subset for month and weekday text", () => {
    const logsArb = fc.uniqueArray(realDateArb, { maxLength: 10 }).map((dates) =>
      dates.map((d, i) => log(`l${i}`, d)),
    );
    const textArb = fc.constantFrom("dec", "JAN", "Sat", "sunday", "day", "u", "r", "2024", "-");
    fc.assert(
      fc.property(logsArb, textArb, (logs, text) => {
        const found = filterLogsByDateSearch(logs, text);
        const positions = found.map((l) => logs.indexOf(l));
        return (
          found.length <= logs.length &&
          positions.every((p) => p >= 0) &&
          positions.every((p, i) => i === 0 || positions[i - 1] < p)
        );
      }),
      { numRuns: 100 },
    );
  });
});
