# Plan it first for Site Builder

> Step 3 of [`../../app-builder/plans/design-first-plan.md`](../../app-builder/plans/design-first-plan.md): plan the pages, sections, links, and optional embedded app with an AI before the site is written.

## Where it's up to
**31 Dec 2026** · **Built as Site Builder 0.75.0 (saved format v27) on `site-builder-plan-first`.** GitHub's full Site Builder test run [52852851893](https://github.com/edu-matthew-pham/waypoints-tools/actions/runs/52852851893) passed on `a1d6ea71`: unit/build check, all four browser shards and WebKit. The build normalises line endings across Windows and Linux. Matthew approved merging on 31 Dec; fast-forwarded `main` from `788ca185` to `2e5c4904`, keeping saved format v27. **Merged and published**: [Publish site 52876368562](https://github.com/edu-matthew-pham/waypoints-tools/actions/runs/52876368562) passed. Live HTML matched the built file exactly; the live Create with text / AI window showed Plan it first and Just build it. Main CI [52876368643](https://github.com/edu-matthew-pham/waypoints-tools/actions/runs/52876368643) passed: unit/build, four Chromium shards and WebKit. Three same-chat self-evals passed plan/starter/finish and the calculator checks; deliberately broken controls exposed four limitations. See [the eval report](plan-first-evals/README.md). An independent fresh-chat AI trial and physical Safari/iPad/phone are still untested.

## Decisions (Matthew, 31 Dec 2026)
1. **Include an app — Option A (unified light plan):** When **Include an app** is ticked, the site plan includes `- App <Name>: <what it does>` on its page plus a short, optional `## App <Name>` block (what it does, screens, messages with page), and an **App** sub-tab in the sketch. *Why:* catches page/app mismatches before the long combined prompt runs. *Turned down:* one-line placeholder only.
2. **Second step name — "Finish this site":** Re-opening Create with text / AI on a starter site made from a plan defaults to **Finish this site** (beside **Start a new site**). *Why:* covers words, layout, pictures, events, CSS, and embedded app — not only logic. *Turned down:* "Fill in the pages", "Build from this plan".
3. **Save `project.plan` in `.site.json`:** Yes, saved on the project (matches App Builder so reopening keeps **Finish this site** and the plan check). Uses the next free `VERSION` in `src/core/tree.js` on `main` at merge time (27 if landing before Visual CSS, 28 if after). *Turned down:* session-only.
4. **Menu bar in the sketch:** Shared **Menu bar** strip at the top for pages in the Navbar, with curved arrows only for in-page Buttons and Links. *Why:* avoids spaghetti arrows on multi-page sites while still flagging unreachable pages. *Turned down:* drawing arrows for Navbar links too.
5. **Starter pages from "Make these pages":** Generate real starter parts matching the plan (`Navbar`, `Footer`, `Hero`, `Text section`, working `Button`/`Link`, plus starter `Form`/`Table`/`Card row`/`Gallery`/`Show more` shells, and a clear placeholder `Text section` for a planned app until **Finish this site** replaces it). *Why:* gives an immediately navigable, editable starter site. *Turned down:* minimal `Hero` + link buttons only.

## The mock-up
[`plan-it-first-mockup/index.html`](plan-it-first-mockup/index.html) shows the five moments (New site, New site + app, Pasted plan sketch, Finish this site, Checked site).

## How it compares to App Builder

| Area | Same as App Builder | Different in Site Builder (and why) |
|---|---|---|
| **Starting (Tab 1)** | Two buttons: **Plan it first** (primary) and **Just build it** (today's prompt), with a short note explaining both. | Site Builder already asks *What's the site for?*, *Who's it for?*, Style, Colours, Custom CSS, and **Include an app**. |
| **Plan format** | Plain lines in one ```` ```text ```` block starting with `# Plan <name>` and `- For: ...`, plus `## How people use it`. Short prompt asking up to 3 questions first. | `## Page <name>` instead of `## Screen <name>`. Uses Site Builder's own part names (`Hero`, `Text section`, `Card row`, `Gallery`, `Table`, `Form`, `Show more`, `Button`, `Link`, `Action button`, `App`). |
| **Rough sketch (Tab 2)** | Auto-detects `# Plan` on **Read it**. Rough cards side by side; clicking a link button highlights and scrolls to the target page. Gaps list + **Copy these for AI**. | Shared **Menu bar** strip at the top + curved arrows for in-page Buttons/Links only. Adds an **App** sub-tab when the plan includes an app. |
| **Starter build** | **Make these pages** builds a real, editable starter site with no AI and keeps `project.plan`. | Generates real `Navbar` + `Footer` (when >1 page), `Hero`, `Text section`, working `Button`/`Link` links, and starter `Form`/`Table`/`Card row`/`Gallery`/`Show more` shells. |
| **Second step** | Re-opening Create with text / AI defaults to finishing the starter project with both starter text and agreed plan. | Called **Finish this site** (beside **Start a new site**). |
| **Check afterwards** | Tab 2 checks the finished `# Site` against the agreed plan and offers **Copy what's missing for AI** beside **Make it anyway**. | Checks pages, links (including Navbar), planned major parts (`Form`, `Table`, `Card row`, `Gallery`, `Show more`, `App`), and `How people use it` page-to-page steps. |

## Files built
- `site-builder/src/core/site-plan.js` — pure Node-tested plan parser, gap checker, starter site text generator, finished-site checker, and prompts.
- `site-builder/src/ui/plan-view.js` — rough sketch (menu bar, SVG arrows, clickable page cards, App & How people use it sub-tabs) and finished-site plan check view.
- `site-builder/src/ui/ai-window.js` — **Plan it first** / **Just build it**, **Finish this site** / **Start a new site**, `# Plan` auto-detection, and plan check on Tab 2.
- `site-builder/src/core/ai-prompt.js` & `site-builder/src/core/site-app-ai.js` — optional `finishFrom` block carrying starter site text + agreed plan.
- `site-builder/src/core/tree.js` — optional `plan` string saved in `.site.json` (next free `VERSION`).
- `site-builder/src/style.css` — `.plan-*` sketch styles.
- `site-builder/tests/site-plan.test.js` & `site-builder/tests/browser/plan-first.test.mjs`.
