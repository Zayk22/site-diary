# Design Document

## Overview

Site Diary is a client-only Next.js app. There is no server logic worth rendering: every screen depends on data that only exists in the browser (localStorage, IndexedDB, the device clock, the device camera/share sheet). Given that, the App Router is used purely as a file-based way to organize client UI, not to fetch or cache server data.

Three design decisions follow directly from the project rules and from reading the installed Next.js docs (`node_modules/next/dist/docs`), because this Next.js version (16.4.6) has breaking changes from the training-data version:

1. **Static export, no server runtime.** `next.config.ts` will set `output: 'export'` (see `node_modules/next/dist/docs/01-app/02-guides/static-exports.md`). The app needs no Server Actions, Route Handlers, cookies, or dynamic server rendering, all of which are unsupported under static export anyway. This matches "no server" in the steering rules. The app makes no network calls of its own except loading its own files; user data is never uploaded.
2. **`cacheComponents` is not used, and will be removed from `next.config.ts`.** The scaffold enabled `cacheComponents: true` and `partialPrefetching: true`, plus `experimental.agentFeedback`. `cacheComponents` (docs: `01-app/03-api-reference/05-config/01-next-config-js/cacheComponents.md`) exists to cache server data fetches with `use cache`; it requires the Node.js server runtime and is incompatible with `output: 'export'`. Since this app fetches nothing from a server, there is nothing for it to cache, so it is removed rather than fought. `agentFeedback` is an editor-tooling flag unrelated to the app and is also removed to keep config minimal and avoid confusion about what's load-bearing.
3. **Every interactive screen is a Client Component.** All data access (`localStorage`, `indexedDB`, `navigator.clipboard`, `navigator.share`, camera input, the local clock) is a browser API. Per `01-app/01-getting-started/05-server-and-client-components.md` and `01-app/02-guides/single-page-applications.md`, these need `'use client'`. `app/layout.tsx` and `app/page.tsx` stay as thin Server Components only insofar as static export pre-renders them to one HTML shell; the real app shell (site picker, tabs/nav) is a Client Component tree rendered under `app/page.tsx`.

The app is organized as:
- **Pure logic modules** (`lib/`): date handling, report building, text-store serialization, photo resizing math, WhatsApp link encoding, sorting/filtering, app-data updates (`lib/appData.ts`), field validation (`lib/validation.ts`) and sample-data building (`lib/sample.ts`). No React, no DOM, no browser-only globals. These are the modules covered by fast-check.
- **Storage adapters** (`lib/storage/`): thin wrappers around `localStorage` and `IndexedDB` that call into the pure modules for encoding/decoding and validation, so the adapters themselves stay simple and mockable.
- **UI** (`app/`, `components/`): Client Components that call the pure modules and storage adapters, and render phone-first, high-contrast screens per the steering rules.

## Architecture

```mermaid
graph TD
    subgraph "Browser-only UI (Client Components)"
        A[Site_Manager UI] --> S[useSiteDiaryStore hook]
        B[Log_Editor UI] --> S
        C[Photo_Manager UI] --> S
        D[Material_Manager UI] --> S
        E[Report screen] --> S
        F[Sender UI] --> RB
        G[History_View UI] --> S
        H[Export/Import UI] --> S
        I[Sample_Loader UI] --> S
    end

    S --> AD[App data functions\nlib/appData.ts]
    S --> VAL[Validators\nlib/validation.ts]
    I --> SMP[Sample builder\nlib/sample.ts]
    SMP --> AD
    S --> TS[Text_Store adapter\nlib/storage/textStore.ts]
    S --> PS[Photo_Store adapter\nlib/storage/photoStore.ts]

    TS --> LS[(localStorage)]
    PS --> IDB[(IndexedDB)]

    E --> RB[Report_Builder\nlib/report.ts]
    F --> WL[WhatsApp link encode/decode\nlib/whatsapp.ts]
    B --> DU[Date_Utils\nlib/date.ts]
    G --> DU
    C --> PR[Photo resize/compress\nlib/photo.ts]
    H --> EX[Export_File codec\nlib/exportFile.ts]
    EX --> TS

    classDef pure fill:#e8f5e9,stroke:#2e7d32;
    class RB,WL,DU,PR,EX,AD,VAL,SMP pure;
```

Pure modules (green) import only plain JS/TS and are the property-test surface. Everything else is UI or thin storage glue.

### Module boundaries (Requirement 11)

- `lib/date.ts`, `lib/report.ts`, `lib/whatsapp.ts`, `lib/photo.ts` (the pure resize-math part), `lib/sorting.ts`, `lib/exportFile.ts` (the pure encode/decode part), `lib/appData.ts`, `lib/requestStatus.ts`, `lib/validation.ts`, `lib/sample.ts`: no imports from `app/`, `components/`, React, or browser globals (`window`, `document`, `localStorage`, `indexedDB`). Enforced by convention and spot-checked in review; these modules only take plain data in and return plain data out.
- `lib/storage/textStore.ts`: owns all `localStorage` calls. Exposes `load()`, `save(data)`, `exportData()`, `importData(json)`. Delegates parsing/validation to `lib/exportFile.ts` so the store itself has little logic.
- `lib/storage/photoStore.ts`: owns all `indexedDB` calls. Exposes `putPhoto`, `getPhoto`, `deletePhoto`, `deletePhotosForLog`.
- UI components call only the storage adapters and pure modules, never `localStorage`/`indexedDB` directly.

## Components and Interfaces

### Data flow / state

A single React context (`SiteDiaryProvider`, Client Component) loads `textStore` data once on mount, holds it in state, and exposes CRUD operations. Each operation runs the field validators from `lib/validation.ts`, applies the matching pure function from `lib/appData.ts` to produce the next `AppData`, then calls `textStore.save`. The provider holds no business rules of its own. This keeps localStorage writes synchronous and co-located, and avoids prop-drilling across the many screens.

```ts
// lib/storage/textStore.ts
export interface AppData {
  sites: Site[];
  dailyLogs: DailyLog[];
  materialRequests: MaterialRequest[];
  currentSiteId: string | null;
}

export function loadAppData(): { data: AppData; corrupted: boolean };
export function saveAppData(data: AppData): { ok: true } | { ok: false; reason: string };
export function exportAppData(data: AppData): string; // JSON text, no photos
export function importAppData(json: string):
  | { ok: true; data: AppData }
  | { ok: false; reason: string };
```

`loadAppData` never throws: on missing or corrupt JSON it returns `{ data: emptyAppData(), corrupted: true }` and leaves the raw localStorage value untouched (Requirement 8.6) until the next successful `saveAppData`.

```ts
// lib/storage/photoStore.ts
export interface StoredPhoto {
  id: string;
  dailyLogId: string;
  blob: Blob;
  createdAt: string; // ISO, informational only, not used for log dates
}

export async function putPhoto(photo: StoredPhoto): Promise<{ ok: true } | { ok: false; reason: string }>;
export async function getPhoto(id: string): Promise<StoredPhoto | undefined>;
export async function deletePhoto(id: string): Promise<void>;
export async function deletePhotosForLog(dailyLogId: string): Promise<void>;
export function isIndexedDbAvailable(): boolean;
```

### `lib/date.ts` (Date_Utils)

```ts
export type LogDate = string; // YYYY-MM-DD

export function todayLocal(clock: () => Date = () => new Date()): LogDate;
export function isValidLogDate(value: string): value is LogDate;
export function parseLogDate(value: LogDate): { year: number; month: number; day: number };
export function formatLogDate(parts: { year: number; month: number; day: number }): LogDate;
export function compareLogDates(a: LogDate, b: LogDate): number; // for sorting, string-safe since format is fixed-width
export function shiftLogDate(date: LogDate, days: number): LogDate; // calendar-day arithmetic on the integer triple, used by lib/sample.ts
```

All date math uses the `{ year, month, day }` integer triple, never `Date` objects with timezone/UTC semantics, so "local calendar date" and "no UTC conversion" (steering rule, Req 2.11) hold by construction. `todayLocal` takes an injectable clock so UI and tests can supply a fixed "now" instead of reading `new Date()` directly, which also keeps the function pure enough for property tests across many injected instants.

### `lib/appData.ts` (App data functions)

Plain functions that take an `AppData` and return a new `AppData`. They never mutate their input and read no clock, storage or DOM. Ids are supplied by the caller so the functions stay deterministic. They assume their inputs were already checked by `lib/validation.ts`; the one exception is `changeLogDate`, which must refuse a date clash and so returns a result.

```ts
export function addSite(data: AppData, site: Site): AppData;
export function renameSite(data: AppData, siteId: string, changes: { name?: string; location?: string }): AppData;
export function deleteSite(data: AppData, siteId: string): AppData;
// removes the Site, its logs and its requests; if it was the current site, picks the remaining site whose name sorts first (or null)
export function setCurrentSite(data: AppData, siteId: string | null): AppData;

export function saveLog(data: AppData, log: DailyLog): AppData;
// inserts, or replaces the existing log with the same siteId + logDate (never a second one)
export function changeLogDate(data: AppData, logId: string, newDate: LogDate):
  | { ok: true; data: AppData }
  | { ok: false; reason: string }; // rejected when the same site already has a log on newDate
export function deleteLog(data: AppData, logId: string): AppData;

export function addMaterialRequest(data: AppData, request: Omit<MaterialRequest, "status">): AppData; // new request always has status "requested"
export function updateMaterialRequest(data: AppData, requestId: string, changes: Partial<Omit<MaterialRequest, "id" | "siteId">>): AppData;
export function deleteMaterialRequest(data: AppData, requestId: string): AppData;
```

`updateMaterialRequest` accepts any Status, so a request can move in either direction. The order of the steps lives in `lib/requestStatus.ts`: `nextStatus(status)` (requested to ordered, ordered to delivered, delivered to `null`) and `previousStatus(status)` (delivered to ordered, ordered to requested, requested to `null`). Both read a `Record<RequestStatus, ...>`, so a new Status will not compile until it is placed. The Material_Manager moves a request with `updateMaterialRequest(data, id, { status })`, forward ("Mark as ordered", "Mark as delivered") or back ("Back to Ordered", "Back to Requested"). There is no second code path, so every other field, the other requests and the array order stay as they were (Requirement 4.12).

Photo bytes live in IndexedDB, so these functions only drop the `photoIds` that go with a removed log or site. Before calling `deleteSite` or `deleteLog`, the provider reads the affected `photoIds` from the current data and then calls `photoStore.deletePhoto` for each.

### `lib/validation.ts` (Validators)

One validator per field, each returning either the cleaned value or the message to show. The message text is fixed here, worded to match the Notice each requirement describes.

```ts
export type Validation<T> = { ok: true; value: T } | { ok: false; message: string };

export const MESSAGES = {
  siteNameRequired: "Please enter a site name.",                                   // Req 1.3
  workDoneRequired: "Please enter the work done.",                                 // Req 2.6
  workersRange: "Workers present must be a whole number from 0 to 9999.",           // Req 2.5
  quantityRange: "Quantity must be more than 0 and at most 999999, with up to 2 decimal places.", // Req 4.6
  itemNameRequired: "Please enter an item name.",                                  // Req 4.7
} as const;

export function validateSiteName(input: string): Validation<string>;       // trims; empty -> siteNameRequired
export function validateWorkDone(input: string): Validation<string>;       // trims; empty -> workDoneRequired
export function validateWorkersPresent(input: string | number): Validation<number>; // whole number 0..9999, else workersRange
export function validateQuantity(input: string | number): Validation<number>;      // > 0, <= 999999, <= 2 decimals, else quantityRange
export function validateItemName(input: string): Validation<string>;       // trims; empty -> itemNameRequired
```

### `lib/sample.ts` (Sample data)

Builds the sample data from an injected `today`. It makes no clock reads and uses fixed ids, so the same `today` always gives the same result.

```ts
export const SAMPLE_SITE_NAME = "Demo Estate, Block C";
export function buildSampleData(today: LogDate): Pick<AppData, "sites" | "dailyLogs" | "materialRequests">;
// one Site, three Daily_Logs on today and the two days before (via shiftLogDate), two requests with different statuses, no photos, made-up names only
export function addSampleData(data: AppData, today: LogDate): { data: AppData; added: boolean };
// uses lib/appData.ts functions; added=false and data unchanged if a Site named SAMPLE_SITE_NAME exists; otherwise adds it and makes it the current site
```

### `lib/report.ts` (Report_Builder)

```ts
export interface ReportInput {
  siteName: string;
  logDate: LogDate;
  weather: Weather | null;
  workersPresent: number | null;
  workDone: string;
  problems: string; // "" means none
  photoCount: number;
  openRequests: MaterialRequest[]; // already in display order (Requirement 4.11)
}

export function buildReport(input: ReportInput): string;
```

Pure function: no `Date`, no storage, no DOM. Builds a list of optional lines (each `[label, value] | null`), filters out `null`s and blank values, then joins with `\n`. The materials section is built the same way: if `openRequests` is empty, the whole section (including its heading) is omitted; otherwise each request becomes one line in the given order. The unit word comes from `lib/units.ts` (`unitLabel`): singular when the quantity is exactly 1, plural otherwise.

### `lib/whatsapp.ts`

```ts
export function buildWhatsAppLink(reportText: string, phone?: string): string;
export function decodeWhatsAppMessage(link: string): string;
```

`buildWhatsAppLink` percent-encodes the report text into the `text=` query parameter (via `encodeURIComponent`, which preserves `\n` as `%0A`); `decodeWhatsAppMessage` extracts and `decodeURIComponent`s it back, giving the round-trip property in Requirement 6.4.

### `lib/photo.ts`

```ts
export interface ImageDimensions { width: number; height: number }
export function computeResizedDimensions(original: ImageDimensions, maxWidth: number): ImageDimensions;
export async function resizeAndCompressImage(file: File, maxWidth: number, quality: number): Promise<Blob>;
```

`computeResizedDimensions` is the pure, property-tested half (Requirement 3.4/3.5): given any original width/height and a max width, it returns `width = min(original.width, maxWidth)` and a proportionally scaled height, rounded to the nearest pixel. `resizeAndCompressImage` is the browser-only half that draws onto a `<canvas>` and calls `canvas.toBlob`; it is covered by example/integration tests with a mocked canvas, not property tests, since canvas/codec behavior is a browser API, not app logic.

### `lib/sorting.ts`

```ts
export function sortMaterialRequests(requests: MaterialRequest[]): MaterialRequest[]; // Req 4.11
export function sortDailyLogsNewestFirst(logs: DailyLog[]): DailyLog[]; // Req 7.1/7.8
export function filterLogsByDateSearch(logs: DailyLog[], searchText: string): DailyLog[]; // Req 7.3/7.4
```

Shared by the Material_Manager list, the Report_Builder's `openRequests` input, and the History_View, so the ordering rule in Requirement 5.8 ("same order as Material_Manager") holds by construction: both call `sortMaterialRequests`.

### `lib/exportFile.ts`

```ts
export interface ExportFileV1 {
  version: 1;
  sites: Site[];
  dailyLogs: DailyLog[];
  materialRequests: MaterialRequest[];
}
export function encodeExportFile(data: AppData): string; // JSON.stringify, drops currentSiteId and photos
export function decodeExportFile(json: string):
  | { ok: true; data: ExportFileV1 }
  | { ok: false; reason: string };
```

`decodeExportFile` validates shape (parses JSON, checks `version === 1`, checks each record has the required fields and enum values) before returning `ok: true`. On any failure it returns `{ ok: false, reason }` and never partially applies data, which is what `textStore.importData` relies on to satisfy "invalid import file never changes existing data."

### UI components (high level)

- `app/layout.tsx` — root HTML shell, fonts, viewport meta, `<html lang="en">`. Stays a Server Component for the static shell; no client state.
- `app/page.tsx` — renders `<SiteDiaryApp />`, a Client Component that mounts the provider and the current screen (site list / log editor / history / materials / report / export-import), chosen by local UI state (no deep linking needed, this is a single-page tool).
- `components/SiteDiaryProvider.tsx` — Client Component, owns `AppData` state, wraps `textStore`.
- `components/SiteManager/*`, `components/LogEditor/*`, `components/PhotoManager/*`, `components/MaterialManager/*`, `components/Report/*`, `components/HistoryView/*`, `components/ExportImport/*`, `components/SampleLoader/*` — one folder per requirement area, all Client Components (`'use client'`), built from shared `components/ui/` primitives (`Button`, `TextField`, `Select`, `Notice`, `ConfirmDialog`) that bake in the 56px touch target, 7:1/4.5:1 contrast, and visible-focus rules from the steering doc.
- `components/ui/Notice.tsx` — the one place that renders a Notice; uses `role="status"` / `aria-live="polite"` so Requirement 10.8 (announce to screen readers) holds for every call site automatically.
- **Offline support (Requirement 12)** — `public/sw.js` is a plain service worker with the cache `site-diary-v2`. Pages go network first with a 3-second timeout, then the saved copy. Files under `/_next/static` and icons go cache first. `components/OfflineSupport.tsx` registers it (production only) and asks it to save the files the page loaded. `components/offlineStatus.ts` holds the status that the Data screen shows as one line.

## Data Models

```ts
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
  logDate: LogDate; // YYYY-MM-DD, unique per siteId
  weather: Weather | null;
  workersPresent: number | null; // integer 0-9999
  workDone: string;
  problems: string; // "" = none
  photoIds: string[]; // up to 10, references StoredPhoto.id
}

export interface MaterialRequest {
  id: string;
  siteId: string;
  itemName: string;
  quantity: number; // > 0, <= 999999, <= 2 decimals
  unit: Unit;
  urgency: Urgency;
  status: RequestStatus;
}
```

`AppData` (shown above) is the shape persisted to `localStorage` as one JSON value under a single key, and is also the shape `exportFile.ts` encodes (minus `currentSiteId` and photos, per Requirement 8.11). `StoredPhoto` (shown above) is the IndexedDB record; the photo's `blob` is the only large payload, kept out of localStorage entirely.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Site creation stores what was submitted

For any trimmed, non-empty name and any location text, creating a Site SHALL add exactly one Site to the data whose name and location equal the submitted values.

**Validates: Requirements 1.1**

**Code under test:** `addSite` in `lib/appData.ts`, `validateSiteName` in `lib/validation.ts`.

### Property 2: Renaming a Site preserves its logs and requests

For any Site with any number of Daily_Logs and Material_Requests, updating that Site's name and/or location SHALL leave every one of its Daily_Logs and Material_Requests unchanged and still linked to the same Site id.

**Validates: Requirements 1.2**

**Code under test:** `renameSite` in `lib/appData.ts`.

### Property 3: Whitespace-only Site names are rejected

For any string composed entirely of whitespace, submitting it as a Site name SHALL be rejected and SHALL NOT add a Site.

**Validates: Requirements 1.3**

**Code under test:** `validateSiteName` in `lib/validation.ts` (must return `MESSAGES.siteNameRequired`), and `addSite` in `lib/appData.ts` (not called when validation fails).

### Property 4: Deleting a Site cascades completely

For any Site with any number of Daily_Logs, Material_Requests and Photos, confirming its deletion SHALL remove the Site, all of its Daily_Logs, all of its Material_Requests and all of its Photos, and SHALL leave every other Site's data unchanged.

**Validates: Requirements 1.5**

**Code under test:** `deleteSite` in `lib/appData.ts` for the text data; `deletePhoto` in `lib/storage/photoStore.ts` (in-memory stand-in) for the Photos.

### Property 5: Current_Site survives a reload

For any Site, setting it as Current_Site and then reloading app data from the Text_Store SHALL report the same Site id as Current_Site.

**Validates: Requirements 1.6**

**Code under test:** `setCurrentSite` in `lib/appData.ts`, with `saveAppData` and `loadAppData` in `lib/storage/textStore.ts`.

### Property 6: Deleting the Current_Site falls back to the alphabetically first remaining Site

For any non-empty set of remaining Sites after the Current_Site is deleted, the new Current_Site SHALL be the remaining Site whose name sorts first.

**Validates: Requirements 1.7**

**Code under test:** `deleteSite` in `lib/appData.ts`.

### Property 7: Workers-present accepts exactly the valid integer range

For any integer from 0 to 9999, submitting it as workers present SHALL be accepted; for any value that is not an integer in that range (negative, above 9999, or non-integer), submission SHALL be rejected and the Daily_Log SHALL be unchanged.

**Validates: Requirements 2.4, 2.5**

**Code under test:** `validateWorkersPresent` in `lib/validation.ts` (must return `MESSAGES.workersRange` on rejection).

### Property 8: Whitespace-only work-done text is rejected

For any string composed entirely of whitespace, saving a Daily_Log with that string as work done SHALL be rejected and SHALL NOT change stored data.

**Validates: Requirements 2.6**

**Code under test:** `validateWorkDone` in `lib/validation.ts` (must return `MESSAGES.workDoneRequired`), and `saveLog` in `lib/appData.ts` (not called when validation fails).

### Property 9: Saved Daily_Logs round-trip through the Text_Store

For any valid Daily_Log, saving it under its Site and Log_Date and then reading it back by that Site and Log_Date SHALL return an equal Daily_Log.

**Validates: Requirements 2.8**

**Code under test:** `saveLog` in `lib/appData.ts`, with `saveAppData` and `loadAppData` in `lib/storage/textStore.ts`.

### Property 10: At most one Daily_Log per Site per date

For any Site and Log_Date, saving a Daily_Log for that Site and date when one already exists SHALL update the existing Daily_Log rather than create a second one; the number of Daily_Logs for that Site and date SHALL remain exactly one.

**Validates: Requirements 2.9**

**Code under test:** `saveLog` in `lib/appData.ts`.

### Property 11: A Daily_Log cannot be retargeted onto another log's date

For any two Daily_Logs of the same Site on two different dates, attempting to change the first one's Log_Date to the second one's Log_Date SHALL be rejected, and both Daily_Logs SHALL be unchanged.

**Validates: Requirements 2.10**

**Code under test:** `changeLogDate` in `lib/appData.ts`.

### Property 12: Only real calendar dates in YYYY-MM-DD form are valid Log_Dates

For any string, it SHALL be a valid Log_Date if and only if it is exactly four digits, a hyphen, two digits, a hyphen, two digits, and names a real calendar date (accounting for month length and leap years).

**Validates: Requirements 2.12**

### Property 13: Log_Date formatting round-trips

For any valid Log_Date, formatting the result of parsing it SHALL produce the original text.

**Validates: Requirements 2.13**

### Property 14: Deleting a Daily_Log cascades to its Photos

For any Daily_Log with any number of Photos, confirming its deletion SHALL remove the Daily_Log and all of its Photos, and SHALL leave every other Daily_Log's Photos unchanged.

**Validates: Requirements 2.14**

**Code under test:** `deleteLog` in `lib/appData.ts` for the text data; `deletePhoto` in `lib/storage/photoStore.ts` (in-memory stand-in) for the Photos.

### Property 15: Photo width is capped at 1280px and aspect ratio is preserved

For any original image width and height greater than zero, and a maximum width of 1280, the computed resized width SHALL equal the smaller of the original width and 1280, and the computed resized height SHALL preserve the original aspect ratio within one pixel of rounding.

**Validates: Requirements 3.4, 3.5**

### Property 16: Saved Photos round-trip through the Photo_Store

For any Photo linked to a Daily_Log, saving it and then reading it back by id SHALL return a Photo with the same id, the same Daily_Log link, and equal image bytes.

**Validates: Requirements 3.7**

### Property 17: Removing a Photo leaves the others unchanged

For any Daily_Log with any number of Photos, removing one confirmed Photo SHALL reduce its Photo count by exactly one, SHALL make that Photo unreadable from the Photo_Store, and SHALL leave every other Photo on that Daily_Log unchanged.

**Validates: Requirements 3.9**

### Property 18: Adding photos never exceeds the 10-photo limit

For any Daily_Log with between 0 and 10 existing Photos and any number of newly chosen image files, the number of Photos actually added SHALL equal the minimum of the number chosen and the number of remaining slots (10 minus existing count), and any files beyond that SHALL be reported as not added.

**Validates: Requirements 3.2, 3.13**

### Property 19: New Material_Requests start as requested and match their input

For any valid item name, quantity, Unit and Urgency, creating a Material_Request SHALL add exactly one request with Status "requested" and the submitted field values.

**Validates: Requirements 4.1**

**Code under test:** `addMaterialRequest` in `lib/appData.ts`.

### Property 20: Quantity is accepted exactly within its valid range and precision

For any number greater than 0, at most 999999, and with at most 2 decimal places, submitting it as a quantity SHALL be accepted; for any number outside that range or with more than 2 decimal places, submission SHALL be rejected and the request SHALL be unchanged.

**Validates: Requirements 4.5, 4.6**

**Code under test:** `validateQuantity` in `lib/validation.ts` (must return `MESSAGES.quantityRange` on rejection).

### Property 21: Whitespace-only item names are rejected

For any string composed entirely of whitespace, creating a Material_Request with that string as the item name SHALL be rejected and SHALL NOT add a request.

**Validates: Requirements 4.7**

**Code under test:** `validateItemName` in `lib/validation.ts` (must return `MESSAGES.itemNameRequired`), and `addMaterialRequest` in `lib/appData.ts` (not called when validation fails).

### Property 22: Material_Request edits round-trip and don't affect other requests

For any Material_Request among any list of requests, changing its Status, or editing its item name, quantity, Unit or Urgency, and then reading it back SHALL return the updated values, and every other request in the list SHALL be unchanged.

**Validates: Requirements 4.8, 4.9**

**Code under test:** `updateMaterialRequest` in `lib/appData.ts`.

### Property 23: Deleting a Material_Request only removes that request

For any list of Material_Requests, deleting one confirmed request SHALL remove exactly that request and leave every other request unchanged.

**Validates: Requirements 4.10**

**Code under test:** `deleteMaterialRequest` in `lib/appData.ts`.

### Property 24: Material_Requests display in open-before-delivered, urgency-ordered groups

For any list of Material_Requests, sorting them SHALL place every request with Status "requested" or "ordered" before every request with Status "delivered", and within each of those two groups SHALL order by Urgency as today, then this week, then later.

**Validates: Requirements 4.11**

### Property 25: The Report includes every present field and omits every absent one

For any Daily_Log, Site and list of Open_Requests, the built Report SHALL contain the Site name, Log_Date, and work done text; SHALL contain the Weather, workers-present, problems, and photo-count lines (with their labels) only when those values are present/non-empty/non-zero, and SHALL omit each such line entirely, including its label, when the corresponding value is absent.

**Validates: Requirements 5.2, 5.3, 5.4**

### Property 26: The materials section exactly mirrors the Open_Requests in display order

For any Site, Daily_Log and list of Material_Requests, the Report's materials section SHALL be present if and only if at least one request has Status "requested" or "ordered"; when present, it SHALL list exactly the Open_Requests (excluding any delivered request), each with its item name, quantity, Unit and Urgency, in the same order produced by the Material_Manager sort; when there are no Open_Requests, the whole section and its heading SHALL be omitted.

**Validates: Requirements 5.5, 5.6, 5.7, 5.8, 5.13**

### Property 27: The Report never contains a dangling label

For any valid Daily_Log, Site and list of Material_Requests, the built Report SHALL NOT contain any line consisting only of a label and nothing else, or only a label followed by spaces.

**Validates: Requirements 5.12**

### Property 28: Marking a request delivered removes exactly one materials line

For any Daily_Log, Site, and list of Material_Requests containing at least one Open_Request, changing the Status of exactly one of those Open_Requests to "delivered" and rebuilding the Report SHALL reduce the number of materials lines by exactly one, and SHALL leave every other line unchanged.

**Validates: Requirements 5.14**

### Property 29: Report building is deterministic

For any Site, Daily_Log and list of Material_Requests, calling the Report_Builder twice with the same inputs SHALL return identical text both times.

**Validates: Requirements 5.10**

### Property 30: The WhatsApp link round-trips the Report text

For any Report text, including text with line breaks and special characters, decoding the message parameter of the WhatsApp link built from it SHALL produce the original Report text unchanged.

**Validates: Requirements 6.3, 6.4**

### Property 31: History_View orders Daily_Logs newest-first with no duplicates

For any list of Daily_Logs, the History_View order SHALL be strictly descending by Log_Date and SHALL contain every input Daily_Log exactly once.

**Validates: Requirements 7.1, 7.8**

### Property 32: Date search filters by substring match

For any list of Daily_Logs and any search text, the History_View SHALL show exactly the Daily_Logs whose Log_Date contains the search text as a substring (every Daily_Log, including all of them when the search text is empty).

**Validates: Requirements 7.3, 7.4**

### Property 33: Search results are always a subset that doesn't grow

For any list of Daily_Logs and any search text, every Daily_Log shown by the History_View SHALL be a member of the original list, and the number shown SHALL be at most the original count.

**Validates: Requirements 7.9**

### Property 34: App data round-trips through the Text_Store

For any valid AppData (Sites, Daily_Logs, Material_Requests and Current_Site id), saving it to the Text_Store and then loading it back SHALL produce an equal AppData value.

**Validates: Requirements 8.3, 8.4**

### Property 35: Corrupt stored text never crashes or loses the raw value

For any string stored under the Text_Store's localStorage key, loading app data SHALL either parse it successfully or return an empty AppData without throwing, and SHALL NOT overwrite the stored raw value until the next successful save.

**Validates: Requirements 8.6**

*Number 36 is intentionally unused. The missing-photo placeholder (Requirement 8.9) is now an example test, so Properties 37 to 40 keep their numbers.*

### Property 37: Invalid import files never change existing data

For any string that is not valid JSON, or is valid JSON that does not match the Export_File format (wrong version, missing fields, invalid enum values), attempting to import it SHALL leave the existing AppData completely unchanged and SHALL report that the file cannot be used.

**Validates: Requirements 8.12, 8.13**

### Property 38: Export then import round-trips the text data

For any valid AppData, encoding it to an Export_File and then decoding and importing that Export_File SHALL produce text data (Sites, Daily_Logs, Material_Requests) equal to the original.

**Validates: Requirements 8.10, 8.14, 8.17**

### Property 39: Loading the sample data twice adds only one sample Site

For any existing AppData, loading the sample data, and then loading it again, SHALL result in exactly one Site named "Demo Estate, Block C" and SHALL leave every pre-existing Site, Daily_Log and Material_Request unchanged.

**Validates: Requirements 9.4, 9.5**

**Code under test:** `addSampleData` in `lib/sample.ts`.

### Property 40: Sample dates are today and the two days before it

For any injected "today" date, loading the sample data SHALL create three Daily_Logs whose Log_Dates are exactly that date and the two calendar days immediately before it.

**Validates: Requirements 9.3**

**Code under test:** `buildSampleData` in `lib/sample.ts`, with `shiftLogDate` in `lib/date.ts`.

### Property 42: Moving a Material_Request forward then back returns the original request

For any AppData and any Material_Request in it whose Status has a next step, moving it to that next Status and then to the previous Status of the result SHALL give AppData equal to the original. For any request whose Status has a previous step, moving back and then forward SHALL also give AppData equal to the original.

**Validates: Requirements 4.12**

**Code under test:** `nextStatus` and `previousStatus` in `lib/requestStatus.ts`, with `updateMaterialRequest` in `lib/appData.ts`.

## Error Handling

Error handling follows one rule throughout: a failure is reported with a Notice in plain words, and the app keeps working at whatever degraded level it can. Nothing fails silently (steering rule), matching Requirements 10.12 and the per-feature "IF ... cannot ..." acceptance criteria (3.10–3.12, 6.6–6.8, 8.5–8.8, 8.13).

| Failure | Where caught | Behavior |
| --- | --- | --- |
| localStorage read throws or JSON is malformed | `textStore.loadAppData` | Return `{ data: emptyAppData(), corrupted: true }`; UI shows a Notice ("saved data could not be read, app started empty") without touching the raw stored string. |
| localStorage write throws (quota, disabled) | `textStore.saveAppData` | Return `{ ok: false, reason }`; UI shows a Notice ("data was not saved") and surfaces the Export action so the user can save a copy by hand. |
| IndexedDB fails to open | `photoStore` init, checked once at app start | `isIndexedDbAvailable()` returns false; UI shows a Notice ("photos cannot be saved on this device") and hides/disables photo controls while leaving the rest of the Daily_Log editable. |
| IndexedDB `put`/`get` throws for one Photo | `photoStore.putPhoto` / `getPhoto` | `putPhoto` returns `{ ok: false, reason }` so the caller can show "photo was not saved: <reason>"; `getPhoto` resolves `undefined` so the UI renders the "Photo missing" placeholder (covered by an example test, see Testing Strategy) instead of throwing. |
| Chosen file is not a readable image | `Photo_Manager` UI, via `HTMLImageElement`/`createImageBitmap` failure | Skip that file, continue with the rest of the batch, and show a Notice naming the skipped file. |
| Clipboard API missing or blocked | `Sender` UI | Fall back to a visible, selectable text box containing the Report text, with a Notice asking the user to select and copy by hand. |
| Web Share unsupported, user cancels, or share fails | `Sender` UI | Unsupported: show Notice + Copy fallback before the user even tries. Cancel: leave the screen as-is, no Notice. Other failure: Notice "share failed" + Copy fallback. |
| Photos cannot travel in a WhatsApp link (Requirement 6.11) | Report screen | A plain line under the report says Photos are not included in the WhatsApp message and must be sent separately from the gallery. |
| Import file is invalid JSON or wrong shape | `exportFile.decodeExportFile` → `textStore.importAppData` | Return `{ ok: false, reason }` before touching stored data; UI shows a Notice naming why the file can't be used. |
| Any validation failure on a form field (date, worker count, quantity, names) | Validators in `lib/validation.ts` (and `lib/date.ts` for dates), called from the component | Reject the save, keep the field's previous value, show inline error text linked to the field via `aria-describedby` (Requirement 10.11). |

## Testing Strategy

**Unit tests (Vitest)** cover the concrete, non-universal behavior: exact UI copy for Notices and confirmations, fixed enum lists (Weather, Unit, Urgency, Status), capability-gated branches (Web Share supported/unsupported, clipboard blocked, IndexedDB unavailable), empty-state screens, navigation between History_View and Log_Editor, and the specific sample-data scenario (Requirement 9.1: three logs, two requests with different statuses, no photos). Per Requirement 11.5, Vitest tests specifically cover the Report_Builder, Date_Utils, Text_Store serialisation, the Export_File format, WhatsApp link encoding, and History_View ordering/search with concrete examples in addition to the property tests below. Concrete examples also cover each message in `lib/validation.ts` and the sample data scenario from `lib/sample.ts`.

**Example test: missing Photo placeholder (Requirement 8.9).** This is not a property test. The test renders the Daily_Log photo list once with `renderToStaticMarkup` from `react-dom/server` (already installed with React, no DOM needed). The Daily_Log has two photo ids, one in the in-memory Photo_Store stand-in and one absent. It asserts that the output contains the words "Photo missing" once, a thumbnail for the present photo, and no thrown error.

**Test environment.** Vitest runs in its default `node` environment. There is no jsdom and no other DOM environment, and no dependency is added. `localStorage` and IndexedDB are replaced by small hand-written in-memory stand-ins.

**Property tests (fast-check)** implement every property in Correctness Properties as a single `fc.test`/`fc.assert` with a minimum of 100 runs, generating:
- Sites, Daily_Logs, Material_Requests and AppData via `fc.record`-based arbitraries built from the Data Models, with domain-appropriate constraints (e.g. quantity generated as an integer cents value divided by 100 to guarantee ≤2 decimals).
- Log_Dates via a custom arbitrary that picks real calendar dates (not just date-shaped strings), plus a separate "deliberately invalid" arbitrary (bad months, Feb 30/31, wrong separators, wrong digit counts) for the negative half of Property 12.
- Arbitrary strings, including whitespace-only strings via `fc.stringOf(fc.constantFrom(' ', '\t', '\n'))`, for the validation-rejection properties (3, 8, 21).
- Arbitrary image dimension pairs (positive integers) for Property 15, and arbitrary existing/chosen photo counts (0–10 and 0–15) for Property 18.
- Arbitrary malformed strings and mutated valid JSON (dropped fields, wrong enum values, wrong version) for Properties 35 and 37.
- Arbitrary AppData for the `lib/appData.ts` properties, which also assert that the input AppData is deeply equal before and after each call (no mutation).

Each property test is tagged with a comment in this format:

```ts
// Feature: site-diary-core, Property 9: Saved Daily_Logs round-trip through the Text_Store
```

Pure modules (`lib/date.ts`, `lib/report.ts`, `lib/whatsapp.ts`, `lib/photo.ts`'s dimension math, `lib/sorting.ts`, `lib/exportFile.ts`, `lib/appData.ts`, `lib/validation.ts`, `lib/sample.ts`) are tested directly with no mocking. `textStore` and `photoStore` are tested against hand-written in-memory stand-ins for `localStorage` (a plain object with `getItem`, `setItem`, `removeItem`) and IndexedDB (stubs limited to the four methods the store uses), passed in or installed on `globalThis` by the test. UI-level behavior that genuinely depends on rendering (touch target size, contrast, focus outlines, reduced motion, screen-reader announcement) is checked with targeted assertions against the class names and ARIA attributes defined in the shared `components/ui/` primitives, not property tests, since there is no "for all inputs" to generalize over — this follows the design guidance to skip PBT for pure UI/accessibility rendering checks (Requirement 10.1–10.12) and rely on unit/example tests and manual review instead.

## Known limits

- Photo storage that fails to open after start-up shows the Photo manager's notice, not the start-up one. The start-up check only tests that IndexedDB exists.
- Unsaved Log fields are kept in memory only and are lost if the page reloads.
- Backups do not include photos. Photos stay only on this device, and restored logs may show "Photo missing".
- The first visit is not served by the service worker. Offline use starts from the second visit.
- Old build files stay in the cache. Files under `/_next/static` from earlier builds are not removed until the cache version changes.
