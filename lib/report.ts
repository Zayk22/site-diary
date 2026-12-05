// Report_Builder. Pure function: no clock, no storage, no network, no interface imports.
//
// Report layout (plain characters only, so WhatsApp shows it as written):
//
//   Site: <name>
//   Date: <YYYY-MM-DD>
//   Weather: <sunny | cloudy | rain>        (left out when not set)
//   Workers present: <number>               (left out when not set; 0 is shown)
//   Work done: <text>
//   Problems: <text>                        (left out when empty)
//   Photos: <number>                        (left out when 0)
//
//   Materials needed                        (whole section left out when nothing is open)
//   - <item>: <quantity> <unit> (needed <urgency>)

import type { LogDate } from "./date";
import { sortMaterialRequests } from "./sorting";
import type { MaterialRequest, Weather } from "./types";

export interface ReportInput {
  siteName: string;
  logDate: LogDate;
  weather: Weather | null;
  workersPresent: number | null;
  workDone: string;
  problems: string; // "" means none
  photoCount: number;
  openRequests: MaterialRequest[]; // normally already in display order (Requirement 4.11)
}

export const MATERIALS_HEADING = "Materials needed";

/** One line, or null when the value is empty. The label never appears without a value. */
function field(label: string, value: string): string | null {
  const text = value.trim();
  return text === "" ? null : `${label}: ${text}`;
}

function requestLine(request: MaterialRequest): string {
  return `- ${request.itemName.trim()}: ${request.quantity} ${request.unit} (needed ${request.urgency})`;
}

export function buildReport(input: ReportInput): string {
  const optionalLines: Array<string | null> = [
    field("Site", input.siteName),
    field("Date", input.logDate),
    input.weather === null ? null : field("Weather", input.weather),
    input.workersPresent === null ? null : field("Workers present", String(input.workersPresent)),
    field("Work done", input.workDone),
    field("Problems", input.problems),
    input.photoCount > 0 ? field("Photos", String(input.photoCount)) : null,
  ];
  const lines = optionalLines.filter((line): line is string => line !== null);

  // Delivered requests are skipped. The rest use the same order as the Material_Manager.
  const open = sortMaterialRequests(
    input.openRequests.filter((request) => request.status !== "delivered"),
  );

  const text = lines.join("\n");
  if (open.length === 0) return text;

  const materials = [MATERIALS_HEADING, ...open.map(requestLine)].join("\n");
  return text === "" ? materials : `${text}\n\n${materials}`;
}
