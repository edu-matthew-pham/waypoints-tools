# Page events in Site Builder

> Site Builder shows or changes what's already on the page. **Since 0.63.0:** a site remembers what its pages share (`site-values-plan.md`). An app is something you do, built from ready-made pieces and events; it remembers what only it needs, and works things out.

## Where it's up to

**Release 1 (0.51.0) merged and live, 25 Dec 2026.** Main `5300ddcd20ea39772c07cb6153afcb6d2fcc0f42`; full branch [51660753026](https://github.com/edu-matthew-pham/waypoints-tools/actions/runs/51660753026), main [51661506799](https://github.com/edu-matthew-pham/waypoints-tools/actions/runs/51661506799) and Pages [51661506889](https://github.com/edu-matthew-pham/waypoints-tools/actions/runs/51661506889) passed (251 unit, 227 Chromium, 12 WebKit). Earlier full runs 51657496749 and 51659686842 also passed. Reconciled Google Form planning files and the existing four-runner workflow from main without changing product code or authoring workflow changes. The [live Site Builder](https://tools.learningwaypoints.com/site-builder/) returned the exact 828,641-byte release HTML (SHA-256 bea2235146c646405fba9164edba643ae5974a00820c472221371ee31944b06b). WebKit smoke test on those HTTPS-downloaded bytes created a disclosure, showed/hid with keyboard, and toggled two cards by touch, without JS errors. Direct WebKit navigation rejected the environment's TLS certificate; curl download succeeded. Stage 2 passed on c0993fe (run 51609197094). In Options choose Show Behaviour (Layout or Everything), then switch between Design and the live sheet. Make or rebind an Action button, add/edit/reorder/remove actions, pick a section on the running page or from a list, and save the button, ids and row together in one Undo step. Restart resets the run; resize preserves it; broken rows have repair controls and unrelated rows keep running. The AI replacement window keeps the old project in Recent or leaves it open. Existing events stay editable in lower sets. Stage 4 fixes the stray null text and separates Behaviour live announcements from Design status (Stage 3 Chromium run 51654671708 failed 20 checks that read the hidden status; regression reproduced then passed in WebKit), and tests a real editable ZIP app inside a disclosure (keyboard, focus, Escape and preserved app state), phone Preview and repair. Local checks: 251 unit tests, 12 WebKit journeys, reproducible build (828,641 bytes, +71,737 from main 0.50.1); no change to shared engine. Screenshots: [sheet at 1366](behaviour-review/sheet-1366.png), [picker](behaviour-review/picker-1366.png), [touch sheet at 1180](behaviour-review/sheet-1180.png), [repair](behaviour-review/repair-1180.png). Chromium is unavailable locally (binary missing, download blocked); CI runs Chromium and npm ci. WebKit headless WPE runs despite host GTK dependency warning. Actual Safari, iPad and screen reader remain untested.

**Preferred design (Matthew, 24 Dec 2026)** · Use the second mock-up. Switch between Design and Behaviour, with the guided event sheet beside a live page preview in Behaviour. This follows App Builder and gives the rows room at both widths. Keep the original panel mock-up for comparison only. No feature build or merge approved. Wait for the WebKit change before any build.

[Second mock-up](events-mockup/workspace.html) · [Laptop, 1366 × 768](events-mockup/workspace1366.png) · [Tablet, 1180 × 820](events-mockup/workspace1180.png) · [First design for comparison](events-mockup/index.html)

Open the downloaded HTML locally. Try Menu and Highlight beginner clubs. Click a coloured phrase to change it. Switch to Design and back. For the first event journey choose **Start from Design → Options → Show Behaviour**. Use **Missing section** for either repair.

The top strip switches examples. The surrounding editor is a static copy of 0.50.0. Only the example interactions work. Names can change, but the targets and CSS are supplied and class changes demonstrate Toggle only. Nothing saves to a project. Checked in Playwright WebKit at both widths, including workspace switching, making both events, keyboard activation, Escape from a link, two highlighted cards then zero, Undo deletion and choosing a replacement. No learner trial, real tablet, screen reader, product build or full suite.

**Decided (Matthew, 24 Dec)** · Events are a real building feature that people make on their own pages, not only something for lessons. **Show more** is one ready-made part, so it doesn't replace them. The mock-up covers both release 1 actions and doesn't wait for the trial.

**Agreed · levels and scope (Matthew, 24 Dec)** · Basics and Components keep native Show more. New events start in Layout, where learners can already use classes and Your CSS. Choose **Options → Show Behaviour** to turn the workspace on. Layout and Everything offer the same button press trigger and both actions from day one. Everything adds no extra behaviours in release 1. Switching down keeps existing events working and editable. Remembering, counting and calculations stay in App Builder for now.

**Agreed** · The rule is a starting point. Release 1 has two kinds of action, class changes and **Show or hide a section**, with keyboard, focus and screen reader support from the start. No “every tick”. Export readable JavaScript. Custom JavaScript is a separate job. Planning only.

**Only if the trial shows a need** · The first extension to consider is **one simple page variable**, such as a counter. Also defer “has class” checks, changing text and tabs until there is evidence for each. Keep the engine’s variable support available. No counter or conditions in release 1.

[Messages between a page and its apps](app-messages-plan.md) have a separate plan.

## Implementation brief for Behaviour release 1

**For one implementation chat, after Matthew authorises the build.** This brief and the second mock-up supersede the original mock-up task below. Use the two worked examples, accessibility rules and integration notes in this plan as acceptance criteria. The HTML is a visual reference with scripted examples. Build the interactions against real projects.

### Start from the right revision

1. Pull the latest `main`. Read `AGENTS.md`, `site-builder/NOW.md`, `HANDOFF.md`, `README.md`, `ROADMAP.md` and `event-core/README.md`. Check that the WebKit Preview Escape fix and its tests have reached main, including the focused app frame path in `src/ui/preview.js`. If still pending, report that dependency before starting the build. Do not merge another chat’s work.
2. Start `site-builder-behaviour` from that main. If this brief is still only on `site-builder-events-mockup`, bring across just `site-builder/plans/events-plan.md` and `site-builder/plans/events-mockup/` from that branch. Compare any newer main notes first. Keep the WebKit changes. Open [workspace.html](events-mockup/workspace.html) and compare App Builder’s `src/views/events.js`, `src/ui/event-sheet.js` and guided CSS.
3. Follow the repo’s branch rules. Push a start note in **Where it’s up to**. Pull before each push. Complete the four stages below on that branch, with a tested commit, progress note and push after each. Continue between stages without waiting for approval. Ask before expanding scope or changing the agreed interaction.

### Release boundary

Built pages only. One trigger, **Action button pressed**. One row per button, with one or more actions in order. Support **Show or hide a section** and **Change a class** (Add, Remove, Toggle). Leave native Show more and the existing Button link alone. No conditions, variables, calculations, custom scripts, app messages, event text, AI-generated events, lesson changes or new workflows. The tracker example belongs in the [separate messages plan](app-messages-plan.md). Keep app communication out of this release.

### 1. Save real events and check their targets

- Write tests around a Clubs page with a Text section containing two links, three cards and the CSS below. Add the two sample events as test data. Also test a renamed button, a different page and a third matching card so the implementation cannot depend on sample names or counts.
- Use the next free save version, optional ordered `page.events`, engine rows and a small Site catalogue. Keep the button label on the part. Store references independently of labels. Use stable part keys for the trigger and single targets, one exact author class token for groups, and separate state class and operation fields. Resolve HTML ids for output. Never save preview state, DOM nodes or executable text.
- **Links strip ids.** `src/core/share-link.js` removes node ids before compression and `readProject` can issue fresh ones. Preserve the referenced keys on event pages or remap both ends consistently. Keep the compact path for other pages. `copyPage` in `src/core/pages.js` spreads page fields and copies nodes with new ids. Deep-copy rows, issue fresh row ids and remap references within the copy. Verify editing one page leaves the other unchanged.
- Reject malformed or unsupported rows safely before execution. A well-formed row whose target vanished stays editable. Never silently bind a replacement that happens to reuse a label or HTML id. Check the full page for collisions, including raw markup. Exclude shared parts, app interiors and typed content from the picker. Recheck after copy, delete, rename, detach and undo.
- **Pass when** older projects open, both rows survive autosave, Recent, JSON, editable ZIP and both link round trips, and invalid references cannot run. Verify sharing limits and file eligibility stay intact. A copied card joins its group once. Copying an individual button never duplicates its wiring.

### 2. Make the same page work in every output

- Use the engine adapter described below for the editor and shared viewer. Resolve each row before binding. One native click fires it once. Use one validated description of targets and operations for both the adapter and readable export. Keep scripts out of the page sandbox. Confirm the viewer still intercepts navigation and blocks submissions.
- Generate deferred local JavaScript only for pages with events. Show exactly those bytes in Code and include them via `siteFiles`. Keep other page output unchanged. Use safe literals and valid file names independent of learner labels. Test opening the unzipped site directly. A missing script must leave content and links accessible.
- **Pass when** the same two presses show then hide the links and highlight 2 then 0 cards in Behaviour’s running page, full Preview, `#view=`, a reopened `#open=` copy and offline export. Test Add and Remove separately with repeated presses, action order, an initially open section, changed match counts, missing CSS and conflicting targets. Confirm actual computed styles, focus and ARIA values. Before the UI exists, drive the adapter from fixtures. Repeat through the UI in stage 4.

### 3. Build the preferred workspace

- Follow the level decision above. With Behaviour off, keep the current editor intact. When enabled, switch between Design and Behaviour below the top bar. Retain the selected page and Design’s Outline or Code selection. Keep the wide numbered sheet on the left and the live page on the right at both reference widths. Omit the mock-up tour strip, example shortcuts and example data.
- Match App Builder’s guided phrases, row selection, **⋯**, **+ Action** on each row and **+ Add event** at the bottom. Support adding, editing, reordering and removing actions. Removing the final action must offer to remove the row or cancel. Keep unused Action buttons available to rebind in Design and out of the visitor’s way. Show the effect of deleting a button before committing.
- Use the Menu and club journeys below. Picking temporarily closes the dialog. Cancel picking restores the draft. Cancel editing leaves the page and history untouched. Save creates one Undo step including any new part and id. Restore focus appropriately. Restart on saved edits, preserve runtime state on resize, and keep the last result legible after the flash.
- **Pass when** a keyboard or touch user can create, try, edit and repair both examples. Check a no-match group, an absent trigger and a deleted section. Let unaffected rows run. Link each blocking issue to its repair. Keep project save available. Test lower sets, locked lessons and the Create with text / AI safeguards below.

### 4. Verify and hand back

1. Add focused unit and Chromium regression tests plus a short journey in the existing WebKit suite. Cover the two presses, focus return and Escape with a real embedded app in Preview. Verify the app keeps its state while the surrounding page changes. Use an editable ZIP for the app case. Sites with apps remain ineligible for share links.
2. Inspect 1366 × 768 and 1180 × 820 with touch, a narrow preview, keyboard-only navigation and reduced motion. Check the accessible names and announcements. Report real Safari, iPad and screen reader checks separately if unavailable. Capture the working sheet, picker and repair state for review.
3. In `site-builder/`, use `npm ci`, `npm test`, `npm run build`, `npm run test:browser` and `node --test tests/webkit/*.test.mjs` with the matching Playwright browsers installed. Check the built file is reproducible and report the size change. Aim to leave the shared engine untouched. If it needs changes, discuss scope first and run both builders’ tests. Update version, handover and roadmap notes. Rebuild generated files from source. Check the whole tree for conflict markers.
4. Pull again, reconcile current main, push and wait for the full GitHub run on the exact final commit. Report the branch, SHA, run link, results, screenshots, limits and anything still untested. **Stop for Matthew’s review. Do not merge or publish.**

## Original mock-up brief · completed

<details>
<summary>Original request, retained for context</summary>

**For** ChatGPT on Astra. **Make** a mock-up Matthew can look at and judge, and bring this plan up to date. Don't change `src/`, `event-core/` or App Builder.

**What the mock-up has to answer:** can someone who has made a page, but never an event, see how to make one, try it, and tell what it did?

**Show these moments,** at 1366 × 768, with the real Site Builder around them:
1. **Turning it on.** Options → Show Behaviour, and the empty tab beside Outline and Code.
2. **Making the first event.** A Menu button that shows or hides a section of links, from **+ Add event** to **Save event**, including picking the section on the page.
3. **The second action.** A button that highlights every beginner-friendly club card on a club page, including where the class and its CSS come from.
4. **Trying it.** Pressing the button, and how the tab shows which event ran.
5. **When something's missing.** The section an event uses has been deleted.

A clickable mock-up is ideal for 2 and 4, and pictures are enough for the rest. Add one view at tablet width, 1180 × 820.

**Look at App Builder first.** Its Events tab (`app-builder/src/ui/event-sheet.js`) is the reference for wording, colours, + Add event, picking and editing. Match it unless a web page needs something different, and list each difference with its reason.

**Bring the plan up to date.** It was written before 0.50.0. Check it against the code on `main`, especially:
- Saved projects are now format v14.
- The CSS tools already show classes and what uses them, so reuse what fits.
- **Create with text / AI** now covers CSS, apps and Show more. Say what it should do with a site that has events.
- **Show more** is live, so the first example is now the Menu button, not a hint.
- Site Builder's editor doesn't use `event-core/` yet. Say what connecting it involves.
- The WebKit check (`site-builder-webkit-check`) changes how Escape works in Preview. Read it, as this plan uses Escape too.

**Keep it small.** Release 1 is two actions and one trigger, as below. Put other ideas under later work.

**How to work**
- Work on a new branch, `site-builder-events-mockup`, from `main`. Push when you start, after each piece, and when you stop to ask something. Keep "Where it's up to" current.
- Put the mock-up in `site-builder/plans/events-mockup/`.
- Astra uses up its limit quickly, so skip the full test suite: nothing in the tool changes.

**When it's ready,** give Matthew the mock-up, the list of differences from App Builder, and only the choices that are really his, one at a time, each with your suggestion. Then stop. The build gets its own brief and a cheaper model.

</details>

## Where the rule helps

| Visitor wants to… | Where and why |
|---|---|
| Reveal a hint | Site. Use native Show more for adjacent content or Behaviour for a separate button. |
| Highlight accessible venues | Site. One class identifies several existing cards. |
| Open a navigation section | Site. The page owns the links and their focus order. |
| Switch programme tabs | Site if needed. A complete tab pattern also needs keyboard selection and linked panels. |
| See a form reminder | Site. Reveal existing advice. Preview simulates Send and cannot confirm delivery. |
| Try a quiz answer | Either. A button can reveal prepared feedback. Use an app to mark entered answers or track attempts. |
| Total ticket prices | App. Quantities and prices need a calculation. |

## Release 1 · suggested design

Use the shared `event-core/` engine and an optional **Behaviour** tab, off by default. In Layout and Everything choose **Options → Show Behaviour**. Respect lesson limits. Keep existing rows editable at smaller sets. Hiding the editor never disables a page.

**One trigger** · Press an Action button. Keep the current Button link unchanged. Give each new non-submitting button a visible label and unique HTML id. One row per button, actions in order. No arbitrary selectors, form triggers or loops.

### First event · Menu

1. Start with a Text section called Club links containing two links. Switch on Behaviour. Show Design and Behaviour below the top bar and open Behaviour immediately. Design keeps Outline and Code. Behaviour replaces the editing panels with a wide sheet and running page. Show an example in one sentence and **+ Add event**.
2. Choose an existing unused Action button or name a new one **Menu**. If none exist, go straight to the name. Choose **+ Action → Show or hide a section**. Show the eligible sections on the page and by name in the dialog. A click on a link while picking selects its section without navigating. Escape cancels the pick.
3. Confirm **Club links**, its proposed id `club-links` and **Start closed**. **Save event** inserts Menu just before the section, adds the missing id and saves the row in one Undo step. Keep an existing button where it is. Show the insertion point before saving and reject illegal placement. Cancel discards the draft.
4. Saving starts the live preview and focuses Menu. Press once to see both links and “Ran 1 time · Club links shown”. Press again to hide them. Restart resets the page and counts. Choose Design to return to editing with the section visible.
5. If Club links is deleted, keep its name in the row. Offer **Undo deletion** only while that is the next undo, or **Pick another section**. Name the replacement in both the row and the result. Keep saving available. Skip broken rows in the live preview and block sharing and export until repaired or removed.

**Make this one accessible action.** Bind one button to one unique section outside the button. Keep the button outside the section too. Set `aria-controls` to the target id. Keep `aria-expanded` and the section’s `hidden` state in sync. Keep the accessible name stable. A second controller for the same section needs a different design.

- Tab reaches the button. Enter, Space, click or tap activates it once. Focus stays on the button when opening. Tab visits visible links in order and skips collapsed content.
- Move focus back before hiding a section containing focus. Escape inside open navigation closes it and returns focus before Preview handles Escape. Use ordinary links in labelled navigation. Follow the [W3C disclosure example](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/).
- With scripting unavailable, all sections and navigation links remain visible. Start action buttons hidden. Only collapse a section and reveal its button after successful binding. Leave content available if setup fails.

### Second event · Highlight beginner clubs

1. Choose Chess, then Sketching. In **Classes** on each card, enter `beginner` without the dot and press **Add class**. Both cards say “Beginners welcome”. Jazz band stays unmarked.
2. In **Style → Whole site → Your CSS** write the rule below. Use **Find a class** to check which cards have `.beginner` and which rule mentions `.highlight`. No card needs the highlight class before the first press.

   ```css
   .beginner.highlight {
     outline: 3px solid #087568;
   }
   ```

3. Name the button **Highlight beginner clubs**. Choose **+ Action → Change a class → Toggle**, enter `highlight`, and choose **All 2 cards with .beginner**. Show the two names and a link to the CSS line before saving. Place the new button before the card row. Try twice and check 2 then 0. The visible words still work without colour.

Offer **Add**, **Remove** or **Toggle** one state class on a unique id or all matches of one author class. Toggle the group together. Expose `aria-pressed` for a paired toggle. Prevent conflicting writers and mixed initial toggle states. Show counts, the matching CSS rule or a note if no rule mentions the state. Use the ready-made section action for hiding content.

### Differences from App Builder

Follow App Builder’s Design and Events switch. Use its numbered rows, trigger and actions side by side, selection, row menu, editing dialogs, live preview and Restart. Keep the guided sheet’s editable phrases, amber trigger, blue action, **+ Add event**, **+ Action**, ◎ picker and 450 ms green flash. Compare `app-builder/src/ui/event-sheet.js` and its guided styles. The dark review strip and example shortcuts belong only to the mock-up.

| Change | Reason |
|---|---|
| Optional Behaviour workspace beside Design. Say “page” and “pressed”. | Page authors can finish a static site without events. Press covers keyboard, mouse and touch. |
| Save event and Cancel apply to the entire draft. Close the dialog temporarily to pick. | The page stays visible while picking. A new button, id and event must commit together. |
| One button trigger. Omit + Condition, nesting, expressions and the advanced sheet. | These examples need only a press and ordered actions. Keep + Action on each editable row. |
| Pick a section or a set of parts on this page. Show names, count, id and CSS source where relevant. | One class can affect several parts. A valid class change can have no visible effect. |
| Restart automatically on save. Skip a separate Try step and the auto-restart setting for now. Keep a plain result after the flash and show repair beside a broken row. | A learner can connect a change to its cause even after the flash fades or a section disappears. |

Arrow keys should cycle through the available tabs. Offer the same choices by keyboard, keep focus visible and announce results politely. Preserve the text result with reduced motion. Keep both columns at tablet width. Below that, stack the preview under the sheet when needed.

### What connecting 0.50.0 involves

- **Save format.** `src/core/tree.js` currently writes v14. Use the next free version (v15 if still free). Teach the reader, packing, project checks and copy paths about Action buttons and optional page rows together. Load older pages with no rows. Keep the option in editor preferences. In `src/app.js` switch workspaces while retaining the selected page. Leave the Outline and Code tab state in `src/ui/panels.js` intact. Restore Design if Behaviour is unavailable.
- **Classes.** Extract the lookup behind `classUses()` in `src/ui/css-editor.js` so Find a class and Behaviour share the same case-sensitive names, locations and rule links. Reuse Classes and Add class. Filter site-wide results to eligible built parts on the current page, deduplicate nodes and report ambiguous raw matches. Keep rule mentions separate from element counts. Use whole-site CSS in Layout. Include page rules where present. Inline declarations have no selector and may override a highlight. Link to Why purple? when available.
- **Engine.** The editor has no page event runtime. The separate app player and AI bundle do not supply one. Follow `event-core/tests/tiny-catalog.js`. Import the shared events and runtime modules into the Site bundle, including the viewer. Check the bundle size change. Supply a Site catalogue, one screen per page and one engine object per Action button. Map native button click to the engine’s clicked trigger once, including Enter and Space through native activation. Use `hooks.onEventRan` for row identity, then report the actual result after the actions finish. Map validated ids and class tokens to page nodes in a small adapter. No tick loop, expression input or App Builder UI imports. Its sheet imports its own catalogue and project types. Keep shared engine changes out unless a test proves one necessary.
- **Escape.** In `src/ui/preview.js` extend the native access path currently used for details. Handle Escape in the focused document before forwarding it through `passOn`. Ignore composition. A picker cancels first. Inside open navigation or on its controller, close it and focus Menu, consuming that key. The next Escape returns from Behaviour or Preview to Design. On `site-builder-webkit-check`, the focused embedded app sends `site-builder:preview-escape`. Preserve the Preview-only checks for the exact message, null origin and focused mounted frame. It exits Preview and restores focus to Preview. Do not reinterpret that request as a page press or add a message channel to exports. Test both paths on one page.
- **Create with text / AI.** It creates a new site. Keep the current CSS, Show more and combined app workflows. If the current site has rows, explain before Make the site that the new site starts without those events. Offer Save project and Cancel, and retain the complete old project in Recent. If keeping it fails, leave it open. Never transplant rows by matching names. Extend the unsupported-content guard in `src/core/site-text.js` to refuse converting rows or Action buttons to lossy text. Reject page event syntax with a line number in the reader. Keep embedded App Builder event text working. Test cancel, restore from Recent and both plain and combined replies.

## Additional checks by area

1. **Save and validate first.** Store optional ordered `page.events` using engine rows, stable ids, one trigger and typed actions. Map each page to an engine screen. Use a small Site catalogue, `validateSheet` and strict parameter checks. Keep the action list extensible and runtime state separate from the DOM. A later variable can use the engine’s existing model without rewriting rows. Keep temporary state out of saves. Version new data. Test Undo, autosave, JSON, ZIP, old files and byte-identical exports without events.
2. **Resolve targets.** Keep internal keys distinct from HTML ids. Use case-sensitive CSS tokens. Count event references separately. A state with no initial uses is valid. Show changed counts and affected rows before a rename. Update confirmed references together. Flag missing or duplicate targets with Retarget and Undo. Preserve broken rows for repair before distribution. Never rewrite typed HTML or CSS silently.
3. **Check copies.** Duplicate local rows with a page and remap internal keys. A copied card joins class matches without duplicating ids. My components share appearance. Inserting or detaching a copy rechecks counts and never copies page wiring. Start on built parts only. Exclude typed pages and Custom HTML from targeting. Detect ambiguous matches. Keep existing typed behaviour unchanged.
4. **Prove Preview and export agree before UI work.** Trusted host code dispatches native activation to the engine inside the builder. Keep the page frame script-free with only `allow-same-origin`. Bypass the selection cover in the live preview and Preview. Preserve link handling and refit overlays without restarting apps. Remove old listeners on redraw. Resize preserves state. Restart and page changes reset it.
5. **Share and export.** Use the same host adapter in `#view=` after validation. Open `#open=` at the saved starting state. Keep link limits. Generate readable deferred classic JavaScript from the same checked rows. Show the exact file in Code. Use named handlers and safe literals, no dynamic evaluation or builder dependency.
6. **Replay both examples** in Behaviour, Preview, both link modes and offline export. Compare actual focus, expanded state, hidden links, classes and computed outlines after each press. Expect 0 → 2 → 0 highlighted cards. Check missing scripts, bad targets, resize, keyboard, touch, narrow screens, reduced motion and a real screen reader. Confirm no duplicate firing, page scripts or new outside requests in Preview. Run Site Builder unit, build and browser checks before release.

## Suggested later work

- **Typed pages** · Pick literal ids and classes after typing pauses. Recheck the parsed structure and require a real non-submitting button. Keep rows separate from source. On Turn into parts show any bindings that need repair.
- **Create with text / AI** · Later add a page-scoped Behaviour section using shared event templates. Validate references and report line numbers before replacement. Prove text round trips with both examples. Until then explain unsupported rows and prevent lossy conversion.
