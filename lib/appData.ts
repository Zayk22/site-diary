// App data functions. Pure functions. Each one returns new data and never
// changes its input. Ids come from the caller. No clock, storage or DOM.
// Inputs are assumed to be checked already by lib/validation.ts.

import type { LogDate } from "./date";
import type { AppData, DailyLog, MaterialRequest, Site } from "./types";

// ---- Sites -----------------------------------------------------------------

export function addSite(data: AppData, site: Site): AppData {
  return { ...data, sites: [...data.sites, { ...site }] };
}

export function renameSite(
  data: AppData,
  siteId: string,
  changes: { name?: string; location?: string },
): AppData {
  return {
    ...data,
    sites: data.sites.map((site) => {
      if (site.id !== siteId) return site;
      const next = { ...site };
      if (changes.name !== undefined) next.name = changes.name;
      if (changes.location !== undefined) next.location = changes.location;
      return next;
    }),
  };
}

/** Name order used to pick the next current site: ignores case, then by id. */
function compareSitesByName(a: Site, b: Site): number {
  const lowerA = a.name.toLowerCase();
  const lowerB = b.name.toLowerCase();
  if (lowerA !== lowerB) return lowerA < lowerB ? -1 : 1;
  if (a.name !== b.name) return a.name < b.name ? -1 : 1;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

export function deleteSite(data: AppData, siteId: string): AppData {
  const sites = data.sites.filter((site) => site.id !== siteId);
  const dailyLogs = data.dailyLogs.filter((log) => log.siteId !== siteId);
  const materialRequests = data.materialRequests.filter((r) => r.siteId !== siteId);

  let currentSiteId = data.currentSiteId;
  if (currentSiteId === siteId) {
    const first = [...sites].sort(compareSitesByName)[0];
    currentSiteId = first ? first.id : null;
  }
  return { sites, dailyLogs, materialRequests, currentSiteId };
}

export function setCurrentSite(data: AppData, siteId: string | null): AppData {
  return { ...data, currentSiteId: siteId };
}

// ---- Daily logs ------------------------------------------------------------

/** Inserts the log, or replaces the log with the same site and date. */
export function saveLog(data: AppData, log: DailyLog): AppData {
  const copy: DailyLog = { ...log, photoIds: [...log.photoIds] };
  const index = data.dailyLogs.findIndex(
    (existing) => existing.siteId === log.siteId && existing.logDate === log.logDate,
  );
  if (index === -1) {
    return { ...data, dailyLogs: [...data.dailyLogs, copy] };
  }
  const dailyLogs = [...data.dailyLogs];
  dailyLogs[index] = copy;
  return { ...data, dailyLogs };
}

export function changeLogDate(
  data: AppData,
  logId: string,
  newDate: LogDate,
): { ok: true; data: AppData } | { ok: false; reason: string } {
  const log = data.dailyLogs.find((l) => l.id === logId);
  if (!log) return { ok: false, reason: "That log was not found." };
  if (log.logDate === newDate) return { ok: true, data: { ...data } };

  const clash = data.dailyLogs.some(
    (other) => other.id !== logId && other.siteId === log.siteId && other.logDate === newDate,
  );
  if (clash) {
    return {
      ok: false,
      reason: `There is already a log for ${newDate}. Pick a different date.`,
    };
  }
  return {
    ok: true,
    data: {
      ...data,
      dailyLogs: data.dailyLogs.map((l) => (l.id === logId ? { ...l, logDate: newDate } : l)),
    },
  };
}

export function deleteLog(data: AppData, logId: string): AppData {
  return { ...data, dailyLogs: data.dailyLogs.filter((log) => log.id !== logId) };
}

// ---- Material requests -----------------------------------------------------

export function addMaterialRequest(
  data: AppData,
  request: Omit<MaterialRequest, "status">,
): AppData {
  const created: MaterialRequest = { ...request, status: "requested" };
  return { ...data, materialRequests: [...data.materialRequests, created] };
}

export function updateMaterialRequest(
  data: AppData,
  requestId: string,
  changes: Partial<Omit<MaterialRequest, "id" | "siteId">>,
): AppData {
  return {
    ...data,
    materialRequests: data.materialRequests.map((r) =>
      r.id === requestId ? { ...r, ...changes } : r,
    ),
  };
}

export function deleteMaterialRequest(data: AppData, requestId: string): AppData {
  return {
    ...data,
    materialRequests: data.materialRequests.filter((r) => r.id !== requestId),
  };
}
