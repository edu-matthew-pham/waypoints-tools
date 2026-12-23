# Site Builder: what's changing now

**Updated 24 Dec 2026, 3:45 am.** Several chats work on Site Builder at once. This page says what each is changing, so nobody plans around
something that's about to move. The code and `HANDOFF.md` say what's there today; this says what's coming.

**Read it** before you start a job, before you show Matthew a mock-up, and before you merge. If something here affects your work, say so to him.

**Keeping it true:** the orchestrator chat updates it. If your own row is wrong, or your work will affect another chat, fix your row and push only
this file to `main`. Pull first.

## Who's changing what
On `main`: Site Builder 0.42.0, App Builder 2.9.6.


| Chat | Doing | Branch | What others need to know |
|---|---|---|---|
| **Replace an app** (Gemini, from Claude's AI and text chat) | **Replace** merged (0.42.0). Nothing in progress; Step 3 (**Edit in App Builder**) not started | | The App part's settings are in `src/ui/app-field.js`, not `props.js`. **Replace…** updates the app everywhere while keeping `apps/<slug>/index.html`, with one-step Undo |
| **Lesson audit** (ChatGPT) | Finished: 0.40.3 live, full branch and main CI passed (200 unit and 192 browser tests each). Tutorial corrections published and live lessons 2, 3 and 6 checked (16/16 ticks). | | Run 51327124532 on main; tutorials from c63103e via run 51329150094. Report a problem can proceed. |
| **Using it as a person would** (ChatGPT) | Merged (0.40.1), with its report. Nothing in progress. Fault 1 (the exported form) has a suggestion for Matthew, and 5 to 8 are for later | | |
| **Report a problem** (ChatGPT) | Built for both tools, and a test report reached Matthew's Google Form. Not merged. **Next, once Replace is on `main`:** bring in `main`, take the next Site Builder number (0.43.0) and keep App Builder 2.10.0, then the full test runs | `report-a-problem` | Adds a line to **Options** in both tools, and small changes to both `app.js` files and `lesson-card.js`. Access on a school network is still to be checked |
| **Pages for teachers and testers** (ChatGPT) | Both pages are drafted, for a trial. **Waiting for Matthew:** a look, and where feedback should go (`plans/teachers-page-plan.md` on its branch) | `site-builder-teachers-page` | New pages only. Nothing in Site Builder links to them yet |

**Finished, nothing in progress:** the lesson review (Claude), and tips, sharing by link, pictures from the web, Turn into parts and App Builder's top bar (Gemini). How each works is in `HANDOFF.md`.

**Writing a lesson?** Start with *Guide for lessons* and *Before Matthew sees a lesson* in waypoints-tutorials' `roadmap/site-builder-lesson-review.md`, and T28 in `roadmap/rules.md`.

## What's next
Suggested by the orchestrator unless it says agreed. Whoever merges next takes the next version number.

**Merge order, 24 Dec, 3:45 am:** Replace (0.42.0), then Report a problem (0.43.0). Replace goes first now, as it already has 0.40.3 and has passed, and Report a problem has to bring in `main` anyway. Each waits for GitHub's full test run.

1. ~~App Builder 2.9.5, then 2.9.6.~~ Merged 23 Dec.
2. ~~Pictures from the web~~ (merged, 0.40.0), then **Replace** and **Edit** for an app in a site, as they change the same settings.
3. **Fix what the testing finds,** before any big new feature.
4. **Bigger apps in a page** (agreed, `plans/app-size-plan.md`), after Replace.
5. **Before a trial:** Report a problem, a one-page guide for testers, a page for teachers, and a try on a real iPad and in Safari. Matthew wants adults to try the AI workflow as well as learners trying the lessons.
6. **Waiting for the trial to show it's needed:** one prompt for a site and app (part 3 of the AI plan), the Behaviour tab, folders, Google Drive.

**Later:** ChatGPT takes over lesson building from Claude. Its notes are up to date.

## Loose ends
- A status message can cover the guide label on a typed page. Not fixing it in the width release.
- **App Builder 2.9.6's AI window:** merged on its tests. Matthew hasn't tried it himself yet, and will another time. Not urgent.
- **App Builder lessons:** the words for its new top bar are on `app-builder-top-bar-words` in waypoints-tutorials. They go in with a newer copy of App Builder, which means recording its clips again.
- **Old branches that can go,** once Matthew agrees: `chatgpt-check`, `site-builder-guide`, and `site-builder-lessons-2-4-ticks` in waypoints-tutorials (replaced by the rebuilt lessons).
- **A setting for Matthew:** in this repo's Settings › Pages, set Source to **GitHub Actions**, then check the custom domain is still there.

## Files that more than one chat is changing
| File | Who |
|---|---|
| `src/ui/props.js` | Replace |
| `src/ui/lesson-card.js` | Report a problem |
| `src/app.js` in both tools | Report a problem |
| `app-builder/index.html` (built) | Report a problem |

Whoever merges second brings in `main`, rebuilds `index.html`, and tests again. Check for leftover conflict markers before pushing: one got onto `main` on 23 December.

## Merged lately
<<<<<<< HEAD
- **0.42.0:** Replace an embedded app in place (`src/ui/app-field.js`, `replaceApp` in `src/core/apps.js`): **Replace…** under the chosen app updates every page and My components while keeping `apps/<slug>/index.html`, refreshes Preview straight away, and supports one-step Undo. Full branch CI passed (run 51327539202).
- **0.40.3:** Responsive lesson panel, 301 px at 1366 × 650; original workspace minimums retained. Full branch CI passed (run 51325019766).
=======
- **0.40.3:** Responsive lesson panel, 301 px at 1366 × 650; original workspace minimums retained. Full branch and main CI passed (runs 51325019766 and 51327124532).
>>>>>>> f2c1de59b95225437dcbcdd45f5eb1bbf54b3e96
- **0.40.2:** Lesson audit checks, feedback and lesson panel/guide fixes. See `plans/lesson-audit-report.md`.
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
