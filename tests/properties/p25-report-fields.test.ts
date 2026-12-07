import { describe, it } from "vitest";
import fc from "fast-check";
import { buildReport } from "@/lib/report";
import { oracleLongDate, oracleWeather } from "../helpers/dateOracle";
import { linesOf, reportCaseArb, toReportInput } from "../helpers/reportInput";

describe("report fields", () => {
  // Feature: site-diary-core, Property 25: The Report includes every present field and omits every absent one
  // **Validates: Requirements 5.2, 5.3, 5.4**
  it("shows present fields and leaves out absent ones with their labels", () => {
    fc.assert(
      fc.property(reportCaseArb, (c) => {
        const lines = linesOf(buildReport(toReportInput(c)));
        const withLabel = (label: string) => lines.filter((l) => l.startsWith(`${label}: `));
        const only = (label: string, expected: string | null): boolean => {
          const found = withLabel(label);
          return expected === null
            ? found.length === 0
            : found.length === 1 && found[0] === `${label}: ${expected}`;
        };

        const { site, log } = c;
        const problems = log.problems.trim();
        return (
          only("Site", site.name.trim()) &&
          only("Date", oracleLongDate(log.logDate)) &&
          only("Work done", log.workDone.trim()) &&
          only("Weather", log.weather === null ? null : oracleWeather(log.weather)) &&
          only("Workers present", log.workersPresent === null ? null : String(log.workersPresent)) &&
          only("Problems", problems === "" ? null : problems) &&
          only("Photos", log.photoIds.length === 0 ? null : String(log.photoIds.length))
        );
      }),
      { numRuns: 200 },
    );
  });
});
