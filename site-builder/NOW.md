# Site Builder: what's changing now

**Updated 25 Dec 2026, 10:50 pm.** Several chats work on Site Builder at once. This page says what each is changing, so nobody plans around
something that's about to move. The code and `HANDOFF.md` say what's there today; this says what's coming.

**Read it** before you start a job, before you show Matthew a mock-up, and before you merge. If something here affects your work, say so to him.

**Keeping it true:** the orchestrator chat updates it. If your own row is wrong, or your work will affect another chat, fix your row and push only
this file to `main`. Pull first.

## Who's changing what
On `main`: Site Builder 0.56.0, App Builder 2.15.0.


| Chat | Doing | Branch | What others need to know |
|---|---|---|---|
| **Edit in App Builder** (Gemini, same chat as Replace) | **Edit in App Builder** merged (0.44.0). Nothing in progress; all 3 steps of `plans/edit-an-app-plan.md` are merged | | **Edit in App Builder** (`#open=` link, new tab) and **Download to edit** (`.app.json` for apps with media/embeds/too large) in `src/ui/app-field.js` and `src/core/apps.js`; also fixes `readAppZip` `mediaFiles` paths in `src/ui/app-upload.js`. Full branch CI passed (run 51396444599) |
| **WebKit check** (ChatGPT, finished) | Merged and live as 0.50.1 (`fb8289d`). Full release branch run 51580290581 passed (241 unit, 221 Chromium, 7 WebKit); publish 51581987138 passed. Main repeat run 51581987157 started | | Escape leaves Preview after using an embedded app, without changing sandbox permissions. Seven WebKit tests run alongside Chromium. Deployed files match the release, and live-file WebKit Escape/Replace and combined AI checks passed. See `WEBKIT-REPORT.md`. Real Safari and iPads still to try |
| **Your own CSS, release 3** (ChatGPT) | Merged and live as 0.50.0 (`a8f05da`). Full branch 51522805291 and main 51533296644 passed (241 unit, 221 browser tests each); publish 51533296620 passed. | | CSS in **Create with text / AI**; all three scopes, optional prompt and safe review; saved format v14. Three fresh AI replies read first time. See `plans/custom-css-plan.md`. |
| **Show more** (ChatGPT, finished) | Merged and live as 0.46.0 (`634f5f9`). Full branch and main CI passed (216 unit, 208 browser tests each). | | Native Show more in Basics; saved format v13, text reader and prompt changes. Live Add → Show more → Preview opened and closed without errors. Site Builder main run 51463253515, publish run 51463253674. |
| **Page events (Behaviour)** (ChatGPT, finished) | Merged and live as 0.51.0 (`5300ddc`). Full final branch run 51660753026 and main repeat 51661506799 passed (251 unit, 227 Chromium, 12 WebKit). Publish 51661506889 passed. | | Saved format v15; Options → Show Events (Show Behaviour before 0.64.0) in Layout or Everything. Class actions and accessible disclosure; shared engine unchanged. Live HTML matched the release, and the downloaded-live WebKit smoke test created and tried both actions. Actual Safari, iPad and screen reader still to try. See `plans/events-plan.md`. |
| **An app fills in a form** (Claude) | Built as 0.73.0, step 1 of the plan: **Filled in by**, **Number** and **Choices**. Step 2, bringing new answers into the owner's app, is only a test page so far | `claude/project-thread-fkqnyh` | `plans/website-to-app/`. Saved format v26. Pages where an app fills in a box have a script even with no events: ask `hasScript(page)`, not `page.events` |
| **Forms that send to a Google Form** (Claude) | Built as 0.72.0: the boxes matched by the pre-filled link, or a button. **Waiting for Matthew:** the real ready-made form to copy, which adds the easiest setup | `claude/site-form-google` | `plans/google-form-plan.md`. Saved format v25. It changed the Form part, `generate.js`, `html-to-parts.js`, the text format and the AI's instructions |
| **Learn a song** (Gemini on Helium suggested) | Made and pushed: the chord finder, the page and a list of findings. **Waiting for Matthew** to listen, check the chords and try the export, which nobody has opened in a browser yet | `learn-a-song` | Only adds `plans/learn-a-song/`. Its `README.md` has 8 findings about the tools and what the messages plan is missing |
| **Messages, app size and full screen** (Claude) | All five stages are merged: messages, class looks, fitting an app, its size on the page and **full screen** (Site Builder 0.56.0, App Builder 2.15.0). Nothing in progress. Still to try: real Safari, a real iPad and phone, a screen reader | | `plans/app-size-plan.md`. Saved format v20. It changed `generate.js`, `preview.js`, `types.js`, `tree.js` and App Builder's player, some of which the Google Form build also needs |
| **Visual controls for CSS** (Claude, finished) | Mock-up and plan merged. Nothing in the tool changed. **No build is approved.** **Next:** a build brief, after Behaviour merges and Matthew says yes | | `plans/visual-css-plan.md` and `plans/visual-css-mockup/`. A build would change `css-editor.js`, the settings panel, My components' buttons and the saved format, so it waits for Behaviour |
| **One prompt for a site with an app** (Gemini, finished) | Merged and live as 0.47.0 (`99f4aae`). Full branch (`51469154258`), main (`51471131381`) and publish (`51471131555`) passed; live `0.47.0` and `app-ai.js?v=0.47.0` verified. **Next:** Matthew tries it with a real AI chat | | `ai-window.js` loads `app-ai.js?v=0.47.0` only when it's needed |
| **Online data for App Builder** (Claude) | Merged and live as App Builder 2.11.0 (`1918e9b`). Site Builder is 0.48.0, only because its `app-ai.js` was rebuilt. Full branch runs passed on `512655a`, and publish run 51478996947 passed. A made-up sheet loaded through a play link on the live site. Main runs 51478996954 (Site Builder) and 51478996960 (App Builder) passed. | | An extension, off by default. Also adds a **Made-up rows** button on every table and `loadRows` in the shared `event-core/runtime.js`. Not tried yet: a school network, Safari and iPads |
| **Shared rows for a prototype** (Claude, finished) | **On hold** (Matthew, 28 Dec): the test worked and is merged, but Supabase may suit better and is being planned separately. Nothing gets built into App Builder | | The test page `app-builder/experiments/shared-rows/` and its plan, `app-builder/plans/shared-prototype-plan.md`, stay. Reading a Google Sheet (Online data) isn't affected |
| **Put your site online** (Claude, finished) | Merged and published: `site-builder/publish.html`, with links to it in 0.48.1. Nothing in progress | | **Share → Put your site online** (`src/app.js`, not in lessons) and a link on the teachers' page |
| **Lesson audit** (ChatGPT) | Finished: 0.40.3 live, full branch and main CI passed (200 unit and 192 browser tests each). Tutorial corrections published and live lessons 2, 3 and 6 checked (16/16 ticks). | | Run 51327124532 on main; tutorials from c63103e via run 51329150094. Report a problem can proceed. |
| **Using it as a person would** (ChatGPT) | Merged (0.40.1), with its report. Nothing in progress. Fault 1 (the exported form) has a suggestion for Matthew, and 5 to 8 are for later | | |
| **Report a problem** (ChatGPT) | Finished: Site Builder 0.43.0 and App Builder 2.10.0 live; full branch and main CI passed (52df9d4). | | Options → Report a problem opens the correctly prefilled Google Form in each tool; earlier test report received, no further report submitted. App Builder main run 51389145827, Site Builder main run 51389145813. School-network access still to be checked. |
| **Pages for teachers and testers** (ChatGPT) | Finished: both pages merged and live, every link checked. Full Site Builder and App Builder branch CI passed on ce3c103. | | [For teachers](https://tools.learningwaypoints.com/site-builder/teachers.html), [Tester guide](https://tools.learningwaypoints.com/site-builder/testers.html). Feedback via Options → Report a problem; no report submitted during verification. Safari and real iPads still to try. No menu links yet. |

**Finished, nothing in progress:** the lesson review (Claude), and tips, sharing by link, pictures from the web, Turn into parts and App Builder's top bar (Gemini). How each works is in `HANDOFF.md`.

**Writing a lesson?** Start with *Guide for lessons* and *Before Matthew sees a lesson* in waypoints-tutorials' `roadmap/site-builder-lesson-review.md`, and T28 in `roadmap/rules.md`.

## What's next
Suggested by the orchestrator unless it says agreed. Whoever merges next takes the next version number.

Report a problem is included in releases 0.43.0 and 2.10.0.

1. ~~App Builder 2.9.5, then 2.9.6.~~ Merged 23 Dec.
2. ~~Pictures from the web~~ (merged, 0.40.0), ~~Replace~~ (merged, 0.42.0), ~~Edit~~ for an app in a site (merged, 0.44.0).
3. **Fix what the testing finds,** before any big new feature.
4. **Bigger apps in a page** (agreed, `plans/app-size-plan.md`), after Replace.
5. **Before a trial:** Report a problem, a one-page guide for testers, a page for teachers, and a try on a real iPad and in Safari. Matthew wants adults to try the AI workflow as well as learners trying the lessons.
6. **Waiting for the trial to show it's needed:** folders, Google Drive.

**Later:** ChatGPT takes over lesson building from Claude. Its notes are up to date.

## For the orchestrator
- **New jobs** get a brief in the repo, then one line for Matthew to paste.
- **Which AI (agreed 24 Dec):** plans and mock-ups go to Claude, or Gemini on Neon. Building from an agreed plan goes to ChatGPT on Sol, or Gemini on Helium. Keep Astra for
  hard problems, as it uses up the limit quickly. Name the AI and model with each job.
- **Google Form status (25 Dec, 6:56 am):** the chat has finished its test (answers reach the private sheet) and is waiting for Matthew to look at version 2 of its mock-up.
- **Waiting on Matthew, none urgent:** Google Forms and Sheets on the school network; a few minutes
  on a real iPad; sending the testers' page to testers.
- **Direction agreed, no build started:** visual controls for CSS (mock-up and plan finished, `plans/visual-css-plan.md`), and app size and full screen (mock-up and build brief finished, `plans/app-size-plan.md`).
- **Waiting for a test or the trial:** a guide for when a project outgrows App Builder.

## Loose ends
- **Show more:** two in a row sit close together, which matters for FAQs. A small gap would help. Not urgent.
- A status message can cover the guide label on a typed page. Not fixing it in the width release.
- **App Builder 2.9.6's AI window:** merged on its tests. Matthew hasn't tried it himself yet, and will another time. Not urgent.
- **App Builder lessons:** the words for its new top bar are on `app-builder-top-bar-words` in waypoints-tutorials. They go in with a newer copy of App Builder, which means recording its clips again.
- **Old branches that can go,** once Matthew agrees: `chatgpt-check`, `site-builder-guide`, and `site-builder-lessons-2-4-ticks` in waypoints-tutorials (replaced by the rebuilt lessons).
- **A setting for Matthew:** in this repo's Settings › Pages, set Source to **GitHub Actions**, then check the custom domain is still there.

## Files that more than one chat is changing
| File | Who |
|---|---|

Whoever merges second brings in `main`, rebuilds `index.html`, and tests again. Check for leftover conflict markers before pushing: one got onto `main` on 23 December, and into this page on the 24th.

## Merged lately
- **0.52.0 / App Builder 2.12.0:** messages between an app and its page, Match class, and events for any button with a class. Saved format v16. Tests: `plans/app-size-plan.md`.
- **0.51.0:** Behaviour release 1, saved format v15. Main `5300ddc`; final branch 51660753026, main tests 51661506799 and publish 51661506889 passed. Live bytes matched and both actions passed the smoke test.
- **0.50.0:** CSS in Create with text / AI, including the combined site/app prompt. Main `a8f05da`, full tests 51533296644, publish 51533296620 passed. Live CSS and combined app checked using the downloaded deployed files.
- **0.46.0:** Native Show more part, Basics onwards, saved format v13. Main `634f5f9`, full tests run 51463253515, publish run 51463253674; live open and close checked. See `plans/show-more-part-plan.md`.
- **0.45.0:** Your CSS release 1 in Layout; whole-site rules, classes, safety and sharing/export. Main `f93bdea`, full tests run 51454730185, publish run 51454730223. See `plans/custom-css-plan.md`.
- **0.44.0:** Edit in App Builder (`src/ui/app-field.js`, `src/core/apps.js`, `src/ui/app-upload.js`): **Edit in App Builder** (`#open=` link, new tab) beside **Replace…**, or **Download to edit** (`.app.json`) for apps with pictures, sounds, web pages, non-standard embeds or > 20k chars. Full branch CI passed (run 51396444599).
- **0.43.0 / App Builder 2.10.0:** Options → Report a problem, with removable diagnostic details, optional work link and a shared Google Form.
- **0.42.0:** Replace an embedded app in place (`src/ui/app-field.js`, `replaceApp` in `src/core/apps.js`): **Replace…** under the chosen app updates every page and My components while keeping `apps/<slug>/index.html`, refreshes Preview straight away, and supports one-step Undo. Full branch CI passed (run 51327539202).
- **0.40.3:** Responsive lesson panel, 301 px at 1366 × 650; original workspace minimums retained. Full branch and main CI passed (runs 51325019766 and 51327124532).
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
