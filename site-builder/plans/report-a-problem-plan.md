# Report a problem

## Where it's up to
- Done: shared reporter, both Options menus and fresh builds. 199 site and 449 app unit tests passed. Seven new browser checks passed at 1366 × 650 using an intercepted form.
- Verified: both GitHub test suites passed on `507da84`, and both pushed `index.html` files matched the local builds byte for byte.
- Now: the branch is ready for form setup and remains unmerged.
- Waiting for Matthew: a pre-filled Google Form link with the sample words below. Then verify sign-out and make a test submission. Check access on the school network.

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

Replace only the placeholder in `shared/report/model.js`, rebuild both tools and repeat the tests. Check the real form signed out and on a school network. In a locked App Builder step, Options offers just the report so keyboard users can reach it without changing other settings. The report is discarded when closed. A blocked tab leaves it open. If clipboard access fails the report is selected for manual copying.
