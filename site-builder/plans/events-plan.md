# Page events in Site Builder

> Site Builder shows or changes what's already on the page. If it has to remember, count or work something out, it's an app.

## Where it's up to

**Started** · Checking 0.50.0 and the WebKit branch for the Behaviour mock-up.

**24 Dec 2026** · Matthew asked for a mock-up of the Behaviour tab, planned by ChatGPT on Astra. See the brief below. **Mock-up and planning only. No build is approved.**

**Decided (Matthew, 24 Dec)** · Events are a real building feature that people make on their own pages, not only something for lessons. **Show more** is one ready-made part, so it doesn't replace them. The mock-up covers both release 1 actions and doesn't wait for the trial.

**Still open** · Which set offers it first. Layout is suggested, as Your CSS starts there too.

**Agreed** · The rule is a starting point. Release 1 has two kinds of action, class changes and **Show or hide a section**, with keyboard, focus and screen reader support from the start. No “every tick”. Export readable JavaScript. Custom JavaScript is a separate job. Planning only.

**Only if the trial shows a need** · The first extension to consider is **one simple page variable**, such as a counter. Also defer “has class” checks, changing text and tabs until there is evidence for each. Keep the engine’s variable support available. No counter or conditions in release 1.

[Messages between a page and its apps](app-messages-plan.md) have a separate plan.

## Brief for the mock-up (orchestrator, 24 Dec 2026)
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

Use the shared `event-core/` engine and an optional **Behaviour** tab, off by default. In Layout and Everything choose **Options → Show Behaviour**. Respect lesson limits. Keep existing rows reviewable and repairable at smaller sets. Hiding the editor never disables a page.

**One trigger** · Press an Action button. Keep the current Button link unchanged. Give each new non-submitting button a visible label and unique HTML id. One row per button, actions in order. No arbitrary selectors, form triggers or loops.

### First event · reveal a hint

1. Add a Text section with a hint and give it the id `hint`. Choose **Behaviour → + Add event → New action button**. Name it “Hint” and place it beside the question, before the section.
2. Choose **Show or hide a section**, pick the section on the page or from the named list, then **Save event**. Offer to create a missing id. Cancel leaves nothing behind. One Undo reverses the edit.
3. Try the button twice. The hint appears, then closes. Restart restores the starting view.

| Outline / Code / **Behaviour** | Try page | Edit action |
|---|---|---|
| **When** Hint is pressed | How many teams play in round one? | **Show or hide a section** |
| **Then** Show or hide #hint | **Hint** · expanded | Section · #hint |
| + Action · Edit · Delete | Double the number of matches. | Start closed · Yes |
| Ran once · Hint shown | Restart · Pick from page | Cancel · Save event |

**Make this one accessible action.** Bind one button to one unique section outside the button. Keep the button outside the section too. Set `aria-controls` to the target id. Keep `aria-expanded` and the section’s `hidden` state in sync. Keep the accessible name stable. A second controller for the same section needs a different design.

- Tab reaches the button. Enter, Space, click or tap activates it once. Focus stays on the button when opening. Tab visits visible links in order and skips collapsed content.
- Move focus back before hiding a section containing focus. Escape inside open navigation closes it and returns focus before Preview handles Escape. Use ordinary links in labelled navigation. Follow the [W3C disclosure example](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/).
- With scripting unavailable, all sections and navigation links remain visible. Start action buttons hidden. Only collapse a section and reveal its button after successful binding. Leave content available if setup fails.

### Second event · highlight cards

Give Hall and Studio the class `.step-free` and visible entrance labels. Style `.step-free.is-highlighted` with an outline. Leave Stage unmarked.

| When | Then | Picker |
|---|---|---|
| Highlight step-free venues is pressed | Toggle .is-highlighted | All 2 with .step-free |

Offer **Add**, **Remove** or **Toggle** one state class on a unique id or all matches of one author class. Toggle the group together. Expose `aria-pressed` for a paired toggle. Prevent conflicting writers and mixed initial toggle states. Show counts, the matching CSS rule or a note if no rule mentions the state. Use the ready-made section action for hiding content.

**Like App Builder** · Sentence rows, + Add event, + Action, editable phrases, picker, Restart and a flash on the row that ran. Here the picker shows real page elements and counts. No + Condition yet. Arrow keys reach all three editor tabs. Offer a keyboard list, Escape to cancel picking, visible feedback and polite announcements. Stack the action editor on small screens.

## Suggested build order and checks

1. **Save and validate first.** Store optional ordered `page.events` using engine rows, stable ids, one trigger and typed actions. Map each page to an engine screen. Use a small Site catalogue, `validateSheet` and strict parameter checks. Keep the action list extensible and runtime state separate from the DOM. A later variable can use the engine’s existing model without rewriting rows. Keep temporary state out of saves. Version new data. Test Undo, autosave, JSON, ZIP, old files and byte-identical exports without events.
2. **Resolve targets.** Keep internal keys distinct from HTML ids. Use case-sensitive CSS tokens. Count event references separately. A state with no initial uses is valid. Show changed counts and affected rows before a rename. Update confirmed references together. Flag missing or duplicate targets with Retarget and Undo. Preserve broken rows for repair before distribution. Never rewrite typed HTML or CSS silently.
3. **Check copies.** Duplicate local rows with a page and remap internal keys. A copied card joins class matches without duplicating ids. My components share appearance. Inserting or detaching a copy rechecks counts and never copies page wiring. Start on built parts only. Exclude typed pages and Custom HTML from targeting. Detect ambiguous matches. Keep existing typed behaviour unchanged.
4. **Prove Preview and export agree before UI work.** Trusted host code dispatches native activation to the engine inside the builder. Keep the page frame script-free with only `allow-same-origin`. Bypass the selection cover in Try and Preview. Preserve link handling and refit overlays without restarting apps. Remove old listeners on redraw. Resize preserves state. Restart and page changes reset it.
5. **Share and export.** Use the same host adapter in `#view=` after validation. Open `#open=` at the saved starting state. Keep link limits. Generate readable deferred classic JavaScript from the same checked rows. Show the exact file in Code. Use named handlers and safe literals, no dynamic evaluation or builder dependency.
6. **Replay both examples** in Try, Preview, both link modes and offline export. Compare actual focus, expanded state, hidden links, classes and computed outlines after each press. Expect 0 → 2 → 0 highlighted cards. Check missing scripts, bad targets, resize, keyboard, touch, narrow screens, reduced motion and a real screen reader. Confirm no duplicate firing, page scripts or new outside requests in Preview. Run Site Builder unit, build and browser checks before release.

## Suggested later work

- **Typed pages** · Pick literal ids and classes after typing pauses. Recheck the parsed structure and require a real non-submitting button. Keep rows separate from source. On Turn into parts show any bindings that need repair.
- **Create with text / AI** · Later add a page-scoped Behaviour section using shared event templates. Validate references and report line numbers before replacement. Prove text round trips with both examples. Until then explain unsupported rows and prevent lossy conversion.
