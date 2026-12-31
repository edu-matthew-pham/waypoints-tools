# Rules and filters in the event sheet: plan

**Status: approved to build Stage 2 after Stage 1 (Filters) merges.** Open `index.html` in a browser to try it. It's one page with no server.

## Where it's up to (31 Dec 2026, Sydney)

- Layout and names decided by Matthew (31 Dec 2026). Stage 1 (Filters + `lists:`) is built on `app-builder-filters`; Matthew approved merging it once both CI runs pass and then starting Stage 2 (Rules & How it works in the event sheet). Both runs passed on 801b3e12; main has since changed, so both workflows must pass again.
- The mock-up works on a phone and is up to date with earlier decisions.

## Decided by Matthew (31 Dec 2026)

- **Layout:** **Rules, then Events** (two sections), with a quiet cross-link (`Also has 1 event ↓` / `Also has a rule ↑`) when an object has both a rule and a custom event, to mitigate button behaviours sitting apart from button events. Turned down: one page of Always and When… (clashes with App Builder's existing `Always` event).
- **Names:** Section heading **`Rules`** (with `+ Add rule`); reading view tab **`How it works`** (turned down: `English`, `Summary`, `Overview`); Cards/Table setting **`Lists rows from table`** in Design, **`lists:`** in text (still reading `shows:` for older apps), and **`Lists rows…`** in Rules (turned down: `Has a card for each row…`, which doesn't fit Tables). In prose, "self-updating text" is fine.

## What it is

One event sheet with two kinds of block. Rules (computed values, filters, Texts that keep themselves up to date, form behaviours) sit above the events you write. Underlined parts are tapped to change them, with pickers. **+ Add rule** sits beside **+ Add event**. A rule on the sheet is the same thing as the setting on its column, Cards or button, never a copy. Each rule opens to its text and to the events that would do the same job. **How it works** is a view for reading, made from the text by fixed patterns, with no AI.

It includes both filters from the filters mock-up: the one the maker sets, always on, and the controls people use.

## Decided by Matthew

- Declarative things get their own section, "expanded into viewable events", with other events separate. Behaviours belong in the same place.
- Filters and rules should be easy to edit within the event system.
- A name has to say what it is. "Is hires just a text variable?" So: "the table hires", "the column status", with App Builder's own icons.
- "Shows" was ambiguous. Read from his "Yes I think": Cards **list** rows, a Text **displays** its words, and Show and Hide mean visibility only.
- The text form can change to match. `shows:` becomes `lists:`, and the setting **Shows table** follows. The reader must still accept `shows:`, so older apps open.

## Open questions for Matthew

1. Layout: **Rules, then Events**, or one page of **Always** and **When…**? Claude leans to the first, because "Always" already names an event with no conditions.
2. Is changing and adding rules this way easy enough to build?
3. Names for the rules section and the reading view. Rules and English are placeholders.
4. The exact words for the setting. The mock-up says "Lists rows from table".

## Known problems

- "Lists" is close to App Builder's List object and list variables. "Has a card for each row" is in the mock-up as another choice.
- There's no icon for a column in App Builder. The one here was drawn for the mock-up.
- In the tool hire app, `hires` (table), Hires (screen) and Hire (screen) are easy to mix up. The kind words help.
- "Must be filled in" is always a rule but is only checked when Save is pressed, so it fits neither Always nor When.
- The sheet gets long in a big app.
- English reads badly for formulas inside formulas and for `table[place].column`. In the test apps, that's 7 of 45 event lines for tool hire, 40 of 206 for the café and 14 of 61 for the bakery.

## If it's approved, where to start

- Reading and writing `shows:`: `src/core/event-text.js` (`case 'source'`) and `src/core/event-text-read.js` (`case 'checks': case 'shows'`). The Design label is in `src/views/design.js`. Update the AI instructions and `event-core/LANGUAGE.md` too.
- Filters come first, as rules on the sheet need them. In `shows: hires where …`, keep `where` as its own setting, because the source is used as the table's name in many places.
- Behaviours need one sentence pattern each. `PAT` in `core.js` has one for all 13.
- Event blocks already have English labels, in `src/core/catalog.js`.
- `src/core/behaviour-events.js` already gives the events for the form behaviours. Must be filled in and Checks form have none.

## Files

`page.html` and `core.js` are the source, and `build.mjs` makes `index.html`. The build also checks that the text and the equivalent events read back in App Builder without errors, after taking out the parts that aren't built yet.

## Why he wants it, in his words

- "make app logic easier to write and understand that actually links to code written, so we're aiming for better than a comment".
- "holistic overall structure and logic of an app that should be readable and accessible".
- An "English translation summary can be automatically generated from text form".

## Older versions, in `earlier/`

Kept for their ideas. Don't build from them.
- `plain-english-page.html`: the same idea as a page of its own.
- `rules-page.html`: a page listing an app's computed values, behaviours and events. He wasn't sure what it was for, and agreed to go "one step at a time", with computed values first. Those are live (2.75.0).
- `rules-that-make-events.html`: App Builder writes the events from blanks people fill in. Parked, as computed values leave fewer events to write.
