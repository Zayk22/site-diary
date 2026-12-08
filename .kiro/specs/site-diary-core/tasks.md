# Implementation Plan: Site Diary Core

## Overview

The plan builds the pure logic modules and their fast-check property tests first (tasks 1 to 13), then the storage adapters, then the interface (tasks 14 to 24). The language is TypeScript (strict). The design already uses TypeScript, so no language question applies.

Workspace rules that apply to every task:

- **Finish each task the same way.** Run the tests with `npm test` (`vitest run`), report the results, and stop. Do not start the next task.
- **Commands need approval.** Ask the user before running any shell command, including `npm test`. Change files with the file-editing tools only.
- **No new dependency.** `vitest` and `fast-check` are already in `package.json`. If a task seems to need another package, stop and ask the user first. Do not install it.
- **Node test environment.** Vitest runs in its default `node` environment. There is no jsdom. `localStorage` and IndexedDB are replaced by hand-written in-memory stand-ins (task 1.3).
- **Test files.** Each property test goes in its own file under `tests/properties/`, named `pNN-short-name.test.ts`. Each property test uses at least 100 runs and carries the comment `// Feature: site-diary-core, Property N: <title>`.
- **Made-up data only.** All sample and test names are made up. The sample site is "Demo Estate, Block C".
- **Next.js has breaking changes.** Before writing any Next.js code, read the relevant guide in `node_modules/next/dist/docs/`.

## Tasks

- [x] 1. Set up configuration, shared types and test helpers
  - [x] 1.1 Configure Next.js for a static, client-only app
    - Read `node_modules/next/dist/docs/01-app/02-guides/static-exports.md` first.
    - In `next.config.ts`, set `output: 'export'` and remove `cacheComponents`, `partialPrefetching` and `experimental.agentFeedback`.
    - _Requirements: 8.18, 10.1_

  - [x] 1.2 Add shared types and the Vitest config
    - Create `lib/types.ts` with `Weather`, `Unit`, `Urgency`, `RequestStatus`, `Site`, `DailyLog`, `MaterialRequest` and `AppData`, as in the design's Data Models. Export `LogDate` from `lib/date.ts` later; use `string` alias here only if needed to avoid a cycle.
    - Create `vitest.config.ts` with `environment: 'node'`, a path alias matching `tsconfig.json`, and a test include pattern for `tests/**/*.test.ts(x)`.
    - If TSX tests need an extra package, stop and ask the user. Do not install it.
    - _Requirements: 11.5, 11.7_

  - [x] 1.3 Write shared test helpers
    - Create `tests/helpers/memoryLocalStorage.ts`: an object with `getItem`, `setItem`, `removeItem`, and a switch to make `setItem` throw (quota and disabled cases).
    - Create `tests/helpers/memoryIndexedDb.ts`: stand-ins limited to the four photo store methods, with a switch to make writes fail and a way to simulate "unavailable".
    - Create `tests/helpers/arbitraries.ts`: fast-check arbitraries for real calendar dates, invalid date strings, whitespace-only strings, Sites, Daily_Logs (up to 10 photo ids, unique per site and date), Material_Requests (quantity as integer cents divided by 100), and `AppData`.
    - _Requirements: 11.5, 11.6_

- [x] 2. Implement Date_Utils (`lib/date.ts`)
  - [x] 2.1 Implement the date module
    - Write `todayLocal(clock)`, `isValidLogDate`, `parseLogDate`, `formatLogDate`, `compareLogDates` and `shiftLogDate`.
    - Use the integer triple `{ year, month, day }` only. Never use UTC conversion.
    - Import nothing from the interface layer.
    - _Requirements: 2.1, 2.11, 2.12, 11.2_

  - [x] 2.2 Write property test for date validity
    - **Property 12: Only real calendar dates in YYYY-MM-DD form are valid Log_Dates**
    - **Validates: Requirements 2.12**

  - [x] 2.3 Write property test for date round-trip
    - **Property 13: Log_Date formatting round-trips**
    - **Validates: Requirements 2.13**

  - [x] 2.4 Write unit tests for Date_Utils
    - Cover leap days, month ends, `shiftLogDate` across month and year borders, and `todayLocal` with an injected clock near midnight.
    - _Requirements: 2.1, 2.11, 9.3, 11.5_

- [x] 3. Implement validators (`lib/validation.ts`)
  - [x] 3.1 Implement the validators and fixed messages
    - Write `MESSAGES`, `validateSiteName`, `validateWorkDone`, `validateWorkersPresent`, `validateQuantity` and `validateItemName`.
    - Names and work done are trimmed. Workers must be a whole number from 0 to 9999. Quantity must be above 0, at most 999999, with at most 2 decimal places.
    - _Requirements: 1.3, 2.4, 2.5, 2.6, 4.5, 4.6, 4.7_

  - [x]* 3.2 Write property test for site names
    - **Property 3: Whitespace-only Site names are rejected**
    - **Validates: Requirements 1.3**

  - [x]* 3.3 Write property test for workers present
    - **Property 7: Workers-present accepts exactly the valid integer range**
    - **Validates: Requirements 2.4, 2.5**

  - [x]* 3.4 Write property test for work done
    - **Property 8: Whitespace-only work-done text is rejected**
    - **Validates: Requirements 2.6**

  - [x]* 3.5 Write property test for quantity
    - **Property 20: Quantity is accepted exactly within its valid range and precision**
    - **Validates: Requirements 4.5, 4.6**

  - [x]* 3.6 Write property test for item names
    - **Property 21: Whitespace-only item names are rejected**
    - **Validates: Requirements 4.7**

  - [x]* 3.7 Write unit tests for validation messages
    - Check each message in `MESSAGES` is returned for its failure, and that accepted values are returned cleaned.
    - _Requirements: 1.3, 2.5, 2.6, 4.6, 4.7_

- [x] 4. Implement sorting and search (`lib/sorting.ts`)
  - [x] 4.1 Implement the sorting module
    - Write `sortMaterialRequests` (open before delivered; within each group today, this week, later), `sortDailyLogsNewestFirst` and `filterLogsByDateSearch` (substring match; empty text returns all).
    - _Requirements: 4.11, 5.8, 7.1, 7.3, 7.4_

  - [x]* 4.2 Write property test for request ordering
    - **Property 24: Material_Requests display in open-before-delivered, urgency-ordered groups**
    - **Validates: Requirements 4.11**

  - [x]* 4.3 Write property test for history ordering
    - **Property 31: History_View orders Daily_Logs newest-first with no duplicates**
    - **Validates: Requirements 7.1, 7.8**

  - [x]* 4.4 Write property test for date search
    - **Property 32: Date search filters by substring match**
    - **Validates: Requirements 7.3, 7.4**

  - [x]* 4.5 Write property test for search subset
    - **Property 33: Search results are always a subset that doesn't grow**
    - **Validates: Requirements 7.9**

- [x] 5. Implement app data functions (`lib/appData.ts`)
  - [x] 5.1 Implement site functions
    - Write `addSite`, `renameSite`, `deleteSite` and `setCurrentSite`.
    - `deleteSite` removes the Site, its logs and its requests. If it was the current site, it picks the remaining site whose name sorts first, or null.
    - All functions return new data and never change their input. Ids come from the caller.
    - _Requirements: 1.1, 1.2, 1.5, 1.6, 1.7, 11.5_

  - [x] 5.2 Implement log functions
    - Write `saveLog` (insert, or replace the log with the same site and date), `changeLogDate` (returns a result; rejects a date clash with a message that names the date) and `deleteLog`.
    - _Requirements: 2.8, 2.9, 2.10, 2.14_

  - [x] 5.3 Implement material request functions
    - Write `addMaterialRequest` (status always "requested"), `updateMaterialRequest` and `deleteMaterialRequest`.
    - _Requirements: 4.1, 4.8, 4.9, 4.10_

  - [x]* 5.4 Write property test for site creation
    - **Property 1: Site creation stores what was submitted**
    - **Validates: Requirements 1.1**

  - [x]* 5.5 Write property test for site rename
    - **Property 2: Renaming a Site preserves its logs and requests**
    - **Validates: Requirements 1.2**

  - [x]* 5.6 Write property test for current-site fallback
    - **Property 6: Deleting the Current_Site falls back to the alphabetically first remaining Site**
    - **Validates: Requirements 1.7**

  - [x]* 5.7 Write property test for one log per date
    - **Property 10: At most one Daily_Log per Site per date**
    - **Validates: Requirements 2.9**

  - [x]* 5.8 Write property test for date clashes
    - **Property 11: A Daily_Log cannot be retargeted onto another log's date**
    - **Validates: Requirements 2.10**

  - [x]* 5.9 Write property test for new requests
    - **Property 19: New Material_Requests start as requested and match their input**
    - **Validates: Requirements 4.1**

  - [x]* 5.10 Write property test for request edits
    - **Property 22: Material_Request edits round-trip and don't affect other requests**
    - **Validates: Requirements 4.8, 4.9**

  - [x]* 5.11 Write property test for request deletion
    - **Property 23: Deleting a Material_Request only removes that request**
    - **Validates: Requirements 4.10**

  - [x]* 5.12 Write unit tests for app data functions
    - Assert each function leaves its input deeply equal before and after. Cover deleting the last site (current site becomes null).
    - _Requirements: 1.5, 1.7, 2.9, 4.10_

- [x] 6. Implement the Report_Builder (`lib/report.ts`)
  - [x] 6.1 Implement `buildReport`
    - Build optional lines, drop empty ones with their labels, then join with `\n`.
    - Leave out the photo count when it is 0. Leave out the materials section and its heading when there are no open requests. Skip delivered requests.
    - Use plain characters only. Read no clock, storage or network. Import nothing from the interface layer.
    - Show each request with item name, quantity, unit and urgency.
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9, 5.10, 5.11, 11.1_

  - [x]* 6.2 Write property test for present and absent fields
    - **Property 25: The Report includes every present field and omits every absent one**
    - **Validates: Requirements 5.2, 5.3, 5.4**

  - [x]* 6.3 Write property test for the materials section
    - **Property 26: The materials section exactly mirrors the Open_Requests in display order**
    - **Validates: Requirements 5.5, 5.6, 5.7, 5.8, 5.13**

  - [x]* 6.4 Write property test for dangling labels
    - **Property 27: The Report never contains a dangling label**
    - **Validates: Requirements 5.12**

  - [x]* 6.5 Write property test for marking a request delivered
    - **Property 28: Marking a request delivered removes exactly one materials line**
    - **Validates: Requirements 5.14**

  - [x]* 6.6 Write property test for determinism
    - **Property 29: Report building is deterministic**
    - **Validates: Requirements 5.10**

  - [x]* 6.7 Write unit tests for report examples
    - Cover a full report, a minimal report (work done only), and a report with no open requests, with exact expected text.
    - _Requirements: 5.2, 5.3, 5.4, 5.5, 11.5_

- [x] 7. Implement WhatsApp links (`lib/whatsapp.ts`)
  - [x] 7.1 Implement link encoding and decoding
    - Write `buildWhatsAppLink` (encode with `encodeURIComponent` into the `text=` parameter) and `decodeWhatsAppMessage`.
    - _Requirements: 6.3, 6.4_

  - [x]* 7.2 Write property test for link round-trip
    - **Property 30: The WhatsApp link round-trips the Report text**
    - **Validates: Requirements 6.3, 6.4**

  - [x]* 7.3 Write unit tests for link encoding
    - Check line breaks become `%0A`, and that emoji, `&`, `#` and `%` survive.
    - _Requirements: 6.3, 11.5_

- [x] 8. Implement photo resizing (`lib/photo.ts`)
  - [x] 8.1 Implement the pure photo helpers
    - Write `computeResizedDimensions(original, maxWidth)`: width is the smaller of the original width and the max, height keeps the aspect ratio, rounded to the nearest pixel.
    - Write a small pure helper `planPhotoAdds(existingCount, chosenCount, limit = 10)` that returns how many to add and how many were not added. This helper is not in the design. It gives Property 18 something to test.
    - _Requirements: 3.2, 3.4, 3.5, 3.13_

  - [x] 8.2 Implement `resizeAndCompressImage`
    - Draw onto a canvas at the computed size and call `canvas.toBlob` with a quality value. Reject with a plain-words reason when the file cannot be read as an image.
    - Keep this in the browser-only half of the file. The pure helpers must not touch `document` or `window`.
    - _Requirements: 3.4, 3.5, 3.6, 3.10_

  - [x]* 8.3 Write property test for photo dimensions
    - **Property 15: Photo width is capped at 1280px and aspect ratio is preserved**
    - **Validates: Requirements 3.4, 3.5**

  - [x]* 8.4 Write property test for the photo limit
    - **Property 18: Adding photos never exceeds the 10-photo limit**
    - **Validates: Requirements 3.2, 3.13**

  - [x]* 8.5 Write unit tests for resizing with a mocked canvas
    - Mock `document.createElement('canvas')` and the image loader. Check the canvas size, the quality argument, and the error for a non-image file.
    - _Requirements: 3.4, 3.6, 3.10_

- [x] 9. Implement the Export_File codec and Text_Store
  - [x] 9.1 Implement `lib/exportFile.ts`
    - Write `encodeExportFile` (drops `currentSiteId` and photos) and `decodeExportFile`. It checks JSON, `version === 1`, required fields and enum values, and returns a reason in plain words on failure.
    - _Requirements: 8.10, 8.12, 8.13, 8.17_

  - [x] 9.2 Implement `lib/storage/textStore.ts`
    - Write `loadAppData` (never throws; on missing data returns empty data; on corrupt data returns empty data with `corrupted: true` and leaves the raw text alone), `saveAppData` (returns a reason on failure), `exportAppData` and `importAppData` (via `decodeExportFile`).
    - Import nothing from the interface layer.
    - _Requirements: 8.1, 8.3, 8.5, 8.6, 8.7, 8.12, 8.13, 8.14, 11.3_

  - [x]* 9.3 Write property test for Text_Store round-trip
    - **Property 34: App data round-trips through the Text_Store**
    - **Validates: Requirements 8.3, 8.4**

  - [x]* 9.4 Write property test for corrupt stored text
    - **Property 35: Corrupt stored text never crashes or loses the raw value**
    - **Validates: Requirements 8.6**

  - [x]* 9.5 Write property test for invalid imports
    - **Property 37: Invalid import files never change existing data**
    - **Validates: Requirements 8.12, 8.13**

  - [x]* 9.6 Write property test for export and import
    - **Property 38: Export then import round-trips the text data**
    - **Validates: Requirements 8.10, 8.14, 8.17**

  - [x]* 9.7 Write property test for the current site after reload
    - **Property 5: Current_Site survives a reload**
    - **Validates: Requirements 1.6**

  - [x]* 9.8 Write property test for saved logs
    - **Property 9: Saved Daily_Logs round-trip through the Text_Store**
    - **Validates: Requirements 2.8**

  - [x]* 9.9 Write unit tests for Text_Store errors
    - Use the in-memory `localStorage` stand-in. Cover missing data, corrupt data left unchanged until the next save, `setItem` throwing, and a few fixed Export_File examples.
    - _Requirements: 8.5, 8.6, 8.7, 8.12, 8.13, 11.5_

- [x] 10. Implement the Photo_Store (`lib/storage/photoStore.ts`)
  - [x] 10.1 Implement the photo store
    - Write `putPhoto` (returns a reason on failure), `getPhoto` (resolves `undefined` when missing), `deletePhoto`, `deletePhotosForLog` and `isIndexedDbAvailable`.
    - Import nothing from the interface layer.
    - _Requirements: 3.7, 3.11, 3.12, 8.2, 8.8, 11.4_

  - [x]* 10.2 Write property test for photo round-trip
    - **Property 16: Saved Photos round-trip through the Photo_Store**
    - **Validates: Requirements 3.7**

  - [x]* 10.3 Write property test for photo removal
    - **Property 17: Removing a Photo leaves the others unchanged**
    - **Validates: Requirements 3.9**

  - [x]* 10.4 Write property test for site deletion with photos
    - **Property 4: Deleting a Site cascades completely**
    - Combine `deleteSite` with `deletePhoto` on the in-memory stand-in.
    - **Validates: Requirements 1.5**

  - [x]* 10.5 Write property test for log deletion with photos
    - **Property 14: Deleting a Daily_Log cascades to its Photos**
    - Combine `deleteLog` with `deletePhoto` on the in-memory stand-in.
    - **Validates: Requirements 2.14**

  - [x]* 10.6 Write unit tests for Photo_Store errors
    - Cover a failing write (reason returned), a missing photo (`undefined`), and IndexedDB unavailable.
    - _Requirements: 3.11, 3.12, 8.8, 11.5_

- [x] 11. Implement sample data (`lib/sample.ts`)
  - [x] 11.1 Implement the sample builder and loader
    - Write `SAMPLE_SITE_NAME`, `buildSampleData(today)` and `addSampleData(data, today)`.
    - Sample has one Site "Demo Estate, Block C", three logs on today and the two days before (via `shiftLogDate`), at least two requests with different statuses, no photos, and made-up names only.
    - `addSampleData` adds nothing and returns `added: false` if the sample site exists. Otherwise it adds the sample beside existing data and makes it the current site.
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7_

  - [x]* 11.2 Write property test for loading the sample twice
    - **Property 39: Loading the sample data twice adds only one sample Site**
    - **Validates: Requirements 9.4, 9.5**

  - [x]* 11.3 Write property test for sample dates
    - **Property 40: Sample dates are today and the two days before it**
    - **Validates: Requirements 9.3**

  - [x]* 11.4 Write unit tests for the sample scenario
    - Check three logs, two requests with different statuses, no photos, the sample site becomes current, and sample data deletes like any other site.
    - _Requirements: 9.1, 9.6, 9.7, 9.8_

- [x] 12. Check module boundaries
  - [x]* 12.1 Write a boundary test
    - Read the pure modules with `node:fs` and fail if any import from `app/`, `components/` or `react`, or use `window`, `document`, `localStorage` or `indexedDB`. Cover `lib/date.ts`, `lib/report.ts`, `lib/whatsapp.ts`, `lib/sorting.ts`, `lib/exportFile.ts`, `lib/appData.ts`, `lib/validation.ts`, `lib/sample.ts` and the pure half of `lib/photo.ts`. Check the two storage modules import nothing from the interface layer.
    - Fail if `package.json` lists a dependency not present at the start of this plan.
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.7_

- [x] 13. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.
  - Run the tests (with approval), report the results, and stop.

- [x] 14. Build the interface foundation
  - [x] 14.1 Set up the global styles and root layout
    - Read the Next.js layout and CSS guides in `node_modules/next/dist/docs/` first.
    - In `app/globals.css`, set a high-contrast palette (7:1 body text, 4.5:1 large text and control borders), a visible focus outline, and `prefers-reduced-motion: reduce` rules that remove transitions and animations.
    - In `app/layout.tsx`, set `<html lang="en">`, the viewport for 360px phones, and the page title. Remove the starter content and unused starter images from `public/` only if the user agrees.
    - _Requirements: 10.1, 10.3, 10.4, 10.7_

  - [x] 14.2 Build the shared UI primitives
    - In `components/ui/`, create `Button`, `TextField`, `Select`, `Notice` and `ConfirmDialog`.
    - Every control is at least 56px high; buttons and checkboxes are at least 56px wide. Every input has a visible label linked to it. Field errors sit next to the field and link with `aria-describedby`. `Notice` uses `role="status"` and `aria-live="polite"`. Weather, Status and Urgency show as text, never colour alone.
    - All components start with `'use client'`.
    - _Requirements: 10.2, 10.3, 10.4, 10.5, 10.6, 10.8, 10.9, 10.10, 10.11_

  - [ ]* 14.3 Write tests for the UI primitives
    - Render each primitive once with `renderToStaticMarkup` from `react-dom/server`. Assert the size classes, label linking, `aria-describedby` on errors, and the `Notice` live region.
    - If the node environment cannot read TSX without an extra package, stop and ask the user.
    - _Requirements: 10.2, 10.6, 10.8, 10.11_

- [x] 15. Build the data provider and app shell
  - [x] 15.1 Implement `components/SiteDiaryProvider.tsx`
    - Load `AppData` once on mount with `loadAppData`. Expose operations that run the validators, apply the matching `lib/appData.ts` function, then call `saveAppData`.
    - Before `deleteSite` or `deleteLog`, read the affected `photoIds` and call `deletePhoto` for each.
    - Expose the latest Notice, the corrupted flag, the IndexedDB availability flag and the last save failure.
    - Keep business rules out of the provider.
    - _Requirements: 1.1, 1.2, 1.5, 1.6, 2.8, 2.14, 4.1, 4.8, 4.9, 4.10, 8.1_

  - [x] 15.2 Implement the app shell and navigation
    - Make `app/page.tsx` render a client `SiteDiaryApp` that mounts the provider and shows one screen at a time from local state.
    - Add a bottom or top nav with Log, History, Materials, Report and Data entries, each at least 56px high. Use placeholder content for each screen. Task 24 replaces the placeholders.
    - Show the Current_Site name and a way to change it.
    - _Requirements: 1.6, 10.1, 10.2, 10.5_

- [x] 16. Build the Site_Manager and Sample_Loader screens
  - [x] 16.1 Implement `components/SiteManager/`
    - Add, rename, delete and pick a Site. Deleting shows `ConfirmDialog` that names the Site and says its logs, photos and material requests will be deleted.
    - Show the name error next to the field.
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7_

  - [x] 16.2 Implement `components/SampleLoader/` and the empty state
    - While no Site exists, show a message asking the user to add a site, the add-site form and the Try it button.
    - Try it calls `addSampleData` with `todayLocal()`. If the sample exists, show a Notice and add nothing.
    - _Requirements: 1.8, 9.1, 9.4, 9.5, 9.6_

  - [ ]* 16.3 Write a test for the empty state
    - Render the empty-state screen with `renderToStaticMarkup`. Assert the add-site message, the form and the Try it button are present.
    - _Requirements: 1.8_

- [x] 17. Build the Log_Editor screen
  - [x] 17.1 Implement `components/LogEditor/`
    - Fields: Log_Date (default `todayLocal()`), Weather (three choices), workers present, work done, problems or delays, and a slot for photos.
    - Opening a date that already has a log opens that log for editing. Show field errors from the validators and the date-clash message. Add a delete action with confirmation.
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 2.10, 2.12, 2.14_

  - [ ]* 17.2 Write a test for field errors
    - Render the editor with a failing field. Assert the error text sits next to the field and is linked by `aria-describedby`.
    - _Requirements: 2.5, 2.6, 10.11_

- [x] 18. Build the Photo_Manager
  - [x] 18.1 Implement `components/PhotoManager/`
    - Add one "Add photos" control that opens the device file picker (camera and gallery). Disable it at 10 photos and show the limit Notice.
    - Use `planPhotoAdds` and `resizeAndCompressImage`. Add in the order chosen. Skip unreadable files with a Notice that names the file. Show how many were not added. Report save failures in plain words.
    - Show a thumbnail per photo, read from the Photo_Store, and a remove action with confirmation.
    - Show "Photo missing" when a stored photo cannot be found.
    - If IndexedDB is not available, show a Notice and keep the text log usable.
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.6, 3.7, 3.8, 3.9, 3.10, 3.11, 3.12, 3.13, 8.9_

  - [x] 18.2 Add the Photo_Manager to the Log_Editor
    - Replace the photo slot in `components/LogEditor/` with the Photo_Manager. A new log must be saved or given an id before photos can be linked to it.
    - _Requirements: 2.2, 3.7_

  - [x]* 18.3 Write an example test for the missing-photo placeholder
    - This replaces the unused Property 36. It is an example test, not a property test.
    - Render the photo list once with `renderToStaticMarkup`. Give the log two photo ids: one in the in-memory Photo_Store stand-in and one absent. Assert "Photo missing" appears once, the present photo has a thumbnail, and nothing throws.
    - _Requirements: 8.9_

- [x] 19. Build the Material_Manager screen
  - [x] 19.1 Implement `components/MaterialManager/`
    - Add form: item name, quantity, Unit (five choices), Urgency (three choices). Status control with three choices. Edit and delete (with confirmation).
    - Show the list from `sortMaterialRequests`. Show errors next to fields.
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 4.10, 4.11_

  - [ ]* 19.2 Write a test for the choice lists
    - Assert the form offers exactly the five Units, three Urgencies and three Statuses, each as text.
    - _Requirements: 4.2, 4.3, 4.4, 10.10_

- [x] 20. Build the report screen and Sender
  - [x] 20.1 Implement the Sender
    - Create `components/Report/senderActions.ts`: logic that takes the report text, the photos and an injected `navigator`-like object, and decides what to offer. This keeps the capability checks testable in the node environment.
    - Copy: write to the clipboard and show a "copied" Notice. If the clipboard is blocked, show the text in a selectable box and ask the user to copy by hand.
    - Open in WhatsApp: open `buildWhatsAppLink(text)`. Make no other network call.
    - Share: show the button only where file sharing works, and send the text with the photos (text alone when there are no photos). If the user cancels, change nothing and show no error. If sharing fails, show a Notice and offer Copy. Where file sharing is not supported, show a Notice and offer Copy.
    - _Requirements: 6.1, 6.2, 6.3, 6.5, 6.6, 6.7, 6.8, 6.9, 6.10, 10.12_

  - [x] 20.2 Implement the report screen
    - Build the text with `buildReport`, using `sortMaterialRequests` on the open requests of the Current_Site. Show the exact text the Sender will send. Include the Sender controls.
    - _Requirements: 5.1, 5.2, 5.8, 5.15_

  - [ ]* 20.3 Write unit tests for sender actions
    - Fake the `navigator` object. Cover clipboard success, clipboard blocked, share unsupported, share cancelled (no Notice), share failed (Notice and Copy), and a log with 0 photos (text only).
    - _Requirements: 6.1, 6.2, 6.5, 6.6, 6.7, 6.8, 6.9_

- [x] 21. Build the History_View screen
  - [x] 21.1 Implement `components/HistoryView/`
    - List the Current_Site's logs from `sortDailyLogsNewestFirst`, showing date, weather and workers. Add a search box using `filterLogsByDateSearch`.
    - No matches: show a Notice and a Clear search button. No logs yet: show a Notice and a Start today's log button. Selecting a log opens it in the Log_Editor.
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7_

  - [ ]* 21.2 Write tests for the history empty states
    - Render with `renderToStaticMarkup`. Assert the no-logs and no-match messages and their buttons.
    - _Requirements: 7.5, 7.6_

- [x] 22. Build the export and import screen
  - [x] 22.1 Implement `components/ExportImport/`
    - Export: create the JSON from `exportAppData` and offer it as a download. State in words that Photos are not included.
    - Import: read the chosen file, check it with `importAppData` before changing anything, and show the reason if it is invalid. For a valid file, show a confirmation that current text data will be replaced. After import, show a Notice that Photos were not imported and logs may show "Photo missing".
    - Make no network call.
    - _Requirements: 8.10, 8.11, 8.12, 8.13, 8.14, 8.15, 8.16, 8.18_

  - [ ]* 22.2 Write a test for the export screen text
    - Render with `renderToStaticMarkup`. Assert the "Photos are not included" sentence is present.
    - _Requirements: 8.11_

- [x] 23. Add start-up and save-failure Notices
  - Update `components/SiteDiaryProvider.tsx` and the shell to show a Notice when stored data is corrupt ("saved data could not be read and the app started empty"), when IndexedDB cannot be opened ("Photos are not available"), and when a text save fails ("data was not saved") with a button that goes to the export screen.
  - Add a test with the in-memory stand-ins that checks each Notice text.
  - _Requirements: 8.6, 8.7, 8.8, 10.12_

- [x] 24. Wire all screens into the shell
  - Replace the placeholders in `components/SiteDiaryApp.tsx` with the real screens: SiteManager, SampleLoader, LogEditor, MaterialManager, report screen, HistoryView and ExportImport.
  - Make sure every action works by keyboard and no screen needs horizontal scrolling at 360px (check the class names used).
  - Make sure no code calls `fetch`, `XMLHttpRequest`, `sendBeacon` or loads a remote script or font.
  - _Requirements: 1.8, 7.7, 8.18, 10.1, 10.5, 10.9_

- [x] 25. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.
  - Run the tests (with approval), report the results, and stop.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster first version.
- Each task references the requirement clauses it covers.
- Property tests cover Properties 1 to 35 and 37 to 40. Property 36 is intentionally unused. Task 18.3 covers Requirement 8.9 as an example test.
- Every task ends the same way: ask to run `npm test`, report the results, and stop.
- Any task that needs a new package, or a shell command other than `npm test`, must ask the user first. As planned, none needs a new package. Tasks 14.3 and 18.3 are the ones most likely to hit a TSX or JSX setup problem. If so, stop and ask.
- Task 14.1 asks before deleting starter files in `public/`.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2"] },
    { "id": 1, "tasks": ["1.3", "2.1", "3.1", "4.1", "5.1", "6.1", "7.1", "8.1", "9.1", "10.1"] },
    { "id": 2, "tasks": ["2.2", "2.3", "2.4", "3.2", "3.3", "3.4", "3.5", "3.6", "3.7", "4.2", "4.3", "4.4", "4.5", "5.2", "5.4", "5.5", "5.6", "6.2", "6.3", "6.4", "6.5", "6.6", "6.7", "7.2", "7.3", "8.2", "8.3", "8.4", "9.2"] },
    { "id": 3, "tasks": ["5.3", "5.7", "5.8", "8.5", "9.3", "9.4", "9.5", "9.6", "9.7", "9.8", "9.9", "10.2", "10.3", "10.4", "10.5", "10.6"] },
    { "id": 4, "tasks": ["5.9", "5.10", "5.11", "5.12", "11.1"] },
    { "id": 5, "tasks": ["11.2", "11.3", "11.4", "12.1"] },
    { "id": 6, "tasks": ["13"] },
    { "id": 7, "tasks": ["14.1", "14.2"] },
    { "id": 8, "tasks": ["14.3", "15.1"] },
    { "id": 9, "tasks": ["15.2", "16.1", "17.1", "18.1", "19.1", "20.1", "21.1", "22.1"] },
    { "id": 10, "tasks": ["16.2", "16.3", "17.2", "18.2", "19.2", "20.2", "20.3", "21.2", "22.2"] },
    { "id": 11, "tasks": ["18.3"] },
    { "id": 12, "tasks": ["23"] },
    { "id": 13, "tasks": ["24"] },
    { "id": 14, "tasks": ["25"] }
  ]
}
```
