# Page events in Site Builder

## Where it's up to

Planning complete for review. No build authorised. The trial still informs whether to build. Start with release 1 only if approved. The [communication plan](#later--communication-between-a-site-and-its-apps) can be reviewed independently.

**Agreed in the brief.** Plan first. Pages wait for an event. No “every tick”. Export ordinary readable JavaScript. Custom JavaScript is a separate job.

**Direction from Matthew.** An optional Behaviour tab, off by default. Use an App Builder style sheet of events with the shared engine in `event-core/`. Pick by id or class. Events change classes and CSS controls appearance. Blockly would introduce a second editing model.

**Suggested throughout the rest of this plan.** Allow overlap. Keep simple state on the page. Leave variables, calculations, history, loops, timers, lists, storage and complex branching to App Builder. Keep two editors with shared foundations. No decision to combine the products.

## Where the line falls

| Visitor’s task | Best fit | Why |
|---|---|---|
| Open the school navigation | Site | The links already belong to the page. They can wrap when scripting is unavailable. |
| Reveal a hint | Site | A native disclosure may be enough on its own. |
| Switch between Friday and Saturday tabs | Site | Both programmes exist. Use a complete keyboard-accessible tab pattern. |
| Highlight all step-free venues | Site | One button changes several cards across the guide. |
| Show a cycling sign-up reminder | Site | Reveal “Bring a helmet”. Preview simulates Send. A delivery receipt requires a real service. |
| Choose an answer and retry | Either | Each button can reveal prepared feedback. Requiring an app for every quiz would rule out a useful page exercise. |
| Keep a quiz score or calculate ticket prices | Embedded app | The result depends on history or a calculation. |
| Pick a resort and update two calculators | Both, later | The page passes the selection along. Each app does its own calculation. |

**Worth building?** If testers only want menus and hints, offer accessible parts and stop there. A sheet is worthwhile if learners want to connect controls to several parts of their page or explain how a click changes CSS. Try the venue task with learners. Can they predict which cards change, find the rule and undo the effect? Waiting costs a chance to teach this now, but avoids maintaining two ways to run events for one disclosure.

## Release 1 · one button changes the page

Wait for whole-site CSS and classes. No dependency on page CSS or AI. **One trigger** when a visitor activates an Action button. **Three actions** add, remove or toggle one state class on one id or every matching class. One row per button, one or more actions in order. No conditions, form events, text replacement, automatic page-load events, arbitrary selectors or app messages.

Keep today's Button link unchanged. Add **Action button** as a real non-submitting button with a visible name and unique, editable HTML id. Never turn a link, heading or card into a pretend button. Start with visual emphasis. Show and hide needs the focus and accessibility work in release 2.

### First event · suggested mock-up

1. In Layout, give two cards the class `step-free`. Each already says “Step-free entrance”. In whole-site CSS, give `.step-free.is-highlighted` a thick outline. The state class starts unused.
2. Choose **Options → Show Behaviour**. Allow this in Layout and Everything unless a lesson limits it. This is an editor preference. Hiding it never disables saved events. Show an existing sheet for review and repair even at smaller sets.
3. Open **Behaviour → + Add event → New action button**. Enter “Highlight step-free venues”. Preview the proposed insertion before the cards and id `highlight-venues`. Allow choosing an existing button instead.
4. Choose **Toggle class**, pick a card, then **All 2 with .step-free**. Pick **is-highlighted** from CSS or enter a new state name. Confirm once. Cancel leaves no spare button. One Undo reverses the whole edit.

| Left panel · Outline / Code / **Behaviour** | Middle · Try page | Right · Edit action |
|---|---|---|
| **Venues** · + Add event | **Highlight step-free venues** | **What should change?** |
| **When** Highlight step-free venues is pressed | Hall · Step-free entrance | This card only · **All 2 with .step-free** |
| **Then** Toggle .is-highlighted on .step-free | Stage · Stairs | **Class to toggle** · is-highlighted |
| + Action · Edit · Delete | Studio · Step-free entrance | 2 cards · 1 CSS rule · Find rule |
| **Ran once · 2 cards changed** | Restart · Pick from page | Cancel · Save action |

Press once to outline Hall and Studio, again to clear both. Keep a stable button label and expose its pressed state for a paired toggle. A missing CSS rule earns “The class changed, but no rule mentions it yet” with a link to Style. A rule that mentions it need not win the cascade.

**Like App Builder** use sentence rows, + Add event, + Action, editable phrases, a preview picker, Restart and a brief highlight on the row that ran. **Different** pick elements on this page, show the count and the relevant CSS, and omit + Condition until release 2. App Builder’s Events UI depends on its catalogue. Reuse the engine and interaction conventions without importing its screen editor.

**Small screens and keyboard.** Stack the editor over the sheet with a Back button. Keep the lesson panel clear. Arrow keys move through all three editor tabs. Offer a searchable list with names, ids and counts alongside picking. Escape cancels picking and returns focus. Picking never runs the action. Announce results politely once, with visible text independent of colour or motion.

### Rules for running and saving

- Store an optional ordered `page.events` sheet with stable row ids, one trigger in `conds`, and ordered `actions`. Use the engine's sheet shape and a strict Site catalogue. Reject unknown blocks, extra nesting, invalid tokens and oversized input before running. Save drafts for repair separately from runnable rows. Use the current file version as the base and version the new data. No change to exports without behaviour.
- Distinguish the builder's internal node key from a real HTML id. A source needs one unique id. An action target is a single id or author class. Offer to add an id if missing. Use CSS's case-sensitive token rules. Keep `.step-free` (membership) separate from `.is-highlighted` (state). Forbid writing generated, component or target classes. Resolve membership from the starting page. Apply toggle to the group together, adding to all unless all already have it. Prevent multiple controls from writing the same toggle state on overlapping targets. Reject ambiguous mixed starting states for paired toggles.
- Keep temporary classes out of project data, autosave, undo and CSS usage totals. Count event references separately. A state with no initial matches is normal. Recheck when targets change. Show “Now affects 3 cards” or “No cards use .step-free. Choose another class.” Offer Undo or Retarget. Never guess a replacement. Show affected rows before a structured rename and update confirmed references in one edit. Never rewrite typed HTML or raw CSS silently.
- Save through `commit()`. Verify Undo, Redo, autosave, JSON and ZIP. Duplicate a page with local rows and fresh internal keys. Duplicating a card adds a class match, never a duplicate id. My components keep their shared look. A copied component carries no page wiring. Show the effect on counts when inserting, detaching or deleting it. Shared navigation needs a separate per-page binding until a shared sheet is designed.
- Release 1 authors on built parts only. Exclude Custom HTML and typed bodies from picking and matching, including accidental same-name matches. Check collisions against the rendered document and block ambiguous bindings across those boundaries. Keep typed pages intact. On conversion, show unsupported items and require explicit rebinding. A broken row stays visible for repair. Allow saving work. Require repair or explicit removal before sharing or export.

### Preview, sharing and export

1. **Prove the two runners agree before UI work.** Adapt one page to one engine screen with an empty variables list. Use `validateSheet` plus the Site checks. Dispatch activation by source id through `EventRuntime.fire` and a trigger with the engine's message matching field. No clock. Both paths consume the same checked rows and target definitions. Keep DOM operations outside core.
2. **Preview and Try page.** Keep the page frame script-free with only `allow-same-origin`. Trusted builder code binds native activation inside its document. In try mode let the frame receive pointer and keyboard input, bypassing the selection cover. Intercept links as in the viewer and preserve form, sound and app overlays. Never dispatch twice from cover and frame. Refit overlays after layout changes without restarting apps. Remove listeners on redraw. Restart, editing a row or leaving the page resets temporary state. Resizing preserves it.
3. **Links.** Use the same trusted adapter in `#view=` after sanitising and validating. Keep existing link and form restrictions. `#open=` opens an editable copy at its starting state. Respect existing size limits and file-only sharing for sites with apps, uploads or sounds. No script source travels in a link.
4. **Export.** Show the exact generated file in Code. Emit a deferred classic script only for a page with valid events. Use readable named handlers, native button listeners and explicit class operations in sheet order. Safely encode literals. No builder runtime, dynamic evaluation, modules or network dependency. Check filename collisions. Test from an unzipped folder.
5. **No JavaScript.** Include all content and meaningful labels in HTML. Start action controls hidden and enable each only after its targets and listeners are ready. Never depend on a cosmetic class to reveal essential content. Warn when a trial hides a control, removes focus indication or makes content unreachable. Custom CSS still needs human review.

### Release 1 proof

Run the same recorded interactions against the engine, Try page, Preview, both link modes and offline export. Compare the actual DOM after each press, including matched ids, classes, computed outline, pressed state, focus and visible content. Expect 0 → 2 → 0 highlighted cards, unchanged Stage, and no duplicate firing after resize or reload. Include two ordered actions, separate add/remove, repeated activation, missing and duplicate ids, stale rules, duplicate pages and save/reopen. Compare untouched exports byte for byte.

Try Tab, Enter, Space, touch, zoom, narrow panels, reduced motion and a real screen reader. Check that typed scripts stay blocked, no outside requests are introduced and editing never mutates another page. Test no script, a missing script file and a bad row. If target resolution or keyboard access differs between runners, stop before expanding scope.

## Later releases · independent decisions

### 2 · Disclosures and simple feedback

Ship disclosure first. **When Menu is pressed → Toggle panel #school-links**. Treat the button, target and state as one checked action. For navigation, keep a labelled nav with ordinary links. Avoid an application menu role. Use a real button with `aria-controls` pointing to the unique panel id. Start with all links visible and the button hidden. After binding, reveal the button, collapse the panel and synchronise `hidden`, `aria-expanded` and the optional open class. Never hide a panel containing its own control.

| Try it | Expected result |
|---|---|
| Tab to Menu, press Enter or Space | Screen reader announces the name and expanded state. Focus stays on Menu. Next Tab visits the first link. |
| Escape inside the open links | Close and return focus to Menu before hiding the links. Consume this Escape before Preview exits. |
| Close, then Tab | Skip collapsed links. No focus trap. No hover requirement. |
| Script fails or target is missing | Links remain visible and wrap. No dead toggle. |

Follow [W3C disclosure navigation](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/). Verify with a screen reader, including focus after collapse. Defer [tabs](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) until arrow navigation, selection, linked panels and a readable stacked fallback work together.

**Then consider** one optional “has class” check on one id, show/hide as explicit panel actions, and plain text feedback in a named status area. No HTML injection. Example: “When Canberra is pressed, show ‘Correct, Canberra is the capital’.” Retry clears feedback. No history. Offer form hints only after checking the real controls against Preview’s overlay. Keep native validation and submission separate. Never turn simulated Send into “Sent”.

### 3 · Typed pages and Create with text / AI

- On typed pages offer an explicit sheet beside the source. List literal ids and classes after the typing pause. Require a named, non-submitting button and stable targets. Recheck the parsed DOM for browser repairs and duplicate ids. Never inject ids into the learner's text. Preserve the sheet separately, include generated script references only in output, and compare conversion results before carrying bindings across.
- Add an optional **Behaviour** section under a page once the CSS text format is stable. Suggested lines for the venue example follow. The button and cards must already be declared by the page text.

> When #highlight-venues is pressed
>
> Then toggle .is-highlighted on .step-free

- Use the same catalogue and event text templates for printing and reading. Check order, names, references and unsupported lines before previewing a replacement. Show the line number and fix. No raw JavaScript or guesses. Preserve the current project until acceptance. Test text → project → text and replay the venue example. Until supported, explain omissions and refuse lossy round trips. Keep lesson and AI restrictions. Never promise an AI prompt can reconstruct uploaded apps.

## Later · communication between a site and its apps

**Separate proposal, independent of releases 2 and 3.** Today's App Builder Embed object can exchange named values with a widget inside an app. Site Builder hosts the App Builder player, a different direction. Neither the editor's project commands nor the embedded widget API supplies a site-facing player contract. Keep Edit and Replace independent.

### A · One app and its page

Start with an opt-in **Website messages** section in App Builder. The author declares public names, directions and types. Private variables stay private. Save declarations with the app. An imported app with no declarations works unchanged. Site Builder reads the checked declarations when importing or replacing an app. Bind to a particular placement, even when two copies share the same app file.

| App Builder · Resort map | Site Builder · Behaviour |
|---|---|
| **Sends** resortSelected · Text | **When** Resort map sends resortSelected |
| **Listens for** resetMap · No value | **Then** Show #resort-details |
| When a marker is chosen → Send resortSelected with its name | **When** Reset is pressed → Send resetMap to Resort map |

Use a class change instead of Show if release 2 is unavailable. Both sides pick from lists. Include a test message and a visible result such as “Resort map sent Perisher”. Keep test values out of saved projects. Require an explicit route. An unconnected app works by itself.

### B · Two or more apps on one page

| When | First action | Second action |
|---|---|---|
| Resort map sends resortSelected · Text | Send **received value** to Stay calculator → chooseResort | Send **received value** to Gear calculator → chooseResort |

Offer only compatible inputs. Explain disabled choices. Dispatch in row order without promising which app finishes first. A missing receiver must not suppress another valid route. The value exists for this event only. No page variables, broadcast, shared database, stored replay or cross-page synchronisation. Let each app calculate its own results. Consider shared data separately only if passing a selection proves insufficient.

### Contract and failure cases for A and B

- Use a versioned site channel separate from editor commands. Each message identifies the connection, event id, name and optional single value. Start with no value, boolean, finite number or plain text up to 1,000 characters. Restrict names to a letter followed by letters, digits or underscores. Require unique names per direction. Validate declarations and messages on both sides. No objects, expressions, automatic conversions or executable content.
- Register only builder-managed app placements. Check the actual sending window and expected origin where meaningful. Use exact target origins when possible. Preview's sandbox and local files can have opaque origins. Never trust “null” as identity. Establish a fresh private channel per frame load with a readiness handshake and a transferred MessagePort. No user values during discovery. Close on navigation, replacement or teardown. Keep Preview's app frame scripts-only and page frame scripts-off. Do not relax sandboxing. See [MDN messaging guidance](https://developer.mozilla.org/en-US/docs/Web/API/Window/postMessage).
- Treat exported same-origin frames as trusted site content, not a security boundary. Before shipping, prove the handshake works from a folder and hosted, and assess export isolation against app storage and media. If a peer cannot be verified, disable that route, explain why and leave the app usable. Do not solve this by accepting arbitrary windows.
- Both sides confirm protocol version and matching declarations before Ready. Disable send-only controls until ready. For early incoming events, show “Calculator isn't ready. Choose the resort again.” No silent queued replay. Handle unsupported players, timeouts, reloads and stale packets without blocking the page. Recheck names and types after Replace. Keep broken routes for repair and never connect by display name alone.
- For the first relay release, reject cycles between placements at authoring time, including self-routing. Allow explicit user-initiated reset. Never turn a received message into another page trigger automatically. Limit message rates, reject repeated event ids per connection and pause a noisy route with a diagnosis. Avoid logging payloads outside an explicit local test.
- **Fallback.** Give every app a title and a short purpose or alternative in the page. If communication fails, keep manual inputs available. If scripting fails, show the alternative. Shared links still exclude apps. Test editable ZIP, Preview, hosted and local export. Link support would need a separate decision about packaging and trust.

**Proof before release.** A: one real app sends a named choice and receives Reset once. B: two different recipients and two copies of one app receive exactly the intended value. Test wrong window, stale connection, unexpected type, malformed payload, renamed port, slow load, reload, deleted receiver, replacement, cycle and flood. Verify the other app keeps working. Match Preview and exported outcomes without exposing editor commands. No new communication permission for typed frames or external widgets.

## Handover checklist

| Order | Inspect first | Evidence to keep |
|---|---|---|
| 1. Data and engine | Site `src/core/` tree, pages, components, file, generate, share-link and `src/state.js`. Compare `event-core/tests/tiny-catalog.js`, events and runtime. | Old files, validation failures, undo and round trips. No changed output on untouched sites. |
| 2. Parity before controls | `src/ui/preview.js`, `try-form.js`, `src/view-page.js`, `src/site-file.js` and Code | Recorded DOM comparisons, failed-script fallback and isolation checks. |
| 3. Editor | `src/ui/panels.js`, props, outline, levels and app shell. Compare App Builder `src/views/events.js` and `src/ui/event-sheet.js`. | First-event walkthrough, picker, restricted lessons, narrow screens and keyboard results. |
| Later · text and messaging | Site text reader/writer, AI prompt, `src/core/apps.js`, app-field, App Builder `src/app-player.js`, player and `src/core/embed-bridge.js` | Separate text round trip and two-builder compatibility fixtures before enabling each feature. |

For a future build, reread NOW and the merged CSS contract. Start with failing examples. Run Site Builder unit tests, rebuild and run the browser suite. For messaging or shared changes include event-core and App Builder suites and check both built players. Record browser, device and assistive technology gaps. Follow repository review and CI rules before any merge.

**Planning evidence.** Reviewed main at `92700f7`, the CSS plan on `site-builder-custom-css`, both editors' relevant source and the engine contract. The screens above are mock-ups. None of the proposed behaviours has been implemented or tested.
