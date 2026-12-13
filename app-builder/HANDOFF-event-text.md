# Handoff: App Builder event text, steps 1b–3 (13 Dec 2026)

A copy of the Project doc `claude/handoff-event-text-parser.md`, here so a Claude Code session can read it from the
branch. Delete this file when the work is merged. Read first: README › Event text (the spec), ROADMAP § 14 (steps),
and if you can, the Project doc `claude/event-text-proposal.md` (decisions and reasons). Matthew's preferences: plain
language, defaults with reasons, collaborate before big assumptions, tools not methods.

## State
- Branch `event-text` (on main 4ff7b4b; not merged, not live).
- `src/core/event-text.js`: the printer. `eventText(project)` = the whole app as text; `eventLines(events, screens)` =
  one sheet; `screenEventText(project, screen)` = one screen's events. Not wired into the editor yet, so `index.html`
  is unchanged.
- `tests/event-text.test.js`: prints every sample, every lesson fixture region and the v1 fixture; frozen text in
  `tests/fixtures/v1-project.events.md`; round trip is a `test.todo`. 217 tests, all passing.
- Wording reuses `itemText` from `core/sheet-text.js` (the lesson-check sheet text), so blocks, sheet text and event
  text say the same thing.

## Decided with Matthew (don't reopen without him)
- Sections `# App <name>`, `# All screens`, `# Function Name(params)`, `# Screen Name`; `---` printed between
  sections, optional when reading.
- An event is a heading of its conditions joined by " and " (no "When"); actions are `- ` lines; a sub-event is one
  more `#`. `Always` = no conditions; `Else` / `Else, <conditions>`. Headings, not indents (robust); the text view shows
  them indented and coloured.
- Whole app: settings only when not default (`size: phone`, `level: 2`, `camera: on`, …),
  `uploaded picture/sound/page <name>`, `variable`/`list`/`table` lines (`(remembered)`), table rows as an indented
  Markdown table; objects `- Name: kind "text"; x: 24; y: 216; width: 342; height: 48; prop: value`, object variables and copies as indented
  `- variable …` / `- copy …`.
- Object properties (the place too, as `x`, `y`, `width`, `height`, so each can be set alone) are `name: value` pairs, like CSS declarations (`; hidden: yes; colour: "#2f6fdd"; look: tick`), decided 13 Dec: one rule, any order when reading (after `Name: kind "text"`), printed in one standard order. A copy's own value is `variable done: 1`. No `{ }` around properties (Matthew asked, 13 Dec): one object per line already bounds them, like an inline `style="…"`, and `{}` already means a value in text.
- Places are optional when reading: an object without `x`/`y` is placed like Add object; without `width`/`height` it takes the kind's default size (`addObject`).
- Uploads: the text names them; the files stay in the app. Text alone gives "not found" placeholders, not errors.

## Next steps
1. **Show as text + Copy**: *done 13 Dec (commit efa15ef).* Matthew chose a Blocks / Text switch on the Events tab
   (option B) over a dialog, so the view never moves. Read-only; Level 4 or a lesson's `features.ui.text`; follows the
   open sheet (`sheetEventText`: screen, All screens, function), a Whole app tick, Copy (plain Markdown). Display in
   `ui/event-text-view.js`; browser test `tests/browser/event-text.test.mjs`. Step 3 makes this same view editable.
2. **Parser** `src/core/event-text-read.js` (no DOM): text → project.
   - Line kinds by position: section heading; `- ` straight under `# App` (settings, uploads, variables), under
     `# Screen` before the first `##` (objects), under `# Function` before any `##` (a plain action list); `##`+
     headings (events, depth = number of `#` − 2); `- ` after a heading (actions); an indented Markdown table under a
     `table` line.
   - Conditions and actions: match each catalog label as a template (`{param}` slots) against the line; try entries
     with the most fixed words first. Slots by type: object/variable/list/table/function/screen names, enumerations
     (operator, showhide `Show`/`Hide`, onoff, posSize `width`/`height`/`x position`/`y position`, sortdir phrases,
     key names from `KEYS`), `fields` (`a = x, b = y`) and `args` (`with a = 1, …`) split on commas outside quotes,
     brackets and `{}`; `expr` = the rest, checked with the expression parser.
   - Split a heading's conditions on " and " outside quotes and `{}` (expressions have no `and` operator); if a split
     fails to match, try fewer splits.
   - Known ambiguity: `Set X <word> to …` is setText / setSize / setInst / setColour etc. Prefer fixed words (`text`,
     `colour`, `picture`, `width` …); otherwise an object variable of that object. Use the object's kind and its
     instance variables when known.
   - Screens are referenced by name in text; give screens and objects new ids (`uid`).
   - Errors (red): can't read a line. Warnings (amber): unknown object/variable/screen name (reuse `meant()` from
     core/names.js), Else with nothing above, `validateSheet` problems. Return
     `{ project, problems: [{ line, level, message, fix? }] }`; a line that can't be read becomes a placeholder block
     holding its text (a new catalog entry, e.g. `unreadText`, that does nothing at run time and prints back exactly).
   - Turn the round-trip todo into a real test: for every app, `read(eventText(p))` equals `p` with ids, instance ids
     and default-valued keys normalised. Media `data` refs are kept by merging with the open project's uploads by name.
3. **Text tab** (after Matthew sees 1 and 2): Blocks / Text switch, check a line when the cursor leaves it or after
   ~1 s, indented and coloured display (amber conditions, blue actions, faded `#`, quoted text and `{values}`
   highlighted), switching with errors allowed (red placeholder blocks).

## Rules that still hold
- `npm install && npm run build` → commit `index.html` with every `src/` change; `npm test` (and
  `npm run test:browser` for UI).
- Pushing main puts App Builder live at tools.learningwaypoints.com/app-builder/. Ask Matthew before merging or pushing
  new features live. Work on `event-text`.
- Don't re-vendor App Builder into the tutorials for each change (re-records every clip); batch it, and whole-site
  publishes need Matthew's OK.
- If the frozen v1 text changes, that's a wording change: check with Matthew first.
- Ideas outside this work go in the issue log (Project doc `claude/app-builder-issue-log.md`), e.g. a hint on
  top-level events with no conditions ("This runs all the time. Add a condition, or use Every tick.").
