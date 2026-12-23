# Site Builder: what's changing now

**Updated 23 Dec 2026, 11:57 am.** Several chats work on Site Builder at once. This page says what each is changing, so nobody plans around
something that's about to move. The code and `HANDOFF.md` say what's there today; this says what's coming.

**Read it** before you start a job, before you show Matthew a mock-up, and before you merge. If something here affects your work, say so to him.

**Keeping it true:** the orchestrator chat updates it. If your own row is wrong, or your work will affect another chat, fix your row and push only
this file to `main`. Pull first.

## Who's changing what
| Chat | Doing | Branch | What others need to know |
|---|---|---|---|
| **Lesson 1 review** (Claude) | New Lessons 1 and 2 are on the tutorials `main`, not published. Next: steps that work in any order, plus what Matthew found trying them (list in `roadmap/site-builder-lesson-review.md`, waypoints-tutorials) | `site-builder-any-order`, in both repos | "Done" will mean the code is right. New messages for HTML slips. It also changes "Press Open" to **File**, then **Open**, in the lesson panel and the *Your page* teacher notes |
| **AI and text** (Claude) | **Create with text / AI** is merged (0.35.0). Nothing in progress | | **Templates is in a Create menu** when Parts is at Everything, outside lessons. In a lesson it's a button. Browser tests reach the menus with `tests/browser/top-bar.mjs` |
| **HTML to parts** (Gemini, was levels) | Built and wired up on branch (button in typed page settings, summary note, one-step Undo, hidden in lessons unless `turnIntoParts: true`); ready for Matthew to try before merging | `site-builder-html-to-parts` | Small changes in `src/lesson-steps.js`, `src/state.js`, `src/app.js`, `src/ui/props.js`, `src/style.css` (and rebuilt `index.html`). Waiting for Matthew's go-ahead to merge |
| **Tips** (Gemini, was Safari) | **Accessibility tips** merged (0.36.0). Nothing in progress | | Foldable strip under Outline (focuses matching Settings box on click/Enter) + inline line in Settings, hidden in lessons unless `tips: true`, toggle in Options |
| **Lessons** (Gemini) | Paused. Automatic ticks for *What's inside a component?* are done, not merged | `site-builder-lessons-2-4-ticks` in waypoints-tutorials | Lessons are being redesigned. Read `roadmap/site-builder-lesson-review.md` there before writing or changing one |
| **Share by link** (Gemini) | Plan pushed. Building new files only (`src/core/share-link.js`, `src/view-page.js` and tests); not touching `app.js`, `state.js`, `style.css` or top bar yet | `site-builder-share-link` | When wired up later, **Export website will move into a Share menu** (matching App Builder) |

## Merge order
1. ~~Lesson 1's tool changes (0.33.0), then its lessons.~~ Merged 23 Dec.
2. ~~The top bar (0.34.0), then the words "Press **New**" in the other three lessons.~~ Merged 23 Dec.
3. ~~Create with text / AI (0.35.0).~~ Merged 23 Dec.
4. **Lesson 1's fixes,** then the lessons that go with them. Then one publish of the tutorials, when Matthew says so.
5. *Suggested, whichever is ready first:* tips, sharing by link, HTML to parts. Each needs his yes.

Whoever merges next takes the next version number.

**Later:** Report a problem, in both tools, before a trial with other teachers (`plans/report-a-problem-plan.md`).

## Files that more than one chat is changing
| File | Who |
|---|---|
| `src/app.js` | Tips now, sharing by link later |
| `src/ui/preview.js`, `src/ui/write.js`, `src/ui/props.js` | Check Lesson 1's branch before changing these |

Whoever merges second brings in `main`, rebuilds `index.html`, and tests again.

## Merged lately
- **0.36.0:** Accessibility tips under Outline and in Settings, hidden in lessons unless `tips: true`, with a toggle in **Options**.
- **0.35.0:** Create with text / AI.
- **0.34.0:** the top bar. New, Open and Recent are in **File**, easier reading is in **Options**, and Parts is in the bar.
- **0.33.0:** the lesson panel beside the code, steps that tick part by part, one thing pointed at a time, and new messages for HTML mistakes.
- **0.32.0:** levels (Basics, Components, Layout, Everything).
- **0.31.0 and after:** guiding for Lesson 1's *Build your page*, and fixes for Safari and touch screens.
