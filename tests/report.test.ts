import { describe, it, expect } from "vitest";
import { buildReport, type ReportInput } from "@/lib/report";
import type { MaterialRequest } from "@/lib/types";

const SITE = "Demo Estate, Block C";

function request(
  id: string,
  itemName: string,
  quantity: number,
  unit: MaterialRequest["unit"],
  urgency: MaterialRequest["urgency"],
  status: MaterialRequest["status"],
): MaterialRequest {
  return { id, siteId: "site-1", itemName, quantity, unit, urgency, status };
}

describe("buildReport", () => {
  it("builds a full report, skipping delivered requests and using display order", () => {
    const input: ReportInput = {
      siteName: SITE,
      logDate: "2025-03-14",
      weather: "sunny",
      workersPresent: 12,
      workDone: "Poured the slab for the east wing.",
      problems: "Rebar delivery was late.",
      photoCount: 3,
      openRequests: [
        request("r1", "Paint", 5, "litres", "later", "requested"),
        request("r2", "Gravel", 2.5, "tonnes", "this week", "ordered"),
        request("r3", "Sand", 1, "trips", "today", "delivered"),
        request("r4", "Cement", 20, "bags", "today", "requested"),
      ],
    };

    expect(buildReport(input)).toBe(
      [
        "Site: Demo Estate, Block C",
        "Date: 2025-03-14",
        "Weather: sunny",
        "Workers present: 12",
        "Work done: Poured the slab for the east wing.",
        "Problems: Rebar delivery was late.",
        "Photos: 3",
        "",
        "Materials needed",
        "- Cement: 20 bags (needed today)",
        "- Gravel: 2.5 tonnes (needed this week)",
        "- Paint: 5 litres (needed later)",
      ].join("\n"),
    );
  });

  it("builds a minimal report with work done only", () => {
    const input: ReportInput = {
      siteName: SITE,
      logDate: "2025-03-14",
      weather: null,
      workersPresent: null,
      workDone: "Cleared the access road.",
      problems: "",
      photoCount: 0,
      openRequests: [],
    };

    expect(buildReport(input)).toBe(
      ["Site: Demo Estate, Block C", "Date: 2025-03-14", "Work done: Cleared the access road."].join(
        "\n",
      ),
    );
  });

  it("leaves out the materials section and heading when every request is delivered", () => {
    const input: ReportInput = {
      siteName: SITE,
      logDate: "2025-03-15",
      weather: "rain",
      workersPresent: 0,
      workDone: "Site closed for heavy rain.",
      problems: "   ",
      photoCount: 0,
      openRequests: [request("r1", "Cement", 10, "bags", "today", "delivered")],
    };

    expect(buildReport(input)).toBe(
      [
        "Site: Demo Estate, Block C",
        "Date: 2025-03-15",
        "Weather: rain",
        "Workers present: 0",
        "Work done: Site closed for heavy rain.",
      ].join("\n"),
    );
  });
});
