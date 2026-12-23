# Site Builder: what's changing now

**Updated 23 Dec 2026, 5:30 pm.** Several chats work on Site Builder at once. This page says what each is changing, so nobody plans around
something that's about to move. The code and `HANDOFF.md` say what's there today; this says what's coming.

**Read it** before you start a job, before you show Matthew a mock-up, and before you merge. If something here affects your work, say so to him.

**Keeping it true:** the orchestrator chat updates it. If your own row is wrong, or your work will affect another chat, fix your row and push only
this file to `main`. Pull first.

## Who's changing what
On `main`: Site Builder 0.40.0, App Builder 2.9.6.

**Paused, 23 Dec, 5:25 pm:** the three ChatGPT chats have reached their 5-hour limit. They carry on in the same chats when it resets, so leave their branches alone.

| Chat | Doing | Branch | What others need to know |
|---|---|---|---|
| **AI and text** (Claude, finished; Gemini takes over Replace) | App Builder 2.9.6 merged (it includes 2.9.5). **Next:** Replace, step 2 of `plans/edit-an-app-plan.md`, now that Pictures from the web is merged. Goes to the Gemini chat that built pictures, on `site-builder-replace-app` | | Replace will move the App part's settings from `props.js` to `src/ui/app-field.js`. The App Builder prompt isn't being tuned any more (`plans/site-and-app-ai-plan.md`) |
| **Pictures from the web** (Gemini) | **Pictures from the web** merged (0.40.0). Nothing in progress | | **Find a picture online** (Pics4Learning & Openverse) + **Or paste a web address** in Choose image and Settings; `<figure class="picture-credit">` + `<figcaption>`; Outline `"from the web"` badge; `?web-pictures=` (off, approved or any); `#view=` trust warning + opt-in. Saved format v11 |
| **Lesson audit** (ChatGPT) | Under way (Matthew, 23 Dec, 5:10 pm). The plan is `plans/lesson-audit.md` on its branch: a script that checks every lesson can be done. Clips later, after Matthew sees a sample | `site-builder-lesson-audit` | New files only. It doesn't edit lessons. Its branch also adds a row to this page, which clashes: keep this row |
| **Using it as a person would** (ChatGPT) | Testing the features together. Report only, no fixes: `plans/site-builder-test-report-4.md`. The report is finished: four faults, nothing lost, and four confusing things. Fixing faults 2, 3 and 4 has only just started. Fault 1 (the exported form) is Matthew's choice, so nothing is built for it | `site-builder-test-report-4`, `site-builder-report-4-fixes` | The fixes would touch `check.js`, `preview.js` and maybe `generate.js`, which Pictures from the web (0.40.0) also changed, so bring in `main` first |
| **Report a problem** (ChatGPT) | Both tools, sent to a Google Form. Built, and being tested on GitHub (`plans/report-a-problem-plan.md` on its branch). Turning it on waits for Matthew's Google Form link | `report-a-problem` | Adds a line to **Options** in both tools, and small changes to both `app.js` files |

**Finished, nothing in progress:** the lesson review (Claude), and tips, sharing by link, Turn into parts and App Builder's top bar (Gemini). How each works is in `HANDOFF.md`.

**Writing a lesson?** Start with *Guide for lessons* and *Before Matthew sees a lesson* in waypoints-tutorials' `roadmap/site-builder-lesson-review.md`, and T28 in `roadmap/rules.md`.

## What's next
Suggested by the orchestrator unless it says agreed. Whoever merges next takes the next version number.
1. ~~App Builder 2.9.5, then 2.9.6.~~ Merged 23 Dec.
2. ~~Pictures from the web~~ (merged, 0.40.0), then **Replace** and **Edit** for an app in a site, as they change the same settings.
3. **Fix what the testing finds,** before any big new feature.
4. **Bigger apps in a page** (agreed, `plans/app-size-plan.md`), after Replace.
5. **Before a trial:** Report a problem, a one-page guide for testers, a page for teachers, and a try on a real iPad and in Safari. Matthew wants adults to try the AI workflow as well as learners trying the lessons.
6. **Waiting for the trial to show it's needed:** one prompt for a site and app (part 3 of the AI plan), the Behaviour tab, folders, Google Drive.

**Later:** ChatGPT takes over lesson building from Claude. Its notes are up to date.

## Loose ends
- **App Builder 2.9.6's AI window:** merged on its tests. Matthew hasn't tried it himself yet, and will another time. Not urgent.
- **Next publish of the tutorials:** one clearer line in *Improve a page*. Not urgent.
- **App Builder lessons:** the words for its new top bar are on `app-builder-top-bar-words` in waypoints-tutorials. They go in with a newer copy of App Builder, which means recording its clips again.
- **Old branches that can go,** once Matthew agrees: `chatgpt-check`, `site-builder-guide`, and `site-builder-lessons-2-4-ticks` in waypoints-tutorials (replaced by the rebuilt lessons).
- **A setting for Matthew:** in this repo's Settings › Pages, set Source to **GitHub Actions**, then check the custom domain is still there.

## Files that more than one chat is changing
| File | Who |
|---|---|
| `src/ui/props.js` | Replace |
| `src/app.js` in both tools | Report a problem |
| `app-builder/index.html` (built) | Report a problem |

Whoever merges second brings in `main`, rebuilds `index.html`, and tests again. Check for leftover conflict markers before pushing: one got onto `main` on 23 December.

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
