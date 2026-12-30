# Plan it first for Site Builder

> Step 3 of [`../../app-builder/plans/design-first-plan.md`](../../app-builder/plans/design-first-plan.md): plan the pages, sections, links, and optional embedded app with an AI before the site is written.

## Where it's up to
**31 Dec 2026** · **Mock-up and plan ready. No build is approved.**
**Waiting for Matthew:** Decision 1 — how **Plan it first** should interact with **Include an app** (one combined plan with a short `## App` section, or a one-line placeholder on the page).

## The mock-up (not approved)
Open [`plan-it-first-mockup/index.html`](plan-it-first-mockup/index.html) in a browser. The top bar switches between five moments:
1. **Tab 1 — New site:** **Plan it first** (primary) beside **Just build it** (today's prompt).
2. **Tab 1 — With an app:** how the prompt changes when **Include an app** is ticked.
3. **Tab 2 — Pasted plan:** rough pages side by side, shared menu bar, curved arrows for in-page links, embedded app box, **Worth sorting out first**, and **Make these pages**.
4. **Tab 1 — Finish from plan:** after starter pages are made, re-opening Create with text / AI defaults to finishing the site from the starter pages and agreed plan.
5. **Tab 2 — Checked against plan:** page thumbnails plus a calm checklist of what's in the finished site, with **Copy what's missing for AI** if anything was left out.

## How it compares to App Builder

| Area | Same as App Builder | Different in Site Builder (and why) |
|---|---|---|
| **Starting (Tab 1)** | Two buttons: **Plan it first** (primary) and **Just build it** (today's prompt), with a short one-line note explaining both. | Site Builder already asks *What's the site for?*, *Who's it for?*, Style, Colours, Custom CSS, and **Include an app**. No quick-questions box needed. |
| **Plan format** | Plain lines in one ```` ```text ```` code block starting with `# Plan <name>` and `- For: ...`, plus `## How people use it`. Short prompt (~400 words) that asks up to 3 questions first. | `## Page <name>` instead of `## Screen <name>`. Uses Site Builder's own part names (`Hero`, `Text section`, `Card row`, `Gallery`, `Table`, `Form`, `Show more`, `Button`, `Link`, `Action button`, `App`) instead of App Builder's `List`, `Text input`, `Dropdown`, `## Saved`. |
| **Rough sketch (Tab 2)** | Auto-detects `# Plan` on **Read it**. Rough cards side by side; clicking a link button highlights and scrolls to the target page. Gaps list + **Copy these for AI**. | Shows a shared **Menu bar** strip at the top for pages in the Navbar, and draws curved arrows only for **in-page** Buttons and Links (avoids spaghetti arrows on multi-page sites). Adds an **App** sub-tab when the plan includes an app. |
| **Starter build** | **Make these pages** (matches **Make these screens**) builds a real, editable starter site with no AI, and keeps the plan on the project. | Generates real `Navbar` + `Footer` (when >1 page), `Hero`, `Text section`, working `Button to <file>.html` / `Link to <file>.html`, and starter `Form` / `Table` / `Card row` / `Gallery` / `Show more` shells. |
| **Second step** | Re-opening Create with text / AI defaults to finishing the starter project, sending both the starter text and the agreed plan. | Called **Finish this site** (proposed, instead of **Add the logic**), because the AI writes real words, layout, pictures, events, and optional CSS/app — not only events. |
| **Check afterwards** | Tab 2 checks the finished `# Site` against the agreed plan and offers **Copy what's missing for AI** beside **Make it anyway**. | Checks pages, links (including Navbar), major parts (`Form`, `Table`, `Gallery`, `Show more`, `App`), and `How people use it` page-to-page steps. |

## Proposed plan format

```text
# Plan Street tool library
- For: neighbours who want to see what tools we lend, when we're open, and book one

## Page Home
- Hero: Borrow tools from your street for free
- Button Browse tools: goes to Tools
- Card row How it works: Pick a tool, Book a slot, Return it clean
- Text section Opening times: Saturdays 9–12 behind the hall
- Link How to join: goes to Join

## Page Tools
- Hero: Tools you can borrow
- App Tool finder: Search tools by name or category and log a loan
- Show more Borrowing rules: Loan length, broken tools, late returns

## Page Join
- Hero: Become a member
- Form Membership form: Name, Street, Email, Tool you'd like to borrow
- Button Back to home: goes to Home

## Page Thanks
- not in the menu
- Hero: Thanks for joining
- Button Browse tools: goes to Tools

## App Tool finder
- What it does: filters tools by category and warns if a tool is already out
- Screens: Browse tools, Loan a tool
- Messages with page: none

## How people use it
- Borrow a tool
  - Open Home
  - Press Browse tools
  - See Tool finder on Tools
- Join the library
  - Open Home
  - Press How to join
  - See Membership form on Join
```

**Why these lines:**
- Uses the exact part names Site Builder already uses (one word for one thing).
- Forgiving reader (like `app-plan.js`): anything unfamiliar reads as a short note on the page rather than failing with a syntax error; gaps show up in the sketch and **Worth sorting out first**.
- Keeps `## How people use it` matching App Builder's heading, with simple visitor journeys (`Open <Page>`, `Press <Button/Link>`, `See <Section/Part> on <Page>`).

## What `planGaps` checks (before building)
- No pages in the plan yet.
- More than 6 pages (suggests combining so visitors don't get lost).
- A page with nothing on it beyond a heading.
- A Button or Link that goes to a page not in the plan.
- A page marked `- not in the menu` that nothing links to (unreachable).
- A page with no way back to Home (when there's no shared menu and no link out).
- More than one different app named (Site Builder supports one app per site).
- A step in `How people use it` that presses a button/link not on that page or looks for a missing page.

## How it interacts with "Include an app"
- **When unticked:** The planning prompt plans pages, sections, and links only. If the AI puts an `- App` line in anyway, Tab 2 detects it, shows it in the sketch, and notes that **Finish this site** will include the app (matching how Tab 2 already auto-ticks **Include an app** for `# App` replies).
- **When ticked (proposed — Decision 1):**
  - **Option A (Unified light plan — recommended):** The planning prompt asks for `- App <Name>: <what it does>` on the page where it belongs, plus an optional 3-line `## App <Name>` block (what it works out, its screens, and any messages with the page). The sketch draws the app box on its page and adds an **App** sub-tab. **Make these pages** puts a clear placeholder section on that page, and **Finish this site** sends the starter site + plan with the combined Site + App prompt (`buildCombinedPrompt`), returning both `# Site` and `# App`.
  - **Option B (One-line placeholder only):** The plan only puts `- App <Name>: <what it does>` on its page, with no `## App` block; the app is designed only at the Finish step (or planned separately in App Builder).
  - *Both-option note:* Even with Option A, `## App` is short and optional, and anyone who wants a deep multi-screen app plan can still plan the app in App Builder and embed it.

## Decisions for Matthew (one at a time)

1. **Interaction with "Include an app":** Option A (short `## App` section in the site plan + **App** sub-tab in the sketch, recommended) or Option B (one-line `- App` placeholder on the page only)?
2. **Name of the second step on Tab 1** (when a starter site made from a plan is open): **Finish this site** (recommended), **Fill in the pages**, or **Build from this plan**?
3. **Save the plan in `.site.json` (`project.plan`, format v27)?** Yes (recommended, matches App Builder so closing/reopening keeps the plan and check) or session-only (no format bump)?
4. **Navbar in the rough sketch:** Shared **Menu bar** strip at the top + curved arrows only for in-page Buttons and Links (recommended), or arrows for menu links too?
5. **What "Make these pages" generates:** Real starter parts matching the plan (`Navbar`, `Footer`, `Hero`, `Text section`, working `Button`/`Link`, plus starter `Form`/`Table`/`Card row`/`Show more`/`Gallery` shells — recommended), or minimal `Hero` + link buttons only?

## What it would take to build (once approved)
Strictly inside Site Builder's AI/plan files (plus `tree.js` only if Decision 3 is Yes):
- **New:** `site-builder/src/core/site-plan.js` (pure Node-tested: `planIn`, `readSitePlan`, `sitePlanGaps`, `gapsForAi`, `starterSiteText`, `checkSitePlan`, `missingForAi`, `buildSitePlanPrompt`, `finishSitePrompt`)
- **New:** `site-builder/src/ui/plan-view.js` (rough sketch SVG + cards, menu bar, `App` and `How people use it` sub-tabs, `planCheckView`)
- **Edit:** `site-builder/src/ui/ai-window.js` (add **Plan it first** / **Just build it** buttons, **Finish this site** / **Start a new site** mode bar when `state.project.plan` is present, plan detection + sketch + check on Tab 2)
- **Edit:** `site-builder/src/core/ai-prompt.js` and `site-builder/src/core/site-app-ai.js` (accept optional `finishFrom: { siteText, planText, extra }` so the full site or combined site+app prompt carries the starter site and agreed plan)
- **Edit (if Decision 3 = Yes):** `site-builder/src/core/tree.js` (optional `plan` string on project, `VERSION = 27`)
- **Edit:** `site-builder/src/style.css` (rough sketch `.plan-*` styles matching App Builder's look)
- **Tests:** `site-builder/tests/site-plan.test.js` (core) + `site-builder/tests/browser/plan-first.test.mjs` (browser)
- **Before merging:** pull `main`, take the next free version in `site-builder/src/version.js`, update `ROADMAP.md`, rebuild `site-builder/index.html`, and run all core + browser tests.
