import { describe, it } from "vitest";
import fc from "fast-check";
import { buildReport } from "@/lib/report";
import { linesOf, reportCaseArb, toReportInput } from "../helpers/reportInput";

// A line that is only a label: words, a colon, then nothing or spaces.
const DANGLING_LABEL = /^[A-Za-z ]+:\s*$/;

describe("report labels", () => {
  // Feature: site-diary-core, Property 27: The Report never contains a dangling label
  // **Validates: Requirements 5.12**
  it("never has a line with only a label", () => {
    fc.assert(
      fc.property(reportCaseArb, (c) =>
        linesOf(buildReport(toReportInput(c))).every((line) => !DANGLING_LABEL.test(line)),
      ),
      { numRuns: 200 },
    );
  });
});
