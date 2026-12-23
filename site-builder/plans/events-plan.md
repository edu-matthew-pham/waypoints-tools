# Page events in Site Builder

> Site Builder shows or changes what's already on the page. If it has to remember, count or work something out, it's an app.

## Where it's up to

**Matthew’s choices before a build** · Does the trial justify a sheet alongside [Show more](show-more-part-plan.md)? Should Layout be the first set to offer it? I suggest Layout if learners need to connect separate parts or learn how events and CSS work together. For simple hints alone, ship Show more first.

**Agreed** · The rule is a starting point. Release 1 has two kinds of action, class changes and **Show or hide a section**, with keyboard, focus and screen reader support from the start. No “every tick”. Export readable JavaScript. Custom JavaScript is a separate job. Planning only.

**Only if the trial shows a need** · The first extension to consider is **one simple page variable**, such as a counter. Also defer “has class” checks, changing text and tabs until there is evidence for each. Keep the engine’s variable support available. No counter or conditions in release 1.

[Messages between a page and its apps](app-messages-plan.md) have a separate plan.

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
