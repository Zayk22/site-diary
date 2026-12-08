// Shared data types. Pure types only: no imports, no runtime code.

// lib/date.ts imports nothing, so there is no import cycle.
import type { LogDate } from "./date";

export type Weather = "sunny" | "cloudy" | "rain";
export type Unit = "bags" | "pieces" | "tonnes" | "trips" | "litres";
export type Urgency = "today" | "this week" | "later";
export type RequestStatus = "requested" | "ordered" | "delivered";

export interface Site {
  id: string;
  name: string;
  location: string;
}

export interface DailyLog {
  id: string;
  siteId: string;
  logDate: LogDate; // unique per siteId
  weather: Weather | null;
  workersPresent: number | null; // whole number 0-9999
  workDone: string;
  problems: string; // "" means none
  photoIds: string[]; // up to MAX_PHOTOS_PER_LOG (lib/photo.ts), references stored photo ids
}

export interface MaterialRequest {
  id: string;
  siteId: string;
  itemName: string;
  quantity: number; // > 0, <= 999999, <= 2 decimal places
  unit: Unit;
  urgency: Urgency;
  status: RequestStatus;
}

export interface AppData {
  sites: Site[];
  dailyLogs: DailyLog[];
  materialRequests: MaterialRequest[];
  currentSiteId: string | null;
}
