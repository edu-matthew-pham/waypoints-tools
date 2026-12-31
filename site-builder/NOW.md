# Site Builder now

Updated 31 December 2026, Sydney time, against `main`. The code and `HANDOFF.md` say what's there; this says what's untested, waiting and next.

**Read it** before you start a job, before you show Matthew a mock-up, and before you merge.

**Site Builder 0.75.0**, saved format 27 (release approved; publication to verify). `ROADMAP.md` says what each version added.
- **In progress:** Visual controls for CSS — PR 1 (core CSS helpers + My components' Surface/Align/Border in Your CSS, format v28, Site Builder 0.76.0), branch `site-builder-visual-css`. Touches `core/css-edit.js`, `core/css-controls.js`, `core/component-looks.js`, `core/components.js`, `core/custom-css.js`, `core/tree.js`, `core/generate.js`, `ui/props.js`, `ui/css-editor.js`, `style.css`.
If you start one that others need to know about, add a line here (what, which branch, what it changes) and take it out when it merges.

**Merging.** Whoever merges second brings in `main`, rebuilds `index.html` and tests again. App Builder's text and AI code is built into `app-ai.js`, so a change there can mean rebuilding both.

## Not tested yet

- **A form that sends to a real Google Form,** as built in (0.72.0). The test page it came from worked. `plans/google-form-plan.md`
- **An app that fills in a form,** on a real phone and with a real Google Form (0.73.0).
- **Update my site,** in Safari on an iPad, where the other tab may be asleep (0.74.0).
- **Create with text / AI:** a real AI reply for a whole site with an app in it, and a real AI chat for **Plan it first** (0.75.0, `plans/plan-it-first-plan.md`).
- **Safari, a real iPad and phone, and a screen reader,** for nearly everything since 0.50.1. `WEBKIT-REPORT.md` says what was tried in Safari's engine.
- **A school network:** Google Forms and Sheets, and Report a problem.

## Waiting for Matthew

- **A ready-made Google Form to copy.** It has to be in his account. It adds the easiest setup, **Help me make one**; everything else works without it.
- **Learn a song** (branch `learn-a-song`): listen, check the chords and try the export. Its `README.md` has 8 findings about the tools.
- **Visual controls for CSS:** PR 1 (Stages 1 + 2: core CSS helpers + My components in Your CSS, format v28) built on `site-builder-visual-css`; The first full CI run passed; two pre-merge CSS-preservation fixes and the merge of Plan it first need a fresh full run. PR 2 (Visual controls + Any property) follows once PR 1 merges. `plans/visual-css-plan.md`
- **A setting:** in this repo's Settings › Pages, set Source to **GitHub Actions**, then check the custom domain is still there. It keeps the lesson audit page from disappearing.

## Next

Nothing is agreed here. Matthew approved releasing **Plan it first** (0.75.0); the full branch CI run passed. See `plans/plan-it-first-plan.md` for the release checks.

**Waiting for a trial to show it's needed:** folders, Google Drive.

**Loose ends:** two Show more parts in a row sit close together. A status message can cover the guide label on a typed page. Neither is urgent.

## Writing a lesson?

Start with *Guide for lessons* and *Before Matthew sees a lesson* in waypoints-tutorials' `roadmap/site-builder-lesson-review.md`, and T28 in `roadmap/rules.md`.

## Before 29 December

This page used to be a table of which chat was doing what, with every finished job and its test runs. All of those are merged. It's in this file's git history, and each job's plan in `plans/` says how it ended.
