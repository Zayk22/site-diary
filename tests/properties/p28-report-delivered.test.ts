import { describe, it } from "vitest";
import fc from "fast-check";
import { buildReport } from "@/lib/report";
import type { MaterialRequest } from "@/lib/types";
import {
  linesOf,
  materialLines,
  reportCaseArb,
  toReportInput,
  type ReportCase,
} from "../helpers/reportInput";

// Test-local rule: the singular word only when the quantity is exactly 1.
const SINGULAR: Record<string, string> = {
  bags: "bag",
  pieces: "piece",
  tonnes: "tonne",
  trips: "trip",
  litres: "litre",
};

// Lines that are not material items, the heading or the blank separator.
const otherLines = (text: string): string[] =>
  linesOf(text).filter(
    (l) => !l.startsWith("- ") && l !== "Materials needed" && l !== "",
  );

describe("report after a delivery", () => {
  // Feature: site-diary-core, Property 28: Marking a request delivered removes exactly one materials line
  // **Validates: Requirements 5.14**
  it("drops exactly one materials line and keeps everything else", () => {
    const withOpenRequest = reportCaseArb.filter((c) =>
      c.requests.some((r) => r.status !== "delivered"),
    );
    fc.assert(
      fc.property(
        withOpenRequest,
        fc.nat(),
        (c: ReportCase, pick: number) => {
          const openIds = c.requests.filter((r) => r.status !== "delivered").map((r) => r.id);
          // Request ids come from fc.uuid(); duplicates are possible only by chance, so pick by index.
          const openIndexes = c.requests
            .map((r, i) => (r.status !== "delivered" ? i : -1))
            .filter((i) => i >= 0);
          const target = openIndexes[pick % openIds.length];

          const updated: MaterialRequest[] = c.requests.map((r, i) =>
            i === target ? { ...r, status: "delivered" } : r,
          );

          const before = buildReport(toReportInput(c));
          const after = buildReport(toReportInput({ ...c, requests: updated }));

          const beforeItems = materialLines(before);
          const afterItems = materialLines(after);
          if (afterItems.length !== beforeItems.length - 1) return false;

          // The remaining items are the old items with one copy of the delivered line removed.
          const r = c.requests[target];
          const removed = `- ${r.itemName.trim()}: ${r.quantity} ${r.quantity === 1 ? SINGULAR[r.unit] : r.unit} (needed ${r.urgency})`;
          const rest = [...beforeItems];
          rest.splice(rest.indexOf(removed), 1);
          if (rest.length !== afterItems.length || !rest.every((l, i) => l === afterItems[i])) {
            return false;
          }

          const a = otherLines(before);
          const b = otherLines(after);
          return a.length === b.length && a.every((l, i) => l === b[i]);
        },
      ),
      { numRuns: 200 },
    );
  });
});
