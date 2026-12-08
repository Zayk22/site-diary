import { describe, it } from "vitest";
import fc from "fast-check";
import { buildReport } from "@/lib/report";
import { sortMaterialRequests } from "@/lib/sorting";
import type { MaterialRequest } from "@/lib/types";
import { linesOf, materialLines, reportCaseArb, toReportInput } from "../helpers/reportInput";

// Test-local rule: the singular word only when the quantity is exactly 1.
const SINGULAR: Record<string, string> = {
  bags: "bag",
  pieces: "piece",
  tonnes: "tonne",
  trips: "trip",
  litres: "litre",
};
const expectedLine = (r: MaterialRequest): string =>
  `- ${r.itemName.trim()}: ${r.quantity} ${r.quantity === 1 ? SINGULAR[r.unit] : r.unit} (needed ${r.urgency})`;

describe("report materials section", () => {
  // Feature: site-diary-core, Property 26: The materials section exactly mirrors the Open_Requests in display order
  // **Validates: Requirements 5.5, 5.6, 5.7, 5.8, 5.13**
  it("lists exactly the open requests in display order, and no heading when none are open", () => {
    fc.assert(
      fc.property(reportCaseArb, (c) => {
        const text = buildReport(toReportInput(c));
        const open = sortMaterialRequests(c.requests.filter((r) => r.status !== "delivered"));

        const lines = linesOf(text);
        const hasHeading = lines.includes("Materials needed");
        if (hasHeading !== open.length > 0) return false;

        const actual = materialLines(text);
        const expected = open.map(expectedLine);
        return actual.length === expected.length && actual.every((l, i) => l === expected[i]);
      }),
      { numRuns: 200 },
    );
  });
});
