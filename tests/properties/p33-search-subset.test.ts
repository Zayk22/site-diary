import { describe, it } from "vitest";
import fc from "fast-check";
import { filterLogsByDateSearch } from "@/lib/sorting";
import { dailyLogsForSiteArb } from "../helpers/arbitraries";

describe("search results", () => {
  // Feature: site-diary-core, Property 33: Search results are always a subset that doesn't grow
  // **Validates: Requirements 7.9**
  it("only returns logs from the original list, and never more of them", () => {
    fc.assert(
      fc.property(
        dailyLogsForSiteArb("site-1", 10),
        fc.oneof(fc.string({ maxLength: 6 }), fc.constantFrom("", "20", "-0", "2024-")),
        (logs, text) => {
          const before = JSON.stringify(logs);
          const found = filterLogsByDateSearch(logs, text);
          if (JSON.stringify(logs) !== before) return false; // input not changed
          if (found.length > logs.length) return false;
          return found.every((log) => logs.includes(log));
        },
      ),
      { numRuns: 200 },
    );
  });
});
