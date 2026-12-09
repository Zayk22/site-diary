# Testing log

Real user testing: none yet. The link has been sent to a site worker and no reply has come back. This log will be updated if one does.

Entries marked **AI-simulated** are design ideas generated with an AI, not feedback from real people. They are kept because they led to real fixes, but they are not evidence that anyone used the app.

Template for every row: date, who, step, what went wrong or felt slow, what changed.

| Date | Who | Step | What went wrong or felt slow | What changed |
|---|---|---|---|---|
| 2026-12-07 | Developer, own phone, private (incognito) window | Add a log offline, then take a photo | Adding a log offline failed and the camera reported a problem. Private windows give a site almost no storage. | Offline support added for normal windows. README and Data screen now say not to use private windows. |
| 2026-12-07 | Developer, own phone, normal window | Offline use | Worked after a first visit with a signal. | Added the "Ready to work offline" status on the Data screen and listed the limits (starts from the second visit). |
| 2026-12-08 | Developer, reading sample reports | Report text | A material line read "1 pieces". | Units print in the singular when the quantity is exactly 1. Test added. |
| 2026-12-08 | AI-simulated site-worker personas (not real users) | Work done and Problems fields | A persona answered "Yes" or "No" instead of describing the day. | Help text added under both fields. |
| 2026-12-08 | AI-simulated personas (not real users) | Date, workers, photos, problems | Ideas only: a quick "Yesterday" date, tap-to-add problem chips, "No work today", a hint that the workers number can be typed, room for more photos. | Added: Today and Yesterday buttons, problem chips (tap again to remove), "No work today", workers hint, photo limit 6 to 10, photo progress text, a "Last backup" line. |
| 2026-12-09 | Developer, own phone, normal window | Full run: new log, photos, report, WhatsApp, offline | About 5 minutes from a new log to the report. This is an estimate, not a timed run, and it depends on how much text is typed. Nothing felt slow. | None needed. |
| 2026-12-09 | Developer, preparing screenshots | Materials | A material was marked Ordered by mistake and could not be undone. | Requests can now move back one step (Delivered to Ordered, Ordered to Requested). Test added. |
| 2026-12-08 | Site worker (link sent, no reply yet) | Whole app | No feedback received. | None. |

## Not tested

- No real site worker has used the app in a real working day.
- Only tested on the developer's own phone and desktop browser. Other phones and browsers are untested.
- No test with a large number of logs or long-term use.
