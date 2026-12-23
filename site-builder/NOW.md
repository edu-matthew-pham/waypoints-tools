# Site Builder: what's changing now

**Updated 23 Dec 2026, 4:12 pm.** Several chats work on Site Builder at once. This page says what each is changing, so nobody plans around
something that's about to move. The code and `HANDOFF.md` say what's there today; this says what's coming.

**Read it** before you start a job, before you show Matthew a mock-up, and before you merge. If something here affects your work, say so to him.

**Keeping it true:** the orchestrator chat updates it. If your own row is wrong, or your work will affect another chat, fix your row and push only
this file to `main`. Pull first.

## Who's changing what
| Chat | Doing | Branch | What others need to know |
|---|---|---|---|
| **Lesson review** (Claude) | Merged (0.39.0), with all six lessons. Nothing in progress | | Checks, guide places and plans for lessons (`lesson-checks.js`, `lesson-guide.js`, `lesson-card.js`). After the last step the panel lists unfinished ones. **Home** and **End** use the whole line in the code. **Writing a lesson?** Check it with T28 in waypoints-tutorials' `roadmap/rules.md` |
| **AI and text** (Claude) | The site and app AI plan (`plans/site-and-app-ai-plan.md`): part 1 is merged (up to App Builder 2.9.4). The App Builder prompt isn't being improved any more: the target is an app that works after one **Copy errors for AI**, which hasn't been tested yet. Part 3 waits for Matthew. **In progress:** changing an app that's in a site (`plans/edit-an-app-plan.md`), step 2 (Replace), branch `site-builder-replace-app`. It moves the App part's settings from `props.js` to `src/ui/app-field.js` | | **Templates is in a Create menu** when Parts is at Everything, outside lessons. In a lesson it's a button. Browser tests reach the menus with `tests/browser/top-bar.mjs` |
| **HTML to parts** (Gemini, was levels) | **Turn into parts** merged (0.37.0). Nothing in progress | | Button in typed page settings (`props.js`), summary note (`convert-note.js`), one-step Undo, hidden in lessons unless `turnIntoParts: true` |
| **Tips** (Gemini, was Safari) | **Accessibility tips** merged (0.36.0). Nothing in progress | | Foldable strip under Outline (focuses matching Settings box on click/Enter) + inline line in Settings, hidden in lessons unless `tips: true`, toggle in Options |
| **Ticks for *What's inside a component?*** (paused) | Done, not merged | `site-builder-lessons-2-4-ticks` in waypoints-tutorials | Lessons are being redesigned. Read `roadmap/site-builder-lesson-review.md` there before writing or changing one |
| **Share by link** (Gemini, was lessons) | **Share by link** merged (0.38.0). Nothing in progress | | **Export website is in the Share menu** (`fromShare` in `top-bar.mjs`). `#view=` opens a sandboxed view-only page; `#open=` opens an editable copy (moving prior work to Recent) |
| **App Builder's top bar** (Gemini) | Merged (App Builder 2.9.2). Nothing in progress | `app-builder-top-bar-words` in waypoints-tutorials, not merged | New, Open and Recent are in **File**. **⋯ More** is gone. Lesson pages use an older copy of App Builder, so the lesson words change when that copy does |
| **Pictures from the web** (Gemini) | **Pictures from the web** merged (0.40.0). Nothing in progress | | **Find a picture online** (Pics4Learning & Openverse) + **Or paste a web address** in Choose image and Settings; `<figure class="picture-credit">` + `<figcaption>`; Outline `"from the web"` badge; `?web-pictures=off|approved|any`; `#view=` trust warning + opt-in. Saved format v11 |

## Merge order
1. ~~Lesson 1's tool changes (0.33.0), then its lessons.~~ Merged 23 Dec.
2. ~~The top bar (0.34.0), then the words "Press **New**" in the other three lessons.~~ Merged 23 Dec.
3. ~~Create with text / AI (0.35.0).~~ Merged 23 Dec.
4. ~~Lesson 1's fixes (0.36.2), then the lessons that go with them.~~ Merged 23 Dec. The tutorials were published and checked the same day.
5. ~~Tips (0.36.0).~~ Merged 23 Dec.
6. ~~Turn into parts (0.37.0). Share by link (0.38.0).~~ Merged 23 Dec.
7. *Suggested:* the later lessons' tool changes (`site-builder-lesson-3`), then pictures from the web. Whichever is ready first.
8. *Suggested:* the site and app AI plan. ~~Part 2 (0.36.1)~~ merged 23 Dec, and so is part 1. Part 3 waits for Matthew, and for a test of the new target. When it starts, only pictures is also changing Settings.

Whoever merges next takes the next version number.

**Agreed, not started:** bigger apps in a page (`plans/app-size-plan.md`), after pictures from the web.

**Later:** Report a problem, in both tools, before a trial with other teachers (`plans/report-a-problem-plan.md`).

## Files that more than one chat is changing
| File | Who |
|---|---|
| `src/app.js`, `src/style.css` | The Lesson 1 chat, and perhaps pictures from the web |
| `src/ui/write.js` | The Lesson 1 chat, and pictures from the web |
| `src/ui/props.js` | Pictures from the web, and the site and app AI plan (part 3) |

Whoever merges second brings in `main`, rebuilds `index.html`, and tests again.

## Merged lately
- **0.40.0:** Pictures from the web (`src/core/web-pictures.js`, `src/ui/web-picture-ui.js`): Pics4Learning & Openverse finder, web link pasting with required credit (`<figure class="picture-credit">`), Outline `"from the web"` badge, `?web-pictures=` teacher setting, `#view=` trust-warning opt-in. Saved format v11.
- **0.39.1:** app privacy fix (`withoutTyped` in `src/core/apps.js`).
- **0.39.0:** for the lessons: a plan to work from, example pictures, unfinished steps listed at the end, and saying whose site it is when a learner's own isn't there. **Home** and **End** go to the ends of the whole line in the code.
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
