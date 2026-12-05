import { describe, it, expect } from "vitest";
import {
  addMaterialRequest,
  addSite,
  changeLogDate,
  deleteLog,
  deleteMaterialRequest,
  deleteSite,
  renameSite,
  saveLog,
  setCurrentSite,
  updateMaterialRequest,
} from "@/lib/appData";
import type { AppData, DailyLog, MaterialRequest } from "@/lib/types";

function makeLog(id: string, siteId: string, logDate: string): DailyLog {
  return {
    id,
    siteId,
    logDate,
    weather: "sunny",
    workersPresent: 4,
    workDone: "Poured slab",
    problems: "",
    photoIds: ["photo-1"],
  };
}

function makeRequest(id: string, siteId: string): MaterialRequest {
  return {
    id,
    siteId,
    itemName: "Cement",
    quantity: 20,
    unit: "bags",
    urgency: "today",
    status: "requested",
  };
}

// Made-up sample: two sites. "Demo Estate, Block C" is the current site.
function makeData(): AppData {
  return {
    sites: [
      { id: "s1", name: "Demo Estate, Block C", location: "North gate" },
      { id: "s2", name: "Harbour Yard", location: "" },
    ],
    dailyLogs: [
      makeLog("l1", "s1", "2024-05-06"),
      makeLog("l2", "s1", "2024-05-07"),
      makeLog("l3", "s2", "2024-05-06"),
    ],
    materialRequests: [makeRequest("r1", "s1"), makeRequest("r2", "s1"), makeRequest("r3", "s2")],
    currentSiteId: "s1",
  };
}

describe("app data functions do not change their input", () => {
  const cases: [string, (d: AppData) => unknown][] = [
    ["addSite", (d) => addSite(d, { id: "s3", name: "New Yard", location: "East" })],
    ["renameSite", (d) => renameSite(d, "s1", { name: "Renamed", location: "South" })],
    ["deleteSite", (d) => deleteSite(d, "s1")],
    ["setCurrentSite", (d) => setCurrentSite(d, "s2")],
    ["saveLog (insert)", (d) => saveLog(d, makeLog("l9", "s1", "2024-06-01"))],
    ["saveLog (replace)", (d) => saveLog(d, makeLog("l9", "s1", "2024-05-06"))],
    ["changeLogDate (ok)", (d) => changeLogDate(d, "l1", "2024-06-01")],
    ["changeLogDate (clash)", (d) => changeLogDate(d, "l1", "2024-05-07")],
    ["deleteLog", (d) => deleteLog(d, "l1")],
    [
      "addMaterialRequest",
      (d) =>
        addMaterialRequest(d, {
          id: "r9",
          siteId: "s1",
          itemName: "Sand",
          quantity: 3,
          unit: "tonnes",
          urgency: "later",
        }),
    ],
    ["updateMaterialRequest", (d) => updateMaterialRequest(d, "r1", { status: "delivered" })],
    ["deleteMaterialRequest", (d) => deleteMaterialRequest(d, "r1")],
  ];

  it.each(cases)("%s leaves its input deeply equal", (_name, run) => {
    const data = makeData();
    const before = structuredClone(data);
    run(data);
    expect(data).toEqual(before);
  });

  it("changing a returned log does not change the input log", () => {
    const data = makeData();
    const before = structuredClone(data);
    const log = makeLog("l9", "s1", "2024-06-01");
    const next = saveLog(data, log);
    next.dailyLogs[next.dailyLogs.length - 1].photoIds.push("photo-2");
    expect(log.photoIds).toEqual(["photo-1"]);
    expect(data).toEqual(before);
  });
});

describe("site functions", () => {
  it("deletes a site with its logs and requests, and keeps the others", () => {
    const next = deleteSite(makeData(), "s1");
    expect(next.sites.map((s) => s.id)).toEqual(["s2"]);
    expect(next.dailyLogs.map((l) => l.id)).toEqual(["l3"]);
    expect(next.materialRequests.map((r) => r.id)).toEqual(["r3"]);
  });

  it("moves the current site to the first remaining name", () => {
    const data: AppData = {
      ...makeData(),
      sites: [
        { id: "s1", name: "Demo Estate, Block C", location: "" },
        { id: "s2", name: "Zeta Yard", location: "" },
        { id: "s3", name: "alpha Yard", location: "" },
      ],
      currentSiteId: "s1",
    };
    expect(deleteSite(data, "s1").currentSiteId).toBe("s3");
  });

  it("keeps the current site when another site is deleted", () => {
    expect(deleteSite(makeData(), "s2").currentSiteId).toBe("s1");
  });

  it("sets the current site to null when the last site is deleted", () => {
    const data: AppData = {
      sites: [{ id: "s1", name: "Demo Estate, Block C", location: "" }],
      dailyLogs: [makeLog("l1", "s1", "2024-05-06")],
      materialRequests: [makeRequest("r1", "s1")],
      currentSiteId: "s1",
    };
    const next = deleteSite(data, "s1");
    expect(next).toEqual({
      sites: [],
      dailyLogs: [],
      materialRequests: [],
      currentSiteId: null,
    });
  });
});

describe("log functions", () => {
  it("replaces the log on the same site and date", () => {
    const data = makeData();
    const replacement = { ...makeLog("l9", "s1", "2024-05-06"), workDone: "Fixed rebar" };
    const next = saveLog(data, replacement);
    const matches = next.dailyLogs.filter(
      (l) => l.siteId === "s1" && l.logDate === "2024-05-06",
    );
    expect(matches).toEqual([replacement]);
    expect(next.dailyLogs).toHaveLength(data.dailyLogs.length);
  });

  it("allows the same date on a different site", () => {
    const next = saveLog(makeData(), makeLog("l9", "s2", "2024-05-07"));
    expect(next.dailyLogs).toHaveLength(4);
  });

  it("moves a log to a free date", () => {
    const result = changeLogDate(makeData(), "l1", "2024-06-01");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.dailyLogs.find((l) => l.id === "l1")?.logDate).toBe("2024-06-01");
    }
  });

  it("rejects a clash with a message that names the date", () => {
    const result = changeLogDate(makeData(), "l1", "2024-05-07");
    expect(result).toEqual({
      ok: false,
      reason: "There is already a log for 2024-05-07. Pick a different date.",
    });
  });

  it("accepts a date that another site already uses", () => {
    const result = changeLogDate(makeData(), "l2", "2024-05-06");
    expect(result.ok).toBe(false); // same site s1 has l1 on 2024-05-06
    const other = changeLogDate(makeData(), "l3", "2024-05-07");
    expect(other.ok).toBe(true); // s2 has no log on 2024-05-07
  });

  it("says so when the log is not found", () => {
    const result = changeLogDate(makeData(), "missing", "2024-06-01");
    expect(result.ok).toBe(false);
  });

  it("deletes only the chosen log", () => {
    expect(deleteLog(makeData(), "l2").dailyLogs.map((l) => l.id)).toEqual(["l1", "l3"]);
  });
});

describe("material request functions", () => {
  it("adds a request with status requested", () => {
    const next = addMaterialRequest(makeData(), {
      id: "r9",
      siteId: "s2",
      itemName: "Sand",
      quantity: 2.5,
      unit: "tonnes",
      urgency: "this week",
    });
    expect(next.materialRequests.at(-1)).toEqual({
      id: "r9",
      siteId: "s2",
      itemName: "Sand",
      quantity: 2.5,
      unit: "tonnes",
      urgency: "this week",
      status: "requested",
    });
  });

  it("updates only the chosen request", () => {
    const next = updateMaterialRequest(makeData(), "r2", { status: "ordered", quantity: 5 });
    expect(next.materialRequests.find((r) => r.id === "r2")).toMatchObject({
      status: "ordered",
      quantity: 5,
      itemName: "Cement",
    });
    expect(next.materialRequests.find((r) => r.id === "r1")).toEqual(makeRequest("r1", "s1"));
  });

  it("deletes only the chosen request", () => {
    const next = deleteMaterialRequest(makeData(), "r1");
    expect(next.materialRequests.map((r) => r.id)).toEqual(["r2", "r3"]);
  });
});
