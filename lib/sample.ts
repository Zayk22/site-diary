// Sample data. Pure functions. No clock, storage or DOM: today is passed in.
// All names and text are made up.

import { addSite, saveLog, setCurrentSite } from "./appData";
import { shiftLogDate, type LogDate } from "./date";
import type { AppData, DailyLog, MaterialRequest, Site } from "./types";

export const SAMPLE_SITE_NAME = "Demo Estate, Block C";

const SAMPLE_SITE_ID = "sample-site";

/** The sample Site, three Daily_Logs and two Material_Requests, with fixed ids. */
export function buildSampleData(
  today: LogDate,
): Pick<AppData, "sites" | "dailyLogs" | "materialRequests"> {
  const sites: Site[] = [
    { id: SAMPLE_SITE_ID, name: SAMPLE_SITE_NAME, location: "Made-up Road, Sampletown" },
  ];

  const dailyLogs: DailyLog[] = [
    {
      id: "sample-log-1",
      siteId: SAMPLE_SITE_ID,
      logDate: shiftLogDate(today, -2),
      weather: "sunny",
      workersPresent: 8,
      workDone: "Marked out the ground floor walls. Dug the trench for the drain.",
      problems: "",
      photoIds: [],
    },
    {
      id: "sample-log-2",
      siteId: SAMPLE_SITE_ID,
      logDate: shiftLogDate(today, -1),
      weather: "cloudy",
      workersPresent: 10,
      workDone: "Laid the drain pipes. Poured concrete for the ground floor slab.",
      problems: "Concrete truck arrived 2 hours late.",
      photoIds: [],
    },
    {
      id: "sample-log-3",
      siteId: SAMPLE_SITE_ID,
      logDate: today,
      weather: "rain",
      workersPresent: 6,
      workDone: "Started brick work on the north wall. Covered the slab.",
      problems: "Rain stopped outdoor work after lunch.",
      photoIds: [],
    },
  ];

  const materialRequests: MaterialRequest[] = [
    {
      id: "sample-request-1",
      siteId: SAMPLE_SITE_ID,
      itemName: "Cement",
      quantity: 40,
      unit: "bags",
      urgency: "today",
      status: "requested",
    },
    {
      id: "sample-request-2",
      siteId: SAMPLE_SITE_ID,
      itemName: "Bricks",
      quantity: 2,
      unit: "trips",
      urgency: "this week",
      status: "ordered",
    },
  ];

  return { sites, dailyLogs, materialRequests };
}

/** Returns an id based on `base` that is not in `used`, and records it. */
function uniqueId(base: string, used: Set<string>): string {
  let id = base;
  let n = 2;
  while (used.has(id)) {
    id = `${base}-${n}`;
    n += 1;
  }
  used.add(id);
  return id;
}

/**
 * Adds the sample beside existing data and makes it the current site.
 * If a Site with the sample name already exists, nothing is added.
 * Never changes its input. Sample ids are changed where they would clash
 * with existing ids.
 */
export function addSampleData(
  data: AppData,
  today: LogDate,
): { data: AppData; added: boolean } {
  if (data.sites.some((site) => site.name === SAMPLE_SITE_NAME)) {
    return { data, added: false };
  }

  const used = new Set<string>([
    ...data.sites.map((s) => s.id),
    ...data.dailyLogs.map((l) => l.id),
    ...data.materialRequests.map((r) => r.id),
  ]);

  const sample = buildSampleData(today);
  const siteId = uniqueId(sample.sites[0].id, used);

  let next = addSite(data, { ...sample.sites[0], id: siteId });
  for (const log of sample.dailyLogs) {
    next = saveLog(next, { ...log, id: uniqueId(log.id, used), siteId });
  }
  next = {
    ...next,
    materialRequests: [
      ...next.materialRequests,
      ...sample.materialRequests.map((r) => ({ ...r, id: uniqueId(r.id, used), siteId })),
    ],
  };
  next = setCurrentSite(next, siteId);

  return { data: next, added: true };
}
