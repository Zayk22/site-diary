# Requirements Document

## Introduction

Site Diary is a phone-first web app for a site supervisor. The supervisor records one daily site log per site, attaches photos, lists materials needed, and sends a clean plain-text report to the site owner over WhatsApp.

The app runs only in the browser. It has no accounts, no server and no analytics. It makes no network calls of its own except loading its own files, and your data is never uploaded. Text data is kept in localStorage. Photos are kept in IndexedDB. Log dates are the user's local calendar date, stored as YYYY-MM-DD text, and are never converted through UTC.

Out of scope: accounts, roles, approvals, money or budgets, a server, AI, and analytics.

Assumptions made in this document:

- Material requests belong to one site and are not tied to one log date.
- A material request is "open" while its status is requested or ordered. A delivered request is closed.
- Deleting a site also deletes that site's logs, photos and material requests, after the user confirms.
- The sample data uses only made-up names and the made-up site "Demo Estate, Block C".

## Glossary

- **Site_Diary**: The whole web app.
- **Site**: A building site with a name and a location text.
- **Current_Site**: The Site the user has picked. Logs, history, materials and reports all apply to the Current_Site.
- **Site_Manager**: The part of Site_Diary that adds, renames, deletes and selects Sites.
- **Daily_Log**: The record for one Site on one date. There is at most one Daily_Log per Site per date.
- **Log_Editor**: The part of Site_Diary that creates and edits a Daily_Log.
- **Log_Date**: The local calendar date of a Daily_Log, in YYYY-MM-DD text.
- **Weather**: One of sunny, cloudy or rain.
- **Photo**: An image attached to a Daily_Log.
- **Photo_Manager**: The part of Site_Diary that takes, resizes, compresses, stores, shows and removes Photos.
- **Material_Request**: A request for one item, with an item name, a quantity, a unit, an urgency and a status.
- **Unit**: One of bags, pieces, tonnes, trips or litres.
- **Urgency**: One of today, this week or later.
- **Status**: One of requested, ordered or delivered.
- **Open_Request**: A Material_Request whose Status is requested or ordered.
- **Material_Manager**: The part of Site_Diary that adds, edits, deletes and changes the Status of Material_Requests.
- **Report**: The plain-text summary of one Daily_Log and the Open_Requests of the same Site.
- **Report_Builder**: The pure function module that turns a Daily_Log and a list of Open_Requests into Report text. It has no access to the interface, storage or clock.
- **Sender**: The part of Site_Diary that copies, opens in WhatsApp or shares a Report.
- **History_View**: The list of past Daily_Logs for the Current_Site.
- **Text_Store**: The module that reads and writes Site, Daily_Log and Material_Request data in localStorage.
- **Photo_Store**: The module that reads and writes Photos in IndexedDB.
- **Export_File**: A JSON file that holds all text data. It does not hold Photos.
- **Sample_Loader**: The part of Site_Diary that loads the made-up sample data.
- **Date_Utils**: The pure function module that reads, formats and validates Log_Dates.
- **Notice**: A short plain-words message shown on screen. A Notice states what happened and, where one exists, what the user can do next.
- **Service_Worker**: The small script (`public/sw.js`) that the browser runs in the background. It keeps a saved copy of the app's own files so the app can open with no signal.

## Requirements

### Requirement 1: Manage sites

**User Story:** As a site supervisor, I want to add, rename and delete sites and pick the one I am working on, so that each site has its own diary.

#### Acceptance Criteria

1. WHEN the user submits a site name and a location text, THE Site_Manager SHALL create a Site with that name and location and save the Site in the Text_Store.
2. WHEN the user submits a new name or location for an existing Site, THE Site_Manager SHALL update that Site and keep its Daily_Logs and Material_Requests.
3. IF the user submits a Site with an empty name after trimming spaces, THEN THE Site_Manager SHALL reject the Site and show a Notice that asks for a site name.
4. WHEN the user asks to delete a Site, THE Site_Manager SHALL show a confirmation that names the Site and states that its logs, photos and material requests will be deleted.
5. WHEN the user confirms deletion of a Site, THE Site_Manager SHALL delete the Site, its Daily_Logs, its Material_Requests and its Photos.
6. WHEN the user picks a Site, THE Site_Manager SHALL set that Site as the Current_Site and keep it as the Current_Site after the app is closed and opened again.
7. WHEN the Current_Site is deleted and other Sites exist, THE Site_Manager SHALL set the first remaining Site, ordered by name, as the Current_Site.
8. WHILE no Site exists, THE Site_Diary SHALL show a message that asks the user to add a site, SHALL show the add-site form, and SHALL show the Try it button from Requirement 9.

### Requirement 2: Record a daily log

**User Story:** As a site supervisor, I want to record one log per site per day, so that I have a clear record of what happened on site.

#### Acceptance Criteria

1. WHEN the user opens a new Daily_Log, THE Log_Editor SHALL set the Log_Date to the user's local calendar date.
2. THE Log_Editor SHALL provide fields for Log_Date, Weather, number of workers present, work done, problems or delays, and Photos.
3. THE Log_Editor SHALL offer exactly three Weather choices: sunny, cloudy and rain.
4. THE Log_Editor SHALL accept a number of workers present that is a whole number from 0 to 9999.
5. IF the number of workers present is not a whole number from 0 to 9999, THEN THE Log_Editor SHALL reject the value and show a Notice that states the allowed range.
6. IF the work done text is empty after trimming spaces, THEN THE Log_Editor SHALL reject the save and show a Notice that asks for the work done.
7. THE Log_Editor SHALL treat the problems or delays text as optional.
8. WHEN the user saves a Daily_Log, THE Text_Store SHALL save it under the Current_Site and the Log_Date.
9. IF a Daily_Log already exists for the Current_Site and the chosen Log_Date, THEN THE Log_Editor SHALL open that Daily_Log for editing and SHALL NOT create a second Daily_Log.
10. IF the user changes the Log_Date of a Daily_Log to a date that already has a Daily_Log for the Current_Site, THEN THE Log_Editor SHALL reject the change and show a Notice that names the date and states that a log already exists.
11. THE Date_Utils SHALL produce and read Log_Dates as YYYY-MM-DD text in the user's local calendar without UTC conversion.
12. IF the Log_Date is not a real calendar date in YYYY-MM-DD form, THEN THE Log_Editor SHALL reject the value and show a Notice that asks for a valid date.
13. FOR ALL valid Log_Dates, formatting a parsed Log_Date SHALL produce the original text (round-trip property).
14. WHEN the user deletes a Daily_Log after confirming, THE Log_Editor SHALL delete that Daily_Log and its Photos.

### Requirement 3: Add and manage photos

**User Story:** As a site supervisor, I want to add photos from my camera or gallery, so that the log shows what the site looked like.

#### Acceptance Criteria

1. THE Photo_Manager SHALL provide one "Add photos" control that opens the device file picker, so that the phone offers the camera and the gallery.
2. THE Photo_Manager SHALL allow from 0 to 10 Photos on one Daily_Log.
3. WHEN a Daily_Log already has 10 Photos, THE Photo_Manager SHALL disable the add control and show a Notice that states the limit of 10 Photos.
4. WHEN the user adds a Photo, THE Photo_Manager SHALL resize the image so that its width is at most 1280 pixels, keeping the aspect ratio.
5. WHEN the user adds a Photo that is 1280 pixels wide or narrower, THE Photo_Manager SHALL keep its width unchanged.
6. WHEN the user adds a Photo, THE Photo_Manager SHALL compress the resized image before saving it.
7. WHEN the Photo is resized and compressed, THE Photo_Store SHALL save it in IndexedDB linked to the Daily_Log.
8. THE Photo_Manager SHALL show a thumbnail for each saved Photo on the Daily_Log.
9. WHEN the user removes a Photo and confirms, THE Photo_Manager SHALL delete that Photo from the Photo_Store and from the Daily_Log and leave the other Photos unchanged.
10. IF the chosen file is not an image the browser can read, THEN THE Photo_Manager SHALL skip the file and show a Notice that names the file and states that it is not a usable image.
11. IF the Photo_Store cannot save a Photo, THEN THE Photo_Manager SHALL show a Notice that states the Photo was not saved and states the reason in plain words.
12. IF IndexedDB is not available on the device, THEN THE Photo_Manager SHALL show a Notice that states Photos cannot be saved on this device and SHALL keep the text log usable without Photos.
13. IF the user chooses more files than the remaining Photo slots allow, THEN THE Photo_Manager SHALL add Photos in the order chosen up to the limit and show a Notice that states how many were not added.

### Requirement 4: Track material requests

**User Story:** As a site supervisor, I want to list the materials I need and update their status, so that I can see what is still outstanding.

#### Acceptance Criteria

1. WHEN the user submits an item name, a quantity, a Unit and an Urgency, THE Material_Manager SHALL create a Material_Request with Status requested under the Current_Site.
2. THE Material_Manager SHALL offer exactly five Unit choices: bags, pieces, tonnes, trips and litres.
3. THE Material_Manager SHALL offer exactly three Urgency choices: today, this week and later.
4. THE Material_Manager SHALL offer exactly three Status choices: requested, ordered and delivered.
5. THE Material_Manager SHALL accept a quantity that is a number greater than 0 and at most 999999, with at most 2 decimal places.
6. IF the quantity is not a number greater than 0 and at most 999999, THEN THE Material_Manager SHALL reject the value and show a Notice that states the allowed range.
7. IF the item name is empty after trimming spaces, THEN THE Material_Manager SHALL reject the request and show a Notice that asks for an item name.
8. WHEN the user changes the Status of a Material_Request, THE Material_Manager SHALL save the new Status in the Text_Store.
9. WHEN the user edits the item name, quantity, Unit or Urgency of a Material_Request, THE Material_Manager SHALL save the changes in the Text_Store.
10. WHEN the user deletes a Material_Request after confirming, THE Material_Manager SHALL delete it from the Text_Store.
11. THE Material_Manager SHALL show Open_Requests before delivered requests, and within each group SHALL show earlier Urgency first in the order today, this week, later.
12. WHEN the user moves a Material_Request back one step (delivered to ordered, or ordered to requested), THE Material_Manager SHALL save the earlier Status in the Text_Store and keep every other field of the Material_Request unchanged, and a Material_Request moved back from delivered SHALL appear in the Report again as an Open_Request. A Material_Request with Status requested has no earlier step.

### Requirement 5: Build the daily report

**User Story:** As a site supervisor, I want a clean plain-text report for one day, so that the owner can read it in a chat message.

#### Acceptance Criteria

1. THE Report_Builder SHALL accept a Site, a Daily_Log and a list of Material_Requests and SHALL return the Report as plain text.
2. THE Report_Builder SHALL include the Site name, the Log_Date, the Weather, the number of workers present, the work done, the problems or delays, the number of Photos, and the Open_Requests of the Site.
3. IF a part of the Report has no value, THEN THE Report_Builder SHALL leave that part out of the Report, including its label.
4. IF the Daily_Log has 0 Photos, THEN THE Report_Builder SHALL leave out the Photo count line.
5. IF the Site has no Open_Requests, THEN THE Report_Builder SHALL leave out the materials section, including its heading.
6. THE Report_Builder SHALL list each Open_Request with its item name, quantity, Unit and Urgency.
7. THE Report_Builder SHALL exclude Material_Requests with Status delivered from the Report.
8. THE Report_Builder SHALL list Open_Requests in the same order as the Material_Manager (Requirement 4, criterion 11).
9. THE Report_Builder SHALL use only plain characters that WhatsApp shows as written, with no markup that needs a viewer to render.
10. THE Report_Builder SHALL return the same text for the same inputs on every call.
11. THE Report_Builder SHALL read no clock, no storage and no network.
12. FOR ALL valid Daily_Logs and lists of Material_Requests, the Report SHALL NOT contain an empty label line or a line with only a label and spaces (invariant property).
13. FOR ALL valid inputs, the number of materials lines in the Report SHALL equal the number of Open_Requests in the input (invariant property).
14. FOR ALL valid inputs, changing the Status of a Material_Request to delivered SHALL reduce the number of materials lines in the Report by exactly one (metamorphic property).
15. WHEN the user opens the Report screen for a Daily_Log, THE Site_Diary SHALL show the Report text exactly as the Sender will send it.
16. THE Report_Builder SHALL show the Log_Date as the weekday name, the day number without a leading zero, the month name and the year, separated by single spaces (for example "Saturday 5 December 2026"), worked out from the local date parts without UTC conversion.
17. THE Report_Builder SHALL show the Weather starting with a capital letter ("Sunny", "Cloudy" or "Rain").
18. THE Report_Builder and the Material_Manager SHALL show the singular form of the Unit when the quantity is exactly 1 and the plural form otherwise.

### Requirement 6: Send the report

**User Story:** As a site supervisor, I want to copy, open in WhatsApp or share the report, so that the owner gets it without extra steps.

#### Acceptance Criteria

1. WHEN the user presses Copy, THE Sender SHALL place the Report text on the clipboard and show a Notice that states the text was copied.
2. IF the clipboard is blocked or not available, THEN THE Sender SHALL show the Report text in a selectable text box and show a Notice that asks the user to select and copy the text by hand.
3. WHEN the user presses Open in WhatsApp, THE Sender SHALL open a WhatsApp link whose message text is the Report text, encoded so that line breaks and special characters arrive unchanged.
4. FOR ALL Report texts, decoding the message text of the WhatsApp link SHALL produce the original Report text (round-trip property).
5. WHERE the device supports sharing files with the Web Share feature, THE Sender SHALL show a Share button that sends the Report text together with the Photos of the Daily_Log.
6. WHERE the device does not support sharing files, THE Sender SHALL show a Notice that states sharing with photos does not work on this device and SHALL offer the Copy button as the fallback.
7. IF the user cancels the share sheet, THEN THE Sender SHALL leave the screen unchanged and show no error Notice.
8. IF sharing fails for a reason other than the user cancelling, THEN THE Sender SHALL show a Notice that states the share failed and SHALL offer the Copy button.
9. WHEN the Daily_Log has 0 Photos, THE Sender SHALL share the Report text alone.
10. THE Sender SHALL make no network call other than opening the WhatsApp link that the user chose.
11. WHERE sharing with Photos is available on the device, THE Site_Diary SHALL state on the Report screen, in words, that the WhatsApp message carries the text only and that "Share with photos" includes the Photos. Otherwise THE Site_Diary SHALL state, in words, that Photos are not sent with the WhatsApp message and must be sent from the gallery.

### Requirement 7: Browse history

**User Story:** As a site supervisor, I want to see past logs and find one by date, so that I can check what happened on an earlier day.

#### Acceptance Criteria

1. THE History_View SHALL list the Daily_Logs of the Current_Site with the newest Log_Date first.
2. THE History_View SHALL show for each Daily_Log the Log_Date, the Weather and the number of workers present.
3. WHEN the user types text into the search box, THE History_View SHALL show only the Daily_Logs whose Log_Date text (YYYY-MM-DD), month name or weekday name contains the typed text, ignoring letter case and spaces around the typed text.
4. WHEN the search box is empty, THE History_View SHALL show all Daily_Logs of the Current_Site.
5. IF no Daily_Log matches the search text, THEN THE History_View SHALL show a Notice that states no logs match and offer a way to clear the search.
6. WHILE the Current_Site has no Daily_Logs, THE History_View SHALL show a Notice that states there are no logs yet and offer a way to start today's log.
7. WHEN the user selects a Daily_Log in the History_View, THE Site_Diary SHALL open that Daily_Log in the Log_Editor.
8. FOR ALL lists of Daily_Logs, the History_View order SHALL be descending by Log_Date and SHALL contain each Daily_Log exactly once (invariant property).
9. FOR ALL lists of Daily_Logs and search texts, every Daily_Log shown SHALL be in the original list, and the shown count SHALL be at most the original count (metamorphic property).

### Requirement 8: Store, export and import data

**User Story:** As a site supervisor, I want my data kept on my phone and exportable, so that I can keep a copy and move it to another phone.

#### Acceptance Criteria

1. THE Text_Store SHALL keep Sites, Daily_Logs, Material_Requests and the Current_Site in localStorage.
2. THE Photo_Store SHALL keep Photos in IndexedDB.
3. WHEN the app starts and the stored text data is valid, THE Text_Store SHALL load it without change.
4. FOR ALL valid app data, writing it to the Text_Store and then reading it back SHALL produce equal data (round-trip property).
5. IF the stored text data is missing, THEN THE Text_Store SHALL start with empty data and the Site_Diary SHALL show the add-site message from Requirement 1.
6. IF the stored text data is corrupt or cannot be read, THEN THE Text_Store SHALL start with empty data, keep the unreadable text unchanged until the user saves new data, and THE Site_Diary SHALL show a Notice that states the saved data could not be read and the app started empty.
7. IF localStorage is not available or is full, THEN THE Site_Diary SHALL show a Notice that states the data was not saved and offer the export action.
8. IF IndexedDB cannot be opened when the app starts, THEN THE Site_Diary SHALL show a Notice that states Photos are not available and SHALL keep all text features working.
9. IF a Photo linked to a Daily_Log is missing from the Photo_Store, THEN THE Photo_Manager SHALL show a placeholder with the words "Photo missing" in place of the thumbnail.
10. WHEN the user presses Export, THE Site_Diary SHALL create a JSON Export_File with all text data and offer it for download.
11. THE Site_Diary SHALL state on the export screen, in words, that Photos are not included in the Export_File.
12. WHEN the user chooses a file to import, THE Site_Diary SHALL check that the file is valid JSON in the Export_File format before changing any data.
13. IF the chosen import file is not valid, THEN THE Site_Diary SHALL leave the existing data unchanged and show a Notice that states the file cannot be used and why.
14. WHEN the user confirms an import of a valid Export_File, THE Site_Diary SHALL replace the existing text data with the data in the file.
15. THE Site_Diary SHALL show a confirmation before an import replaces existing data, stating that current text data will be replaced.
16. WHEN an import replaces data, THE Site_Diary SHALL show a Notice that states Photos were not imported and that Daily_Logs may show "Photo missing" for earlier Photos.
17. FOR ALL valid app data, exporting then importing SHALL produce equal text data (round-trip property).
18. THE Site_Diary SHALL make no network call to read, write, export or import data. The offline Service_Worker (Requirement 12) fetches only the app's own files from the app's own address, and sends no data anywhere.

### Requirement 9: Try the app with sample data

**User Story:** As a new user, I want to load a sample site, so that I can see how the app works before I enter real data.

#### Acceptance Criteria

1. WHEN the user presses Try it, THE Sample_Loader SHALL add a Site named "Demo Estate, Block C" with three Daily_Logs on three different dates and at least two Material_Requests with different Status values.
2. THE Sample_Loader SHALL use only made-up people, names and text.
3. THE Sample_Loader SHALL set the three sample Log_Dates to the user's local date and the two days before it.
4. WHEN the user already has data, THE Sample_Loader SHALL add the sample Site beside the existing Sites and leave existing data unchanged.
5. IF a Site named "Demo Estate, Block C" already exists, THEN THE Sample_Loader SHALL show a Notice that states the sample is already loaded and SHALL NOT add a second copy.
6. WHEN the Sample_Loader finishes, THE Site_Diary SHALL set the sample Site as the Current_Site.
7. THE Sample_Loader SHALL add no Photos to the sample Daily_Logs.
8. WHEN the user deletes the sample Site, THE Site_Manager SHALL delete it in the same way as any other Site.

### Requirement 10: Mobile use and accessibility

**User Story:** As a site supervisor working outdoors in gloves, I want a large, high-contrast screen that works on a small phone, so that I can use the app on site.

#### Acceptance Criteria

1. THE Site_Diary SHALL show every screen without horizontal scrolling at a viewport width of 360 pixels.
2. THE Site_Diary SHALL make every button and form control used while logging at least 56 pixels high, and every button and checkbox at least 56 pixels wide, except that the site switcher button in the header SHALL be at least 44 pixels high.
3. THE Site_Diary SHALL use text and background colours with a contrast ratio of at least 7:1 for body text and at least 4.5:1 for large text and control borders.
4. THE Site_Diary SHALL show a visible focus outline on every control that can take keyboard focus.
5. THE Site_Diary SHALL allow every action to be done with the keyboard alone.
6. THE Site_Diary SHALL give every input a visible text label that is linked to the input.
7. WHEN the user's device asks for reduced motion, THE Site_Diary SHALL show no animated transitions.
8. WHEN a Notice appears, THE Site_Diary SHALL announce it to screen readers.
9. THE Site_Diary SHALL show every Notice and label in plain, short words and SHALL say what happens when a button is pressed.
10. THE Site_Diary SHALL NOT convey Weather, Status or Urgency by colour alone, and SHALL show each value as text.
11. IF a form field has an error, THEN THE Site_Diary SHALL show the error text next to that field and link it to the field for screen readers.
12. IF a feature cannot work on the device, THEN THE Site_Diary SHALL show a Notice that states what does not work and SHALL offer the fallback, and SHALL NOT fail without a message.

### Requirement 11: Keep logic separate from the interface

**User Story:** As a developer, I want report, date and storage logic kept apart from the interface, so that each can be tested alone with fast-check property tests.

#### Acceptance Criteria

1. THE Report_Builder SHALL be a pure function module that imports nothing from the interface layer.
2. THE Date_Utils SHALL be a pure function module that imports nothing from the interface layer.
3. THE Text_Store SHALL expose its read, write, export and import functions without importing from the interface layer.
4. THE Photo_Store SHALL expose its read, write and delete functions without importing from the interface layer.
5. THE Site_Diary SHALL provide Vitest tests for the Report_Builder, the Date_Utils, the Text_Store serialisation, the Export_File format, the WhatsApp link encoding and the History_View ordering and search.
6. THE Site_Diary SHALL provide fast-check property tests for the round-trip, invariant and metamorphic properties stated in Requirements 2, 5, 6, 7 and 8.
7. THE Site_Diary SHALL add no dependency beyond those already listed in package.json.

### Requirement 12: Work offline

**User Story:** As a site supervisor, I want the app to open when I have no signal, so that I can keep my diary on site.

#### Acceptance Criteria

1. WHEN the user has opened the Site_Diary once with a signal, THE Site_Diary SHALL open and work with no signal. The first visit is not served by the Service_Worker, so offline use starts from the second visit.
2. WHEN the device is online, THE Site_Diary SHALL load the newest version, and SHALL use the saved copy only when the network does not answer within 3 seconds or fails.
3. THE Data screen SHALL show "Ready to work offline" only after the Service_Worker has confirmed its saved copy, and otherwise SHALL show "Not ready for offline use yet. Open the app once while you have a signal."
4. WHERE the browser does not support service workers, THE Data screen SHALL show "Offline use is not supported in this browser."
5. THE Service_Worker SHALL ignore every cross-origin request and every request that is not a GET, and SHALL NOT keep or change the WhatsApp link, shares or downloads.
