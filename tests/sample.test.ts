import { describe, it, expect } from "vitest";
import { deleteSite } from "@/lib/appData";
import { addSampleData, buildSampleData, SAMPLE_SITE_NAME } from "@/lib/sample";
import type { AppData } from "@/lib/types";

const TODAY = "2024-03-01";
const empty: AppData = { sites: [], dailyLogs: [], materialRequests: [], currentSiteId: null };

describe("buildSampleData", () => {
  const sample = buildSampleData(TODAY);

  it("has one site with the sample name", () => {
    expect(sample.sites).toHaveLength(1);
    expect(sample.sites[0].name).toBe("Demo Estate, Block C");
    expect(SAMPLE_SITE_NAME).toBe("Demo Estate, Block C");
  });

  it("has three logs on three different dates, today and the two days before", () => {
    expect(sample.dailyLogs).toHaveLength(3);
    expect(sample.dailyLogs.map((l) => l.logDate).sort()).toEqual([
      "2024-02-28",
      "2024-02-29",
      "2024-03-01",
    ]);
  });

  it("has at least two requests with different statuses", () => {
    expect(sample.materialRequests.length).toBeGreaterThanOrEqual(2);
    const statuses = new Set(sample.materialRequests.map((r) => r.status));
    expect(statuses.size).toBeGreaterThanOrEqual(2);
  });

  it("has no photos", () => {
    for (const log of sample.dailyLogs) expect(log.photoIds).toEqual([]);
  });

  it("is the same for the same date", () => {
    expect(buildSampleData(TODAY)).toEqual(sample);
  });
});

describe("addSampleData", () => {
  it("makes the sample site the current site", () => {
    const { data, added } = addSampleData(empty, TODAY);
    expect(added).toBe(true);
    expect(data.currentSiteId).toBe(data.sites[0].id);
    expect(data.sites[0].name).toBe(SAMPLE_SITE_NAME);
  });

  it("adds nothing when the sample site exists", () => {
    const once = addSampleData(empty, TODAY).data;
    const again = addSampleData(once, TODAY);
    expect(again.added).toBe(false);
    expect(again.data).toEqual(once);
  });

  it("does not change its input", () => {
    const input: AppData = {
      sites: [{ id: "sample-site", name: "Other", location: "" }],
      dailyLogs: [],
      materialRequests: [],
      currentSiteId: "sample-site",
    };
    const copy = structuredClone(input);
    const { data } = addSampleData(input, TODAY);
    expect(input).toEqual(copy);
    // The existing id was not reused.
    expect(data.sites.map((s) => s.id)).toEqual(["sample-site", "sample-site-2"]);
  });

  it("is deleted like any other site", () => {
    const { data } = addSampleData(empty, TODAY);
    const after = deleteSite(data, data.sites[0].id);
    expect(after).toEqual(empty);
  });

  it("keeps other sites when the sample site is deleted", () => {
    const other: AppData = {
      sites: [{ id: "a", name: "Other", location: "" }],
      dailyLogs: [],
      materialRequests: [],
      currentSiteId: "a",
    };
    const { data } = addSampleData(other, TODAY);
    const after = deleteSite(data, data.currentSiteId!);
    expect(after).toEqual(other);
  });
});
