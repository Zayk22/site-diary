# Site Diary rules

- Stack: Next.js, TypeScript (strict), Tailwind, Vitest, fast-check. Add no new dependency without asking me.
- Everything runs in the browser. No accounts, no server, no analytics. The app makes no network calls of its own except loading its own files; user data is never uploaded. Text data lives in localStorage; photos live in IndexedDB.
- Dates are the user's local calendar date, stored as YYYY-MM-DD text. Never use UTC conversion for a log date.
- All sample data is made up: a made-up site called "Demo Estate, Block C", with made-up people and no real names.
- Report text is produced by pure functions with tests.
- Phone first. Design for 360px wide, high contrast so it stays readable outdoors in sunlight. Touch targets at least 56px (people wear gloves and have dusty hands). Visible focus. Respect reduced motion.
- Photos are resized to at most 1280px wide and compressed before saving.
- Plain, short wording. No jargon. Say what happens.
- If a feature cannot work on a device (for example photo sharing), show a clear message and a fallback. Never fail silently.
- Use your file-editing tools, not shell commands, to change files. Ask before running any command.
- After each task: run the tests, report the results, and stop. Do not start the next task.