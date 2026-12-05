import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { updateMaterialRequest } from "@/lib/appData";
import { appDataArb, materialRequestArb } from "../helpers/arbitraries";
import type { MaterialRequest } from "@/lib/types";

describe("material request edits", () => {
  // Feature: site-diary-core, Property 22: Material_Request edits round-trip and don't affect other requests
  // **Validates: Requirements 4.8, 4.9**
  it("stores the edited fields and leaves other requests alone", () => {
    fc.assert(
      fc.property(
        appDataArb.filter((d) => d.materialRequests.length > 0),
        fc.nat(),
        materialRequestArb(),
        fc.array(fc.boolean(), { minLength: 5, maxLength: 5 }),
        (data, pick, source, mask) => {
          const target = data.materialRequests[pick % data.materialRequests.length];

          // Change any mix of the five editable fields.
          const changes: Partial<Omit<MaterialRequest, "id" | "siteId">> = {};
          if (mask[0]) changes.itemName = source.itemName;
          if (mask[1]) changes.quantity = source.quantity;
          if (mask[2]) changes.unit = source.unit;
          if (mask[3]) changes.urgency = source.urgency;
          if (mask[4]) changes.status = source.status;

          const next = updateMaterialRequest(data, target.id, changes);

          // Same requests in the same order.
          expect(next.materialRequests.map((r) => r.id)).toEqual(
            data.materialRequests.map((r) => r.id),
          );
          // Read back: updated values, same id and site.
          const updated = next.materialRequests.find((r) => r.id === target.id)!;
          expect(updated).toEqual({ ...target, ...changes });
          // Others are unchanged.
          expect(next.materialRequests.filter((r) => r.id !== target.id)).toEqual(
            data.materialRequests.filter((r) => r.id !== target.id),
          );
        },
      ),
      { numRuns: 200 },
    );
  });
});
