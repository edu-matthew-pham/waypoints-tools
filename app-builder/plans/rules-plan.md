# Rules: an app's logic, easy to read

## Where it's up to (31 December 2026, Sydney time)
**Not approved. Mock-up only: don't build it until Matthew says yes.** Computed values came out of the same thinking and are live (2.75.0).
Mock-up: `rules-mockup/index.html` (open it in a browser). To rebuild it: `node build.mjs ../../..` in `rules-mockup/source/`, which also checks it against App Builder's own code and writes `index.html` there.

## What he wants
- "make app logic easier to write and understand that actually links to code written, so we're aiming for better than a comment".
- "holistic overall structure and logic of an app that should be readable and accessible".
- Things that are always true get their own section, "expanded into viewable events", with other events separate, and behaviours in the same place.
- An "English translation summary can be automatically generated from text form".
- "event actions (conditional or triggered rule) and declarative state (always rule) or not quite".
- "Is there an easy way to edit and configure both within our event system?" Both means filters and rules.

## What the mock-up shows
Rules are blocks in the event sheet, above the events, with underlined parts to tap and change, and **+ Add rule** beside + Add event. It includes both kinds of filter from `filters-plan.md`. Blocks, Text and English are three views of one sheet. Putting rules in the sheet was an assistant's idea, not his decision.

## Not settled
- **The names:** Rules, Always, When…, English, Summary. *Always* already means an event with no conditions, so it would mean two things.
- **The layout:** "Always and When…", or "Rules, then Events".
- *Must be filled in* fits neither Always nor When.

## Found by trying it
- Fixed patterns, with no AI, gave all 66 behaviour lines in the test apps a sentence. Events were harder: 40 of 206 lines in the café app read awkwardly, and so did 14 of 61 in the bakery app.
- Event blocks already have English labels. Behaviours have none that fill in their settings.

## Older versions, in `rules-mockup/earlier/`
- `plain-english-page.html`: the same idea as a page of its own.
- `rules-page.html`: a page listing the app's computed values, behaviours and events. He wasn't sure what it was for, and agreed to go "one step at a time", with computed values first.
- `rules-that-make-events.html`: App Builder writes the events from blanks people fill in. Parked, as computed values leave fewer events to write.
