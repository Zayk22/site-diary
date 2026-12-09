import { describe, it } from "vitest";
import fc from "fast-check";
import { updateMaterialRequest } from "@/lib/appData";
import { nextStatus, previousStatus } from "@/lib/requestStatus";
import { appDataArb } from "../helpers/arbitraries";

describe("status undo", () => {
  // Feature: site-diary-core, Property 42: Moving a Material_Request forward then back returns the original request
  // **Validates: Requirements 4.12**
  it("forward then back, and back then forward, return the original data", () => {
    const withRequest = appDataArb.filter((d) => d.materialRequests.length > 0);
    fc.assert(
      fc.property(withRequest, fc.nat(), (data, pick) => {
        // Pick by index. Ids come from fc.uuid(), so skip the rare case of a repeated id.
        const index = pick % data.materialRequests.length;
        const target = data.materialRequests[index];
        fc.pre(data.materialRequests.filter((r) => r.id === target.id).length === 1);

        const snapshot = structuredClone(data);
        const next = nextStatus(target.status);
        if (next !== null) {
          const forward = updateMaterialRequest(data, target.id, { status: next });
          const previous = previousStatus(next);
          if (previous === null) return false;
          const back = updateMaterialRequest(forward, target.id, { status: previous });
          if (JSON.stringify(back) !== JSON.stringify(data)) return false;
        }

        const earlier = previousStatus(target.status);
        if (earlier !== null) {
          const back = updateMaterialRequest(data, target.id, { status: earlier });
          const following = nextStatus(earlier);
          if (following === null) return false;
          const forward = updateMaterialRequest(back, target.id, { status: following });
          if (JSON.stringify(forward) !== JSON.stringify(data)) return false;
        }

        // The input is never changed.
        return JSON.stringify(data) === JSON.stringify(snapshot);
      }),
      { numRuns: 200 },
    );
  });
});
