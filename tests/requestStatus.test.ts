import { describe, it, expect } from "vitest";
import { updateMaterialRequest } from "@/lib/appData";
import { buildReport } from "@/lib/report";
import type { ReportInput } from "@/lib/report";
import { nextStatus, previousStatus } from "@/lib/requestStatus";
import { sortMaterialRequests } from "@/lib/sorting";
import type { AppData, MaterialRequest, RequestStatus } from "@/lib/types";

// Made-up sample: one site, three requests with different statuses.
function makeData(): AppData {
  return {
    sites: [{ id: "s1", name: "Demo Estate, Block C", location: "North gate" }],
    dailyLogs: [],
    materialRequests: [
      { id: "r1", siteId: "s1", itemName: "Cement", quantity: 20, unit: "bags", urgency: "today", status: "requested" },
      { id: "r2", siteId: "s1", itemName: "Sand", quantity: 3, unit: "trips", urgency: "this week", status: "ordered" },
      { id: "r3", siteId: "s1", itemName: "Rebar", quantity: 40, unit: "pieces", urgency: "later", status: "delivered" },
    ],
    currentSiteId: "s1",
  };
}

describe("nextStatus and previousStatus", () => {
  it("move forward one step, and stop at delivered", () => {
    expect(nextStatus("requested")).toBe("ordered");
    expect(nextStatus("ordered")).toBe("delivered");
    expect(nextStatus("delivered")).toBeNull();
  });

  it("move back one step, and stop at requested", () => {
    expect(previousStatus("delivered")).toBe("ordered");
    expect(previousStatus("ordered")).toBe("requested");
    expect(previousStatus("requested")).toBeNull();
  });

  it("undo each other wherever both have a step", () => {
    const all: RequestStatus[] = ["requested", "ordered", "delivered"];
    for (const status of all) {
      const next = nextStatus(status);
      if (next !== null) expect(previousStatus(next)).toBe(status);
      const previous = previousStatus(status);
      if (previous !== null) expect(nextStatus(previous)).toBe(status);
    }
  });
});

describe("moving a request back with updateMaterialRequest", () => {
  it.each([
    ["r2", "requested"],
    ["r3", "ordered"],
  ] as const)("changes only the status of %s", (id, status) => {
    const data = makeData();
    const before = structuredClone(data);
    const result = updateMaterialRequest(data, id, { status });

    const old = before.materialRequests.find((r) => r.id === id);
    const moved = result.materialRequests.find((r) => r.id === id);
    expect(old).toBeDefined();
    expect(moved).toEqual({ ...old, status });
    // Same positions, other requests untouched, rest of the data untouched.
    expect(result.materialRequests.map((r) => r.id)).toEqual(["r1", "r2", "r3"]);
    expect(result.materialRequests.filter((r) => r.id !== id)).toEqual(
      before.materialRequests.filter((r) => r.id !== id),
    );
    expect({ ...result, materialRequests: [] }).toEqual({ ...before, materialRequests: [] });
    // The input is not changed.
    expect(data).toEqual(before);
  });
});

describe("a request moved back reaches the report again", () => {
  // The same steps the app takes: filter status !== "delivered", then sort (ReportScreen).
  function reportFor(data: AppData): string {
    const input: ReportInput = {
      siteName: "Demo Estate, Block C",
      logDate: "2025-03-14",
      weather: null,
      workersPresent: null,
      workDone: "Poured slab",
      problems: "",
      photoCount: 0,
      openRequests: sortMaterialRequests(
        data.materialRequests.filter((r: MaterialRequest) => r.siteId === "s1" && r.status !== "delivered"),
      ),
    };
    return buildReport(input);
  }

  const REBAR_LINE = "- Rebar: 40 pieces (needed later)";
  const SAND_LINE = "- Sand: 3 trips (needed this week)";

  it("lists a request again after it moves from delivered to ordered", () => {
    const data = makeData();
    expect(reportFor(data)).not.toContain("Rebar");

    const back = updateMaterialRequest(data, "r3", { status: "ordered" });
    expect(reportFor(back)).toContain(REBAR_LINE);
  });

  it("keeps a request in the report when it moves from ordered to requested", () => {
    const data = makeData();
    expect(reportFor(data)).toContain(SAND_LINE);

    const back = updateMaterialRequest(data, "r2", { status: "requested" });
    expect(reportFor(back)).toContain(SAND_LINE);
  });
});
