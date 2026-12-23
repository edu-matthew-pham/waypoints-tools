# Report a problem

## Where it's up to
- Done: both Options menus and the shared window, hidden behind the placeholder. Both builds, 199 site and 449 app unit tests passed. Opened the window and generated a link in each tool with a test form at 1366 × 650.
- Now: browser regression tests for privacy, lesson guidance, blocked forms and offline copying.
- Waiting for Matthew: a pre-filled Google Form link with a different sample in each box. This only blocks activation. School network check later.

## Decisions and evidence
Use Options → Report a problem in both builders. A shared review window allows every detail to be removed. Open the pre-filled form in another tab for explicit submission. Opening already sends details to Google. Keep the window open for Copy report if blocked. Avoid direct submission because we cannot confirm delivery. In class, ask the teacher to send it.

Signed-out GETs with synthetic text on a public test form returned complete prefill data at 8,192 URL characters and HTTP 400 at 8,500. The rendered field stayed disabled in the isolated replay. No submission tested. Cap the final encoded URL at 7,000 for margin. Never truncate. Keep copying available. On 248f23d, all six site starters and 30 shareable app templates fitted with sample reports and decoded locally. Eleven app templates could not be shared by link.

Work is off by default. Warn about names and photos before including an editable copy link or a pasted Drive or OneDrive link. File upload would require Google sign-in. No raw error messages, keystrokes, project labels or arbitrary URLs in diagnostics. Use fixed commands only, last six in memory. Share code so both tools enforce the same rules.

## Google Form
All optional. No email collection, sign-in, file uploads or public results. Keep the linked sheet private.
- Short answer: Tool, Version, Browser, Window size, Lesson, Step, Error code.
- Paragraph: What were you trying to do?, What happened instead?, Last few things pressed, Link to your work.
