import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { addMaterialRequest } from "@/lib/appData";
import { appDataArb, materialRequestArb } from "../helpers/arbitraries";

describe("new material request", () => {
  // Feature: site-diary-core, Property 19: New Material_Requests start as requested and match their input
  // **Validates: Requirements 4.1**
  it("adds one request with status requested and the submitted values", () => {
    fc.assert(
      fc.property(
        appDataArb.filter((d) => d.sites.length > 0),
        fc.nat(),
        materialRequestArb(),
        (data, sitePick, generated) => {
          fc.pre(!data.materialRequests.some((r) => r.id === generated.id));
          const site = data.sites[sitePick % data.sites.length];
          // The status of the generated request is dropped on purpose.
          const input = {
            id: generated.id,
            siteId: site.id,
            itemName: generated.itemName,
            quantity: generated.quantity,
            unit: generated.unit,
            urgency: generated.urgency,
          };

          const next = addMaterialRequest(data, input);

          expect(next.materialRequests).toHaveLength(data.materialRequests.length + 1);
          const added = next.materialRequests.filter((r) => r.id === input.id);
          expect(added).toHaveLength(1);
          expect(added[0]).toEqual({ ...input, status: "requested" });
          // Existing requests are kept.
          expect(next.materialRequests.slice(0, data.materialRequests.length)).toEqual(
            data.materialRequests,
          );
        },
      ),
      { numRuns: 200 },
    );
  });
});
