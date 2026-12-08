// Export_File codec. Pure functions: no React, no DOM, no storage, no clock.
// The file holds text data only. It never holds photos or the current site.

import { isValidLogDate } from "./date";
import { MAX_PHOTOS_PER_LOG } from "./photo";
import type {
  AppData,
  DailyLog,
  MaterialRequest,
  Site,
} from "./types";
import { validateQuantity, validateWorkersPresent } from "./validation";

export interface ExportFileV1 {
  version: 1;
  sites: Site[];
  dailyLogs: DailyLog[];
  materialRequests: MaterialRequest[];
}

const WEATHER = ["sunny", "cloudy", "rain"];
const UNITS = ["bags", "pieces", "tonnes", "trips", "litres"];
const URGENCIES = ["today", "this week", "later"];
const STATUSES = ["requested", "ordered", "delivered"];

/** Builds the JSON text. Drops currentSiteId. Photos are never in AppData. */
export function encodeExportFile(data: AppData): string {
  const file: ExportFileV1 = {
    version: 1,
    sites: data.sites,
    dailyLogs: data.dailyLogs,
    materialRequests: data.materialRequests,
  };
  return JSON.stringify(file, null, 2);
}

type Result<T> = { ok: true; value: T } | { ok: false; reason: string };

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function bad(reason: string): { ok: false; reason: string } {
  return { ok: false, reason };
}

function readSite(raw: unknown, n: number): Result<Site> {
  const where = `Site ${n}`;
  if (!isObject(raw)) return bad(`${where} is not a record.`);
  if (typeof raw.id !== "string" || raw.id === "") return bad(`${where} has no id.`);
  if (typeof raw.name !== "string") return bad(`${where} has no name.`);
  if (typeof raw.location !== "string") return bad(`${where} has no location.`);
  return { ok: true, value: { id: raw.id, name: raw.name, location: raw.location } };
}

function readLog(raw: unknown, n: number): Result<DailyLog> {
  const where = `Log ${n}`;
  if (!isObject(raw)) return bad(`${where} is not a record.`);
  if (typeof raw.id !== "string" || raw.id === "") return bad(`${where} has no id.`);
  if (typeof raw.siteId !== "string") return bad(`${where} has no site.`);
  if (typeof raw.logDate !== "string" || !isValidLogDate(raw.logDate)) {
    return bad(`${where} has a date that is not a real date.`);
  }
  if (raw.weather !== null && !WEATHER.includes(raw.weather as string)) {
    return bad(`${where} has a weather value that is not allowed.`);
  }
  if (raw.workersPresent !== null) {
    if (
      typeof raw.workersPresent !== "number" ||
      !validateWorkersPresent(raw.workersPresent).ok
    ) {
      return bad(`${where} has a workers number that is not allowed.`);
    }
  }
  if (typeof raw.workDone !== "string") return bad(`${where} has no work done text.`);
  if (typeof raw.problems !== "string") return bad(`${where} has no problems text.`);
  if (
    !Array.isArray(raw.photoIds) ||
    raw.photoIds.length > MAX_PHOTOS_PER_LOG ||
    !raw.photoIds.every((p) => typeof p === "string")
  ) {
    return bad(`${where} has a photo list that is not allowed.`);
  }
  return {
    ok: true,
    value: {
      id: raw.id,
      siteId: raw.siteId,
      logDate: raw.logDate,
      weather: raw.weather as DailyLog["weather"],
      workersPresent: raw.workersPresent as number | null,
      workDone: raw.workDone,
      problems: raw.problems,
      photoIds: [...(raw.photoIds as string[])],
    },
  };
}

function readRequest(raw: unknown, n: number): Result<MaterialRequest> {
  const where = `Material request ${n}`;
  if (!isObject(raw)) return bad(`${where} is not a record.`);
  if (typeof raw.id !== "string" || raw.id === "") return bad(`${where} has no id.`);
  if (typeof raw.siteId !== "string") return bad(`${where} has no site.`);
  if (typeof raw.itemName !== "string") return bad(`${where} has no item name.`);
  if (typeof raw.quantity !== "number" || !validateQuantity(raw.quantity).ok) {
    return bad(`${where} has a quantity that is not allowed.`);
  }
  if (!UNITS.includes(raw.unit as string)) return bad(`${where} has a unit that is not allowed.`);
  if (!URGENCIES.includes(raw.urgency as string)) {
    return bad(`${where} has an urgency that is not allowed.`);
  }
  if (!STATUSES.includes(raw.status as string)) {
    return bad(`${where} has a status that is not allowed.`);
  }
  return {
    ok: true,
    value: {
      id: raw.id,
      siteId: raw.siteId,
      itemName: raw.itemName,
      quantity: raw.quantity,
      unit: raw.unit as MaterialRequest["unit"],
      urgency: raw.urgency as MaterialRequest["urgency"],
      status: raw.status as MaterialRequest["status"],
    },
  };
}

function readList<T>(
  raw: unknown,
  name: string,
  read: (item: unknown, n: number) => Result<T>,
): Result<T[]> {
  if (!Array.isArray(raw)) return bad(`The file has no list of ${name}.`);
  const out: T[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = read(raw[i], i + 1);
    if (!item.ok) return item;
    out.push(item.value);
  }
  return { ok: true, value: out };
}

/**
 * Checks the text and returns the data, or a reason in plain words.
 * Never returns part of the data.
 */
export function decodeExportFile(
  json: string,
): { ok: true; data: ExportFileV1 } | { ok: false; reason: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return bad("This file is not valid JSON.");
  }
  if (!isObject(parsed)) return bad("This file is not a Site Diary export.");
  if (parsed.version !== 1) return bad("This file has an unknown version. Only version 1 can be used.");

  const sites = readList(parsed.sites, "sites", readSite);
  if (!sites.ok) return sites;
  const logs = readList(parsed.dailyLogs, "logs", readLog);
  if (!logs.ok) return logs;
  const requests = readList(parsed.materialRequests, "material requests", readRequest);
  if (!requests.ok) return requests;

  const siteIds = new Set(sites.value.map((s) => s.id));
  if (siteIds.size !== sites.value.length) return bad("Two sites in this file have the same id.");
  if (new Set(logs.value.map((l) => l.id)).size !== logs.value.length) {
    return bad("Two logs in this file have the same id.");
  }
  if (new Set(requests.value.map((r) => r.id)).size !== requests.value.length) {
    return bad("Two material requests in this file have the same id.");
  }
  if (!logs.value.every((l) => siteIds.has(l.siteId))) {
    return bad("A log in this file belongs to a site that is not in the file.");
  }
  if (!requests.value.every((r) => siteIds.has(r.siteId))) {
    return bad("A material request in this file belongs to a site that is not in the file.");
  }
  const dayKeys = new Set(logs.value.map((l) => `${l.siteId}|${l.logDate}`));
  if (dayKeys.size !== logs.value.length) {
    return bad("Two logs in this file are for the same site and date.");
  }

  return {
    ok: true,
    data: {
      version: 1,
      sites: sites.value,
      dailyLogs: logs.value,
      materialRequests: requests.value,
    },
  };
}
