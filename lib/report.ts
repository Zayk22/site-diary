// Report_Builder. Pure function: no clock, no storage, no network, no interface imports.
//
// Report layout (plain characters only, so WhatsApp shows it as written):
//
//   Site: <name>
//   Date: <weekday day month year>, for example Saturday 5 December 2026
//   Weather: <Sunny | Cloudy | Rain>        (left out when not set)
//   Workers present: <number>               (left out when not set; 0 is shown)
//   Work done: <text>
//   Problems: <text>                        (left out when empty)
//   Photos: <number>                        (left out when 0)
//
//   Materials needed                        (whole section left out when nothing is open)
//   - <item>: <quantity> <unit> (needed <urgency>)

import type { LogDate } from "./date";
import { formatLongDate } from "./dateNames";
import { sortMaterialRequests } from "./sorting";
import type { MaterialRequest, Weather } from "./types";
import { formatQuantityWithUnit } from "./units";

const WEATHER_TEXT: Record<Weather, string> = {
  sunny: "Sunny",
  cloudy: "Cloudy",
  rain: "Rain",
};

/** Weather with a capital first letter, as the report shows it. */
export function weatherText(weather: Weather): string {
  return WEATHER_TEXT[weather] ?? weather;
}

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
  return `- ${request.itemName.trim()}: ${formatQuantityWithUnit(request.quantity, request.unit)} (needed ${request.urgency})`;
}

export function buildReport(input: ReportInput): string {
  const optionalLines: Array<string | null> = [
    field("Site", input.siteName),
    field("Date", formatLongDate(input.logDate)),
    input.weather === null ? null : field("Weather", weatherText(input.weather)),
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
