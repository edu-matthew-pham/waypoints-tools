# App Builder: taking over (29 Dec 2026)

For the next assistant working with Matthew. It covers where things stand and what isn't obvious from the code. **If this
and the code disagree, trust the code.** Read `../AGENTS.md` first for how Matthew works. Items marked *suggested* are
advice, not decisions.

## What it is
An event-sheet app maker (*when this happens, do that*) for prototyping apps. It began with Years 7–8, who are still the main
audience for the lessons. Since 28 December it's also for businesses and adults who want a full prototype they can build on. It's meant for any school. It's free for education; commercial use is by permission.

- **Release:** the number is in `src/version.js`. `README.md` › Versions says what each one added, and `NOW.md` says what's live, untested and next. https://tools.learningwaypoints.com/app-builder/
- **How it works, and every version:** `README.md`. **Plans and reasons:** `ROADMAP.md`. **The ideas behind the design:** `WHY.md`.
- **Lessons:** `edu-matthew-pham/waypoints-tutorials`, in `content/code/apps`, `data-apps` and `apps-features`. That site
  runs its own copy of App Builder, **2.70.0** (published 29 Dec). It's a separate copy, so it's behind this one until someone updates it.

## Where it's up to
**Read `NOW.md`.** It has what's live, what nobody has tried on a real device, and what's next. It's kept in one place so it can't disagree with itself.

Students have used App Builder in class, but there's no record of a class trying the newer lessons, "Guide me" or the Tests tab.

## Outstanding

**Needs Matthew**
1. **The things only he can try:** `NOW.md` › Not tested yet.
2. **Google sign-in** is still in Testing, so only people on his list can sign in, and only for a week at a time. Publishing it is his step: `plans/private-home-plan.md` › What it needs from Matthew.
3. **The audit page can disappear.** https://tools.learningwaypoints.com/app-builder/audit/ has a video of every guided step.
   On 22 Dec each push published the site twice, and the second one (GitHub's own) left the page out. *Likely* fix: Settings › Pages › Source: **GitHub Actions**. Not checked since.
4. **Drive sign-in for schools:** see `ROADMAP.md` › Sign in to save to your drive. Lessons mustn't rely on it; saving files works without it.

**Ideas, not commitments**
- **A zoomed-out view of an app:** still being explored. Matthew leans towards a Plan tab for the student's own notes beside a
  generated Summary. The Map's Data view and the use cases in the Spec export came out of the same thinking.
- **Tests:** record Wait steps; offer "doesn't show" when a recording stops; stand-ins for drawing, photos and dialogs, so those steps can have tests. Tests can't run code parts yet.
- **A testing lesson in Data apps** (parked): for example, test the search with no matches, a repeated artist and a new song.
- **AI assistants using App Builder directly, through MCP** (parked). It needs a small hosted server. The risk is that nobody
  reads the app, so changes should appear as blocks to accept. People would bring their own assistant.
- **Smaller:** yes/no table fields, align tools, map snapshots.

## Decisions to keep
- **No game engine, no Blockly, no built-in AI.** AI help is a prompt to copy out and an answer to paste back.
- **No App Builder accounts.** Work stays in the browser, in files, in a link or in the student's own drive.
- **No built-in table filter in lessons.** Students build one with For each, because that's the algorithm. Adults making prototypes have filters on Cards and Tables (2.89.0, Level 4).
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
4. Copy the other files that README lists, such as `player-shell.html`, `components/` and `python/`.
5. Run `npm run check-appbuilder` and `npm run validate`, and note the new commit in that README.
6. Ask Matthew before the whole-site publish.

## Report a problem
Options → Report a problem uses the shared Google Form destination in `shared/report/model.js`. Signed-out access, local reporting tests and a synthetic submission passed; Matthew confirmed the report arrived; school-network access remains to be checked. See `site-builder/plans/report-a-problem-plan.md` from the repo root. Run both builders’ tests after shared changes.

**Options → Suggest an idea** uses the same window with two questions, its own form (`ideaPrefilled` in `model.js`) and its own private sheet. It sends only what's typed, the tool and its version. It isn't offered in a lesson.
