import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { isValidLogDate } from "@/lib/date";
import { encodeExportFile } from "@/lib/exportFile";
import {
  LAST_BACKUP_KEY,
  lastBackupLine,
  readLastBackup,
  writeLastBackup,
} from "@/lib/lastBackup";
import { exportAppData, STORAGE_KEY } from "@/lib/storage/textStore";
import type { AppData } from "@/lib/types";
import { createMemoryLocalStorage } from "./helpers/memoryLocalStorage";

const NO_BACKUP = "No backup yet. Download one so you do not lose your logs.";

function storageWith(value: string) {
  return createMemoryLocalStorage({ [LAST_BACKUP_KEY]: value });
}

describe("readLastBackup and lastBackupLine", () => {
  it("gives null and the no-backup line when nothing is stored", () => {
    const storage = createMemoryLocalStorage();
    expect(readLastBackup(storage)).toBeNull();
    expect(lastBackupLine(readLastBackup(storage))).toBe(NO_BACKUP);
  });

  it("reads a valid date and words it as a long date", () => {
    expect(readLastBackup(storageWith("2026-12-05"))).toBe("2026-12-05");
    expect(lastBackupLine("2026-12-05")).toBe("Last backup: Saturday 5 December 2026");
    expect(lastBackupLine("2024-02-29")).toBe("Last backup: Thursday 29 February 2024");
  });

  it.each([
    "",
    "yesterday",
    "2026-13-40",
    "2026-02-30",
    "20261205",
    "12345",
    "9".repeat(5000),
    '{"date":"2026-12-05"}',
    '"2026-12-05"',
    "   ",
    " 2026-12-05 ",
  ])("treats %j as no backup", (garbage) => {
    const storage = storageWith(garbage);
    expect(readLastBackup(storage)).toBeNull();
    expect(lastBackupLine(readLastBackup(storage))).toBe(NO_BACKUP);
  });

  it("gives null when there is no storage", () => {
    expect(readLastBackup(null)).toBeNull();
    expect(readLastBackup(undefined)).toBeNull();
  });

  it("gives null when getItem throws", () => {
    const storage = {
      getItem: () => {
        throw new Error("storage is turned off");
      },
      setItem: () => {},
    };
    expect(() => readLastBackup(storage)).not.toThrow();
    expect(readLastBackup(storage)).toBeNull();
  });

  // Feature: last backup, any stored text that is not a real date reads as no backup
  it("reads null for any stored text that is not a valid date", () => {
    fc.assert(
      fc.property(
        fc.string({ maxLength: 40 }).filter((s) => !isValidLogDate(s)),
        (text) => readLastBackup(storageWith(text)) === null,
      ),
      { numRuns: 200 },
    );
  });
});

describe("writeLastBackup", () => {
  it("round-trips a valid date", () => {
    const storage = createMemoryLocalStorage();
    expect(writeLastBackup(storage, "2026-12-05")).toBe(true);
    expect(readLastBackup(storage)).toBe("2026-12-05");
    expect(storage.getItem(LAST_BACKUP_KEY)).toBe("2026-12-05");
  });

  it("refuses an invalid date and writes nothing", () => {
    const storage = createMemoryLocalStorage();
    expect(writeLastBackup(storage, "2026-02-30")).toBe(false);
    expect(writeLastBackup(storage, "tomorrow")).toBe(false);
    expect(storage.getItem(LAST_BACKUP_KEY)).toBeNull();
  });

  it("returns false and does not throw when setItem throws", () => {
    const storage = createMemoryLocalStorage();
    storage.failWrites = true;
    expect(() => writeLastBackup(storage, "2026-12-05")).not.toThrow();
    expect(writeLastBackup(storage, "2026-12-05")).toBe(false);
  });

  it("returns false when there is no storage", () => {
    expect(writeLastBackup(null, "2026-12-05")).toBe(false);
    expect(writeLastBackup(undefined, "2026-12-05")).toBe(false);
  });
});

describe("the backup format is unchanged", () => {
  const data: AppData = {
    sites: [{ id: "s1", name: "Demo Estate, Block C", location: "North gate" }],
    dailyLogs: [],
    materialRequests: [],
    currentSiteId: "s1",
  };

  it("uses a key other than the main data key", () => {
    expect(LAST_BACKUP_KEY).not.toBe(STORAGE_KEY);
  });

  it("leaves the date and the key out of the backup text", () => {
    const storage = createMemoryLocalStorage();
    writeLastBackup(storage, "2026-12-05");
    for (const text of [encodeExportFile(data), exportAppData(data)]) {
      expect(text).not.toContain("2026-12-05");
      expect(text).not.toContain(LAST_BACKUP_KEY);
      expect(text).not.toContain("last-backup");
    }
    expect(Object.keys(JSON.parse(exportAppData(data))).sort()).toEqual([
      "dailyLogs",
      "materialRequests",
      "sites",
      "version",
    ]);
  });
});
