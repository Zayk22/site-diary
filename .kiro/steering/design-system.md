# Design system

Look: a site notebook. Concrete-grey page, black ink, paper-white cards, tape-measure yellow. Thick black borders, flat, no shadows, no gradients, no rounded corners beyond 2px.

Colours (use these exact values as CSS variables):
- ink #141414, ground #E4E3DE, paper #FBFAF6, tape #FFC72C, muted #3A3A36.
- Yellow is only ever a fill behind ink text. Never yellow text on a light background.
- Never use colour alone to carry meaning. Weather, urgency and status always show words (and a shape or icon).

Type: system fonts only (no remote fonts). Page title 28 to 30px, weight 800, letter-spacing -0.025em. Section titles 20px, 800. Body 17 to 18px. Buttons 19px, 800. Small labels never below 14px. Numbers use tabular figures. The report slip uses the system monospace font because it is plain text.

Structure of every screen:
- Black header: "Site Diary" in tape yellow (15px bold), a "Change site" button on the right (white border, min 44px high), then the site name in white (22px bold) and the location below it (15px).
- Directly under the header, a 20px tape-measure strip: tape yellow with black tick marks (short ticks every 10px, long ticks every 50px) and a 3px black bottom border. This is the only decoration in the app.
- Page content in a column, centred, max 640px, 16px side padding.
- A pinned action bar above the tabs when a screen has one main action (3px black top border, ground background).
- Bottom tabs: exactly one row of five equal tabs (Log, History, Materials, Report, Data), 68px high, black bar, inline SVG icon above a 14px bold label. Active tab: yellow fill with ink text. Never wraps at 360px. Page content gets enough bottom padding to clear the action bar and tabs.

Components:
- Primary button: yellow fill, ink text, 3px ink border, min 56px high. Secondary: white fill. Dark: ink fill, white text. Disabled: dashed border plus the word on the button.
- Inputs: white, 3px ink border, min 56px high, 18px text, visible label above (800 weight).
- Segmented choice (weather): three equal cells in one bordered box; the chosen one is ink fill with white text and an icon; each has a text label.
- Stepper (workers on site): [ − ] 40px number [ + ], the two buttons are yellow, 72px wide.
- Text area for work done: white with faint ruled lines every 30px.
- Progress strip on the log screen: four small bars labelled Weather, Workers, Work done, Photos. A bar is filled ink when that part has a value, outlined when it is empty. Derived from the log, nothing stored.
- Date block on the log screen: the day number at 76px, weight 800, with the weekday and "Month Year" beside it, and a "Change date" underlined link.
- Photo grid: three columns, 3px ink borders, a dashed "Add photo" tile with a camera icon, and a "2 of 6" counter in the label.
- Material ticket: paper card with a 3px border. Item name (20px, 800) and an urgency tag on the left; the quantity (30px, 800) with its unit below on the right. A three-step status track (Requested, Ordered, Delivered) with the current step in ink fill and white text. A full-width yellow button below moves it to the next step ("Mark as ordered", "Mark as delivered"). A delivered ticket has a dashed border, a struck-through name and no button.
- Report slip: a paper-white block with a 3px ink outline holding the exact report text, monospace 14.5px, and a small yellow "Not sent yet" stamp at the top right (it is only a label). The slip scrolls with the page. Under it: "Open in WhatsApp" (yellow), then "Copy text" and "Share with photos" side by side.
- Notices: a black box, white text, a 8px yellow bar on the left, starting with a word such as "Problem." or "Done." (role="status").
- Empty state: one heading "Start your site diary", one sentence, the add-site form, a rule with the word "or", then "Try it with made-up data" as a secondary button.

Rules: touch targets at least 56px high (tabs 68px). Body contrast at least 7:1, large text at least 4.5:1. Visible focus: 4px ink outline with a 2px tape-yellow ring. Reduced motion means no transitions at all. Inline SVG icons only, 24px, 2.2px stroke, square caps. Add no dependency and no remote asset.