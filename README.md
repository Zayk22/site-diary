# Site Diary

A daily log for construction sites. A site supervisor records the day on a phone: date, weather, workers on site, work done, problems, up to 10 photos and the materials the site needs. The app turns that into a plain-text report and sends it over WhatsApp.

It runs entirely in the browser. There is no account, no server and no analytics.

Live app: [https://site-diary-beta.vercel.app/](https://site-diary-beta.vercel.app/)

Built for the Silicon Valley Buildathon (build period 8 November to 15 December 2026).

## What it does

- **Daily log.** One log per site per day: weather, number of workers, work done, problems or delays, and up to 10 photos from the camera or gallery.
- **Live report preview.** On a wide screen the report builds beside the form as you type.
- **Report.** The exact text that will be sent, with Copy, Send on WhatsApp, and Share with photos (where the browser can share files).
- **Materials.** Requests for what the site needs, each moving through Requested, Ordered and Delivered. Open requests appear in the report.
- **History.** All saved logs for a site, newest first. Search by month, weekday or part of a date, such as `December`, `sat` or `2026-12`.
- **Several sites.** Switch between sites, or load made-up sample data to look around.
- **Backup and restore.** Download all sites, logs and requests as a text file and restore it later.
- **Works offline.** After one visit with a signal, the app opens and works with no signal.

## Honest limits

- Data lives in your browser on one device. Clearing the browser's site data deletes it. Use `Data > Download backup` regularly.
- The backup file holds sites, logs and material requests. Photos are not included.
- Do not use private or incognito windows. They give a site very little storage and delete everything when closed.
- There is no sync between devices and no shared access between people. Sharing is by WhatsApp.
- "Send on WhatsApp" sends the report text only. "Share with photos" attaches the photos on browsers that allow file sharing.
- Offline use starts from the second visit.
- Unsaved typing in the Log screen is kept while you move between tabs but is lost if the page reloads.

## Privacy

No accounts, no server, no analytics. The app makes no network calls of its own except loading its own files. Your data is never uploaded. It leaves your device only when you choose to send or share a report. All sample data is made up.

## Built with

- Next.js (static export) and React, TypeScript in strict mode
- Hand-written CSS following a written design system (`.kiro/steering/design-system.md`)
- IndexedDB for photos and localStorage for text, behind small storage modules
- A small hand-written service worker for offline use (`public/sw.js`)
- Vitest and fast-check for tests: example tests plus property-based tests for dates, validation, sorting, search, reports, import and export, and photo limits

## How it was made

The app was built spec-first. The requirements, design and task list are in `.kiro/specs/site-diary-core/`. Code was generated task by task in Kiro against those specs and the steering rules in `.kiro/steering/`, with Claude used for planning, review and writing prompts. The logic lives in plain TypeScript modules in `lib/` that have no browser dependencies, and the interface in `components/` is built on top of them.

## Run it

```bash
npm install
npm run dev        # development server at http://localhost:3000
npm test           # run all tests
npx tsc --noEmit   # type check
npm run build      # static export
```

The production build is a static site, so it can be hosted anywhere that serves files.

## Project layout

```
app/          page, layout, icon, global styles
components/   screens and interface pieces
lib/          pure logic: dates, validation, sorting, reports, import/export, storage adapters
tests/        example tests and property tests
public/       logo files and the offline service worker
.kiro/        specs (requirements, design, tasks) and steering rules
```

## Testing with people

See [TESTING-LOG.md](TESTING-LOG.md) for what was tried, who tried it, what went wrong and what changed.

## Licence

MIT
