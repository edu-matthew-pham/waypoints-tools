# Report a problem

## Where it's up to
- Done: shared reporter, both Options menus and fresh builds. 199 site and 449 app unit tests passed. Seven new browser checks passed at 1366 × 650 using an intercepted form.
- Verified: both GitHub test suites passed on `507da84`, and both pushed `index.html` files matched the local builds byte for byte.
- 23 Dec: Matthew supplied the pre-filled link. Configured the trusted shared destination, rebuilt both tools and verified that all 11 fields map and round-trip. The real form opened signed out with all 11 sample answers in the right fields; Submit was available without required sign-in. No response was submitted.
- Both builds, all 199 site and 449 app unit tests, and all seven reporting browser checks passed again using Chromium 158. The browser checks intercept opening the form.
- Now: configured on this branch, not merged. Bring in the latest main, set release versions and rebuild/test before merging.
- Still to check: a real test submission reaches the private responses sheet, and the form opens on the school network. Await Matthew's approval to merge.

## Decisions and evidence
Use Options → Report a problem in both builders. A shared review window allows every detail to be removed. Open the pre-filled form in another tab for explicit submission. Opening already sends details to Google. Keep the window open for Copy report if blocked. Avoid direct submission because we cannot confirm delivery. In class, ask the teacher to send it.

Signed-out GETs with synthetic text on a public test form returned complete prefill data at 8,192 URL characters and HTTP 400 at 8,500. The rendered field stayed disabled in the isolated replay. No submission tested. Cap the final encoded URL at 7,000 for margin. Never truncate. Keep copying available. On 248f23d, all six site starters and 30 shareable app templates fitted with sample reports and decoded locally. Eleven app templates could not be shared by link.

Work is off by default. Warn about names and photos before including an editable copy link or a pasted Drive or OneDrive link. File upload would require Google sign-in. No raw error messages, keystrokes, project labels or arbitrary URLs in diagnostics. Use fixed commands only, last six in memory. Share code so both tools enforce the same rules.

## Google Form
All optional. No email collection, sign-in, file uploads or public results. Keep the linked sheet private.
- Short answer: Tool, Version, Browser, Window size, Lesson, Step, Error code.
- Paragraph: What were you trying to do?, What happened instead?, Last few things pressed, Link to your work.

Use these exact answers in the pre-filled link, in question order as grouped above:
- Short answers: `tool`, `version`, `browser`, `size`, `lesson`, `step`, `error`.
- Paragraphs: `goal`, `result`, `recent`, `work`.

The pre-filled link is now configured in `shared/report/model.js`. Rebuild both tools after any change to it. Signed-out access is verified; school network and delivery remain untested. In a locked App Builder step, Options offers just the report so keyboard users can reach it without changing other settings. The report is discarded when closed. A blocked tab leaves it open. If clipboard access fails the report is selected for manual copying.
