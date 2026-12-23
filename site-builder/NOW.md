# Site Builder: what's changing now

**Updated 23 Dec 2026, 12:32 pm.** Several chats work on Site Builder at once. This page says what each is changing, so nobody plans around
something that's about to move. The code and `HANDOFF.md` say what's there today; this says what's coming.

**Read it** before you start a job, before you show Matthew a mock-up, and before you merge. If something here affects your work, say so to him.

**Keeping it true:** the orchestrator chat updates it. If your own row is wrong, or your work will affect another chat, fix your row and push only
this file to `main`. Pull first.

## Who's changing what
| Chat | Doing | Branch | What others need to know |
|---|---|---|---|
| **Lesson 1 review** (Claude) | Lessons 1 and 2 are live (published and checked 23 Dec). *What's inside a component?* and *Improve a page* (was *Your page*) are rebuilt, with tool changes as 0.39.0 (example pictures, a plan to work from, unfinished steps listed at the end). Matthew tries them before they’re merged | `site-builder-lesson-3`, in both repos | Changes `lesson-checks.js`, `lesson-guide.js`, `guide.js`, `write.js` and `lesson-card.js`. The paused ticks for this lesson aren't needed any more |
| **AI and text** (Claude) | The site and app AI plan (`plans/site-and-app-ai-plan.md`): part 1 is merged (App Builder 2.8.9 to 2.9.1, and 2.9.3). Nothing in progress. Next: try the 2.9.3 prompt in ChatGPT, then part 3 | | **Templates is in a Create menu** when Parts is at Everything, outside lessons. In a lesson it's a button. Browser tests reach the menus with `tests/browser/top-bar.mjs` |
| **HTML to parts** (Gemini, was levels) | **Turn into parts** merged (0.37.0). Nothing in progress | | Button in typed page settings (`props.js`), summary note (`convert-note.js`), one-step Undo, hidden in lessons unless `turnIntoParts: true` |
| **Tips** (Gemini, was Safari) | **Accessibility tips** merged (0.36.0). Nothing in progress | | Foldable strip under Outline (focuses matching Settings box on click/Enter) + inline line in Settings, hidden in lessons unless `tips: true`, toggle in Options |
| **Ticks for *What's inside a component?*** (paused) | Done, not merged | `site-builder-lessons-2-4-ticks` in waypoints-tutorials | Lessons are being redesigned. Read `roadmap/site-builder-lesson-review.md` there before writing or changing one |
| **Share by link** (Gemini, was lessons) | **Share by link** merged (0.38.0). Nothing in progress | | **Export website is in the Share menu** (`fromShare` in `top-bar.mjs`). `#view=` opens a sandboxed view-only page; `#open=` opens an editable copy (moving prior work to Recent) |
| **App Builder's top bar** (Gemini, new) | Matching Site Builder's bar | Its own | Changes `app-builder/` only: the bar, its styles, tests and guide. **⋯ More** goes; New, Open and Recent move into **File** |

## Merge order
1. ~~Lesson 1's tool changes (0.33.0), then its lessons.~~ Merged 23 Dec.
2. ~~The top bar (0.34.0), then the words "Press **New**" in the other three lessons.~~ Merged 23 Dec.
3. ~~Create with text / AI (0.35.0).~~ Merged 23 Dec.
4. ~~Lesson 1's fixes (0.36.2), then the lessons that go with them.~~ Merged 23 Dec. The tutorials were published and checked the same day.
5. ~~Tips (0.36.0).~~ Merged 23 Dec.
6. *Suggested, whichever is ready first:* sharing by link, HTML to parts. Each needs his yes.
7. *Suggested:* the site and app AI plan. ~~Part 2 (0.36.1)~~ merged 23 Dec. Part 1 any time; Part 3 after HTML to parts, as both change Settings.

Whoever merges next takes the next version number.

**Later:** Report a problem, in both tools, before a trial with other teachers (`plans/report-a-problem-plan.md`).

## Files that more than one chat is changing
| File | Who |
|---|---|
| `src/app.js` | Lesson 1, sharing by link |
| `src/style.css`, `src/lesson-steps.js` | Lesson 1, HTML to parts. Sharing by link changes `style.css` too |
| `src/ui/props.js` | HTML to parts now, the site and app AI plan (part 3) later |
| `app-builder/index.html` (built) | App Builder's top bar, and the AI plan's part 1 |

Whoever merges second brings in `main`, rebuilds `index.html`, and tests again.

## Merged lately
- **0.38.0:** Share by link (`#view=` sandboxed viewer, `#open=` copy/classroom starter links, **Export website** moved into the **Share** menu).
- **0.37.0:** Turn into parts (`src/core/html-to-parts.js`, `src/ui/convert-note.js`) on typed pages, with one-step Undo, menu exclusion, and `<meta content>` fix in `structure.js`.
- **0.36.2:** lesson steps in any order, Done only when the code is right, end tags added as they type, and clearer messages for HTML slips.
- **0.36.1:** AI text reader and prompt improvements (part 2 of `plans/site-and-app-ai-plan.md`): `Image: hills: words`, Navbar error message, duplicate-footer note, and prompt rules.
- **0.36.0:** Accessibility tips under Outline and in Settings, hidden in lessons unless `tips: true`, with a toggle in **Options**.
- **0.35.0:** Create with text / AI.
- **0.34.0:** the top bar. New, Open and Recent are in **File**, easier reading is in **Options**, and Parts is in the bar.
- **0.33.0:** the lesson panel beside the code, steps that tick part by part, one thing pointed at a time, and new messages for HTML mistakes.
- **0.32.0:** levels (Basics, Components, Layout, Everything).
- **0.31.0 and after:** guiding for Lesson 1's *Build your page*, and fixes for Safari and touch screens.
