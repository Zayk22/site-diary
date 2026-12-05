import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { deleteMaterialRequest } from "@/lib/appData";
import { appDataArb } from "../helpers/arbitraries";

describe("material request deletion", () => {
  // Feature: site-diary-core, Property 23: Deleting a Material_Request only removes that request
  // **Validates: Requirements 4.10**
  it("removes exactly the chosen request", () => {
    fc.assert(
      fc.property(
        appDataArb.filter((d) => d.materialRequests.length > 0),
        fc.nat(),
        (data, pick) => {
          const target = data.materialRequests[pick % data.materialRequests.length];

          const next = deleteMaterialRequest(data, target.id);

          expect(next.materialRequests).toHaveLength(data.materialRequests.length - 1);
          expect(next.materialRequests.some((r) => r.id === target.id)).toBe(false);
          expect(next.materialRequests).toEqual(
            data.materialRequests.filter((r) => r.id !== target.id),
          );
          // Nothing else changes.
          expect(next.sites).toEqual(data.sites);
          expect(next.dailyLogs).toEqual(data.dailyLogs);
          expect(next.currentSiteId).toBe(data.currentSiteId);
        },
      ),
      { numRuns: 200 },
    );
  });
});
