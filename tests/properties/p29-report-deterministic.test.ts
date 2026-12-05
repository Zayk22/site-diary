import { describe, it } from "vitest";
import fc from "fast-check";
import { buildReport } from "@/lib/report";
import { reportCaseArb, toReportInput } from "../helpers/reportInput";

describe("report determinism", () => {
  // Feature: site-diary-core, Property 29: Report building is deterministic
  // **Validates: Requirements 5.10**
  it("returns the same text for the same input, and does not change the input", () => {
    fc.assert(
      fc.property(reportCaseArb, (c) => {
        const input = toReportInput(c);
        const snapshot = JSON.stringify(input);
        const first = buildReport(input);
        const second = buildReport(input);
        const fromCopy = buildReport(JSON.parse(snapshot));
        return first === second && first === fromCopy && JSON.stringify(input) === snapshot;
      }),
      { numRuns: 200 },
    );
  });
});
