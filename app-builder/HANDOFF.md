# App Builder: taking over (22 Dec 2026)

For the next assistant working with Matthew. It covers where things stand and what isn't obvious from the code. **If this
and the code disagree, trust the code.** Read `../AGENTS.md` first for how Matthew works. Items marked *suggested* are
advice, not decisions.

## What it is
An event-sheet app maker (*when this happens, do that*) for prototyping apps. Years 7–8 are the main audience, not the
ceiling. It's meant for any school. It's free for education; commercial use is by permission.

- **Release:** 2.68.0 (Plan it first, after 32 trial plans: names such as Item and Time are kept, and lists and choices are matched better; before it, 2.67.0: Plan it first reads real AI plans better, and its instructions are tighter; before it, 2.66.0: Google Sheets: the new name for Online data, which an AI can now use in a new app, with `Open sheet for songs` and the Band Song List template; before it, 2.65.0: Plan it first, in Create with text / AI: agree what the app does and its screens, make them, then add the logic a job at a time; before it, 2.64.0: Update my site: an app opened from Site Builder goes straight back into it; before it, 2.63.0, Rearrange on phones; before it, 2.62.0: Google Form answers come into an app, and cards grow for long words; before it, 2.61.0: My apps, a private home for someone's own apps; before it, 2.60.1: a guide for adults, `make-with-ai.html`, linked from Create with text / AI; before it, 2.60.0: Create with text / AI asks a few short questions, and says what won't work; before it, 2.59.1: a function that changes a variable can be used on a card without freezing; before it, 2.59.0: Sensors: a micro:bit V2 and a phone's own, with the Cool Room Log template; before it, 2.58.1: each app keeps its own records, and a changed app's new link offers the ones from the link before; before it, 2.58.0: Calendar, Formatted text, QR code and Scanner, with the Hire Desk template; before it, 2.57.0: Print makes an invoice, a quote or a receipt; before it, 2.56.0: buttons that start an email, a call or a text message, and money and dates in words; before it, 2.55.0: How-to, step 3: an AI voice; before it, 2.54.1: fixes from making five business apps from text alone; before it, 2.54.0: Pause, Carry on and Stop for reading aloud; before it, 2.53.0: the Code box: people write, run and check code or a web page in an app; before it, 2.52.0: How-to, step 2: Record a video; before it, 2.51.0: the Receipts to Expenses template, in place of Mark a Class Set; before it, 2.50.0: code parts: a function in Python or JavaScript that events run; before it, 2.49.0: How-to, step 1: a script that plays in the app, plan in `plans/how-to-videos.md`; before it, 2.48.0: the outside world: maps, speech, opening a CSV or text file, data from websites; before it, 2.47.0: A 3D viewer and seven more ready-made components; before it, 2.46.0: AI chat and many pictures at once; before it, 2.45.0: Can be reordered; before it, 2.44.0: Cards you design; 2.43.0: Progress bar and Photo gallery; 2.42.0: On every screen, Menu and Go back; before it, 2.41.0: event text for ready-made parts' settings; before it, 2.40.0: forms: Tick list, Must be filled in and Checks form; before it, 2.39.0: a table's rows in the maker's own Supabase project; before it, 2.38.1: Duplicate copies what's inside a container; before it, 2.38.0: labels and kinds for a Text input: long answer, number, date, time; before it, 2.37.0: Ready-made components in Add an object; before it, 2.36.0: templates grouped by topic, and a Make a Tune template; before it, 2.35.0: events can change a Piano's instrument, and Jam Pad uses the Piano; before it, 2.34.0: Suggest an idea; before it, 2.33.0: Flips, a behaviour for cards with a front and a back; before it, 2.32.0: a playable Piano in Music; before it, 2.31.0: Music is one extension, where Synth & Drums, Web MIDI and MIDI Instruments were three; before it, 2.30.0: a pretend users template; before it, 2.29.0: ALL or ANY of the conditions under a trigger; before it, 2.28.0: each name on the event sheet has the icon for its kind, from `src/ui/target-icon.js`; before it, 2.27.0: names say what a part is for, then what it is, in the templates, samples, help and AI instructions; before it, 2.26.0: If, Else if and Else are labels on a line that joins one decision; before it, 2.25.0: a blank number stays blank; before it, 2.24.0: average, and Show the steps; before it, 2.23.0: what a condition or action is about has its own cell on the event sheet, as in Construct; before it, 2.22.0: Snaps to grid; before it, 2.21.0: four behaviours that are shortcuts for events, and Show the events; 2.20.0, behaviours, starting with Draggable; before it, 2.19.8, messages, the guide and the AI instructions say condition, not check; before it, 2.19.7, Extensions shows on lesson pages; before it, 2.19.5, the AI instructions and the app spec use Site Builder's new name, Events; before it, 2.19.4, recordings are kept in exported apps, and three more templates remember; before it, 2.19.3, Flashcards by topic, and it talks to the page it's in; before it, 2.19.2, Field Guide talks to the page it's in, and a template can bring its own pictures; before it, 2.19.1, Linear Graph Explorer talks to the page it's in; before it, 2.19.0, Shuffle, sorting a list, `not`, Enable and Disable, Reset variables; before it, 2.18.0, the AI's instructions cover every feature, 2.17.1, fixes in reading event text, and 2.17.0, `After` under an event, on the shared event language), https://tools.learningwaypoints.com/app-builder/
- **How it works, and every version:** `README.md`. **Plans and reasons:** `ROADMAP.md`.
- **Lessons:** `edu-matthew-pham/waypoints-tutorials`, in `content/code/apps`, `data-apps` and `apps-features`. That site
  runs its own copy of App Builder, **2.8.7** (published 22 Dec).

## Where it's up to
The features planned for Years 7–8 are built. Checked on 2.8.6 and 2.8.7, 22 Dec:

| Check | Result |
|---|---|
| Unit tests | 425 pass |
| Browser tests | pass on GitHub |
| Guided steps in lessons | 44: 27 led all the way, 13 handed to the checklist as intended, 0 with problems (the audit puts the other 4 in neither group) |
| Open steps with "Guide me" | 102: 57 led all the way, 20 handed back, 25 with no button, 0 with problems |

**Not tested:** students have tried App Builder in class, but there's no record of a class trying the newer lessons, "Guide
me" or the Tests tab. The scripted student in the audit isn't a substitute. Touch and tablets, a full accessibility check,
and Wikimedia videos on Safari and iPad are also still to do.

## Outstanding

**Needs Matthew**
1. **The audit page can disappear.** https://tools.learningwaypoints.com/app-builder/audit/ has a video of every guided step.
   Each push publishes the site twice: "Publish site" (with the page) and GitHub's own "pages build and deployment" (without
   it). It has come and gone since 22 Dec. *Likely* fix: Settings › Pages › Source: **GitHub Actions**.
   `README.md` says it's already set that way, but the second publish was still running on 22 Dec.
2. **Review:** the lesson wording from the 9 Dec batch (the "why" lines and the split steps), and the behaviour tests in lessons.
3. **Drive sign-in for schools:** see `ROADMAP.md` › Sign in to save to your drive. Lessons mustn't rely on it; saving files works without it.

**Ready to do, with his go-ahead**
1. **Bring the tutorials site up to 2.9.6.** What differs is the "null" text in Properties, some error messages, and how a list shows a whole row, so *suggested*: do it with the next
   whole-site publish. The steps are below.
2. **Fresh audit videos.** They were recorded on 2.5.0. The audit runs every Monday morning (Australian time), or run "App Builder: tests"
   from the Actions tab with the audit box ticked.

3. **Try it on a real tablet and with a screen reader.** 2.8.7 fixed what axe and a simulated iPad found, on the main views, one dialog and
   the tutorial card. The other dialogs and all the object types haven't been checked.

**Ideas, not commitments**
- **Component picker, next step:** all eleven shared components are in it (2.47.0), with event text and AI instructions. Left: the tutorials' copy of App Builder. `ROADMAP.md` › Shared component picker.
- **A zoomed-out view of an app:** still being explored. Matthew leans towards a Plan tab for the student's own notes beside a
  generated Summary. The Map's Data view and the use cases in the Spec export came out of the same thinking.
- **Tests:** record Wait steps; offer "doesn't show" when a recording stops; stand-ins for drawing, photos and dialogs, so those steps can have tests.
- **A testing lesson in Data apps** (parked): for example, test the search with no matches, a repeated artist and a new song.
- **AI assistants using App Builder directly, through MCP** (parked). It needs a small hosted server. The risk is that nobody
  reads the app, so changes should appear as blocks to accept. People would bring their own assistant.
- **Smaller:** objects shared across screens, yes/no table fields, align tools, map snapshots.

## Decisions to keep
- **No game engine, no Blockly, no built-in AI.** AI help is a prompt to copy out and an answer to paste back.
- **No App Builder accounts.** Work stays in the browser, in files, in a link or in the student's own drive.
- **No built-in table filter.** Students build one with For each, because that's the algorithm.
- **One taught way for each thing,** even where others work: `{}` to put values in text, counting from 0, `Songs[0]`, `Results.clickedItem`.
- **An event's words follow `../event-core/LANGUAGE.md`,** the standard Site Builder follows too. New wording goes there first. A block's `label` stays as it is, as the lesson checks read it; `says` is for other words in the Add menu and the dialog, `src/core/block-cells.js` has the event sheet's two cells, and `was` is an older line that still reads.
- **Event text** uses headings for nesting. It lists its errors and makes no app if a line can't be read.
- **One-way bindings only,** and no "show as React/Vue/Svelte" view.
- **Lessons belong in the tutorials repo.** Guided tutorials read the same lesson file as the web page: one source.
- **Levels reveal features in place.** The plain address opens everything (Level 4); lesson links set their own level.
- **Both compare blocks stay.** Removing one would break lessons and saved apps for little gain.
- **Old saved apps must still open** (`tests/v1-compat.test.js`).

**Guided steps**
- **Guide only the new idea.** Every build step sets `guide:` to `locked`, `guided` or `open`. Known moves are `open`, with help on request.
- **Open steps tick on behaviour, not wording,** so any working route passes. Add a `how:` rule only when the method is the point.
  Steps a test can't judge (looks, devices) keep text rules.
- **"Guide me" only adds** events, conditions, actions, and the variables, lists and objects they need. It hands back for
  functions, removing things and most Features lessons. That's by design; don't chase every case.
- **Guidance is fragile.** Name the known pitfalls in any plan that touches it, and run the lesson audit afterwards.

**Students' own tests**
- They start as messy sketches in the student's own words, then become runnable by recording or typing.
- Recording offers what changed with nothing ticked: the student decides what *should* happen.
- **No "make the events my tests need" button.** It would skip the thinking.
- The Map's Screens and Data views are always drawn from the app and never edited into events.
- The order test table → flow → data flow diagram is deliberate: concrete to abstract.

## Working on the code
In `app-builder/`:

```
npm install
npm test
npm run build                      # rebuilds index.html, the guide and the teachers page: commit them
npx playwright install chromium    # once
npm run test:browser               # about 15 minutes; set CHROMIUM_PATH to use an installed Chrome
npm run audit:lessons              # the published lessons
node tools/lesson-audit.mjs --content <tutorials>/content [filter]     # a local copy of the lessons
node tools/lesson-tests.mjs --content <tutorials>/content --coverage   # the behaviour tests in lessons
node tools/progress-audit.mjs --content <tutorials>/content            # can a student always move on?
```

- **A release:** change `src/version.js`, add a line to `README.md` › Versions, build, test, merge, then check the version at the foot of the live page's left panel.
- **Layers:** `src/core/` must not import `src/edu/` (a test checks this). The engine is in `../event-core/`, shared with Site Builder.
- **`ownTestWords` is copied in both repos.** Change `src/edu/` here and `tools/lesson-core.mjs` in the tutorials together.
- **Five embed template tests can fail on a locked-down machine** and pass on GitHub: image hotspots, lever labelling,
  materials estimator, probability trials and reading analysis. Trust GitHub's result.
- **`progress-audit` flags one step wrongly:** the reaction timer's "wait, then NOW!". It ticks when a student does what the step says.
- **Tags:** Claude's sessions couldn't push tags, so some versions have none. 2.8.5 is commit `c34e272`.

**The 2.8.5 bug, as a pattern to watch for:** the guide's `input` listener ran before the dialog's own check, so it saw Add still
greyed out and gave up. When the guide reads a control's state after typing, let the control's own handlers run first.

## Updating the tutorials site's copy
The full list is at the top of `playground-appbuilder/README.md` in the tutorials repo. In short:
1. Copy in `index.html`, `sounds/`, `auth.html`, `privacy.html` and `tools/app-steps.mjs`.
2. Keep that copy's one local change: the trainer's base URL is `https://tools.learningwaypoints.com/trainer`.
3. Rebuild `sheet-text.mjs` and `behaviour-tests.mjs` from the same commit.
4. Run `npm run check-appbuilder` and `npm run validate`, and note the new commit in that README.
5. Ask Matthew before the whole-site publish.

That repo's `CLAUDE.md` still says it has App Builder 2.3.0. Its `playground-appbuilder/README.md` is right.

## Out of date in the other docs
- `README.md` › Not done yet: mostly built since. Check the code before starting anything on it.
- `ROADMAP.md` › Suggested order: nearly all built.

## Report a problem
Options → Report a problem uses the shared Google Form destination in `shared/report/model.js`. Signed-out access, local reporting tests and a synthetic submission passed; Matthew confirmed the report arrived; school-network access remains to be checked. See `site-builder/plans/report-a-problem-plan.md` from the repo root. Run both builders’ tests after shared changes.

**Options → Suggest an idea** uses the same window with two questions, its own form (`ideaPrefilled` in `model.js`) and its own private sheet. It sends only what's typed, the tool and its version. It isn't offered in a lesson.
