import { describe, it } from "vitest";
import fc from "fast-check";
import { sortMaterialRequests } from "@/lib/sorting";
import { materialRequestArb } from "../helpers/arbitraries";

const URGENCY_RANK = { today: 0, "this week": 1, later: 2 } as const;
const isOpen = (status: string): boolean => status !== "delivered";

describe("material request ordering", () => {
  // Feature: site-diary-core, Property 24: Material_Requests display in open-before-delivered, urgency-ordered groups
  // **Validates: Requirements 4.11**
  it("puts open before delivered, then today, this week, later", () => {
    fc.assert(
      fc.property(fc.array(materialRequestArb(), { maxLength: 12 }), (requests) => {
        const before = JSON.stringify(requests);
        const sorted = sortMaterialRequests(requests);

        // Input is not changed, and the same requests come back.
        if (JSON.stringify(requests) !== before) return false;
        if (sorted.length !== requests.length) return false;
        const ids = (list: typeof requests) => list.map((r) => r.id).sort().join();
        if (ids(sorted) !== ids(requests)) return false;

        for (let i = 1; i < sorted.length; i++) {
          const prev = sorted[i - 1];
          const next = sorted[i];
          // No open request after a delivered one.
          if (!isOpen(prev.status) && isOpen(next.status)) return false;
          // Same group: urgency never goes backwards.
          if (
            isOpen(prev.status) === isOpen(next.status) &&
            URGENCY_RANK[prev.urgency] > URGENCY_RANK[next.urgency]
          ) {
            return false;
          }
        }
        return true;
      }),
      { numRuns: 200 },
    );
  });
});
