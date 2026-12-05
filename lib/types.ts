// Shared data types. Pure types only: no imports, no runtime code.

// YYYY-MM-DD text in the user's local calendar. Defined here as a plain alias
// so this file does not import lib/date.ts (which does not exist yet and
// would risk an import cycle). lib/date.ts may re-export the same alias.
type LogDate = string;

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
  photoIds: string[]; // up to 6, references stored photo ids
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
