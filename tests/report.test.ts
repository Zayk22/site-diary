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
        "Date: Friday 14 March 2025",
        "Weather: Sunny",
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
      [
        "Site: Demo Estate, Block C",
        "Date: Friday 14 March 2025",
        "Work done: Cleared the access road.",
      ].join("\n"),
    );
  });

  it("uses the singular unit for a quantity of exactly 1 and the plural otherwise", () => {
    const base: ReportInput = {
      siteName: SITE,
      logDate: "2025-03-14",
      weather: null,
      workersPresent: null,
      workDone: "Fixing doors.",
      problems: "",
      photoCount: 0,
      openRequests: [request("r1", "Door handles", 1, "pieces", "today", "requested")],
    };
    expect(buildReport(base)).toContain("- Door handles: 1 piece (needed today)");

    const two = { ...base, openRequests: [request("r1", "Door handles", 2, "pieces", "today", "requested")] };
    expect(buildReport(two)).toContain("- Door handles: 2 pieces (needed today)");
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
        "Date: Saturday 15 March 2025",
        "Weather: Rain",
        "Workers present: 0",
        "Work done: Site closed for heavy rain.",
      ].join("\n"),
    );
  });
});

function dateLine(logDate: string, weather: ReportInput["weather"] = null): string[] {
  const text = buildReport({
    siteName: SITE,
    logDate,
    weather,
    workersPresent: null,
    workDone: "Work.",
    problems: "",
    photoCount: 0,
    openRequests: [],
  });
  return text.split("\n");
}

describe("report date and weather wording", () => {
  const cases: Array<[string, string]> = [
    ["2026-12-05", "Saturday 5 December 2026"], // a Saturday, day without leading zero
    ["2025-01-05", "Sunday 5 January 2025"], // a Sunday
    ["2024-02-29", "Thursday 29 February 2024"], // leap day
    ["2025-01-01", "Wednesday 1 January 2025"], // day 1, start of year
    ["2025-12-31", "Wednesday 31 December 2025"], // day 31, end of year
    ["2026-01-01", "Thursday 1 January 2026"], // across the year border
    ["0005-01-01", "Saturday 1 January 5"], // year below 1000 is a plain number
  ];

  it.each(cases)("shows %s as %s", (logDate, expected) => {
    expect(dateLine(logDate)[1]).toBe(`Date: ${expected}`);
  });

  it("starts the weather with a capital letter", () => {
    expect(dateLine("2025-03-14", "sunny")).toContain("Weather: Sunny");
    expect(dateLine("2025-03-14", "cloudy")).toContain("Weather: Cloudy");
    expect(dateLine("2025-03-14", "rain")).toContain("Weather: Rain");
  });

  it("leaves out the weather line when no weather is set", () => {
    expect(dateLine("2025-03-14").some((line) => line.startsWith("Weather"))).toBe(false);
  });
});
