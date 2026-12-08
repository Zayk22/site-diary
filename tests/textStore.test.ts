import { describe, it, expect } from "vitest";
import { decodeExportFile, encodeExportFile } from "@/lib/exportFile";
import { MAX_PHOTOS_PER_LOG } from "@/lib/photo";
import {
  emptyAppData,
  exportAppData,
  importAppData,
  loadAppData,
  saveAppData,
  STORAGE_KEY,
} from "@/lib/storage/textStore";
import type { AppData } from "@/lib/types";
import { createMemoryLocalStorage } from "./helpers/memoryLocalStorage";

// Made-up sample data.
function makeData(): AppData {
  return {
    sites: [{ id: "s1", name: "Demo Estate, Block C", location: "North gate" }],
    dailyLogs: [
      {
        id: "l1",
        siteId: "s1",
        logDate: "2024-05-06",
        weather: "rain",
        workersPresent: 7,
        workDone: "Fixed formwork",
        problems: "",
        photoIds: ["p1"],
      },
    ],
    materialRequests: [
      {
        id: "m1",
        siteId: "s1",
        itemName: "Sand",
        quantity: 2.5,
        unit: "tonnes",
        urgency: "this week",
        status: "ordered",
      },
    ],
    currentSiteId: "s1",
  };
}

describe("loadAppData", () => {
  it("returns empty data, not corrupted, when nothing is saved", () => {
    const storage = createMemoryLocalStorage();
    expect(loadAppData(storage)).toEqual({ data: emptyAppData(), corrupted: false });
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("returns empty data and corrupted when the text is not valid", () => {
    const storage = createMemoryLocalStorage({ [STORAGE_KEY]: "{oops" });
    expect(loadAppData(storage)).toEqual({ data: emptyAppData(), corrupted: true });
  });

  it("leaves corrupt text unchanged until the next save", () => {
    const storage = createMemoryLocalStorage({ [STORAGE_KEY]: "{oops" });
    loadAppData(storage);
    expect(storage.getItem(STORAGE_KEY)).toBe("{oops");

    expect(saveAppData(makeData(), storage)).toEqual({ ok: true });
    expect(storage.getItem(STORAGE_KEY)).not.toBe("{oops");
    expect(loadAppData(storage)).toEqual({ data: makeData(), corrupted: false });
  });

  it("treats an unknown current site id as no current site", () => {
    const storage = createMemoryLocalStorage();
    saveAppData(makeData(), storage);
    const raw = JSON.parse(storage.getItem(STORAGE_KEY) as string);
    storage.setItem(STORAGE_KEY, JSON.stringify({ ...raw, currentSiteId: "gone" }));
    expect(loadAppData(storage).data.currentSiteId).toBeNull();
  });

  it("does not throw when no storage exists", () => {
    expect(loadAppData(null)).toEqual({ data: emptyAppData(), corrupted: true });
  });
});

describe("saveAppData", () => {
  it("returns a reason when setItem throws", () => {
    const storage = createMemoryLocalStorage();
    storage.failWrites = true;
    const result = saveAppData(makeData(), storage);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toMatch(/full or turned off/);
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("returns a reason when no storage exists", () => {
    const result = saveAppData(makeData(), null);
    expect(result.ok).toBe(false);
  });
});

describe("Export_File", () => {
  it("drops the current site and keeps the text data", () => {
    const file = JSON.parse(exportAppData(makeData()));
    expect(file.version).toBe(1);
    expect(file).not.toHaveProperty("currentSiteId");
    expect(file.sites).toEqual(makeData().sites);
  });

  it("decodes a file written by encodeExportFile", () => {
    const result = decodeExportFile(encodeExportFile(makeData()));
    expect(result.ok).toBe(true);
  });

  it("imports a valid file and picks its first site as current", () => {
    const result = importAppData(exportAppData(makeData()));
    expect(result).toEqual({ ok: true, data: makeData() });
  });

  it("rejects text that is not JSON", () => {
    expect(decodeExportFile("hello")).toEqual({
      ok: false,
      reason: "This file is not valid JSON.",
    });
  });

  it("rejects a wrong version", () => {
    const text = JSON.stringify({ ...JSON.parse(exportAppData(makeData())), version: 2 });
    const result = decodeExportFile(text);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toMatch(/version/);
  });

  it("rejects a missing list", () => {
    const file = JSON.parse(exportAppData(makeData()));
    delete file.dailyLogs;
    const result = decodeExportFile(JSON.stringify(file));
    expect(result).toEqual({ ok: false, reason: "The file has no list of logs." });
  });

  it("rejects a value that is not allowed", () => {
    const file = JSON.parse(exportAppData(makeData()));
    file.materialRequests[0].unit = "boxes";
    const result = decodeExportFile(JSON.stringify(file));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toMatch(/unit/);
  });

  it("rejects a log with a date that is not real", () => {
    const file = JSON.parse(exportAppData(makeData()));
    file.dailyLogs[0].logDate = "2023-02-29";
    expect(decodeExportFile(JSON.stringify(file)).ok).toBe(false);
  });

  it("accepts exactly the photo limit and rejects more than the limit", () => {
    const withPhotos = (count: number) => {
      const file = JSON.parse(exportAppData(makeData()));
      file.dailyLogs[0].photoIds = Array.from({ length: count }, (_, i) => `p${i}`);
      return JSON.stringify(file);
    };
    expect(MAX_PHOTOS_PER_LOG).toBe(10);
    expect(decodeExportFile(withPhotos(MAX_PHOTOS_PER_LOG)).ok).toBe(true);
    expect(decodeExportFile(withPhotos(MAX_PHOTOS_PER_LOG + 1)).ok).toBe(false);
  });

  it("rejects a log that points at a missing site", () => {
    const file = JSON.parse(exportAppData(makeData()));
    file.dailyLogs[0].siteId = "nobody";
    expect(decodeExportFile(JSON.stringify(file)).ok).toBe(false);
  });
});
