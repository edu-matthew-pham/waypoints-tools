# Site Builder: what's changing now

**Updated 23 Dec 2026, 11:05 am.** Several chats work on Site Builder at once. This page says what each is changing, so nobody plans around
something that's about to move. The code and `HANDOFF.md` say what's there today; this says what's coming.

**Read it** before you start a job, before you show Matthew a mock-up, and before you merge. If something here affects your work, say so to him.

**Keeping it true:** the orchestrator chat updates it. If your own row is wrong, or your work will affect another chat, fix your row and push only
this file to `main`. Pull first.

## Who's changing what
| Chat | Doing | Branch | What others need to know |
|---|---|---|---|
| **Lesson 1 review** (Claude) | 0.33.0 and new Lessons 1 and 2 are **merged, not published**. Small fixes next, as Matthew finds them | New branch for each fix | The **lesson panel is on the left**, beside the code, with a button to swap sides. Steps tick themselves part by part. Guiding rings one thing at a time. New messages for HTML mistakes. Still to change with the File menu: "Press Open" in `src/ui/lesson-card.js` |
| **AI button** (Claude, was top bar) | 0.34.0, the top bar, is merged. Next: **Create with text / AI** as 0.35.0. Built; Matthew sees it before it's merged | `site-builder-ai` | **Templates moves into a Create menu** when Parts is at Everything, outside lessons. In a lesson it stays a button. Browser tests reach the menus with `tests/browser/top-bar.mjs` |
| **HTML to parts** (Gemini, was levels) | Plan only: a button that turns a typed page into parts | None yet | It will add a button to a typed page's settings, and a note after it's used. Not being built until the two above are merged |
| **Tips** (Gemini, was Safari) | Accessibility tips. The core is done, and a mock-up is next | `site-builder-tips` | Bring in `main` before changing the screen. Don't put anything in the top bar |
| **Lessons** (Gemini) | Paused. Automatic ticks for *What's inside a component?* are done, not merged | `site-builder-lessons-2-4-ticks` in waypoints-tutorials | Lessons are being redesigned. Read `roadmap/site-builder-lesson-review.md` there before writing or changing one |
| **Share by link** (Gemini) | Plan pushed. Building new files only (`src/core/share-link.js`, `src/view-page.js` and tests); not touching `app.js`, `state.js`, `style.css` or top bar yet | `site-builder-share-link` | When wired up later, **Export website will move into a Share menu** (matching App Builder) |

## Merge order
1. ~~Lesson 1's tool changes (0.33.0), then its lessons.~~ Merged 23 Dec.
2. ~~The top bar (0.34.0), then the words "Press **New**" in the other three lessons.~~ Merged 23 Dec.
3. **Tips**, once Matthew has agreed to the mock-up.

Then one publish of the tutorials, when Matthew says so.

## Files that more than one chat is changing
| File | Who |
|---|---|
| `src/app.js`, `src/state.js`, `src/style.css`, `src/ui/templates.js` | AI button |
| `src/ui/preview.js`, `src/ui/write.js` | Lesson 1. HTML to parts and tips may want them later |
| `tests/browser/builder.test.mjs`, `report-3.test.mjs` | AI button |

Whoever merges second brings in `main`, rebuilds `index.html`, and tests again.

## Merged lately
- **0.34.0:** the top bar. New, Open and Recent are in **File**, easier reading is in **Options**, and Parts is in the bar.
- **0.33.0:** the lesson panel beside the code, steps that tick part by part, one thing pointed at a time, and new messages for HTML mistakes.
- **0.32.0:** levels (Basics, Components, Layout, Everything).
- **0.31.0 and after:** guiding for Lesson 1's *Build your page*, and fixes for Safari and touch screens.
