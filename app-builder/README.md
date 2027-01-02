# App Builder

**Taking over this tool? Start with [`HANDOFF.md`](HANDOFF.md).**

A small, no-event-cap tool for prototyping simple apps (Years 7-8). Apps are Web page (800×600) by default;
each project can switch to Widescreen (1200×720) or Phone (390×700), with optional scrollable page height per screen
(up to 3000 px). The stage scales down to fit the window. Screens, buttons, text and
inputs, driven by an event sheet: *when this happens, do that*. Runs in the browser, no accounts, no server.

**Use it:** https://tools.learningwaypoints.com/app-builder/  (one self-contained `index.html`; Chrome, Edge, Firefox, Safari)
**Blocks guide:** https://tools.learningwaypoints.com/app-builder/guide/  ("Blocks and event text", built with it; below)

    cd app-builder && npm test      # unit tests: the interpreter, education layer, files, links (node:test, no browser)
    npm install && npm run build    # rebuilds index.html from src/ (esbuild bundles app.js, style.css is inlined)
    npx playwright install chromium # once, for the browser tests
    npm run test:browser            # browser tests: real Chromium, files from disk (tests/browser/)
    node tools/hand-checks.mjs --device iphone   # the real-device checklist, done by a script and filmed
    npm run audit:lessons           # every published lesson, guided: a student who only follows the ring
    HEADED=1 SLOWMO=300 npm run audit:lessons water   # watch it in a browser window, slowed down, one lesson
    python3 -m http.server 8080     # run locally from the repo root, then open /app-builder/

`src/` is the source; `index.html` is built from it (`tools/build.mjs`) and committed, so the site needs no build step.
Rebuild and commit `index.html` with every change to `src/`. The same build writes the guide, `guide/index.html`.

## Make an app with text or AI (16 Dec 2026)

For teachers and makers who want a first version fast. No AI is built in: App Builder writes a prompt, you use whatever AI
your school allows, and App Builder checks the answer before it becomes an app. Nothing is sent anywhere by App Builder.
Shown at Level 4 on the plain address; hidden in guided tutorials, on locked lesson links and below Level 4. Plan and
reasons: ROADMAP § 17.

1. **Open the AI dialog.** Click **AI** in the top bar. Choose **Start a new app** (or **Edit this app**, which adds the
   current app's event text to the prompt, so a template can be the starting point). Describe the app, pick the screen
   size and theme, and tick any **extensions** it should use. Leave **Allow custom HTML Embed** off unless the app needs a
   widget the blocks can't make: Core blocks come first, then extensions, then Embed, and an app with an Embed can't be
   shared as a link.
2. **Answer the short questions** under the description, if you like (a new app only): who will use it, on what, whether it holds
   anything private, and whether it should do anything while closed. Where App Builder can't, it says so there and says what
   happens instead. The answers go into the prompt. Then **Copy prompt**, paste it into your AI chat. The prompt lists exactly the blocks, objects and layout (Container, Tabs)
   this version of App Builder has, with a worked example.
   For a new app there are two buttons: **Plan it first** (next section) and **Just build it**, which is this prompt.
3. **Paste the reply** into tab 2, **Paste & build**, and press **Read it**. Every line is checked. A line it can't read
   is listed with its number and a hint ("did you mean…?"). **Copy errors for AI** puts that list on the clipboard to paste
   back into the chat; one round usually fixes it. Older-style lines still read, with a note and **Fix these**.
4. **Make the app.** The app you had goes into **Recent**. Check it on the Design, Events and Run tabs and change it by
   hand: the blocks are the same ones a lesson uses.
5. **Share** (see below), or **Save** to keep an editable file.

**Google Sheets (24 Dec 2026, an extension, off by default; called Online data before 2.66.0).** A table can read a Google Sheet that anyone can open: turn on
**Options › Extensions › Google Sheets**, then choose **Rows come from: A Google Sheet** on the table. Rows load when the app opens
and on **Refresh**; if Google can't be reached, the last copy shows with its time. The app can't change a sheet's rows. The sheet's
address stays out of AI prompts, event text, the spec and problem reports, but is inside play links, saved files and exports. A new app's
prompt offers it since 2.66.0, and the person connects their own sheet afterwards. Everything about it: `plans/online-data-plan.md`. Code: `src/core/online-source.js` (links, answers, rows),
`src/online-loader.js` (asking Google), `src/ui/online-setup.js` (setup), `rowsFrom` in `src/panels/side.js` (the setting).
The **Supabase** extension keeps rows in the maker's Supabase project, where people sign in. Each table is private to each person, private with an organiser who sees everyone's (and can lock once they’re sent, and stay hidden from the organiser until then), linked to a table like that and following its rules, or shared: `plans/supabase-plan.md`.

If you are learning to build apps, ask the AI to guide you step by step rather than build the whole app: the dialog says
the same. For the same reason, **Tutorials** stay AI-free.

**Share & export.** **Save** keeps the editable file (`.app.json` / `.app.zip`, or your drive). **Share** is for finished
output. At Level 4 it has three tabs:
- **Link:** `#play=` (anyone can run it) and an editable-copy link, with an optional class starter (`?level=`, `lock=1`).
  Apps with their own pictures, sounds or Embed pages don't fit in a link; the tab says so and points to the next one.
  Open **Embed in a website** to copy the embed URL for Google Sites (Insert → Embed → By URL), or HTML iframe code
  with adjustable width and height in pixels. The defaults are the project's device dimensions; resizing the iframe
  scales the original app without changing its design. Embedded play links have a compact bar with Restart, Full screen
  (when allowed), Open app and Open a copy in App Builder. The latter still opens an independent editable copy. The
  website controls fullscreen and pop-up permissions; browser storage may be partitioned or blocked inside embeds.
- **Web app (.html):** one file that runs the app anywhere (a school site, GitHub Pages, double-click). It holds a play-only
  copy of the player (`player-shell.html`, built by `npm run build`), your app, and a small "Made with App Builder" link.
  Built-in sounds and Pattern Trainer models load from tools.learningwaypoints.com, so those need the internet. **Open…**
  can read an exported `.html` back in if the editable file is lost.
- **Spec (.md):** a readable description of the app (screens, a Mermaid flow chart, tables and variables, the event text,
  Embed code) to download or copy, plus **Copy Dev / AI handoff** to hand it to a developer or an AI coding tool, for
  Vanilla HTML/JS, React, Python or a plain brief. Not a code export: use the web app for something that runs as is.

On locked lesson links and below Level 4, Share is the plain link dialog, with the same optional embed fold.

**For AI tools that can run code** (Claude Code, Codex, a chat with a code sandbox): `checker.mjs` (built beside
`index.html`, Node 20+, no install) checks event text and runs it headless:

    node checker.mjs app.md --click AddButton --type Name=Sam --advance 1000 --json

It also looks at the layout and uses the app by itself, as the AI window's **Read it** does (`src/core/layout.js`, `src/core/try-app.js`):
what it finds is in `problems`, and makes it a FAIL. The options add steps of your own.

It prints PASS or FAIL, errors with line numbers, and afterwards the variables, object text and toasts; exit code 0 is a
pass. Source: `tools/check-app.mjs`; tests: `tests/check-app.test.js`.

**Testing the prompt.** `tests/evals/`: five app ideas (`cases.json`) and a runner. `node tests/evals/run.mjs prompts`
writes the prompts; give each to a model, save its reply as `<id>.md`, then `node tests/evals/run.mjs grade <folder>`.
A reply passes if it reads with no errors and runs headless with no runtime errors. Replies from the two runs in the
roadmap are in `tests/evals/replies/`, and `tests/evals.test.js` checks the grader against them. Run it again after
changing `src/core/ai-prompt.js` or adding blocks. The grader checks that an app reads and runs, not that it does what was
asked.

**Testing Plan it first.** `tests/evals/plans/`: twelve business ideas, some vague, with answers worked out by hand. Its runner
(`node tests/evals/plans/run.mjs prompts|next|grade <folder>`) writes each message, then checks whether the plan asks first when it should,
stays small, gives the right answers, tries its own warnings and says what can't be done, and whether the finished app gives the same
answers. Keep each model's replies in their own folder in `replies/`. It doesn't call an AI, and can't check sums in numbers the AI
made up until there's an app to run them in.

Code: `core/ai-prompt.js` (prompt, Embed fences, error text), `ui/ai-create-dialog.js`, `ui/paste-text.js` (the paste and
check panel, also behind **New app from text…**), `core/spec-export.js`, `standalone-export.js`, `standalone-player.js`,
`ui/share-dialog.js`.

### Plan it first (2.65.0)
Plan and reasons: `plans/design-first-plan.md`. The rules are in `src/core/app-plan.js` (pure), the picture in `src/ui/plan-view.js`.
1. **Plan it first** copies a short prompt. The AI may ask up to three questions, then writes a plan: `# Plan <name>`, a `## Screen <name>` for each
   screen with lines starting List, Tap, Button, Text input, Dropdown or Text (the names App Builder gives its parts), and `## Saved` with two made-up examples of each thing. A button says only
   what it does: `goes to Set list`, `saves to songs`, `removes from songs`.
2. **Paste the plan** into the same box as an app. It's drawn as rough screens that can be pressed, and as what's saved. `planGaps` points
   out what doesn't join up, such as nothing adding to a list, and **Copy these for AI** sends that back. Reading a plan never fails: names match
   whatever their capitals, and a line it doesn't know is shown as words. A Dropdown can take its options from something saved (`Dropdown Tool: from tools`).
   A List that isn't under Saved, and that nothing saves to, is one the app works out, such as late orders: its picture and starter borrow rows from the
   saved table most like it (`of`), and nothing asks where it's kept.
3. **Make these screens** (`starterText`) makes a real app with no AI: the screens, the example rows and the ways between screens. It opens on the
   Map. The plan is kept in the saved file as `project.plan`, and left out of links and event text.
4. **Add the logic with my AI**, on the Map and in the AI window, is **Edit this app** with the plan and what to do in it (`logicGoal`).
   **One job at a time:** each job under How people use it can be asked for by itself, so the person tries it and understands it before the next. That's
   the suggestion when a plan has two or more; **Everything left** is there too. `planJobs` (`src/edu/plan-howto.js`) says which jobs are done: it can be followed in the
   app, and what it saves or removes is there. `checkPiece` checks the reply: only that job, and anything that worked before and doesn't now, count as wrong.
5. When the app comes back, `checkPlan` lists what's in the plan and not in the app: screens, ways between them, what's kept, and whether a screen can
   add or remove rows. It can't tell whether a sum is right, or whether a button does the right thing: the `See` steps (7) check the answers the plan gives. **Forget the plan** on the Map stops the check.
6. **How people use it.** The plan ends with `## How people use it`: one to three jobs, each with steps such as `Tap Tue 9 Feb`, `Press Add a song`,
   `Type Night Owl in Song` and `Choose G in Key`. `planGaps` follows them on paper, so a step with nowhere to happen shows up before anything is made.
   `planHowto` (`src/edu/plan-howto.js`) runs the app and finds each step on the screen it's on by then, by the words people see, so the same steps play
   on the starter screens and in the finished app, whatever its objects are called. They become the app's **How-to**: **Watch it being used** on the Map
   plays them, and a video can be recorded once the app is finished. On starter screens nothing is saved, so a job that taps something it has just added
   stops there. When the logic comes back, a job that can't be followed is listed with what's missing. A How-to someone has changed themselves is kept.
7. **What it does for you.** The plan opens with `## What it does for you`: one to four things the app works out, warns about or saves a job on, each with an
   example in real numbers. Matthew worried that apps made this way are "just fancy way to structure data in inputs and forms". The AI asks what to take off the
   person's hands before it plans screens, and says so if a spreadsheet would do. `planGaps` points out a plan with none, and one no screen shows. A step such as
   `See $260 in Total to collect` is looked for in the finished app, so a wrong sum shows, with what the app says instead. **Just build it** asks for the same
   kind of usefulness, without the check.
8. **What's missing.** Under the plan, and again under the finished app, the AI writes `Missing from App Builder:` and lists what the idea needed that isn't
   here, and what it did instead. Every prompt for an app asks for it, Site Builder's too. It's for the person to read: `withoutMissing` (`src/core/idea-check.js`)
   keeps it out of the app when a reply is copied without its code marks. Tests: `tests/missing-parts.test.js`.

## Lesson links

Add these to `https://tools.learningwaypoints.com/app-builder/`:

| Link | Opens |
|---|---|
| `?sample=tracker` / `?sample=tracker-start` | Practice tracker: finished / design only (no events or variables) |
| `?sample=chores` / `?sample=chores-start` | Chores checklist |
| `?sample=water` / `?sample=water-start` | Water tracker |
| `?sample=journal` / `?sample=journal-start` | Values journal |
| `?sample=creatures` / `?sample=creatures-start` | Creature stats |
| `?sample=goal`, `?sample=copies` | Other samples (`music` and `practice` still work) |

Combine with `&level=2` (blocks offered), `&allow=onClicked,addTo,setText` (a lesson's own block list) and `&lock=1`
(hides the level switch and Templates button). Example: `?sample=water-start&level=2&lock=1`.
With no lesson link (the plain address, or **New**) everything is offered (Level 4), like a MakeCode or Construct
playground; a lesson link sets its own level. Embedding, stable labels and project reports: ROADMAP.md › Automation hooks.

Each lesson link keeps its own saved work in the browser, so students carry on where they were; **Start again**
(press twice) reloads the original. Save/Open still work for handing in a file.

## Guided tutorials (1.1)

`?lesson=code/apps/practice-tracker` opens App Builder with a step card beside the editor, read straight from that
Waypoints lesson as published on the tutorials site (`<lesson>/source.json`, the file Create's "Make your own version"
reads: `lesson.md` plus `app.json`), so the lesson stays the one source. `?tutorial=<url>` does the same for a lesson
page's address, a `source.json` or a `lesson.md` on learningwaypoints.com, the tutorials repo on GitHub, or localhost
(handy while writing one). With neither, nothing changes.

From the lesson it takes each build step (a `## Step` whose step block has `try: { playground: appbuilder, keep }`;
`### Tasks` become steps of their own) and shows:
- **the step's text**, as on the website (simple Markdown, built as text, never as HTML);
- **a tick** when the step's `check: { type: code, rules }` passes on the sheet text (the lesson page's rules: contains,
  event, lacks). Ticks are worked out from the whole project after every change, so racing ahead ticks later steps and
  undoing un-ticks. Steps without a code check just say "choose Next";
- **an amber ring** on the control to use next, following the lesson clip's clicks and typing in order, with the clip's
  caption beside it. It moves on when the student uses that control; if the control isn't showing, it points at its tab
  or at the control that opens it;
- **Try it ticks** from the clip's `expect:` lines on the running app (preview or Run tab): once the step is built, the
  ring points at what to click in the app, and the tick comes when the app shows the clip's value or the object changes
  from how it was designed (students type their own numbers, not the clip's);
- **watching variables:** then, if the step's text names a variable in bold or italics (*minutes*), the ring points at
  its live value on the left (or at the Events tab, since values show only while the app runs);
- **Try the finished app:** an App Builder step before the build starts, with its own starter, becomes step 1 with an
  "Open the finished app" button: it runs in a player over the editor, so the student's own app is never swapped.
  Its "Start building" button closes it and moves on.
- **Still to do:** while a step is being built, its check is listed in plain words (a Text input, a Button called
  SaveButton…), each ticking as it's done. For objects the ring follows this list rather than the clip, which may add
  them in another order: Add object, the right tile, then renaming the newest default-named one (Button1 → SaveButton).
  Missing variables come next ("Make a variable called Goal, starting at 8"), since a clip's expressions may use one
  the text asks for. A clip move to another screen comes before both. For events the clip leads: its typing shows
  "Type: …", a dropdown it sets by a letter shows "Choose: …", an Escape it presses points at Cancel, and a dialog it
  finishes with Enter points at Done. The ring scrolls its target into view. When the clip has shown its part and the
  step's text has the rest, the ring points at what's left on the checklist (never at Add event, which would add
  empty events);
- **Step done:** when a step is complete, a green "Step done! Next: …" banner (with its own Next) and a glow; if the card
  is hidden, its Tutorial button turns green. Back and Next stay pinned at the bottom of the card;
- **Stuck?** (closed until opened): the clip's captions as a short how-to, and "Watch how it's done", the lesson's own
  video of that step (`clips/step-N.mp4` beside the lesson page on the tutorials site; only for lessons opened from there).

**Locked while guided (1.17, 2 Dec 2026):** while a step is being built and the ring points at a control, that is the
only thing that works: the rest is dimmed and ignores clicks and keys. A box takes Enter or Tab only once it says exactly
what the lesson types; after a slip the bubble says "Not quite" and offers **Copy**. A dropdown set to anything else goes
back. The card always works, and hiding it (✕) lifts the lock. When the clip has shown its part and the step's text asks
for more, there is no ring and no lock: the card says **Your turn** and gives one thing at a time, in the check's order
(an event one part at a time). A step is shown **a part at a time**, split at its clip's captions, with its opening
words kept and the whole text under "The whole step". (This replaces the Still to do checklist.)

**A step's `guide:` (1.18, 2 Dec 2026):** a lesson step (or task) can say `guide: locked` (the highlight leads the
whole step, locked; the lesson audit flags a locked step whose clip stops before its check is met) or `guide: open` (no
highlight, nothing locked: one instruction at a time, with **Show me** for the highlight on request) or `guide: guided`
(1.19: locked while the clip leads, then the student's turn, as described above). Every step should say (Matthew, 3 Dec
2026); not set is a fallback, treated as guided. `tools/lesson-audit.mjs --table <file.md>` writes every build step's setting and what a student
gets.

Back, Next and the step dots always work. The tutorial starts from the first build step's starter
(`app.json#start` beside the lesson), keeps its work and step in the browser under its own name, and uses the step's
level. The card can be moved to the other side (it also moves itself off whatever the ring points at), made smaller, or
hidden (a Tutorial button brings it back). On phones it's a strip along the bottom. Steps that aren't App Builder (a quiz) stay on the website. Code: `src/edu/tutorial.js` (reading the
lesson, ticks; no DOM, tested in Node against a copy of the practice tracker lesson) and `src/ui/tutorial-panel.js`.

**The list of tutorials** (1.8): a **Tutorials** button in the top bar (beside Templates; not on locked lesson links)
opens "Guided tutorials". The list comes from the tutorials site, `https://tutorials.learningwaypoints.com/appbuilder-tutorials.json`,
which its full publish generates from every lesson with an App Builder try box (courses in pathway order, lessons in
course order; shape `v: 1`, read by `parseTutorialList` in `src/edu/tutorial.js`). So new lessons appear by
themselves and App Builder keeps no copy. Lessons are grouped by course and unit, with "extra" for optional ones,
"started" for any with work or a step kept in this browser, and "open now". Choosing one opens it with `?lesson=`; the
app being built stays in this browser, as each tutorial keeps its own. Inside a tutorial, "Leave the tutorial" goes
back to normal building. If the list can't be loaded (no internet), the dialog says so; nothing else changes.
Since 1.9 the list shows in **sections**, one at a time as tabs (e.g. First apps, More apps, Data apps), so a long
pathway isn't daunting. A unit in the list may name its section (`"section": "First apps"`); units without one fall in
their course's own section. The dialog opens on the section you're in, else the last one you've started something in.

## Layout

    ../event-core/          the shared event-sheet engine (its README): runtime, formulas (expr.js), events and
                            their checks, functions, the All screens sheet, event text's shared parts. App Builder
                            passes in its catalog; Site Builder will do the same
    src/core/components.js  component registry (data): Button, Text, Text input, List, Table ...; categories, hints, defaults
    src/ui/component-ui.js  icons and how each component is drawn
    src/ui/object-picker.js tile picker for "Add an object"
    src/core/ready-made.js  ready-made components: adding one, its settings, the page made from them
                            (component-contract.js is copied from waypoints-components; ready-made-files.js is built)
    src/core/ready-made-text.js  the same settings in event text: writing, reading, and what the AI prompt says
    src/ui/ready-made-props.js  the settings form for one, and its event lines
    src/core/catalog.js     every condition and action: label template, params, one small function
    src/core/project.js     project JSON model and helpers
    src/core/runtime.js     Runtime: event-core's interpreter with App Builder's catalog, plus what its objects do
                            (user changes, lists and grids, media, drawing, dialogs, exports, MIDI, the model)
    src/ui/stage.js         draws items as DOM; design mode adds select/drag/resize; pick mode
    src/core/block-cells.js how each block shows on the event sheet: the name's cell, then the words
    src/ui/event-sheet.js   <event-sheet> custom element: edit | readonly, flash(id), pickobject event
    src/state.js            shared state + the few callbacks views use to talk to the shell
    src/history.js          undo/redo as JSON snapshots
    src/player.js           Player: runs project JSON in a container; only core/, event-core/ and the stage (a test checks)
    src/app-player.js       playApp(area, project): the player on its own; built to app-player.js (one file, below)
    src/run-engine.js       Runner: the editor's Player, adding live values in the sidebar + Problems panel
    src/edu/features.js     levels and lesson allow lists (the education layer; core only carries project.features)
    src/edu/tutorial.js     guided tutorials: a Waypoints lesson.md -> steps, ticks, pointers (no DOM)
    src/ui/tutorial-panel.js  the tutorial's step card and pointer ring
    src/panels/side.js      project tree (screens > objects > copies) and variables
    src/views/design.js     Design tab: drag-and-drop stage + properties
    src/views/events.js     Events tab: editable sheet beside a live preview; on-screen picker
    src/views/run.js        Run tab: full-size app + read-only sheet that flashes as rows run
    src/views/live-app.js   the one running app Events and Run share, and its What just happened
    src/views/map.js        Map tab: every screen as a small picture, arrows from Go to screen actions
    src/core/map.js         screenMap(project): links, start, unreachable screens, dead ends (no DOM; tests and checks use it)
    src/core/shared.js      the All screens sheet (event-core/shared.js with App Builder's catalog)
    src/core/functions.js   functions (event-core/functions.js with App Builder's catalog)
    src/core/media.js       media references (media:7f3a09c2): finding them, ref -> loaded URL, data: URL <-> bytes
    src/media-store.js      the media store in IndexedDB: keep, load on start, move old uploads, tidy, forget
    src/project-file.js     Save and Open: .json, or a .zip with project.json + media/
    src/carry.js            Continue on another device: { project, remembered, progress } in a link or a file (no DOM)
    src/drive/              Your drive: config.js (client IDs), oauth.js (sign-in window), onedrive.js, gdrive.js
    src/ui/drive-dialog.js  the Drive dialog (sign in, save, your apps, open)
    auth.html               where Microsoft sends the student back after signing in; privacy.html: the privacy page
    ../shared/zip.js        small zip writer (stored) and reader (stored or deflated); Site Builder uses it too
    src/ui/screen-items.js  what the stage draws for one screen (shared by Design and Map)
    src/app.js              shell: top bar, tabs, save/open, wiring
    src/samples.js          tutorial apps (Practice tracker, Daily chores, ...)
    src/templates.js        Templates gallery modal (templates in src/templates/, and the tutorial apps)
    tests/                  interpreter and features tests

`core/` has no DOM, so it runs in Node: tests today, checking student projects tomorrow. The layers
(`tests/layers.test.js`): `event-core/` imports only itself; `core/` (App Builder's catalog, objects and project format)
only `core/` and `event-core/`; the player only those, `shared/` and `ui/`. So the engine stays reusable apart from
App Builder, and App Builder's logic apart from the editor and the education layer (levels, lessons). Where media
comes from (the built-in sound folder, `extra.json`) is set in `app.js` (MEDIA_SOURCES), not in core.

**app-player.js** (built by `npm run build`, committed like `index.html`): the player as one file (about 1.2 MB, with
graphs, instruments, MIDI, models and the look), for a page that frames one app: later Site Builder's exported sites
(`apps/app-player.js`, each app in `apps/<name>/`). After `<script src="app-player.js"></script>`, either
`<div data-app-player data-src="app.json"></div>` (fetched, so it needs a web server) or the app written in the page
in `<script type="application/json" data-app-player>…</script>` (works opened straight from a folder), or
`AppPlayer.play(element, project)`. It brings App Builder's whole look, page styles included, so it's meant for a page
of its own inside an `<iframe>`. The web app export (`player-shell.html`) uses the same `playApp`.

## Map

The **Map** tab shows every screen as a small picture, with an arrow for each **Go to screen** action, labelled with the
conditions it sits under. Arrows can't be drawn by hand: they come only from events, so the map always matches the app.
When several events go between the same two screens, one arrow sums them up by what starts each event, for example
"6 ways: 4 clicks, 1 timer, 1 condition" (kinds: clicks, keys, timers, on start, changes, media ends, and conditions for events with
no trigger, tested every tick; a sub-event counts as its parent's trigger). The screen's card lists every event in full.
Screens are laid out by how many steps they are from the first screen (where the app starts); screens nothing leads to sit
in a last column. It notes screens that can't be reached, screens with no way out, and links to a deleted screen, as things
to check rather than errors (a planned screen is "not linked yet"). **+ Add screen** makes a new, empty screen ready to
name, so a class can lay out every screen first; or build one screen at a time. Click a screen to open it.
Open it directly with `?tab=map`. Labels: `tab:map`, `map-add-screen`, `map-card:<screen>`, `map-open:<screen>`.

## Event model (same ideas as an event sheet)

- Trigger conditions (On start of screen, X is clicked, text changes) run the moment it happens.
- Everything else (Every tick, Variable..., compare) is re-checked every tick, top to bottom.
- A condition can *pick* copies of an object; actions and sub-events then use only those.
- Sub-events run only if the parent passed. Actions run before sub-events. Else runs if the event above didn't.
- Go to screen happens after the current event finishes. Variables survive; objects on screens reset.

See [`ROADMAP.md`](ROADMAP.md) for planned components, input events (keyboard, pointer), timers, lists and layout.

Expressions: `&` joins text, `+ - * /` for numbers, `Name.property`, helpers like `round()`, `max()` and `random()`, and
`if(test, value if true, value if false)` with `= ≠ < ≤ > ≥`. At Level 3+ a **Choose between two values** button in the
guided dialog writes the `if()` from fill-in blanks.

## Behaviours (2.20.0, 27 Dec 2026)
A behaviour is a ready-made ability you attach to an object, as in Construct 3. Every copy has it. They're in Properties, from Level 3.

**Draggable** goes on a Box, Image, Text, Button or Container.

| Setting | What it does |
|---|---|
| **Drop on** (`dropOn`) | An object, a group, or anywhere |
| **If it misses** (`missed`) | `"back"`: it goes back. `"stay"`: it stays where it's dropped |
| **Line up neatly** (`lineUp`) | Fills free places in turn, so things don't pile up |

- **The behaviour moves things. Your events say what a drop means:** `## Card dropped on Bin`, then `### Card.group == Bin.group`. Only the two that met are picked.
- **What it lands on.** A Container or Tabs takes it inside, and a row or column lines it up. On anything else it sits on top. Nothing goes inside itself, and the middle of the thing decides where it lands.
- **Switch it off and on** for one copy: `Card.Draggable.enabled = false`. The behaviour and its settings stay attached. Each behaviour's values are under its own name, as in Construct, so two can't clash.
- **Without dragging:** tap it, then tap where it goes. Or press Tab to reach it, Enter to pick it up, Tab to choose a place, Enter to drop and Escape to put it back. Arrow keys move it when it can go anywhere. A screen reader hears each step.
- **Without the behaviour,** `Card dragged` runs while it's held, so `- Card.x = Pointer.x` moves it yourself. That way has no tapping or keyboard.

### The shortcuts (2.21.0)
Events can already do these, so they save writing them. **Show the events** opens each one up.

| Behaviour | Goes on | Settings | Its values and blocks |
|---|---|---|---|
| **Counts down** (`CountsDown`) | Text, Box, Button | `from` (seconds), `autoStart`, `show` (the number, as its text) | `Timer.CountsDown.secondsRemaining`, to read or set, and `## Timer.CountsDown finished` |
| **One chosen** (`OneChosen`) | Button, Box, Text, Image | `among` (its own copies, or a group), `firstChosen` | `Answer.OneChosen.chosen`, to check or set |
| **Moves with keys** (`MovesWithKeys`) | Box, Image, Text, Button, Container | `keys`, `directions`, `speed` (pixels a second), `showArrows` | |
| **Stays inside** (`StaysInside`) | Box, Image, Text, Button, Container | `within` (the screen, or an object) | |
| **Snaps to grid** (`SnapsToGrid`, 2.22.0) | Box, Image, Text, Button, Container | `within` (the screen, or an object), `width` and `height` (of each square) | `Task.SnapsToGrid.column` and `.row`, to read |
| **Flips** (`Flips`, 2.33.0) | Button, Text, Container | `onTap` (a tap turns it over). On a Button or Text, each copy has its own words for the back | `Card.Flips.flipped`, to check or set, and `Card.Flips.back`, to read or set |
| **Printed page** (`PrintedPage`, 2.105.0) | Container | `title`, `date`, `from`, `to`, `logo`, `note`, and `leaveOut` (things in it to keep off the page) | |

- **Each has `enabled`,** as Draggable does. For Counts down, `false` stops the time and `true` lets it go on.
- **Counts down finishes once,** whether the time runs out or an event takes the last of it. Set its seconds to count again.
- **One chosen** marks the choice with an outline and a tick, not only a colour. A Button with it is drawn as a choice, white with an outline, so it doesn't look like a button that does something. It's chosen before its `clicked` event runs. `### Answer.OneChosen.chosen == true` picks the chosen one, so `Answer.text` is its words.
- **Moves with keys** shows arrows to press, over the bottom left of the app, on a computer as well as a phone. The keys and the arrows work together, and a key lights up its arrow. They're laid out as on a game controller, and a thumb can slide from one to the next. They press the real keys, so your own key events hear them too.
- **Stays inside** works however the object moves: keys, dragging or events. A row or column places its own things, so neither of these moves them.
- **Snaps to grid** decides where something lands, and Draggable or Moves with keys does the moving. A drop goes to the nearest square, and a key press moves one square, then keeps going while it's held. Columns and rows count from 0, and are -1 off the grid, so `Days[Task.SnapsToGrid.row]` can name the place. Something dropped off the grid stays where it was dropped. More than one thing can be on a square. In Design, selecting the object draws the squares.
- **Flips** turns a card over when it's tapped, before its `clicked` event runs. Its text is always the front, whichever side is showing, so `Card.text` and `Card.Flips.back` are the pair. In Design, select a copy and type its back. In event text, the back is on the copy's own line: `- copy "le chien"; Flips.back: "the dog"; x: 24; y: 244`. For one card that shows many words, set the front, the back and `Card.Flips.flipped = false`. With Draggable, a tap turns it over and picks it up.
- **Flips on a Container** makes a card that holds anything: pictures, choices, a text input. Each thing in it shows on the front, unless its **Shows on** says the back or both sides (`in: Card; side: back`). Tapping words or a picture in it turns it, and tapping a control, or something with its own `clicked` event, doesn't. The button in its corner turns it from the keyboard. **Duplicate** copies a card with everything in it. In Design, **See the back** turns it round to work on.
- **To turn a card only when your events say so,** such as when an answer is right, untick **Turn over when tapped** (`onTap: no`) and use `Card.Flips.flipped = true`. Examples: `tests/fixtures/behaviours-cards.md`, and a pairs app, `behaviours-pairs.md`.
- **Show the events** shows events that do the same job, to read or copy. The behaviour stays. Draggable has no such button, as tapping and the keyboard can't be done with events.

**In the code:** `src/core/behaviour-events.js` writes each shortcut's events, and `src/ui/stage-behaviours.js` draws the mark and the arrows. `src/core/behaviours.js` describes each one, once. Properties, event text, the AI's instructions and the levels all read that. `src/core/runtime.js` (dragging) says what a drag does, with no screen needed. `src/ui/stage-drag.js` is the pointer, taps and keys. To add a behaviour, start in `behaviours.js`; `tests/behaviours.test.js` checks that it's complete.

### Needed only when (2.100.0; Level 3)
**Must be filled in** can be needed always, or **Only when…** something else is so, such as a reason when a mark is changed.

```text
- ReasonInput: text input; label: "Why?"; savesTo: "marks.reason"; x: 24; y: 240
  - behaviour MustBeFilledIn; when: MarkInput.changed == true
```

- **In Properties,** pick another box or a variable, then how: has been changed, is filled in, is empty, is, is more than and so on. **+ Condition** adds more, joined by and, or by or. **Write my own…** takes any formula that's true or false.
- **`MarkInput.changed`** is true when a box with Saves to is different from the row that was opened. It's false on a form for a new row, and in `saved`, as the row has the new value by then. Events can use it too.
- **The label follows it.** The box says "(optional)" while it isn't needed, and a screen reader hears that it's required when it is. A message goes as soon as the box isn't needed any more.
- **With Has blanks too,** its blanks can wait while the box isn't needed.
- **On a card,** the formula can use `row`, and the other boxes on the same card.
- **If the formula can't be worked out** while the app runs, the app says so, and the box stays needed.
- **Each change needs its own reason** (2.106.0). The box opens with the last reason in it. When the mark changes, the box empties and asks again, and if the mark is put back, so is the reason. The same words are fine, typed again. It's only for a formula that asks whether a box has been `changed`, and only while that's why it's needed.
- **To keep every change,** add a row to a table of changes when the form is saved. Its clicked event runs before the form saves, so the old mark is still in the table:

  ```text
  ## SaveButton clicked
  ### SaveButton.ChecksForm.passed == true and MarkInput.changed == true
  - Add row to changes: name = NameInput.text, was = marks[SaveButton.SavesForm.place].mark, now = MarkInput.value, why = ReasonInput.text, on = today()
  ```
- **What it doesn't do.** It doesn't hide the box, and it doesn't keep the old value by itself. Like every check in a form, it stops slips, not someone who changes the data another way.
- **Renaming** a box, a variable or a column changes the formula too.
- **Code:** `src/core/needed-when.js` (the picks, the words, the checks), `src/ui/needed-when.js` (Properties), `neededNow` in `src/core/runtime.js`.

### Has blanks (2.96.0; Level 3)
`HasBlanks` goes on a Text input. Words in [square brackets] become small boxes, so a comment, a reply or a sentence starter is filled in where it's read: `Please send [what] by [date]`.

- **The box's text is all there is.** `Note.text` is the whole text. A blank that's been filled in is ordinary words in it, and one that hasn't still has its brackets, so it saves to a table, and opens again, like any other text.
- **The same blank twice** is filled in once.
- **Checks form** won't pass while a blank is empty, says what's left and goes to the first. `Must be filled in` isn't needed for that.
- **`Note.HasBlanks.blanksLeft`** is how many are left.
- **People can change the other words too** (`canChange`, on to start with) adds **Change the words** under the box. Switch it off for an activity where only the blanks should change.
- **Words come from anywhere:** typed as its starting text, or put in by an event, such as from a table of comments.
- **Adding it in Properties** makes the box a long answer, for the room.
- **What it doesn't do.** A blank is always words: it can't be a date or a choice. Square brackets typed into a blank become round ones. `[ ]` with nothing in it isn't a blank. Words that need real square brackets, such as code, will show a box there.
- **Code:** `src/core/blanks.js` (what a blank is), `src/ui/blanks-box.js` (the boxes). Templates: **Write a Reply** and **Write Feedback**.

### A form for one row (2.78.0; Level 4)
Tap a row, change it in a form, save it. In events, that's the same dozens of lines in every app. Three behaviours and one setting do it.

| What | Goes on | Settings | Its values and blocks |
|---|---|---|---|
| **Saves to** (`savesTo`) | Text input, Dropdown, Tick list, Toggle, Slider | A table and its column: `"hires.tool"` | |
| **Opens a form** (`OpensForm`) | Cards, List, Table, Photo gallery, Button | `screen` (or `here`) | |
| **Saves a form** (`SavesForm`) | Button | `table`, `then` (a screen, `here`, or `new`), `adds` | `Save.SavesForm.isNew` and `.place`, to read, and `## Save.SavesForm saved` |
| **Removes what's open** (`RemovesRow`) | Button | `table`, `then` | |

- **Each table can have one row open.** A tap opens a row, before the tap's own events. The boxes are filled in before `Screen starts` runs, so your events there can read them.
- **Any other way to the form's screen starts a new row,** so nobody changes an old one by mistake. `Go back` to it has the same row open.
- **The order on Save:** Checks form, then your own `clicked` events, then it saves, then your `saved` events, then it goes on. Only a form that passed is saved.
- **For a check of your own,** put `Save.ChecksForm.passed = false` in the `clicked` event, with a Toast that says why. The old row is still in the table then, as `hires[Save.SavesForm.place]`.
- **A `Go to` of your own** is used instead of `then`.
- **It keeps to the same row** if the table is sorted or changed. A row that was removed while it was open is never saved over another, and the person is told.
- **What it doesn't do.** It doesn't ask before removing, or before leaving with changes. It doesn't number new rows. A form with rows inside it, such as an invoice's lines, still needs events for those rows.
- **Not needed for a form that only adds.** One `Add row to` line does that.
- **Show the events** shows the same job in events.

Three apps made by AI were built again with it, in `tests/fixtures/forms`. `tests/form-row.test.js` uses each pair the same way, step by step, and checks they give the same answers. Lines of events and functions, before and after, with the behaviours' own lines counted in the second number: tool hire 70 and 42, café menu costs 248 and 215, bakery hours 70 and 63. A box's `savesTo` is on a line that was there already.

**In the code:** `src/core/form-row.js` has the rules for boxes and columns. The section *one row on a form* in `src/core/runtime.js` does the opening and saving.

### Matching boxes to columns (2.83.0; Level 4)
Design suggests where each box on a form saves. It only suggests: a box saves nowhere until someone says yes, and after that, renaming the box or its label changes nothing.

- **A column that fits** has the same name as the box, without the `Input` or `Box` on the end. If App Builder named the box, such as `Input3`, its label is used. `CustomerName` also fits `customers.name`.
- **No column yet:** it offers to add one, as a Number for a Slider or a box that takes numbers, a List for a Tick list, and Text for the rest. Rows already there have it empty. A Google Sheet's columns are changed in the sheet, so none is offered.
- **Which table:** the one the form's other boxes save to, or its Save button's. A form with neither is only matched when just one table fits.
- **Boxes that aren't saved** are listed under the screen when others on the same form are, and each box has a tag with its column or *not saved*. A box that an event or formula reads isn't listed. A pop-up panel is a form of its own. After an AI makes an app, the same check is in what App Builder tells it to look at.
- **Don't save this box** is `savesTo: "nothing"` in event text. With no `savesTo`, nobody has decided yet.
- **A table from a whole form** starts with a column for each box, to change or untick, and is remembered between visits. It can set up the Save button too.
- **Lessons don't get the suggestions,** as a lesson says what to match.

**In the code:** `src/core/form-match.js` has the rules, and `src/ui/form-match.js` shows them.

### Showing a table's rows (2.84.0; Level 4)
**Show them as**, on Cards or a Table that shows a table, has five choices: cards one under another, cards side by side, a short list with one line each, a Table, or My own design.

- **Columns to show** has a line for each column: tick it, write its label (or a Table's heading), and move it up. Dates are written in words.
- **The looks are ordinary cards.** Each column is a Text on a card you design, such as `Days: {row.days}`, and App Builder reads the look back from them. So nothing new is saved, a part's colour and size are kept, and a card with anything else on it is *My own design*.
- **Changing to a Table, or back,** changes the object and its name (`HiresCards`, `HiresTable`). It isn't done when events use the object, or a part that would go, and it says so.
- **Money** on a number column (2.99.0) is `money: "cost, paid"`, for $1,450.00.
- **Two settings on a Table,** left out until they're used: `headings: "hiredBy: Hired by, dueBack: Due back"`, and `dates: "words"` for 4 January 2027. A search finds a date written either way. Events still use the column's own name.
- **Summary row at the bottom** (2.85.0) is `summary: "days: Total, tool: Count"`. It has Total, Average, Biggest and Smallest for a number column, and Count for any. It's for the rows showing, so a search or filter changes it, and blanks are left out.
- **Show them on a screen?** is offered under a form whose Save button saves to a table that nothing shows. It adds a screen before the form, with the rows and a button for a new one. On the form it adds Back and Remove, and saving goes back to the rows. All of it is ordinary objects and behaviours, to change or delete.
- **Lessons keep the simpler settings** they had.

**In the code:** `src/core/show-rows.js` has the rules, and `src/ui/show-rows.js` draws them.

### A form from a table (2.86.0; Level 4)
Matthew asked "Should there be a table to form workflow too?", and for the form to be made straight away, not set up first. So one press makes it, and people change it afterwards in the usual way.

- **What it makes:** a screen with a box for each column, a Save button, and Back and Remove when there's a screen to go back to. On the screen with the rows, a tap opens a row and a New button opens an empty form. A free button called New or Add is used if there is one. On an empty screen, the form goes there.
- **What each box is** comes from the column: numbers, dates, times and long answers from what's in the rows, and a Dropdown when another table is named after the column (`tool` and `tools`). Computed columns, pictures and sounds are left out.
- **A guess is asked about,** one question at a time: a column named like a date with no dates in it yet, or a few words used over and over. Nobody has to answer. The questions aren't saved, and an unanswered guess is an ordinary setting.
- **Not offered** when a form or an event already adds to the table, when its rows come from a Google Sheet, or in a lesson. **Not now** is remembered in that browser, and the button stays under the table.

**In the code:** `src/core/table-form.js` has the rules, and `src/ui/table-form.js` shows them. The note sits above the Design view, so other ways of editing the screen can share it.

### Text view, beside Design (2.87.0; Level 4)
Matthew asked for "a text view toggle", with the form in sight, and for "highlighting the text" people are expected to fill in or change. So the Design tab has a switch on every screen: **Design**, **Objects** (2.88.0) or **Text view**. All of them edit the same screen, and what's selected stays selected.

- **It's the screen's objects in ordinary event text.** Events stay on the Events tab. On a wide window the screen is beside it. On a phone it's one tap away, under Design.
- **Underlined is yours to change:** the words, a label, what people type, what it saves to, options, a colour, a box's kind. **A dashed box still needs filling in.** Tap either to see what fits, such as a table's columns, or a new column.
- **Sizes and positions are left out** until **Show sizes and positions**. An object keeps the ones it has. A new line goes under the line above it, and what's below makes room.
- **A line's name can be changed,** and events follow, as from the Project list. Only one at a time: two new names at once are two new objects.
- **While a line can't be read,** the screen stays as it was, and the line says why. The text is still there after a look at Design.
- **+ Add a box** adds a line with its label and Saves to empty. Those two don't count as mistakes while they're empty.
- **Copy for an AI chat** copies the screen's text with a line saying what it is. Paste the answer over the text.
- **Not in a lesson, or with a guided tutorial open,** since those point at Properties.

**In the code:** `src/core/screen-text.js` prints and reads one screen, by putting it into a small whole app and using the usual reader. `src/ui/screen-text.js` is the editor. An object whose line hasn't changed isn't touched, so nothing the text doesn't show can be lost (tested on every sample and template).

### Objects, a screen as a list (2.88.0; Level 4)
The third way to edit a screen, between Design and Text view. Matthew asked for a view "like design view", not only for a table or a form, and for one that isn't "daunting for non devs". So it starts small.

- **A line for each thing on the screen,** from top to bottom, with its label or text, its kind and Must be filled in. A Dropdown has its options underneath. **More** has a few others, its name in events, and Delete.
- **Enter in a label goes to the next box,** and from the last one to a new one. So a form can be typed straight down, like a table.
- **Kind** changes a Text input to a Dropdown or back, and what it takes. It stays where it is, and events that read or set it follow. An event that waits for a choice has to be changed by hand, as a Text input has no such event.
- **A box that isn't saved** has the offer of a column on its own line.
- **All settings** shows every line in columns, for one kind at a time or for all, with **Change all** along the top. **Fewer settings** goes back.
- **What it doesn't have** is one press away: *All of its settings, in Design*.
- **Make a table to keep these in** works without a button now, when every box has a label. It adds a Save button.

**In the code:** `src/core/screen-lines.js` has the settings, and `src/ui/objects-view.js` draws them. A setting is one entry in `FIELDS`, so another can go beside Saves to. A line is drawn again only when what's on the screen changes, so typing is never interrupted.

### A Table that does more (2.79.0; Level 4)
Three settings on a Table, all off to begin with. A Table without them is drawn and saved as it was.

| In Properties, People can | In event text | What it does |
|---|---|---|
| Tap a heading to sort | `sorts: yes` | Up, then down, then back to the table's own order |
| Search the rows | `search: yes` | A box above the Table. Every word typed has to be somewhere in the row, in the columns showing |
| Change *a column* | `edits: "count, supplier"` | The cells of that column are boxes: a number box, a date box when every date in the column is one, a list for a column linked to another table, or words |

- **The sort and the search belong to that Table,** and are kept while the app is open, so they're still there after a visit to a form. The app's table keeps its order, and events see every row. `Print StockTable` prints what's showing.
- **A change is kept when the cell is left, or on Enter,** which goes down a row. Escape puts back what was there. A number box doesn't take words.
- **`## StockTable edited`** runs once the new value is in the table. `StockTable.clickedItem` is the row as it is now.
- **It can't change** a computed column, a picture or sound, or the rows of a Google Sheet.
- **A tap on a cell people can change doesn't choose its row,** so leave a column they can't change if a tap should open a form.
- **While a heading's sort is on, Can be reordered has no grips,** as the order isn't the table's own.
- **Students still build a sort or filter with events.** These are settings at Level 4, so the lessons that teach For each aren't changed.
- **Tests:** `Type "saw" in StockTable` searches, and `Type "5" in StockTable row 0 count` changes a cell.

**Our own code, not a library** (sizes measured 31 December 2026, minified and gzipped):

| | Size | Why, or why not |
|---|---|---|
| Our own | about 3 KB | Fits event text, tests, themes and an app saved as one file. Rows are drawn by the same code as before |
| Tabulator 6.7 (MIT) | 107 KB | Does everything, with its own look, its own copy of the rows and its own keys, so each would have to be joined to ours |
| TanStack Table 9.3 (MIT) | 33 KB | Only the sorting and filtering, which is the short part. We'd still draw the cells, boxes and focus |
| Grid.js 6.2 (MIT) | 17 KB | No changing of cells, and no release since March 2024 |

The browser has the boxes themselves (number, date, list), and those are used. Look again if apps need thousands of rows, columns people can drag, or groups: that's where a library would be worth its size.

**In the code:** `src/core/table-view.js` has the rules, `src/ui/stage-table.js` listens, `writeTable` in `src/ui/component-ui.js` draws it, and *a Table people can sort, search and change* in `src/core/runtime.js` does it.

### Pop-up panels (2.81.0; Level 4)
A Container with **Pop-up panel** ticked (`popup: yes`) opens over the screen, for a form or for details. The screen behind stays as it was, so people keep their place, their search and their sort.

- **Open and close it** with Show and Hide. People close it with ×, Escape, or a tap outside. A tap outside does nothing when there are boxes in it, so a slip doesn't lose what was typed.
- **It's always in the middle** of what can be seen, and no bigger than that. What doesn't fit scrolls. It has a title along the top.
- **In Design** it shows while it, or something in it, is chosen. Choose it in the list on the left.
- **A form in one:** in Opens a form, choose the panel under *The form is on*. Saving, or removing, closes it, unless *Then* says something else. However it was closed, the next New is empty.
- **Checks form** on a button in a panel looks only at the boxes in that panel.
- **With the keyboard,** it goes to the first box when it opens, and back to where it was when it closes. Nothing behind it can be reached.
- **It doesn't ask before closing** with changes that aren't saved, as a form on a screen doesn't.

**Our own code, with part of the browser's** (measured 31 December 2026, minified and gzipped):

| | Size | Why, or why not |
|---|---|---|
| Our own | about 1.7 KB | Stays inside the app's own screen, at its size and in its theme. The browser's `inert` turns off what's behind |
| The browser's `<dialog>` | nothing | Lies over the whole window: it leaves the app's screen when that's shown smaller, covers the app's own messages and questions, and blocks Stop in App Builder |
| a11y-dialog 8.1 (MIT) | 1.8 KB | Good, but only opens, closes and keeps the keyboard in, which `inert` does now. The placing and drawing would still be ours |

**In the code:** `src/ui/stage-panel.js` places it and looks after the keyboard. *pop-up panels* in `src/core/runtime.js` joins it to forms.

### Undo after removing (2.82.0; an app setting)
Tick **Undo after removing** in the app's Properties (click an empty part of the screen), or write `- undo after removing: on`. It's there when the app has a list or a table, and off to begin with. When someone removes something, the app says so with an **Undo** button.

- **It shows for 8 seconds,** and longer while the mouse or keyboard is on it. Ctrl or ⌘ and Z does the same, when nobody is typing.
- **It covers every way of removing:** Remove, Remove every row where, Clear, Removes what's open, or OK in a Confirm. If your events show a toast, Undo goes beside those words.
- **It undoes the whole tap,** so a job that moved to `finished` goes back, and so does the total. It doesn't go back to another screen, or change what's in boxes.
- **Only the last tap that removed something.** Once anything it would put back has changed, it's taken away, so it never undoes someone's later work.
- **Not offered** for what a timer or a screen starting removes, or rows from a Google Sheet, which an app can't remove.
- **Rows kept in Supabase** go back as the same row, by the same id. That's worked out from the code and hasn't been tried with a real project.

**Our own code, not a library** (measured 31 December 2026, minified and gzipped):

| | Size | Why, or why not |
|---|---|---|
| Our own | about 1 KB | An app's rows are never changed in place, so remembering which ones were there is enough |
| The browser's undo | nothing | Only for typing in a box |
| Immer 11.2 (MIT) | 7 KB | Records changes so they can be reversed, but every change to a table would have to go through it |

**In the code:** `src/core/undo-removing.js` has the rules, *Undo after removing* in `src/core/runtime.js` does it, and `#offerUndo` in `src/player.js` shows it.

### A Dropdown people type in (2.80.0; Level 4)
For a list too long to scroll, such as customers. In a Dropdown's Properties, under *A long list*, tick **People type to find one** (`search: yes`), and any more columns to show and search (`also: "suburb, phone"`). A Dropdown without it is the browser's own list, as before.

- **Typing narrows the list.** Every word typed has to be somewhere in the choice or beside it. Those that start with the words come first. Capitals and accents don't matter. It draws 50 at a time.
- **It holds one of the choices, or nothing.** It starts with nothing chosen. Leaving half a name puts back what was there, a whole name typed is chosen, and an emptied box is nothing chosen.
- **Two rows with the same name are offered once,** as in any Dropdown, since `value` is the words in *Column to show*. For customers who share a name, show a column that's different for each, such as a number, and put the name in `also`.
- **Keys:** down and up, Enter chooses, Escape puts it back. A screen reader hears how many are left and which one it's on (the W3C's combobox pattern).
- **It isn't for adding to the list.** Put an *Add customer* button beside it that opens a form.

**Our own code, not a library or the browser's own** (measured 31 December 2026, minified and gzipped):

| | Size | Why, or why not |
|---|---|---|
| Our own | about 2.5 KB | Holds only real choices, shows a second column, and follows the app's theme. The browser's popover puts the list above everything, so a Container can't cut it off |
| The browser's `<datalist>` | nothing | Lets people leave any words in the box, can't be styled or sized, and differs from browser to browser |
| Tom Select 2.7 (Apache 2.0) | 19 KB | Good, but made for tags and choosing several, with its own look to undo |
| Choices.js 11.2 (MIT) | 21 KB | The same |
| Awesomplete 1.1 (MIT) | 3 KB | Suggests words rather than holding a choice, and no release since July 2024 |
| GitHub's combobox-nav 3.0 (MIT) | 1.5 KB | Only the up and down keys. We'd still write the rest |

Look again if a Dropdown ever needs to choose several at once from a long list.

**In the code:** `src/core/pick-list.js` has the rules, and `src/ui/stage-pick.js` draws it and listens.


## Event text ("events v3", 26 Dec 2026; read back from 2.4.0)

**The rules for a line are in [`event-core/LANGUAGE.md`](../event-core/LANGUAGE.md)**, the standard this and Site Builder follow. Read it before you add or
change a line: new wording goes there first.

A whole app as Markdown: for reading, copying into an AI chat, lessons and GitHub diffs, and for writing an app as
text (read back from 2.4.0: Reading event text, below). It is the middle of three views of one app, each a step closer to code: **Blocks**
(full English: "Set variable Dark to true"), **event text** (short and code-shaped: `Dark = true`) and, later, a
read-only **Show as JavaScript**. `core/event-text.js`; tests `tests/event-text.test.js` (every block's short form, and
the v1 app's text frozen in `tests/fixtures/v1-project.events.md`, with the older v2 text beside it to show it still reads). ROADMAP § 14 has the plan; the agreed syntax (all 71
forms) is the Project doc `claude/event-text-concise-syntax.md`. The wording is a promise once lessons use it, so change
it only with Matthew.

In the editor: the Events tab's **Blocks / Text** switch (Level 4, or a lesson project's `features.ui.text: true`).
Text is read-only for now: the open sheet (a screen's events, All screens or a function; `sheetEventText`), or the
whole app with Whole app ticked, indented and coloured for display (`ui/event-text-view.js`); Copy copies the plain
Markdown. Browser test `tests/browser/event-text.test.mjs`.

```
# App Practice tracker

- event text: 3
- level: 2
- variable minutes = 0

---

# Screen Home

- Total: text "Total: 0 min"; x: 24; y: 112; width: 342; height: 32
- AddButton: button "+10 minutes"; x: 24; y: 216; width: 342; height: 48
- Star: image; x: 24; y: 280; width: 64; height: 64; picture: Pictures.star

## AddButton clicked
- minutes += 10
### minutes >= goal
- Message.text = "Goal reached!"
- Show Star
### Else
- Message.text = "{goal - minutes} minutes to go"
```

- **Sections** (`#`): `App <name>`, then `All screens` (if it has events), each `Function Name(params)`, each `Screen Name`.
  `---` is printed between sections; reading doesn't need it (the next `#` ends a section).
- **App lines** (`- `): `event text: 3` first (the version of the rules; text with none is read by the same reader, with notes for old lines), then settings that aren't the default (`size: phone` / `size: wide`, `level: 2`, `camera: on`, `mic: on`,
  `YouTube: on`, `any embed: on`, `rearrange on phones: on`), uploads by name (`uploaded picture dog`; the file stays in the app's zip), then
  `variable`, `list` and `table` lines (`(remembered)` at the end if kept between visits). A table's rows follow as an
  indented Markdown table.
- **Objects** (`- ` under a screen): `Name: kind "text"; x: 24; y: 216; width: 342; height: 48; name: value; …`.
  After the kind and its text, every property is a `name: value` pair, like a CSS declaration (decided 13 Dec 2026,
  Matthew: one rule for every property, so none can clash and they can come in any order when read; printed in one
  standard order). The place is `x`, `y`, `width`, `height`, named as in the Properties panel and Construct, so each
  can be set on its own. Only other properties that differ from a new object's are written (`hidden: yes`,
  `colour: "#2f6fdd"`, `picture: Pictures.star`, `sound: Sounds.win`, `shows: journal`, `look: tick`, a copy's own
  `variable done: 1`, …; anything else as `key: JSON value`). Values: numbers as they are, `yes`/`no`, names as words,
  pictures and sounds from their collections (as in lines), other text in quotes. An Image with no picture says
  `picture: none` (from 2.4.1), since leaving it out means the default star. Object variables
  (`  - variable done = 0`) and copies (`  - copy "text"; x: …`) sit underneath. When reading, a missing `x`/`y` places
  the object the way Add object does, and a missing `width`/`height` takes the kind's default size.
- **Comments**: write `// Purpose of these events` on its own line before or between top-level events, after the
  objects in a screen. In Blocks, use **+ Add comment** to add one and **Comments only** to browse the sheet by its
  comments. Click a comment in that view to show the events below it up to the next comment. Comments are kept with
  the app and appear in its exported spec.
- **Events**: a heading is an event, written as its conditions joined by ` and `; `- ` lines are its actions; a
  sub-event is one more `#` (headings, not indents, so spacing can't break it). `Always` is an event with no conditions
  (the sheet's "(always)"); `Else`, and `Else if <conditions>` for an Else with conditions. A function shown as a list
  of actions has its `- ` lines straight under its heading.
- **Lines**: each catalog entry has a short `text` template beside its English `label` (`'{var} += {value}'` beside
  `'Add {value} to variable {var}'`), filled by `lineText`. The blocks, and the sheet text the lesson checks read
  (`itemText`), keep the English. Values (formulas) are written as typed, `"text with {values}"` included.
- **What lines take from code** (transfers to JavaScript, Python and Construct): `=`, `+=`, `-=` to change a value;
  `==`, `!=`, `<`, `>`, `<=`, `>=` to compare (the blocks' `=`, `≠`, `≤`, `≥` are printed this way);
  `Object.property` (`Message.text`, `Card.width`, `Chore.done`, `Screen.background`); `[n]` for positions, from 0
  (`journal[2]`, `songs[2].title`); lowercase `true` / `false`; `Name(arg = value)` to call a function, `Return value`.
  Everything else is short words. Triggers have no comparison (`SaveButton clicked`, `Cheer finished`,
  `Key Space pressed`); checks always have one (`BedJob.on == true`, `Cheer.playing == true`).
- **Names of things**: keys by their own name, as JavaScript's `event.key` (`Space`, `ArrowUp`, `A`; any key is `Any`);
  pictures and sounds from the app-wide collections, `Pictures.heart`, `Sounds.win`, or `Pictures["my dog"]` when the
  name isn't one word; screens, objects, variables, lists, tables and functions by name.

| Blocks / English | Event text |
|---|---|
| On start of screen / SaveButton is clicked / Name text changes | `Screen starts` / `SaveButton clicked` / `Name.text changed` |
| Pad is pressed, released, drawn on / BedJob is switched / Volume is moved | `Pad pressed`, `released`, `drawn` / `BedJob switched` / `Volume moved` |
| Enter is pressed in Name / A photo is taken with Camera / Mic finishes a recording | `Name submitted` / `Camera.photo taken` / `Mic.recording finished` |
| Sim sends period / Cheer finishes playing / An item in Results is clicked | `Sim sends param period` / `Cheer finished` / `Results.item clicked` |
| Key Space is pressed, released, held down | `Key Space pressed`, `released`, `held` |
| Every 2 seconds / After 2 seconds (`### After 2 seconds` in a sub-event counts from the event above) / Every tick / Trigger once while true | `Every 2 seconds` / `After 2 seconds` / `Every tick` / `Once while score >= 10` (the condition goes in front of the checks it changes) |
| For each row in table songs / item in list journal / Repeat 3 times | `For each row in songs` / `For each item in journal` / `Repeat 3 times` |
| List journal contains "x" / Compare 5 > total | `journal contains "x"` / `5 > total` |
| Variable minutes ≥ goal / Message text = "" / Chore: done = 1 | `minutes >= goal` / `Message.text == ""` / `Chore.done == 1` |
| BedJob is on / Cheer is playing | `BedJob.on == true` / `Cheer.playing == true` |
| Set variable dark to true / Add 10 to, Subtract 1 from variable minutes | `dark = true` / `minutes += 10`, `minutes -= 1` |
| Set Message text / Chore done / Card width, height, x, y position / Card colour / Volume value | `Message.text = "Hi"` / `Chore.done = 1` (`+= 1`) / `Card.width = 50` / `Card.colour = "red"` / `Volume.value = 50` |
| A check turned round (its **not** tick) | `not Used contains Word`, `not Score == 0` (one check each; no brackets) |
| Enable / Disable SubmitButton | `SubmitButton.enabled = true`, `false` |
| Reset variables / Shuffle list or table Questions | `Reset variables` / `Shuffle Questions` |
| Sort list scores | `Sort scores` (`: order = "down"`) |
| Set screen background / Turn BedJob on, off | `Screen.background = "white"` / `BedJob.on = true`, `false` |
| Set CardPicture picture to heart / to the one in Pad.picture | `CardPicture.picture = Pictures.heart` / `CardPicture.picture = Pad.picture` |
| Set Cheer sound to win / to the one named Choice / Set Clip video | `Cheer.sound = Sounds.win` / `Cheer.sound = Sounds[Choice]` / `Clip.link = "https://…"` |
| Set Pad pen colour, pen size, background | `Pad.penColour = "red"`, `Pad.penSize = 6`, `Pad.background = Camera.picture` |
| Show / Hide CardPicture, Play / Stop Cheer, Clear / Undo the last line on Pad, Take a photo with Camera | `Show CardPicture`, `Hide CardPicture`, `Play Cheer`, `Stop Cheer`, `Clear Pad`, `Undo Pad`, `Take photo with Camera` |
| Send period = 2 to Sim / Open link … in a new tab / Go to screen Home | `Send to Sim: param period = 2` / `Open "https://…"` / `Go to Home` |
| Add "x" to the end of list journal / Remove item 2, Remove "x" / Set item 2 / Clear list | `Add "x" to journal` / `Remove journal[2]`, `Remove "x" from journal` / `journal[2] = "x"` / `Clear journal` |
| Add a row to table songs: … / Set title of row 2 / Remove row 2 / Clear / Sort | `Add row to songs: title = "x", length = 3` / `songs[2].title = "x"` / `Remove songs[2]` / `Clear songs` / `Sort songs by length` (`: order = "down"`) |
| Call SaveEntry with text = Name.text / Set return value to Total * 2 | `SaveEntry(text = Name.text)` / `Return Total * 2` |

For the parser (built in 2.4.0, below): `CardPicture.picture = Pictures.heart` (a plain `Pictures.<name>`) reads as the picture block, and any
other value as "the one in"; the same for sounds. `Clear`, `Remove … [n]` and `Add … to` are told apart by the name
(drawing, list or table). Old forms (the English lines of 2.0.0, the lines before version 3 in each entry's `was`, `=` to compare, `item()`, `ClickedItem`, `LoopItem`)
are read for one transition period with an amber note and a one-click fix.

### Reading event text (2.4.0, 14 Dec 2026)

`core/event-text-read.js`: `readEventText(text)` → `{ project, errors, notes, uploads }`. Plan agreed with Matthew
14 Dec 2026 (Project doc `claude/handoff-event-text-parser.md`).
- **Kept simple:** no syntax tree. Pass 1 reads the app lines, variables, lists and tables (with their rows), screens,
  objects and functions, so the kind of every name is known. Pass 2 reads the events: nesting is the count of `#` (the
  latest event at each level is kept), and each line is matched against the catalog's own `text` templates, so the
  printer and the parser can't drift apart. Values are kept exactly as typed; the formula checker only looks for slips.
- **Lines that look the same:** the name's kind decides (`Clear Pad` a drawing, `Clear journal` a list, `Clear songs` a
  table), then the more specific block. `minutes >= goal` (one variable on the left) is the variable check and anything
  else Compare (`count(journal) > 3`); `Message.text == ""` is the object check, which picks copies; a plain
  `CardPicture.picture = Pictures.heart` is the picture block, any other value "the one in" (the same for sounds). So a Compare
  block with one variable on the left comes back as the variable check (agreed 14 Dec: they run the same).
- **Errors** (a line that can't be read: an unknown name with "did you mean", a heading with too many `#`, Else with
  nothing above it, an unknown kind of object) have the line number. **Paste won't make the app while there are any**
  (Matthew, 14 Dec: fix the text and read it again; red placeholder blocks come with the editable Text view).
- **Notes** (amber): lines written an older way still read: the 2.0.0 English lines (`Set Total text to "Hi"`), `=` to
  compare, `≥`, `item(journal, 0)`, `ClickedItem`, `LoopItem`, `LoopIndex`, wrong capitals (`show Message`). Each has its
  fix; **Fix these** rewrites them. Spaces next to signs are optional (`minutes+=10`).
- **Forgiving:** no `# App` line (read as "My app"), ```` ``` ```` fences and `---` are skipped; sections can come in any
  order; a missing place puts the object where Add object would.
- **Uploads** are names only (`- uploaded picture dog`): the files aren't in the text, so they aren't in the new app;
  Paste lists them to upload again.
- **New app from text…** (`ui/paste-text.js`), beside Copy in the Text view (the same levels: 4, or a lesson's
  `features.ui.text`): paste, **Read it**, then **Make the app**. The app you had goes into Recent, as with New. Only
  whole new apps for now; pasting events into the open app comes with the editable Text view (ROADMAP § 14, step 3).
- `nameKinds` and `matchLine` are exported for the editable Text view's autocomplete later.
- **Round trip** (`tests/event-text-read.test.js`): every sample, the v1 fixture, every lesson project
  (`tests/fixtures/lessons`, copied from the tutorials) and an app with every block go to text and come back the
  same, ids aside, and print the same text again. Not compared: a block's empty boxes, `positionCheck` flags (not in
  the text), upload files. Waiting: an Image with no picture (`image: ""`) prints like the default star, so it reads
  back as star (the printer needs a way to say "no picture"); Daily chores (photos) from step 3 on uses `Dark` without
  the variable (a slip in the lesson projects).

### Small slips put right (2.72.0, 29 Dec 2026)

Matthew: "rather than making AI flawless, small auto repairs". `core/mend.js` sits in front of `readEventText`, which stays strict, in the two windows
where an AI's app is pasted (here and in Site Builder). The Text view, the agent API and `checker.mjs` are strict, as whoever uses those can fix the line.
- **What's put right:** a heading written as an action (`- If n > 3`, `- For each row in jobs`), headings with a `#` too many, an Else one level too deep, missing or single quote
  marks, a function's values given by name, wrong capitals, `*` for `-`, `&&`, `===`, `n++`, `+` used to join words, `JobTable clicked` for `JobTable.item clicked`, and a note written as a heading.
- **Only when it can mean one thing.** Every change is tried by reading the app again. It stays only if that fault goes and no new one comes. An app that reads and works is never changed.
- **A guess is offered, not made:** another spelling (`Show Mgs`), or an If with several actions after it, as nothing says how many are inside. The error has a **Change it to** button.
- **Every change is shown,** with the line before and after. The box is changed too, so what's there is what gets made. **Put them back** undoes them all. Copy errors for AI tells the AI which lines to keep.
- **Silent faults** (`core/look-over.js`): a list, table or column that isn't there, a row's event that runs before the row is chosen, a Dialog event nothing asks for, a Prompt nothing answers. Functions nothing uses get a mention.
- **On the saved AI replies** (no AI was run): four more work first time, and none that worked has changed. `tests/mend.test.js`.

### Formulas: the code-shaped forms (event text step 1, 13 Dec 2026)

Formulas also accept the forms event text will use, so a line reads the way it writes. Nothing old stops working
(`tests/formulas.test.js`):
- **Positions in brackets, from 0:** `journal[0]`, `songs[1].title`, `journal[count(journal) - 1]`. The one way taught
  (Matthew, 13 Dec 2026): Find expressions and help offer only brackets. `item(journal, 0)` still works but isn't offered
  (`NOT_OFFERED` in `core/expr.js`).
- **The clicked item belongs to its list:** `Results.clickedItem`, `Results.clickedIndex` (from 0), `View.clickedItem.title`,
  only in that list's "item clicked" event. The taught form (Matthew, 13 Dec 2026: clear which list, works with two
  lists): help, Find expressions and the picture/sound/video defaults (`Results.clickedItem.picture`) use it. The old
  `ClickedItem` / `ClickedIndex` still work but aren't offered.
- **Readable property names** (as in the Properties panel and event text): `.width`, `.height`, `.colour` (Button, Text,
  Box), `.picture` (Image), `.sound`, `.link`, `.penColour`, `.penSize`, `.background` (Drawing), `Screen.background`.
  `components.js` `READABLE_PROPS` maps each to where it's kept; `.w`/`.h` still work.
- **Pictures and sounds by name:** `Pictures.heart`, `Sounds.win`, `Sounds[Choice]`, `Pictures["my dog"]` give the name,
  checked against built-in and uploaded ones ("did you mean"). An app's own variable or object called `Pictures` or
  `Sounds` comes first.
- **Loop names** (Matthew, 13 Dec 2026): `item` inside For each item (a list), `row` inside For each row (a table:
  `row.title`), `index` for the position from 0 (and Repeat's count). Each is the nearest loop of its kind, so `item`
  still means the list's item inside a nested For each row. They're reserved names (as are `Pictures`, `Sounds`,
  `Screen`). `LoopItem` / `LoopIndex` still work but aren't offered.
- `==`, `!=`, `<=`, `>=` in `if()` (already accepted; the old `=`, `≠`, `≤`, `≥` too, for now without a note).

### Counting from 0 (branch `count-from-0`, 13 Dec 2026)

Every position counts from 0: `item(L, 0)` and `L[0]` are the first, `ClickedIndex`, `LoopIndex` and `Results.clickedIndex`
start at 0, `Repeat 3 times` counts 0, 1, 2, the position boxes (Remove item, Set item, row) default to 0, and the
sidebar and Run tab number rows from 0. Apps saved before (project `version` 1) are converted when they open
(`core/count-from-0.js`, in `checkProject`): numbers in position boxes one less, `item(L, n)` written as `L[n - 1]`
(`item(songs, 1).title` → `songs[0].title`), `count(L)` as a position → `count(L) - 1`; `ClickedItem`/`ClickedIndex` in an item-clicked event (and its sub-events) → `View.clickedItem`/`View.clickedIndex` (kept in functions, where the list isn't known); `LoopItem` → `item`/`row`/`index` from the nearest loop and `LoopIndex` → `index` (a variable, object or parameter already called one of those is renamed first, e.g. `index2`); `ClickedIndex`/`LoopIndex` used as positions unchanged. What can't be known
(an index shown or used in sums, a position from a variable, `LoopItem` in a Repeat) is not changed: the block gets
`positionCheck: true`, an amber outline and a note on its event with an "It's right" button. New apps and samples are
version 2. Tests `tests/count-from-0.test.js`. Plan: Project doc `claude/zero-based-migration-plan.md`.

## The guide: "Blocks and event text" (14 Dec 2026, 2.3.0)

https://tools.learningwaypoints.com/app-builder/guide/ — every block, by what you want to do: what it does, as a block
and as event text, with a **Try it** app each (`../#open=…`, App Builder's share link: the student's own copy, nothing
sent). Ten sections, each with a short intro and a real small app (a picture after its button is pressed, its events as
blocks and as text, Try this app), a Start here, Reading event text, a side menu with icons (Jump to… on phones) and one
**Show: Blocks · Text · Both** setting, remembered in the browser (`wpt-et-mode`; hide one side to test yourself, click
it to check). It stands on its own beside App Builder, like robotsim: no other site's styles, data or scripts. The
Events tab links to it (**Blocks guide ↗**, new tab): the copy beside App Builder on this site, the live one when App
Builder runs from elsewhere (a lesson's copy on the tutorials site).

- `guide-src/data.mjs`: the blocks and section apps from the catalog, `src/core/block-examples.js`,
  `block-try.js` and `guide-apps.js` (until 14 Dec this was `tools/export-blocks.mjs`, writing JSON for the
  tutorials site's copy of the guide; that copy now forwards here).
- `guide-src/guide.yml`: the guide's own words (Start here; each section's title, intro and blocks with `what` and,
  where students slip, `watch`). Every block must be in exactly one section, or the build stops.
  Its `features:` entry is **Design & app features** (non-block objects and tools, with template links) and its `ai:`
  entry is **Make an app with AI** (a not-for-learning warning, steps and tips; no blocks), at the end of the page
  after every block. Keep them in step with `ui/ai-create-dialog.js` and the README section above.
- **Voice check (student- and teacher-facing copy):** before rebuilding `guide/index.html` or UI help text, read it
  aloud as a teacher talking to a student at their desk (mirroring `waypoints-tutorials/roadmap/checklist.md` ›
  Editorial pass). Rewrite clipped or telegraphic sentences, internal jargon (like "on the plain address"), and
  spec-sheet phrasing (like "capability packs" or "exposing a property"); keep real subject terms and explain them
  plainly with a concrete example.
- `guide-src/render.mjs`: the page. `tools/build.mjs` writes `guide/index.html`; commit it with the change.
- `guide/<section>.png`: `node tools/guide-pictures.mjs` (real Chromium) after a section app or App Builder's look
  changes; commit them.
- Tests: `tests/guide.test.js` (every block has an entry, Try it links stay beside the guide, the committed page is
  up to date), `tests/browser/guide.test.mjs` (the page on its own, Show, Try this app, the Events tab link).
- Not in it: which lesson first uses each block (the tutorials know their lessons; App Builder doesn't).

## Functions (Level 4)

A function is a named list of actions any event can call, with parameters: **+ Function** under All screens in the
side panel, then add parameters (`text`) and actions in the Events tab. An event runs it with **Call SaveEntry with
text = Entry.text**; the function's actions run there and then, and the event carries on. Inside, a parameter is a
plain name (`"Saved: {text}"`). It works on any screen, with objects matched by name, as in Construct: on a screen
without an object, a check on it is false and an action on it does nothing. The function shows a warning on any part
that uses an object a calling screen doesn't have.

It starts as a plain list of actions. Small buttons on the function's name line open up more when a student needs it:

- **+ Condition** (called + Check until 2.19.8): conditions, sub-events and Otherwise inside the function (it becomes a small event sheet, and stays one).
- **+ Give back a value**: adds **Set return value**, so the function can be used as a value: `Total(price, qty)`.
  Return ends the function there, as `return` does in code (2.2.0, 14 Dec 2026): nothing after it runs, not the rest
  of its event, its sub-events, the events below or the rest of a loop. Put it last when everything should run first;
  put it early to stop ("if the box is empty, Return"). Construct's Set return value doesn't stop (App Builder's didn't
  either until 2.2.0); ours does, so the event text `Return …` means what it says in Python and JavaScript.
- **Name a value** (2.77.0): `days = daysBetween(due, today())`, for the lines below it. It's just for these steps: it starts
  again at each call, nothing outside sees it, and it isn't in the Variables list. The block is `nameValue`
  (`event-core/functions.js`, `localNames`), and its row is green and says "Just for these steps", as in a computed value.
- **Only the picked ones** (Copy picked): the function works on the copies the calling event picked (only the clicked
  Tile) instead of starting with every copy, as in Construct.

Names are single words (they become real function names in code);
a parameter can't share a name with a whole-app variable. A call stops after 50 calls inside calls (a function that
calls itself without a way to stop). The Map follows calls; the sheet text has a `function Name(params)` line.

## Adding a feature

Add an entry to `CONDITIONS` or `ACTIONS` in `catalog.js` (label with `{param}` placeholders, params, run/test).
If it names an object, variable, list, table or function, add its two cells to `block-cells.js` (a test says if one is missing).
The editor menu, controls, validation and the interpreter pick it up with no UI code.

## Guided editing and levels

- **Guided** (default): events read as clean sentence cards. Click a condition or action to change it in a dialog (fill-in-the-blanks, name chips, validation, pick-on-screen). Click an event to reveal `+ Condition`, `+ Action` and the `...` menu. **Quick edit** keeps the inline controls for confident users.
- **Levels** (`edu/features.js`): 1 Starter, 2 Conditions, 3 Copies, 4 Everything. They only change what the add menus and panels *offer*; nothing already built is hidden or removed. Projects without `features` show everything.
- **Lesson allow-lists**: `project.features.allow = { cond: [...], act: [...] }`, or link students in with `?level=1&allow=onClicked,addTo,setText&lock=1`. `lock=1` hides the level switch.
- New catalog entries must be placed in a level in `features.js` (a test fails if one is forgotten).

## Not done yet

`NOW.md` has what's untested and next, and `ROADMAP.md` has the plans. The list that was here is nearly all built.

## Licence

**Free for education. Commercial use by permission only.**

- Code: [PolyForm Noncommercial 1.0.0](../LICENSE). Any non-commercial use is allowed, and the licence names educational
  institutions explicitly. Selling it, bundling it into a paid product or running it as a paid service needs written permission.
- Lessons and other written content (when published alongside this tool): CC BY-NC-SA 4.0
  (https://creativecommons.org/licenses/by-nc-sa/4.0/). 
- This is a plain-language summary; the licence text is what applies.

## Computed values (30 Dec 2026, 2.75.0; Level 4)

A column or variable that works itself out: `event-core/LANGUAGE.md` › Computed values says how it's written. Engine `event-core/computed.js`,
its text `event-core/computed-text.js`, screens `src/ui/computed-dialog.js`.

- **Making one:** a column's menu › **Computed…**, or **+ Computed value** under Variables. It starts from common sums with blanks to
  pick, or an empty box. Tapping a name puts it in the formula, and the answers for the first rows show as you write.
- **Steps** look like the event sheet: conditions on one side, what they do on the other. An If is picked from lists: what to check, how, and the value to
  type (or **Write my own**). They have their own small editor, as they hold only names, If, Else and Return, so there's no copying or dragging. A hard-to-read formula offers "Split it into steps?".
- **Seeing how an answer got there:** tap it. Each step shows what it gave for that row, and the ones that didn't run are pale.
- **Computed columns are green, with an fx mark,** and the formula is under the name once, since every row shares it. Answers can't be typed over;
  **Type it in instead** keeps the answers there now as ordinary cells.
- **Answers are never saved:** they're worked out again when an app opens. People using an app see only answers.
- **Does it make an app shorter?** Not by itself. The saved tool hire app went from 81 lines of events to 70, and gained 18 lines of formulas and
  steps, with the same answers (`tests/tool-hire-computed.test.js`). What it saves is having to remember to work everything out again after each change.

## Tables (25 Nov 2026)

A table is a whole-app variable holding records: one row each, with the same named fields (text or number).
Level 4 (or a lesson allow-list that names a table action). Plan: tutorials Project doc `data-apps-and-tables-plan`.

- **Sidebar:** Tables section with a small spreadsheet per table (type into cells, Tab to move, `+ Row`, `+` for a field,
  the field's menu to rename, change type, move or delete it). `{ } JSON` shows the rows as JSON (read-only).
  While the app runs, the live rows show under it and changed cells flash.
- **Table object** (Data): shows a table, a column per field (Properties: Shows table, Columns to show). Clicking a row
  fires "An item in … is clicked": `ClickedIndex`, `ClickedItem.title`.
- **Events:** For each row in table (LoopItem is the row, `LoopItem.title` one field); Add a row (one box per field);
  Set a field of row N; Remove row N; Clear; Sort by a field (numbers by size, text A to Z ignoring capitals, stable).
  No built-in filter: filtering is For each + a condition + Add a row to a results table.
- **Expressions:** `item(songs, 2).artist`, `count(songs)`, `LoopItem.length`, `contains(text, part)`. A variable can
  hold one row (`Set variable NowPlaying to item(songs, ClickedIndex)`, then `NowPlaying.title`).
- **Remember between visits:** the 💾 toggle on any variable, list or table (level 3+) keeps its value in this browser
  (localStorage, under the app's own key: Whose records are whose). Run has **Forget saved data**. Storage blocked: the app still runs.
- **Sheet text:** `table songs = [title, artist, length] 3 rows (remembered)`; Add a row reads
  `Add a row to table songs: title = Title.text, length = int(Length.text)`.
- Tests: `tests/tables.test.js`.
- **Paste rows:** paste cells copied from a spreadsheet into any cell (fills from there, adding rows) or use
  **Paste rows** (adds them after the last row). A first row repeating the field names is skipped; a number field given
  text stops the paste and says where.
- **The clicked row** of a Table (or List) object stays highlighted until the data it shows changes.
- **Linked tables (advanced):** a field's menu offers **Links to <table>** (not on the first field). The field then holds
  the other table's first-field value (its key) and is edited with a dropdown; a value that matches no row shows as
  missing. Renaming a key in the sidebar updates the rows that link to it; renaming the table updates the link; deleting it
  turns the field back into text. To the app it is text, so "the songs in this playlist" is For each + a condition.
  Sheet text: `table songs = [title, playlist (links to playlists)] 3 rows`.
- **Nested view (read only):** the JSON view of a table that others link to can show it nested ("Songs grouped by
  playlist"): each row with its linked rows inside, to look at and copy. The app still stores the tables flat.

## Sound and Video (25 Nov 2026)

- **Sound object** (Media, level 2+): a play button with the sound's title and credit. Properties: the sound, Listen,
  + Upload sound (up to about 5 MB, kept in the media store, see below; about 1 MB in a browser without it). Built-in sounds are files in `sounds/` beside App Builder:
  eight of App Builder's own (chime, pop, win, oops, beat, calm, upbeat, sleepy), made by `tools/make-sounds.mjs` and
  released CC0, plus any listed in `sounds/extra.json` (`[{ name, file, title, credit }]`), which App Builder reads at
  start. The manual workflow **App Builder: add FreePD sounds** downloads FreePD tracks (CC0; FreePD closed in 2025,
  so from a mirror you have checked), trims them to 30 s and lists them there.
- **Video object** (Media, level 2+): a link, never an upload. A Wikimedia Commons file page (or any `.webm`/`.mp4`
  link) plays in the browser's own player with a credit link to its page. YouTube (youtube-nocookie) plays only when the
  app's **Allow YouTube links** box is ticked (off by default).
- **Events:** Play (from the start), Stop, Set sound to (a picker), "is playing", "finishes playing"; at level 3,
  Set sound to the one named (an expression, so a table field can name each row's sound: `ClickedItem.sound`); Set video
  to (a link expression); Open link in a new tab. A browser plays sound only after the user has clicked something.
- Sheet text: `object Music (sound) text "" sound calm`, `object Clip (video) text "" link "https://…"`.
- Tests: `tests/media.test.js`.

**Colours while the app runs** (1.11, from Level 2): *Set {target} colour to …* for a Box (its fill), a Text (its
words) and a Button (its fill; the label turns white or dark to stay readable), and *Set screen background to …*
(kept across screens until set again; as designed until an event sets it). A colour is a name in quotes (`"black"`,
`"light blue"`) or a code (`"#1c2333"`); anything else is an error in that event, not a crash (`src/core/colour.js`).
Text and Button also get a Colour in Design ("Usual" goes back to the app's own style).

**Toggle: Tick box look** (1.10): Properties › Look: Switch (the default) or Tick box. Either is on or off:
`Toggle.on` is true or false, and *is switched*, *is on* and *Set on* work the same; a tick box suits lists of things
to do, a switch suits settings. It is a real checkbox for screen readers. Sheet text adds "(tick box)". (Note for
lessons: `if()` needs a comparison, so `if(BedJob.on = true, "Done!", "Not yet")`.)

**Show a player** (1.5): a Sound's Properties tick, on by default. Untick it for background music or sound effects: the
Sound takes no space while the app runs and still plays from events (Play, Stop), like Construct's Audio. In Design it
shows faded, labelled "no player: plays from events", so it can still be found and selected. Its credit (the open
licences ask for one) then shows in a line under the running app. The sheet text adds "(no player)".

## Slips in names and values (1.14, 28 Nov 2026)

- **Did you mean …?** (`src/core/names.js`): an unknown object, variable, property, field, table or function name, in the
  editor's check of a value box and in errors while the app runs, ends with the closest existing name when one is close
  enough to be a slip (other capitals, one or two letters added, missing, changed or swapped; nothing when two are as
  close): *There's no object called "MinutesInputs" on this screen. Did you mean MinutesInput?* An object's name used as
  a value says *TotalText is an object, not a variable: use one of its properties, like TotalText.text*. A value box with
  an unknown name can't be added, so in practice students see this in the dialog.
- **Guided tutorials check what was typed** (`src/ui/tutorial-panel.js`): moving on from a value box in a dialog that
  doesn't say what the lesson's clip typed (spaces ignored; the last thing typed into each box) brings the ring back to
  it: *Not quite: check yours matches, letter for letter … Type: …*. A value already added that isn't what the clip
  typed (a slip that is still a valid value, such as `" minute"` for `" minutes"`) shows on the card as *Check what you
  typed. The lesson's video types: …*, and the ring points there first. Only boxes the student has passed count, so
  steps that hand over to the checklist are unchanged. A misnamed object was already handled (the ring leads through
  renaming it). Test: tests/browser/tutorial.test.mjs › a typo in a value box; `npm run audit:lessons` unchanged
  (18 built, 17 checklist, the same 2 stuck steps as before).

## Why didn't it run? (1.16, 29 Nov 2026)

Event sheets fail silently: a condition is false, or nothing listens for a click. While the app runs (the Events
tab's preview and the Run tab), App Builder now says why, as it happens:

- **A condition that was false** when its event was checked is marked on the sheet for a few seconds (red outline,
  *✗ false*, tooltip "False just now, so this event's actions didn't run").
- In a loop, a condition can be false for one row and true for the next. The mark and the note are only for an event that ran for
  no row at all (2.77.1).
- **A note under the app** for a click: *Save was clicked, but "Variable minutes > 5" was false, so that event's
  actions didn't run.*, or *Nothing happens when Help is clicked: no event starts with "Help is clicked".* (buttons
  only: clicking a text or picture with no event is normal).
- Only for something that happened (a click, a key, typing, a timer, a message): events checked every tick would mark
  themselves all the time. Events that ran already flash green, and variables show their values beside them.

How: `runtime.js` reports `hooks.onCondFalse(eventId, index, condition, what happened)` and `hooks.onUnheard(occ)`;
`run-engine.js` (Runner) marks the sheet (`falseAt` in `ui/event-sheet.js`) and shows the note (`.ab-runnote`).
Tests: `tests/why.test.js`, `tests/browser/why.test.mjs`.

Also: in guided mode, a box the student is typing in isn't skipped as "already holds the lesson's value" when the clip
types into the same box again next (on a slow computer that could skip the next field's name), and Enter then the
browser's change event count as one move up to 3 seconds apart (was 1.5).

## A student who slips (1.15.1, 29 Nov 2026)

`node tools/lesson-audit.mjs --slips` runs each guided build step three more times, each with one typical slip about
halfway (`followRing`'s `slip` in `tests/browser/helpers.mjs`): a **typo** (a letter missing from what the ring says to
type), a click on **another tab**, or **Undo** straight after a move. It reports whether the guide got the student
back on track (✓) or not (LOST). The weekly audit runs it, and the audit page shows each step's slips. First run:
85 slips, 6 lost. Fixed in guided mode (`src/ui/tutorial-panel.js`):

- **Undo and Redo move the pointer back** to just after the change before (`committed`, `undone`, called by
  `app.js`), so the moves that made the undone change are led again. Before, the ring sent the student to check a
  value that no longer existed.
- **Another tab mid-step**: when what the clip points at isn't there, the ring points at the tab the clip was on
  (`clipTab`); a selected object whose Text box isn't showing leads to the Design tab first.
- **A box that closed** (a rename box, when the student clicked elsewhere): the ring goes back to the nearest earlier
  click that opens it again, never one that adds something; before, it could click + Row again and again.
- **A typo in a table field's name** (ttle for title): the ring leads renaming it (`fieldGuide`); moves made while
  fixing it don't count as the clip's moves.

Now: 103 slips, all put right (one was the slip tool splitting an emoji; it now drops only a letter). The clean run is
unchanged (37 steps: 21 built, 16 checklist, 0 problems). Tests: `tests/browser/tutorial.test.mjs` › Undo halfway,
one-table with a typo, with another tab.

## Auto-save and the line beside Save (1.15, 29 Nov 2026)

Every change was already kept in the browser, but that is the only copy until the student saves, and shared or reset
school laptops, cleared history and private windows lose it. Now (`src/autosave.js`, wired in `src/app.js`):

- **Auto-save** to wherever the app was last saved or opened: a drive file (OneDrive, Google Drive) or a file on this
  computer where the browser can write to it again (Chrome, Edge). About 20 s after the student stops changing
  things, at most once a minute, straight away when a guided step is done or the tab is hidden. Quiet: no message.
  A drive file is remembered for after a reload (`<store key>.saveto`); a file on this computer has to be chosen again.
  Opening or starting another app stops auto-save, so nothing is written over the old app's file.
- **A line beside Save**: *Saved 3 min ago* (hidden on phones), *Only in this browser*, *Copy downloaded …* (browsers
  that download each Save), or *Not saved: sign in again* / *press Save* (signed out of the drive, or the browser wants
  permission for the file again; auto-save then waits, with no retry loop). Pressing it is Save.
- **A reminder** when the app is only in this browser: after 10 minutes of work, then every 30 minutes; and the
  browser asks before leaving the page then, or while auto-save still has changes to write.

Tests: `tests/autosave.test.js` (timing, on a pretend clock), `tests/browser/autosave.test.mjs` (a pretend Save box:
the file updated after a change, permission needed again, another app not saved over the old file, the reminder and
a downloaded copy). Not yet tried: whether a drive sign-in lasts a whole lesson on school laptops (the refresh token
should keep it going; when it doesn't, the line says *sign in again*).

## The hand checks, filmed (2 Jan 2027)

Most of the real-device checklist (`device-tests/README.md`) is done by a script, with a video of each check. The steps are in
`device-tests/checks.mjs`. `.github/workflows/app-builder-hand-checks.yml` runs them on pull requests, on pushes to main and weekly, and
`pages.yml` publishes main's newest page at https://tools.learningwaypoints.com/app-builder/audit/checks/ (unlisted, noindex).

    node tools/hand-checks.mjs --device iphone P1 P2           # some checks on one device: iphone, ipad, android or laptop
    . tests/supabase-here.sh start && node tools/hand-checks.mjs --supabase       # Supabase's own software, in Docker
    node tools/hand-checks-page.mjs hand-checks page           # the page, from the results

A check either has its own steps or borrows a browser test by name. If no test has that name, it fails, unless the check says its feature is still on a branch (`waits`): then the page says "No test yet".

## The audit page (29 Nov 2026)

The weekly lesson audit also makes a page of every guided step's video, in course order, with what happened
(`node tools/lesson-audit.mjs --video videos --report report.json`, then `node tools/audit-page.mjs videos report.json
audit-page`). `.github/workflows/pages.yml` publishes the site from main (Settings › Pages › Source: GitHub Actions)
with the newest page at https://tools.learningwaypoints.com/app-builder/audit/ (unlisted, noindex), after each tests
run on main and on every push to main.

## Videos of the lesson audit (28 Nov 2026)

`node tools/lesson-audit.mjs --video <folder>` (also with `--content` and a filter word) records each guided build
step as a .webm, named `<course>--<lesson>--<step>.webm`: what a student who only follows the ring sees, one move about
every second (slower than the audit's usual pace, so it can be watched). The weekly (and on-demand) lesson audit on
GitHub records them all and keeps them for 30 days as the run's **guided-tutorial-videos** download (Actions › App
Builder: tests › the run › Artifacts). A check that the ring leads a scripted student through, not a substitute for
trying lessons by hand or with a class.

## Two guided-tutorial fixes (1.14.1, 28 Nov 2026)

- Clip selectors written with Playwright's `:has-text('words')` (such as `label:has-text('Visible at start') input`)
  are found by guided mode too (`pick`, `named` in `src/ui/tutorial-panel.js`); before, the ring couldn't find them
  and fell back to the previous box with no instruction (App Builder apps › practice-record Build 2).
- Pressing Enter in a box and the browser's change event as it loses focus count as one move; before, the second one
  could skip the next box with the same selector, such as a new field's name (Data apps › one-table Build 1 skipped
  "artist").
- `npm run audit:lessons`: 37 guided build steps, 21 built by the ring (was 18), 16 handed to the checklist, 0 with
  problems (was 2). Both lessons are fixtures in `tests/browser/tutorial.test.mjs` (they fail without the fixes).

## Embed (ROADMAP §13, 28 Nov 2026; 1.12, the bridge 1.13; Level 4)

**Embed object** (Media, Level 4): a simulation or tool made as one self-contained HTML file (often by an AI chat, with
App Builder's events built around it), or a website. Properties › Shows: one of the app's **web pages** or **A website
(link)**; **+ Paste HTML** (a box to paste a whole file, and a name) or **+ Upload .html** (up to about 2 MB; about
500 KB with no media store).

- **Pages** live in `project.pages = [{ name, data, size? }]`, like uploads: kept in the media store as
  `text/html;charset=utf-8`, listed under **Web pages (whole app)** in the sidebar (only once there is one), and saved
  in the zip as `embeds/<name>.html`, so they can be opened and edited outside App Builder and opened again. Projects
  without an Embed don't get a `pages` list, so they and their sheet text are unchanged.
- **Sandbox** (`src/ui/component-ui.js`, `PAGE_SANDBOX`): a page runs in an iframe with `sandbox="allow-scripts"` only,
  set before its `src` (the page's object URL). No `allow-same-origin`, so it gets a blank origin of its own and can't
  read App Builder's localStorage or IndexedDB (projects, media, drive sign-in) or reach the page around it; no
  `allow-top-navigation`, `allow-popups` or `allow-forms`. App Builder itself is unchanged: student logic still runs in
  its own interpreter, with no eval; embedded HTML is the only code it didn't write, and only inside that iframe.
  `tests/browser/embed.test.mjs` checks a page that tries all of this gets nowhere.
- **Websites:** PhET, Desmos, GeoGebra and Wikimedia Commons (and their subdomains), https only. Any other site needs
  the app's **Allow any website** tick (off by default, like Allow YouTube links). A website keeps its own origin
  (`allow-scripts allow-same-origin allow-forms allow-popups`: same-origin means its own site there), and gets an
  **Open … ↗** link in its corner for sites that refuse to show inside another page.
- **Design** shows a placeholder (nothing runs while editing); the Run tab and shared apps show the real thing.
- **Share by link:** apps with their own pages, or linking a site off the list, are shared as a file (Share says so),
  so pasted HTML never gets a learningwaypoints.com link.
- Sheet text: `object Sim (embed) text "" page "pendulum" sends period, length listens gravity`; events read
  `when Sim sends period` and `Send gravity = 1.6 to Sim`. Tests: `tests/embed.test.js`, `tests/browser/embed.test.mjs`.
- **The bridge** (1.13, `src/core/embed-bridge.js`): Properties › **Sends** and **Listens for** list the names (`period,
  length`; letters, numbers and _, not the Embed's own x, y, w, h, text, visible, page). The page posts
  `parent.postMessage({ name: 'period', value: 2.01 }, '*')`: **Sim sends period** runs, and `Sim.period` is the latest
  value (an error until it has sent one). **Send gravity = 1.6 to Sim** posts `{ name, value }` to the page (to a
  website only at its own origin). Messages are data: only from that iframe's own window (`ui/stage.js`; a page's origin
  is "null", so the window is the check), only a listed name, only one number, text (up to 1000 letters), true or false;
  nothing in them is evaluated. Level 4.
- **Copy a prompt for an AI chat** (Properties): asks for one self-contained HTML file that sends and listens by these
  names (`embedPrompt`). No AI in App Builder.
- **Sample: Pendulum lab (Embed)**: a ready-made pendulum page (sends period and length, listens for gravity), Earth,
  Moon and Mars buttons, Record reading into a Readings table and a question. `PENDULUM_HTML` in `src/samples.js`.
- Build note: `tools/build.mjs` writes any `<script` inside the bundle as `<\x73cript` (a sample's HTML would otherwise
  stop the page's own script element from closing) and checks index.html has exactly one script element.

## Media store (ROADMAP §10, step 1, 26 Nov 2026)

Uploaded pictures and sounds are kept as files in the browser's IndexedDB (database `appbuilder-media`): this site's
own storage in this browser on this device, nothing sent anywhere, usually hundreds of MB. The project (in localStorage,
about 5 MB) holds only a reference in the upload's `data`, `media:7f3a09c2`, plus its `size`. Older projects and saved
files have a `data:` URL there instead, which still works.

- **Load on start.** IndexedDB answers later, but events need answers now. So when a project opens, App Builder loads
  the files it and its remembered values use into memory (object URLs), then shows it. New uploads are kept in the
  background and show straight away. Events, the stage and the sidebar stay simple and synchronous.
- **Move on open.** Uploads still inside a project (data: URLs) move to the store whenever a project opens: at start,
  Open, a lesson starter, an embedding page.
- **Save** puts uploads back inside the `.json` as data: URLs, so a saved file is complete on its own and opens
  anywhere (a zip with a `media/` folder comes with step 3).
- **Missing files** (a project copied from another computer, or the site's data cleared) show nothing, with a plain
  notice to open a saved file.
- **Tidy** runs once when App Builder opens, never while someone works, so Undo can always bring a picture back. It
  deletes files that no App Builder project or remembered value in this browser points to (every lesson link keeps its
  own) and that are more than a day old (another tab may still be using them).
- App Builder asks the browser to keep its storage (`navigator.storage.persist`; the browser may say no), the sidebar
  shows how much is used, and it warns at 80% full or when a file can't be kept.
- No IndexedDB (blocked, some private windows): uploads stay inside the project as before.
- Browser check used: a one-off Playwright script (old project moves out, picture loads, Save round-trips, new upload,
  Open in a fresh browser, tidy keeps another lesson's file, missing-file notice). See ROADMAP › Testing.

## Drawing and Photo (ROADMAP §10, step 2, 26 Nov 2026; Level 3)

**Choose a photo** (1.5): a button on every Photo, beside the shutter, that opens the device's file picker (images
only, up to about 5 MB like uploads). The picture is shrunk like the camera's photos (at most 1280 px, JPEG), kept in
the media store, shown in the Photo, set as `Photo.picture`, and runs *A photo is taken with*, just like the shutter.
It works with Allow camera off, so it is the way in where cameras are blocked.

**Choose a sound** (1.7): the Recorder's match for Choose a photo. A button in the Recorder's row opens the device's
file picker (MP3, M4A, OGG, WAV, WebM; up to about 5 MB like uploads, and no 20-second limit, so a whole song is fine).
The file is handled like a finished recording: kept in the media store, the trim handles and ▶ appear, `Recorder.sound`
and `Recorder.length` are set, and *finishes a recording* runs. It works with Allow microphone off, so it is the way in
where microphones are blocked.

Pictures made while the app runs. Like an upload, each one is a file in the media store, and the app holds a reference
(`media:7f3a09c2`) that can go in a variable, a list or a table, and is shown by an Image.

- **Drawing**: the user draws with a finger or the mouse. Properties: pen colour, pen size, and a picture to draw on
  (for labelling a photo or a diagram). Actions: Clear, Undo the last line, Set pen colour, Set pen size, Set background
  to the picture in (e.g. `Photo.picture`). Trigger: *is drawn on* (after each line). `Drawing.lines` counts the lines;
  `Drawing.picture` is the drawing (with its background), made when it is read and the same reference until the drawing
  changes, so reading it twice doesn't make two files. An empty drawing gives its background, or "" with none.
- **Photo**: the camera. Off unless **Allow camera** is ticked (project setting, shown in the Photo's properties, like
  Allow YouTube links). Starts only when the user taps it; the browser also asks. A refused or missing camera (some
  school devices block it) gets a plain message on the object. A built-in **take-photo button** (a round shutter, shown once the camera is on; untick *Show a take-photo button* to use your own) runs *A photo is taken with* (only the built-in button runs it, so an event can't loop by taking a photo when one is taken). Action: *Take a photo with*; `Photo.picture` is the last
  photo (a JPEG, at most 640 px), `Photo.ready` is whether the camera is on. The camera turns off when the screen or Run
  stops.
- **Set picture to the one in** (Image): any expression giving a picture: `Drawing.picture`, `ClickedItem.picture`, or a
  picture's name. Anything else is a plain error.
- **Picture fields** in tables: the sidebar cell picks one of the app's pictures; while the app runs a row can hold a
  made picture. Tables, lists and the live table in the sidebar show references as thumbnails.
- How it works: the page holds the pixels; the runtime asks for a picture through `hooks.snapshot(id)` (synchronous:
  the file shows from memory at once and is written to the store in the background, `media-store.js keepNow`). The
  player alone (no store) keeps made pictures as data: URLs. Clear and Undo reach the page as counters (`clearSeq`,
  `undoSeq`), like Play and Stop do for sounds.
- Save keeps them in the zip when "what the app kept while running" is included (see Saving and opening). Forget saved
  data deletes the files only those values used. Browser check used: a one-off Playwright script with Chrome's fake
  camera (draw, keep in a remembered table, photo, reload, camera off on leaving Run, camera not allowed).

## Recorder (ROADMAP §10, step 3, 26 Nov 2026; Level 3)

- Off unless **Allow microphone** is ticked (project setting, in the Recorder's properties). The user taps ● to record
  and ■ to stop; it stops by itself at 20 seconds. The browser asks first; a refused or missing microphone gets a plain
  message on the object.
- After a recording: ▶ plays it, and two handles **trim** the start and end. Trim doesn't change the file: the
  reference gets a play range, `media:7f3a09c2#t=1.2,4.5`, which browsers play as just that part (a media fragment).
  A row kept earlier keeps its own range. The stage reports the end of a trimmed part as the sound ending, so *ends*
  triggers still run.
- Trigger: *finishes a recording*. `Recorder.sound` is the recording (with its trim), `Recorder.length` its length in
  seconds, `Recorder.recording` whether it is recording now.
- A **sound** field type for tables; *Set sound to the one named* takes a recording too (`ClickedItem.sound`). Tables
  and lists show a recording as "🔊 Recording" (the media store knows each file's type, so a recording isn't shown as a
  picture).
- Recordings are WebM/Opus where the browser can (MP4 on Safari). A file nothing uses any more is tidied as usual.

## Saving and opening (ROADMAP §10, step 3, 26 Nov 2026)

- **Save and Save as…** (26 Nov): in Chrome and Edge (File System Access API) the first Save opens the computer's own
  Save box (Google Drive on a Chromebook, a synced OneDrive folder, anywhere), later Saves and Ctrl+S update that same
  file, and Save as… (the ▾ beside Save, Ctrl+Shift+S) always asks. Open uses the Open box, so Save goes back to the
  file you opened. Loading another app, a reload, or the app gaining its first picture (a .json can't hold it) makes the
  next Save ask again. Elsewhere (Safari, Firefox, some embedded pages) Save downloads a file each time, as before.

- **No pictures or recordings:** Save writes `name.app.json`, as before.
- **With them:** `name.app.zip`, an ordinary zip: `project.json` (keeps its `media:` references, plus `mediaFiles`,
  reference -> file and type) and `media/<id>.<ext>` for each file (`src/project-file.js`, `../shared/zip.js`).
- **What the app kept while running** (Remember between visits values, and the drawings, photos and recordings in
  them): when there is any, Save asks, ticked by default; untick it to save just the app (a starter to share). It goes
  in `project.json` as `"remembered": { name: value }`, and Open puts it back for this App Builder.
- **Open** reads `.json` (old ones with data: uploads too) and `.zip`, including a zip someone unzipped and zipped again
  on Windows or macOS (compressed: read with the browser's own DecompressionStream). Each file goes back into the media
  store under its reference; if this browser has a different file under that reference, it gets a new one and the
  project is updated. With no media store, files go inside the project as data: URLs.
- The zip code is hand-written (store-only writer, no dependency; Matthew, 26 Nov). If odd zips ever cause trouble, the
  fallback is the fflate library. Tests: `tests/zip.test.js` (including a compressed zip and damage).

## Run and Stop (26 Nov 2026)

While the app runs, the Run tab reads **■ Stop**; clicking it stops the app and goes back to the tab you came from.
Restart (on the Run tab) starts it again from the beginning. Going to Events doesn't stop it (2.92.0, below). Any other tab does.

## What just happened, and one running app (31 Dec 2026, 2.92.0)

The preview in Events and the app in Run used to be two apps that each started again when you opened their tab. Now they're
one (`src/views/live-app.js`): it moves between them and carries on, with one history. It starts again when it's edited,
stopped, or restarted, when you pick another screen to edit, when you go by any other tab, and in guided tutorials, whose
steps count on a fresh start. A page inside an app (Embed) carries on too where the browser has `moveBefore`; without it the app starts again.

**What just happened** is along the bottom of Events, and above the events in Run. Finished apps don't have it.

- It says in a sentence what the last thing you did led to: "You pressed Book it. Clash is now “Noor”."
- **Show the details** has every moment, as a list or a trace table. A line shows the event that did it, and the app carries on.
  In Run, **Edit this event** opens it in Events.
- **Something’s not right?** (Level 4) asks what you expected, then copies that, the app and the history for your AI chat.
- Signing out of an app clears the history, as it could show that person's rows.

`src/edu/history.js` records it, from the engine's hooks (`onHappening`, `onSettled`, `onAction` in `event-core/runtime.js`), and
`src/ui/history-view.js` draws it. A test runs every template with and without the recording, to check it changes nothing.

## Versions (26 Nov 2026)

`src/version.js` holds the version, shown under the sidebar and written into saved files (`"appBuilder"` in
`project.json`). **v1 (git tag `app-builder-v1`) is what the tutorials are built on**: they copy App Builder in from that
tag once, and main keeps moving without touching lessons or clips. Fixes to v1 are 1.0.1, 1.0.2… (tag
`app-builder-v1.0.1`…), taken into the tutorials only when a lesson needs them (each copy re-records every App Builder clip).
New features are 1.1, 1.2…. Promise: projects saved in v1 keep opening in later versions. `tests/v1-compat.test.js` opens and
runs a frozen v1 project (`tests/fixtures/v1-project.json`, made by `tools/make-v1-fixture.mjs`) and checks its sheet text,
which the tutorials' lesson checks read. If it fails, add an upgrade step in `checkProject`; don't edit the fixture.

**2.0.0 (13 Dec 2026, tag `app-builder-v2.0.0`):** positions count from 0, and one form each is taught: `songs[0]`, the
clicked item on its list (`Results.clickedItem`), loop names `item` / `row` / `index`; plus event text (Blocks / Text) and
the code-shaped formula forms (`Card.width`, `Pictures.heart`, `Sounds[Choice]`). Saved apps still open: version 1 projects
are converted on open (`core/count-from-0.js`, project version 2; what can't be known is flagged on the block). The
tutorials took 2.0.0 together with their converted lessons.

**2.1.0 (13 Dec 2026):** event text in the agreed short, code-shaped form ("events v2": `minutes += 10`,
`SaveButton clicked`, `CardPicture.picture = Pictures.heart`); the blocks and the sheet text the lesson checks read are
unchanged. The tutorials stay on 2.0.0 until the next re-vendor.

**2.1.1 (13 Dec 2026):** the top bar no longer sits 1px past the edge at some widths (it moved items into ⋯ More only
when 2px or more over); a browser test now sweeps every width from 500 to 1400.

**2.2.0 (14 Dec 2026):** Return (Set return value) ends the function, as `return` does in code: nothing after it
runs. Before, it only set the value and the function went on (as in Construct). No lesson relied on the old way
(checked: Creature scores and Team cards, 15 Returns).

**2.3.0 (14 Dec 2026):** the guide, "Blocks and event text", is built with App Builder and published beside it
(`guide/`); the Events tab links to it (Blocks guide ↗). It moved here from the tutorials site, so it always matches
this version. Apps are unchanged.

**2.4.0 (14 Dec 2026):** event text reads back: **New app from text…** in the Events tab's Text view (README › Event
text › Reading). Nothing else changes.

**2.4.1 (14 Dec 2026):** an Image with no picture prints `picture: none` in event text, so it reads back empty
(before, it read back as the default star; issue log 24). Every lesson project now round-trips.

**2.6.0 (21 Dec 2026):** the front door. "(prototype)" is gone from the name. A **For teachers** page
(`teachers.html`, written by `tools/build.mjs` from `tools/showcase.mjs` and the template list; pictures by
`tools/teacher-pictures.mjs`) shows eight apps to open, the four levels, privacy and every template, linked from the top
bar (a cap icon, labelled in ⋯ More) and the Templates dialog. `#template=<id>` opens a fresh copy of a template (your app
goes to Recent). `tools/app-steps.mjs` (click, type, choose, row, draw, wait in a running app) makes the guide's and the
For teachers pictures, and the tutorials' `appPicture:` pictures. Apps are unchanged.

**2.6.1 (21 Dec 2026):** keys keep working after a button changes screen. The clicked button went away with the old
screen and took the keyboard focus with it, so an app such as a reaction timer (Start, then Space) heard no keys until
it was clicked again; the app now takes the focus back (`ui/stage.js`, test `keys-focus`). `tools/app-steps.mjs` gains
`key:` and `click: [Name, n]`.

**2.8.1 (22 Dec 2026):** lesson checks can see the student's own tests. The text a lesson's checks read (the page's
report and guided tutorials) is the sheet text plus one line per test from the Tests tab: `test: Save adds the minutes
(passes)`, `(fails)`, or `(planned)` for a sketch (`checkText` in `src/edu/behaviour-tests.js`). An app with no tests
reads exactly as before, so no existing check changes. For the "Test your water tracker" lesson.

**2.109.0 (3 Jan 2027):** the **Development Record** template, in Records & Work.
- Log each course, book or talk with its date, hours, kind and the standards or goals it links to. Then write what you learned, what you'll try, and later how it went. The list shows which ones still need that.
- **Totals** for the dates you choose, by kind (with a minimum if you set one) and by standard. What's still to come isn't counted.
- **Print the log** with or without what you learned, or save it as a spreadsheet to copy into a registration body's own site.
- The kinds and the standards are lists people change. Renaming one renames it in what's logged, and one in use can't be removed.
- It records only. It has no body's rules in it, as they differ and change, and it never says whether someone has done enough. Certificates stay in the person's own drive, as a link.
- What it asks for came from NESA's own log (date, type, name, standards, hours, provider), the ACT's Teacher Quality Institute, the Medical Board of Australia and Victoria's legal board (hours by kind).
- Tested in Chromium at phone size. Not yet tried on a real phone.

**2.108.0 (3 Jan 2027):** **calendars and maps on a printed page.** Both were left out of 2.105.0.
- **A Calendar prints as a wall calendar:** the month, week, roster or list it's showing, drawn for paper. Every day shows everything on it, with no "+3 more". What a colour means is written beside each entry, for a black and white printer.
- **A Map prints the part it's showing,** with a number on each pin and a list under it of what they are. Pins too close to tell apart share one, such as `1–3`. Places outside that part are counted in a line under the list. Where the person is isn't printed.
- **The street pictures come from OpenStreetMap,** as on the screen, with its credit. With no internet, or in an app opened as a file, the pins print on a plain background.
- **In the code:** `src/core/print-dates-places.js`. Codeswitch asked for it. Not yet tried on paper, or on a real phone or iPad.

**2.107.0 (2 Jan 2027):** the **Rental Condition Record** template, in Records & Work, and backups that keep their pictures.
- Go room by room at move-in, with notes and photos, and again at move-out. At move-out, a new photo goes beside the move-in photo of the same spot. What was recorded at move-in can be read then, and not changed.
- **Two reports:** the move-in record, and move-in beside move-out. Each has the rooms, the photos with their dates, and lines to sign on. They use the Printed page behaviour.
- It records only. It never says what's fair wear and tear, or who pays, and it isn't a state or territory's own condition report form. It needs no account.
- **A backup now has its pictures and recordings in it** (`src/backup-files.js`), for every app with `Export backup`. Before, pictures added with `Import pictures`, recordings, and every picture in App Builder itself were only references, so they were missing when the backup was opened on another device. Older backups still open.
- **Many photos:** the template uses `Import pictures`, so photos go in the browser's file store. The 8 photos that My Case Timeline allows are for a Photo object, which keeps them beside the words.
- Codeswitch said yes to building it. Tested in Chromium at phone size. Not yet tried on a real phone, or with a phone's camera.

**2.106.0 (2 Jan 2027):** **a history of changes.** Codeswitch asked for both, for records people can trust.
- **Required only when something is changed:** a reason saved for an earlier change no longer counts for the next one. The box empties and asks again (*Needed only when*, above).
- **Request and Decide keeps every answer,** newest first, with its date and who gave it, on the request and when it's printed. Changing an answer needs a reason, even for a yes. Until the new answer is saved, the old one stands.
- **They're in a column of the request,** `answers`, which only an organiser can write in once it's locked in Supabase. A second table that's only added to was the other way. It wasn't used because the person who asked can add rows there too, so an answer could be made up, and there'd be a second table to set up. **What it doesn't stop:** an organiser who writes to Supabase directly could still change an old answer.
- An app already made from this template doesn't change. Start a new one from the template to get this.
- A printed table keeps the line breaks in its words.
- Tested with the example rows on a phone-sized screen, and with two people and an organiser signed in to Supabase's own software. Not tried on a real project, a real phone or in Safari.

**2.105.0 (2 Jan 2027):** **print several things on one page,** for a claim, a report or a job sheet (the Export extension).
- **`Print ReportPanel`, with the name of a Container, prints everything showing in it:** words, answers, tables, Cards, photos, drawings such as a signature, charts and QR codes. You arrange the page by arranging the Container, so things side by side on the screen are side by side on paper. It can be hidden, to be a page and nothing else.
- **Printed page, a behaviour for a Container,** sets what's on the page in Design: the title, date, from, to, logo and note, and a list of everything in the Container to tick or untick (`leaveOut`). **Preview the page** shows it, with the app's starting rows. The button's event is then only `Print ReportPanel`. Adding it turns on Export. Settings on the event still work, and are used instead.
- **Each Table keeps its own columns,** headings, money and totals row. `Print` of a table, Table, Cards or List is as it was.
- **An empty box prints as a line to write on,** and every Tab is printed under its name.
- **Left out:** buttons, menus and players, and for now maps, calendars, PDFs, Embeds, the Linear graph and sensors. A hint on the event names those.
- **In the code:** `src/core/print-parts.js` makes the page's middle, `src/core/printed-page.js` is the behaviour, `src/core/print-preview.js` the preview, and `src/core/chart.js` draws a Chart for the screen and the page. Exact rules: `../event-core/LANGUAGE.md` › Printing a page.
- Codeswitch asked for it. Tested in Chromium, with the page saved as a PDF. Not yet tried on paper, on a real phone or iPad, or by an AI.

**2.104.0 (2 Jan 2027):** the **Document Checklist** template, in Records & Work.
- It tracks which documents people still owe you, such as for an accountant, a broker or an office: who each is from, when it's needed, when it was asked for, when it arrived, and who checked it.
- **Arrived and checked are separate.** A person opens the document and puts their name to the check. The app never reads or judges one. If something's wrong, it goes back to *Still to come* with the reason.
- **The files stay in the person's own drive** (Codeswitch's choice). The app can keep a link to each, which has to start with `https://`. It can't tell if a file is later moved or deleted.
- **Who to ask** lists the people with something still to come who haven't been asked in the last 7 days, which the maker can change. No reminder is sent by itself: that would need a server, an email service and a web domain, which is too much for someone to set up alone.
- **Each person can have their own folder or upload link,** which goes in their message. It's one link a person because a folder shared with everyone would show people each other's files.
- **Lists** add every document a job needs in one go. **Ask** writes a message with everything still to come from one person, and opens it in the maker's own email. Nothing is sent by the app.
- **Apps with many cards are quicker:** copying a card's settings takes less work (`copyOf` in `src/core/runtime.js`).
- Tested on a phone-sized screen in Chrome's engine: `tests/browser/document-checklist.test.mjs`. Not tried on a real phone or in Safari.

**2.102.0 (2 Jan 2027):** the **Request and Decide** template, in Records & Work.
- One person sends a request with its cost, a photo and what shows it. An organiser accepts it, sends it back to be changed, or doesn't accept it. Sending it back and not accepting need a reason, which can start from a table of replies with blanks. It suits expenses, excursions and repairs. A person always decides: the app only keeps the record.
- **It's made for Supabase,** and uses an organiser, locking and pictures. Until that's connected, it shows example rows, and a line under the app switches sides.
- **A template can bring its tables' Supabase choices** (`rows` in its file), so the setup window opens with **Private, with an organiser** and **Lock rows once they're sent** already chosen. The maker can still change them. Copying the app's event text leaves them out.
- **Trying an app** before **Ready** now uses it as an organiser too, if the app asks `User.organiser` (`src/core/try-app.js`).
- **Fixed:** in any app with two tall screens, the second could open part of the way down, where the first had been left.
- Tested with the example rows on a phone-sized screen, and with two people and an organiser signed in to Supabase's own software: `tests/browser/request-and-decide.test.mjs`. Not tried on a real project, a real phone or in Safari.

**2.101.0 (2 Jan 2027):** **due dates in working days.** `addWorkingDays(row.sent, 10, daysOff, "date")` is the date 10 working days later. It skips Saturdays, Sundays and the dates in a table's column, such as holidays and days closed, one date to a row. Leave the table out to skip weekends only.
- **You keep the list of holidays:** it knows none itself. Data from websites can fill a table with a country's public holidays, but some are only for some states. `filter(holidays, "where", "Everywhere")` uses the national ones; add your own state's to a table of your own. If that table hasn't loaded, its dates aren't skipped.
- **It's for planning,** not for working out legal deadlines. An app with its own function called `addWorkingDays` keeps its own.
- Codeswitch asked for it, after a real app needed JavaScript to do the same. Exact rules: `../event-core/LANGUAGE.md` › Working days.

**2.100.0 (2 Jan 2027):** **Needed only when.** Must be filled in can wait for something else to be so, such as a reason when a mark or an amount is changed (*Needed only when*, above). A box with Saves to has `changed`. Codeswitch asked for it. Not yet tried on a real phone, in Safari, with a screen reader or by an AI.

**2.99.0 (2 Jan 2027):** money in a Table.
- **Money** is a tick under each number column in Properties (`money: "cost, paid"`): 1450 is shown as $1,450.00, lined up on the right, and so are its Total, Average, Biggest and Smallest. A search finds it written either way. Events, sorting and a cell people can change still use the plain number. A Table without the setting is as it was.
- **Ticked for you when it's clear** (asked for by Codeswitch): when a Table is first given a table to list, a number column with a clear name (`cost`, `hirePrice`, `amountPaid`) starts with Money ticked. `total` and `amount` don't, as they could be hours or grams.
- **Values with a $** can be pasted or typed into a number column, which took only plain numbers before: $1,450.00 is 1450, and Money is ticked. An empty text column given only money becomes a number column, and a note says so. An app that's opened is never changed, and lessons are left alone. A column pasted before any Table lists it is remembered until the page is closed.
- **Print** of a Table prints its money columns as money, unless the action names its own.
- **Said before it runs:** a money column that isn't there, or isn't a number column.
- **The instructions for an AI** ask for `money` and `dates: "words"` on every table with money or dates. *Budget* and *Receipts to expenses* use them.
- **Code:** `src/core/money-columns.js` (the names, reading $ values, ticking), `isMoney`, `shownAs` and `moneyProblems` in `src/core/table-view.js`. Tests: `tests/table-money.test.js`.

**2.98.0 (1 Jan 2027):** picture columns in Supabase tables (`plans/photos-plan.md`).
- **A picture column now works in a table kept in Supabase.** The files go in a private folder in the maker's own Supabase Storage, one for each table. Sounds are still refused.
- **Who sees a picture follows its row,** including locked rows, linked rows and drafts an organiser can't see. A picture can't be changed, or deleted while a row uses it.
- The setup text, **Check it** and **Try to break the rules** cover pictures. A table already set up gets a short text to run when a picture column is added.
- **Code:** `src/row-photos.js`, `src/own-rows.js`, `src/core/supabase.js`. `tests/supabase-here.sh` runs Supabase's own software for the tests. Not tried on a real phone or in Safari.

**2.97.0 (1 Jan 2027):** Supabase tables where people have different parts (`plans/roles-plan.md`, steps 1 to 3).
- **Private, with an organiser:** each person sees only their own rows, and an organiser the maker chooses sees everyone's. `User.organiser` is true for an organiser, so an app can show them other buttons. Until Supabase is connected, a line under the running app switches sides.
- **Lock rows once they're sent:** the maker picks the status column, its words, and which columns only an organiser fills in. People can take a row back to fix it, unless that's turned off. An organiser can't approve their own row, or one that changed after they loaded it.
- **Keep rows private until they're sent,** off by default: an organiser can't see a draft.
- **Goes with another table:** rows such as an order's items follow the row they belong to, and lock with it. **Only add to it** makes a history nobody can change.
- Supabase enforces all of it, with the setup text App Builder writes. **Check it** compares the rules, and **Try to break the rules** signs in as made-up people and tries.
- **Also:** words in a pop-up panel get their room on a phone the first time it opens, and the AI instructions mention Supabase when there's no Google Sheet.
- **Code:** `src/core/supabase.js`, `src/own-rows.js`, `src/rules-trial.js`, `src/ui/supabase-lock.js`. Not tried on a real phone or in Safari. Number 2.94 belongs to another branch.

**2.96.0 (1 Jan 2027):** **Has blanks**, a behaviour for a Text input. Words in [square brackets] become boxes to fill in, and Checks form waits for them (*Has blanks*, above). Two new templates use it, each with a table of comments people can change: **Write a Reply** for a business and **Write Feedback** for a class. Codeswitch asked for it, after a real app needed JavaScript to do the same. Not yet tried on a real phone, in Safari or with a screen reader.

**2.95.0 (1 Jan 2027):** two templates, and a group for them.
- **My Case Timeline** keeps what happened, when, and what shows it, with up to 8 photos, and prints it in date order. **Changes Log** is the same app for building and engineering jobs, with cost, days and who agreed. They record; they never advise, work out deadlines or check a design.
- **Records & Work** is a new group in Templates. Hire Desk, Site Plan Jobs, Café Stocktake, Cool Room Log, Receipts to Expenses, Messages from Your Website and the Gear Loan Tracker moved there. Code Practice and Web Page Practice moved to Everyday. Links to them haven't changed.
- A template can show in a second group (`also:` in its file), only where people would look in both: Kanban Task Board, Fieldwork Log and Cool Room Log.

**2.93.1 (1 Jan 2027):** entries and pictures that could be lost.
- In an app opened from a shared link, pictures added with **Import pictures** went when the page was reloaded. They, and a PDF someone opens, now go in the browser's media store, as in an exported app (`src/play-page.js`). Ones already lost can't come back.
- When the browser has no room left, the app says **Your latest changes aren't saved** and keeps saying so until they are. What was saved before stays. Once something else is saved, it tries again. It also asks before the page closes (`src/player.js` › `#watched`). Before, it said nothing. It also says when a picture or recording can't be kept.
- A backup file still held only a reference to an imported picture or a recording, not the file itself. From 2.107.0 it has the file.

**2.93.0 (31 Dec 2026):** words that fit, three styles for a Text, and buttons that do nothing are named.
- **Words that fit:** in a Container or Tabs that stacks its things, a Text gets taller when its words need more room, and Formatted text does while there's room. What's under them moves down, and the Container grows into the empty space below it. With none left, what's in it scrolls. Design shows the same. Nothing changes where the words already fit, for a thing set to fill, or for a Text placed freely on a screen. The height you give is the least it will be.
- **Style** on a Text: Heading, Normal or Caption (`style: heading`, `style: caption`). A Heading is a heading to a screen reader. A colour of its own is still used.
- **Buttons that do nothing:** the checker and *Read it* name each one. It's a warning, not a mistake, as an app made one job at a time has some until it's finished.
- **A click event inside a function** never runs, so that is a mistake: *Read it* says to move it to the screen.
- **Code:** `src/ui/grow-stacks.js` (the sums), `#growStacks` in `src/ui/stage.js` (measuring), `deadButtons` and `inFunctions` in `src/core/look-over.js`. Not tried on a real phone, in Safari, or with a screen reader.

**2.92.0 (31 Dec 2026):** What just happened, and one running app in Events and Run (below).

**2.91.0 (31 Dec 2026):** PDFs, an extension (`plans/pdf-plan.md`, Step 1).

- **A PDF object** shows a PDF attached in Design, opened by the person using the app, or from an `https://` link. PDF.js (`pdf/1/`, Apache 2.0, a maintained legacy build) loads only in apps that have one.
- **Marks are rows of a table** (`marks: jobs`, with `where` as for Cards and Tables). A pin or box adds a row, with its place in the `page` and `mark` columns, and `words`, `crop` and `file` when the table has them. Tables show it as Pin or Box.
- **Moving a mark** changes its own row. Drag a pin, or the inside of the chosen box; drag a corner to resize a box. Under 5 px (10 px for a finger) is a tap. A moved box is read again as it's let go, and Confirm keeps it.
- **Box fills columns** (`fills: "number, date, total"`): a box puts its words in one column of the chosen row, or of a new row when none is chosen. A reading that's blank, or isn't a number for a number column, changes nothing, and the bar says when a value will be replaced.
- **`PlanPdf.selectedRow`** is the mark's place in its table whatever is filtered or sorted. `Show mark PlanPdf at JobTable.clickedItem` takes a row or a position.
- **Which PDF a mark is on** is the name or link the app uses, or for a file someone opens, the PDF's own id, so its marks come back when it's opened again under another file name. A copy opened in place of a missing PDF takes over its reference.
- Not tried: a real phone or iPad, Safari itself, long PDFs, or a screen reader. A mark can't be moved with the keyboard yet.

**2.90.0 (31 Dec 2026):** Rules & How it works in the event sheet (`plans/rules-in-the-sheet/PLAN.md`, Stage 2).

- **Rules section above Events:** shows Computed values, On the screen (`where` filters, `filters:` controls, self-updating Texts), Must be true (`MustBeFilledIn`), and Behaviours directly from the live project, with expandable **Its text**, **Show the events**, **Open `<Object>`**, **Remove this rule**, and **+ Add rule**.
- **Cross-links:** when an object has both a rule and a custom event, the rule shows a quiet **Also has N event(s) ↓** link that scrolls to and flashes that event.
- **How it works tab** (beside **Blocks** and **Text**): deterministic plain-English read-through of every rule and event in the app (no AI), with **Copy for your AI chat**.

**2.89.0 (31 Dec 2026):** filters for Cards and Tables (`plans/filters-plan.md`, Stage 1).

- **Cards and Tables write `lists:`** (Design label: **Lists rows from table** / **Lists rows from table or list**), while older `shows:` still reads everywhere.
- **Maker `where` filter** (`lists: hires where row.status != "Returned"`): always on, configurable from lists in Design's **Filter** section, and sets the base count for "Showing X of Y".
- **User filter controls** (`filters: "HiresCards.type"`, `"HiresCards.dueBack >="` / `"<="`): added from **People can filter by** in Design on Tick list (`look: buttons` pill buttons), Dropdown (with "All"), Toggle, or range Text inputs. Combines OR within a Tick list and AND across controls, search, and event `Filter` actions, with a **Clear all** button.
- **Search on Cards:** `search: yes` now works on Cards as well as Tables.

**2.88.0 (31 Dec 2026):** a screen as a list to fill in. See *Objects, a screen as a list*, under Behaviours.

- **Objects** is between Design and Text view.
- **A Text input can become a Dropdown,** or a Dropdown a Text input, and events follow. Text view does the same.
- **Exported apps** no longer carry the look of these two views.

**2.87.0 (31 Dec 2026):** a screen as text, beside Design. See *Text view, beside Design*, under Behaviours.

- **Text view** underlines what people are meant to change, and offers what fits.
- **Backspace and the arrow keys** in that text are the text's own, and don't move or delete the selected object.

**2.86.0 (31 Dec 2026):** a form made from a table. See *A form from a table*, under Behaviours.

- **Make a form for this table** is at the top of Design when a table's rows show on the screen and it has no form. It's under each table too.
- **A Dropdown has a Label,** as a Text input does: `label: "Suburb"`.

**2.85.0 (31 Dec 2026):** totals people can see, with no event.

- **A Text keeps itself up to date.** `Total: {asMoney(totalCost)}` in a Text's own words is worked out, as words on a card already were. Before, people saw the formula itself. If an event sets that Text's words, the event is in charge and nothing changes. Words with a slip in their `{ }`, or a random value, stay as they're written, and App Builder says so.
- **Summary row** at the bottom of a Table: a Total, Average, Count, Biggest or Smallest under each column you choose, for the rows showing.

**2.84.0 (31 Dec 2026):** choose how a table's rows are shown, and get a screen for them. See *Showing a table's rows*, under Behaviours.

- **Show them as,** on Cards and Tables: cards one under another or side by side, a short list, a Table, or your own design.
- **A line for each column** to show it or not, give it a label or heading, and move it. **+ Computed column** adds one there.
- **Under a form that saves,** App Builder offers to add the screen people see its rows on.
- **A Table** has `headings` and `dates: "words"`. Design shows the answers of computed columns in Cards and Tables, which it left blank before.

**2.83.0 (31 Dec 2026):** a form's boxes are matched to columns for you to say yes to. See *Matching boxes to columns*, under Behaviours.

- **On a box,** App Builder offers the column that fits its name or label, or a new column when there isn't one.
- **Under the screen,** it lists boxes nobody saves, on a form where others are saved. It also offers to make a table from a whole form.
- **`savesTo: "nothing"`** says a box isn't meant to be saved, such as a search.

**2.82.1 (31 Dec 2026):** under **What people type**, plain text is called **Text**, as it is on a table's column. It was called Words. Saved apps and event text are the same.

- **Plan it first** calls parts what App Builder calls them: **Text input**, **Dropdown** and **Text**, not Box, Choice and Words. Plans made before still read the same. No AI has tried the new wording yet.

**2.82.0 (31 Dec 2026):** Undo after removing. See *Undo after removing*, under Behaviours.

- **Undo after removing**, in the app's Properties. After someone removes something, Undo shows for 8 seconds, and puts back everything that tap changed.

**2.81.0 (31 Dec 2026):** pop-up panels, for a form or details over the screen. See *Pop-up panels*, under Behaviours.

- **Pop-up panel**, in a Container's Properties. Show opens it, and Hide, × or Escape closes it.
- **Opens a form** can open one, and Saves a form closes it.

**2.80.0 (31 Dec 2026):** a Dropdown people type in, for picking one from a long list such as customers. See *A Dropdown people type in*, under Behaviours.

- **People type to find one**, in a Dropdown's Properties, with more columns to show and search if you like. Off until you choose it.
- **Fixed:** renaming a table's column left Cards, Dropdowns, Calendars, Maps and Charts pointing at the old name. They follow it now.

**2.79.0 (31 Dec 2026):** a Table people can sort, search and change. See *A Table that does more*, under Behaviours.

- **People can**, in a Table's Properties: tap a heading to sort, search the rows, and change the columns you tick. All off until you choose them.
- **`## StockTable edited`** runs after someone changes a cell.

**2.78.0 (31 Dec 2026):** a form for one row of a table, with no events to write. See *A form for one row*, under Behaviours.

- **Opens a form, Saves a form and Removes what's open** are behaviours. **Saves to**, on a box, is its column.
- **`## SaveButton.SavesForm saved`** runs after it saves, and `SaveButton.ChecksForm.passed = false` stops it.

**2.77.1 (30 Dec 2026):** the note under the preview, and the red outline on a condition, no longer say an event in a loop didn't run when it ran for one of the rows. They still say so when it ran for none. Saved apps don't change.

**2.77.0 (30 Dec 2026):** a function can name values of its own, as the steps of a computed value can.

- **Name a value** in a function, or `- days = 3` in its text. It's just for these steps, and has its own colour there and in computed values, so it doesn't look like a variable of the app.
- **A mistyped variable is still caught:** a name that nothing uses gets "There's no variable called …".
- **Comparisons say the sign and the words,** such as `<` is less than, everywhere one is picked. The sign has the colour signs have in a formula (`src/ui/comparison.js`).
- It came from the small AI test of 2.76.0: one of its four apps didn't open, only because it named values in a function. That app now opens as it was written.

**2.76.0 (30 Dec 2026):** in the steps of a computed value, an If is picked from lists, as on the event sheet.
- **Pick what to check, then how** ("is empty", "is less than"), and type only the value it's compared with. **+ Condition** adds another, joined with and or or.
- **Write my own** is there for what the lists can't say, such as a sum or brackets. Conditions already written open as picks when they can.
- Files and event text are the same as before: an If is still kept as `returnedOn == ""` (`src/core/step-condition.js`).

**2.75.0 (30 Dec 2026):** computed values. See Computed values.
- **A table column or a variable can work itself out** from other values, on one line or in steps, and stays up to date without an event.
- **The AI instructions** ask for a short sum on one line, and steps instead of a formula inside a formula. No AI has tried the new wording yet.

**2.74.0 (30 Dec 2026):** the AI instructions ask for each rule in one place.
- **Work it out once.** A sum or check that two screens need goes in one function that gives the answer back, and a limit such as 30% in one variable. Both café apps in the change test worked out their warning twice, once for each screen (`tests/evals/changes/RESULTS.md`). No AI has tried the new wording yet.

**2.73.0 (29 Dec 2026):** changing an app people already use (`tests/evals/changes/RESULTS.md`).
- **A column added to a remembered table** is blank in the rows people had already added, and in rows from a backup. Those rows didn't have it at all before, so an event that used it stopped with an error, or a card showed `{row.stock}` as written.
- **The AI instructions for changing an app** say so, and how to fill it in when the app opens.

**2.72.0 (29 Dec 2026):** small slips in a pasted app are put right, and more silent faults are pointed out. See Small slips put right.

**2.71.0 (29 Dec 2026):** two things that stopped an AI's apps working the first time (`tests/evals/plans/RESULTS.md`).
- **Cards keep their title and details** when event text puts something on them as well. Before, only what was put on them showed, so a list of hires didn't say which tool. `titleField` and `bodyField` become words at the top of the card, to move or change like any others, unless something on the card already uses that column. Apps already saved look the same.
- **One `#` too many on every heading in a section,** such as `###` straight under `# Function ShowTotals()`, is read as if they began at `##`. A heading that skips a level under another is still a mistake.

**2.70.0 (29 Dec 2026):** three gaps that the apps an AI made from a plan ran into (`tests/evals/plans/RESULTS.md`).
- **Sums with dates:** `daysBetween(row.due, today())` is how many days late, and `addDays(today(), 14)` is a due date. They go by the calendar, and a blank date gives a blank answer. An app with its own function called either keeps its own.
- **`Remove rows from jobs where row.status == "done"`** removes every row that matches, at once. One condition; for more, a loop. Rows with a blank stay when the condition is less than or more than, such as a date before today.
- **`if(open, "Open", "Closed")`** works when `open` is true or false. Before, it had to be `open == true`. A number or words there are still a mistake, with a message saying to compare them.

**2.69.0 (29 Dec 2026):** **faults found by using it.** Every template was opened at phone and laptop sizes, and every browser test was run in Safari's and Firefox's engines (`.github/workflows/other-browsers.yml`, weekly and by hand).
- **Safari:** the ready-made quizzes froze when Check was pressed. They read their own address, which was over a million letters long, so an Embed's page now gets a short one. Scanning a QR code or barcode works. Email, call and text buttons leave no blank tab.
- **Safari and Firefox:** keys reach the app again after a button that takes itself away, such as Start in a game.
- **Phones and iPads:** App Builder's own menus open in front of the page and stay on the screen. Rows of settings wrap.
- **`Remove jobs[index]` inside For each** takes out the right rows. It used to skip one after each it removed.
- **Filter** with `<=` or `>=` leaves out rows with nothing in that column, and `== ""` clears those filters too.
- **`\n` in quotes** is a new line, so `split(PasteInput.text, "\n")` splits a pasted list. The AI prompt says so.
- **The Map** counts a Menu and links in Formatted text, so it no longer says those screens can't be reached.
- **Templates:** older ones say what each box is for, write money and dates as people do, and fit a phone (*Rearrange on phones*).
- **Sound recorder:** its Choose button can be read in a dark app.
- **Downloaded apps** keep accents and symbols in an Embed's page whole.
- **Guided tutorials, in every browser:** the highlight moved on as soon as the mouse went down, and scrolled the page, so a click of normal length could miss. "Open this screen" didn't open it, and the step went on the wrong screen. "Click a field to rename it" could never move on. The highlight now waits until the button is let go, and the tests press as long as a person does.
- **Turning a flashcard back** with another button could crash the page in Safari's engine.

**2.68.0 (29 Dec 2026):** **Plan it first, after 32 trial plans and six finished apps** (Claude Haiku and Sonnet).
- **Screens and columns called Item, Time or Today keep their names.** Starter screens called them Item2, and then the check said Item was missing. Starters made before this are matched too.
- **A blank example is blank**, however the AI writes it: `(empty)` stayed as words and broke dates.
- **Lists the app works out** borrow rows from the right saved table, by their columns as well as their name ("item, share" is about items).
- **`Choice Supplier: from stock`** offers the suppliers, each once. A Choice with no options takes them from what the steps choose.
- **Tapping:** one tap line after two lists is for both. `Tap Mia 2026-12-22` finds the shift, not the person. `removes from items and recipes` is two things.
- **The instructions** ask for the person's own example as one of the jobs, with their numbers, and for each job to start on the first screen.

**2.67.0 (29 Dec 2026):** **Plan it first, after two real AI chats.** Matthew asked two models to plan the same app, a café working out what to charge. Both plans read and made working screens, and both showed things to fix. The instructions now ask for the fewest screens and nothing extra, answers worked out again and put right inside the plan, a job that sets off each warning, one word for each option, changes saved where the sums read them, and a way to remove things. App Builder now reads `Choice Ingredient: from ingredients` (it offers what's saved), knows a worked-out list from a saved one, taps the right list when a screen has two, and looks for the answer in `See Making cost of $0.32`. A plan with more than seven screens is asked whether some could be one. The two plans are in `tests/plans`, checked by `tests/real-plans.test.js`.

**2.66.0 (29 Dec 2026):** **Google Sheets** is the new name for the Online data extension, which was hard to find. Matthew wanted his band to keep one song list they can all change, and asked for others to be able to do the same. App Builder could already read any sheet shared by link, with no sign-in, so this makes that part easier to find and use.
- **`Open sheet for songs`** opens the sheet a table reads, for a button. Who can change it is up to its sharing in Google.
- **An AI can use it in a new app.** The prompt says when it suits, and that the person connects their own sheet afterwards. **A few quick questions** suggests it for several people.
- **The set-up window** says how to add other people as editors.
- **Fixed:** for a table marked as from a sheet but not connected yet, the set-up window's link box held a made-up address ending in “undefined”. Now it's empty.
- **Template:** Band Song List. It shows made-up songs until a sheet is connected.
- **Still true:** the app can only read the sheet, anyone with the app can read all of it, and a downloaded app opened as a file on a computer shows the example rows. A sheet that isn't shared by link can't be read.

**2.65.0 (29 Dec 2026):** **Plan it first** in Create with text / AI (*Plan it first*, below). Matthew said making an app with AI "just jumps straight to a product", with no mock-ups to agree on first. Now the AI plans the screens with you, App Builder draws the plan and makes real starter screens from it, and only then does the AI add the logic. The app that comes back is checked against the plan. **Just build it** is the prompt as it was. A plan starts with what the app does for you, before any screens, and the answers it gives are checked in the finished app (*Plan it first*, step 7). The logic can be added one job at a time (*Plan it first*, step 4). Matthew wanted an AI that "co constructs with you" at each step "rather than just provide the final product". Planning with AI is for adults making prototypes for now (his decision, the same day), so the window and its example say so. A plan also says how people will use the app, step by step. App Builder follows the steps to test the plan, plays them on the starter screens and tries them again in the finished app (*Plan it first*, step 6). The AI also lists what it wanted and App Builder doesn't have, with the plan and after the app (step 8). Both were Matthew's ideas. Tests: `tests/plan-howto.test.js`, `tests/browser/plan-first.test.mjs`.

**2.64.0 (29 Dec 2026):** **Update my site.** An app opened with **Edit in App Builder** in Site Builder has this button beside Save. It puts the new version in the site, in place of the old one, and Undo in Site Builder brings the old one back. What was typed while running the app never goes. The button belongs to that one app (`src/site-return.js`): it's gone after New or a template, and back when that app is. An app too big for a link comes over through `../shared/app-handoff.js` (`?site=<ticket>#from-site`).

**2.63.1 (29 Dec 2026):** a phone app's Properties no longer show the word "null" under Page height when nothing is selected.

**2.63.0 (29 Dec 2026):** **Rearrange on phones** (*Rearrange on phones*, below): an app made at Web page or Wide size can put its things one under another on a phone, at a size people can read. Off unless it's ticked, and an app without it looks as it always did.

**2.62.0 (29 Dec 2026):** **Google Form answers**, an extension. `Import form answers to messages: extra = "notes"` goes under a button such as Get new messages. The person signs in to Google, picks the sheet their form fills in, and new answers become rows, once each. After the first time it's one press, plus signing in when that has run out. Matthew tried a test of it with a real form on 29 December and chose to build it in. Template: **Messages from Your Website**.
- **How it knows what's new:** the table needs a text column called `timestamp`, which Google puts on every answer. What has come in is also remembered with the app's records, so an answer the owner removes stays gone. The sheet picked is kept there too, never in the app's file, text or links.
- **Columns find their questions by name** (`howManyPeople` is "How many people?"). `extra` names the column for the rest. Without one, the app says which questions had nowhere to go.
- **Where it works:** App Builder, play links and My apps, at the addresses registered with Google. An app exported to a page of its own says to use My apps. Only the sheet's first tab is read, and changing the sheet's date style would bring every answer in again.
- **Code:** `src/core/form-answers.js` (what's new), `src/ui/form-answers.js` (the windows), `src/drive/google-picker.js` (Google's picker and reading the sheet; it needs the Google Picker API turned on, and no key).
- **Cards you design grow for long words:** a Text on a card that would have been cut off gets the room it needs, and what's under it moves down (`src/ui/grow-cards.js`). Cards whose words fit are unchanged. Text inside a Container on a card doesn't grow yet.

**2.61.0 (29 Dec 2026):** **My apps** (`my-apps.html`), a private home for someone's own apps. They sign in with Google or Microsoft, see the apps saved in their drive, and use one on any device. See My apps, under Your drive.

**2.60.1 (29 Dec 2026):** **Make an app with AI** (`make-with-ai.html`), a guide for adults and small businesses, linked from Create with text / AI. Matthew read the draft and chose to put it live. Written by hand, so change it when that window changes. Its picture is `guide/ai-questions.png`.

**2.60.0 (29 Dec 2026):** Create with text / AI has four optional questions under **What should the app do?**, called **A few quick questions**. Matthew asked how people would know whether an idea suits App Builder. An answer App Builder can't meet says at once what happens instead, and the answers go into the prompt. A first version had the AI ask the questions; Matthew suggested a form, which gives the answer before anything is copied and keeps questions out of replies meant for pasting. The prompt for a new app also has the AI say first which part of an idea won't work, and build the closest version that does. Pasting a reply with no app in it says so, instead of listing every line as an error. Questions, notes and limits: `src/core/idea-check.js`; update them when App Builder can do more. Not tried with an outside AI chat.

**2.59.1 (29 Dec 2026):** fixed: words on a card that used a function with a variable of its own, such as `{PlacesLeft(row.id)}` adding up in `booked`, could freeze App Builder or the app. Each change to the variable started the cards again, from inside the function. Now the cards are worked out once for each change to the app (`#dealCards` in `src/core/runtime.js`).

**2.59.0 (29 Dec 2026):** sensors (the new Sensors & micro:bit extension). A **micro:bit** object gives an app the temperature, light, sound, tilt, buttons and shaking of a micro:bit V2 on a USB cable, and can show words or an icon on its lights. **Phone sensors** gives the tilt, compass, shaking and sound of the phone the app is on, with the same names. Each has a pretend one for trying an app. App Builder has the micro:bit's program ready to drag on (`microbit/1/`, made from `src/microbit-program.py` by `tools/microbit-program.mjs`). Example: the **Cool Room Log** template.

**2.58.1 (29 Dec 2026):** each app has its own records. Before, all the apps made on the plain address shared one place for Remember between visits, so a new app with a `jobs` table opened with the last app's jobs. And a changed app's new play link started empty. Now a new app starts with its own rows; making a new version from text keeps the records (a tick box says so, and can be unticked); and a new play link offers the records from the link before. Nothing already kept moves or is lost: see Whose records are whose. Links made before this version can't offer theirs; `Export backup` and `Import backup` still move those.

**2.58.0 (29 Dec 2026):** three new parts. A **Calendar** shows a table's rows on their days, as a month, a week, a list, or a week with a row for each person or thing (Tables). **Formatted text** has headings, bold, lists, tables and links, which can go to a screen (Basic). **QR code** shows its text as a code, and **Scanner** reads QR codes and the barcodes on packets with the camera, a picture or typing (the new QR codes & barcodes extension). Example: the **Hire Desk** template.

**2.57.0 (29 Dec 2026):** `Print` can make an invoice, a quote, a receipt or a report (the Export extension).
- **Settings:** `title`, `from`, `to`, `date`, `logo`, `columns`, `money`, `totals` and `note`, as in `Print LinesTable: title = "Tax invoice 7", money = "cost"`. With none, it prints the same plain table as before. The page is made in `src/core/print-page.js`.
- **`Print` takes a Table, Cards or List object too,** and prints only the rows it's showing, so one customer's lines can be filtered and printed.
- **Trying an app** (the AI check) now puts an address in an Email box and a number in a Phone box, so a button that opens an email isn't reported as broken.

**2.56.1 (29 Dec 2026):** Undo of a sub-event just added chooses the event it was in. Before, no event was chosen, so a guided tutorial had nothing to point at and stopped (A reaction timer, Build 3; found by the lesson audit's `--slips`).

**2.56.0 (29 Dec 2026):** buttons that start an email, a phone call or a text message, and money and dates written for people.
- **`Open email to`, `Open call to` and `Open text to`** (Level 4) open the person's own app with the address or number, subject and message filled in. Nothing is sent until they press send. `\n` starts a new line in a message. A file can't be attached. The links are made in `src/core/contact-links.js`, and `Open` still takes web pages only.
- **`asMoney(739.2)`** is $739.20, and `asMoney(x, "€")` uses another sign. **`asDate("2027-01-05")`** is 5 January 2027, and `asDate(date, "short")` is 5 Jan. Tables keep the plain number and date. An app with its own function called either keeps its own.
- Not checked on a real phone or with a real email app: tests check the link the browser is given.

**2.55.0 (29 Dec 2026):** **How-to**, step 3: an **AI voice** (Kokoro, seven voices). **Make the voice** makes every line first, with a count, then Play and Record a video use it. It runs in the browser, after one download of about 115 MB.

**2.54.1 (29 Dec 2026):** apps made from text are more reliable. Five small business apps were made from plain requests with only the copied prompt; these are what went wrong. (1) A Dropdown with no starting choice, or on one that isn't offered any more, showed its first choice while events got "Option 1" or the old one, in apps made in Design too. Events now get what it shows (`dropdownChoice`, components.js), and one set to `""` shows “Choose one”. (2) A card's words can have quotes and `{ }` inside `{ }`, as an event's can, and the check before Make the app finds a formula people would see as it's written (`asWritten`, look-over.js). (3) A dialog's name or a list of tables without quotes, and `F(x = 1)` inside a formula, now say what to write. (4) The AI instructions show those quotes, and warn that a screen starts again when it's opened, that two rows can share a name, that data stays on one device, and that a PIN made with events keeps nobody out. (5) Edit this app in the AI window gave an error and left the extension ticks as they were. Tests: `text-to-app` (unit and browser).

**2.54.0 (29 Dec 2026):** controls for reading aloud. `Say "…": controls = true` shows Pause, Carry on and Stop while it reads, and `Pause speech` and `Resume speech` join `Stop speech` for the maker's own buttons. Carrying on starts from the beginning of the sentence it was in, since many phones throw away what a paused voice had left. Starting to listen stops the reading. Fieldwork Log uses the controls.

**2.53.0 (29 Dec 2026):** the **Code box**, for apps about coding (the Code extension). The person using the app writes Python, JavaScript or a web page in it and presses Run (or Ctrl+Enter); it says what was printed, which checks passed, and what went wrong with its line marked. Its starting code sits under its line in event text, indented, between `~~~python` and `~~~`. `checks: tests` names a table with `try` and `expect` columns, each worked out in the box's own language after the person's code (`printed` is there to use too; an empty `expect` means "is true"). `Filter AnswerBox by "task" == n` uses only some rows. New blocks: `Run AnswerBox`, `## AnswerBox finished` (`passed`, `total`, `wrong`, `printed`) and `## AnswerBox failed` (`problem`); `AnswerBox.text` is the code, so events can set it, and `## AnswerBox.text changed` works. `look: "plain"` shows only the code. **It's a plain text box laid over its own coloured copy** (`src/ui/code-box.js`, `.cbx-*`), so phones, screen readers and Undo work as usual and an app file doesn't carry CodeMirror; the two must keep the same font, padding and wrapping (a browser test measures them). Tab indents; Escape then Tab leaves. Python's slips are said in plain words (`src/core/python-errors-plain.js`). **A web page** (`~~~html`) is drawn beside its code each time it's run. It has no internet and no storage, and links out of it do nothing (`src/core/code-page.js`). Its checks are JavaScript, with `text("h1")`, `count("li")`, `style("h1", "color")` and `click("#go")`; they run in a second copy, out of sight. A page shares the app's thread in most browsers, so its loops get a clock and stop after a second (`src/core/loop-guard.js`); a loop in an `onclick="…"` isn't covered. Templates: Code Practice and Web Page Practice. The checks are in the app, so someone who looks for them can find them: fine for practice, not for a test that counts. Tried in Chromium only.

**2.52.0 (29 Dec 2026):** **How-to**, step 2: **Record a video** saves the how-to as a video, with its captions, and your own voice if you tick **Record my voice**. Chrome and Edge on a computer. Made in the browser and sent nowhere.

**2.51.0 (29 Dec 2026):** the template **Receipts to Expenses** takes the place of Mark a Class Set as the AI chat example. Photos of receipts go out as a PDF with a prompt, the answer comes back into `readings`, and each receipt is checked beside its photo before it joins `expenses`, so pasting again never changes a confirmed row. Then the spending by category, as a chart, Excel or CSV. Five made-up receipts, one handwritten and one with a mark over its total. `#template=mark-class-set` opens it.

**2.50.0 (29 Dec 2026):** code parts, with the new **Code** extension. The maker writes one whole function in Python or JavaScript, and events run it like any function: `- OrderList(stock = stock, weeks = WeeksSlider.value)`. Its answer comes a moment later, under `## OrderList finished`, as `OrderList.result` (a value, a list, or rows for `### For each row in OrderList.result`). `## OrderList failed` runs when it stops with a mistake or takes over 5 seconds, with `OrderList.problem`; `OrderList.printed` is what it printed. Run again while it's busy, only the newest values are used next, so a Slider can run it. In event text it's a `# Code OrderList` section with the code between `~~~python` and `~~~` (``` is read too). **What it's given is read from its own first line** (`signature` in `src/core/code-parts.js`), so there's no second list to keep in step. Each part opens in the Events tab with an editor, Try it (values can be names from the app), and the slip explained with its line (`src/core/python-errors.js`, copied from the tutorials: change it there first). **How it's kept safe** (`src/code-runner.js`): code runs in a hidden frame with its own origin and no network, in a worker, with values in and values out as JSON. It can't reach the app, the page's storage, or the internet; `tests/browser/code-runner.test.mjs` tries to break out of each. JavaScript gets a new frame every run. Python stays loaded, and is dropped only if a run has to be stopped. Python is Pyodide 314.0.7, served from `python/`; downloaded apps load it from tools.learningwaypoints.com, so they need the internet the first time. The runner is here and not in waypoints-components because only App Builder uses it so far. The Tests tab and the AI window's try can't run code, and say so. Template: Café Stocktake. Next: the Code box (`plans/code-plan.md`).

**2.49.0 (29 Dec 2026):** **How-to**, step 1: show people how to use your app, from a script in plain text. See *How-to: show people how to use an app* below, and `plans/how-to-videos.md`. Recording it as a video, and an AI voice, come next.

**2.48.0 (29 Dec 2026):** the outside world. Three extensions, and two actions in Export. **Maps**: a Map object with a pin for each row (its own small OpenStreetMap drawing, credit always shown; pictures need a web address, so an app opened as a file shows pins on a plain ground), `Find location` with `## Location found` and `Location.lat`, `Centre FindsMap: lat = …, lon = …, zoom = …`, `FindsMap.clickedLat`, and the function `distance(lat1, lon1, lat2, lon2)` in km. **Speech**: `Say "…": language = "fr", speed = 0.8`, `Stop speech`, `## Speech finished`, and `Listen for NotesInput`, which first says that many browsers send the sound to their maker. **Data from websites**: `Import data to forecast: from = "weather", place = "Ballarat"`, with a fixed list of services that need no key (weather, places, earthquakes, holidays, money, wildlife); credit shown; if one can't be reached, the old rows stay. **Export** gains `Import CSV to finds: match = "code"`, checked and shown before any row goes in, and `Import text to NotesInput`; `## forecast imported` runs after either. Template: Fieldwork Log. Open-Meteo's free service is for non-commercial use, and OpenStreetMap may limit heavy business use.

**2.47.0 (28 Dec 2026):** **Add an object → Ready-made** gains eight parts from waypoints-components 0.11.0: a **3D viewer**, **Slope explorer**, **Spreadsheet**, **Reading evidence**, **Image labelling**, **Before and after**, **Image hotspots** and **Text identification**. The 3D viewer makes a model from parts you list (box, cylinder, ball and so on, up to 60), so it can be written in event text or by an AI, or it shows a `.glb` file of yours, up to 10 MB. It sends the part someone chose; events can choose, colour, hide or show a part and change the view. Settings can now be a choice, a colour, or one of the app's own pictures and 3D files. Animations in a 3D file don't play, and positions on a picture are typed as percentages. An app with your own files can't be shared as a link, as before, so save or export it. The templates for the older parts stay as they are.

**2.46.0 (28 Dec 2026):** an extension, **AI chat**, for handing work to the person's own AI chat. `Copy prompt for marks: ask = "…", using = "questions, pages"` copies the maker's words, those tables' rows and how to answer. `Paste answer to marks: match = "code"` checks what comes back, shows it, and fills in the rows, or says what to tell the AI; `## marks pasted` runs after. The app connects to nothing (`src/core/ai-chat.js`). Export & Backup gains `Import pictures to pages: code = "S{index + 1}"` (choose any number, a row each, at most 1800 pixels) and `Export pictures from pages: as = "PDF"` (or a zip). PDFs can't be brought in: save the pages as pictures first. A template, **Mark a Class Set**, has five made-up pages. In an exported app, these pictures are kept as files in the browser, so a JSON backup doesn't have them. An exported app is about 20 KB bigger.

**2.45.0 (28 Dec 2026):** a behaviour, **Can be reordered** (`Reorders`), for a List, Table or Cards. Each row gets a grip to drag, or the arrow keys, and the list or table itself changes order. `## Tasks reordered` runs after.

**2.44.0 (28 Dec 2026):** **Cards you design.** Choose Cards, then **Design your own card**: put any objects on the first card, and every row gets the same. Words use `{row.title}`; a picture, colour, tick, value or Hidden can come from a column. A button on a card knows its row: `songs[Likes.index].likes += 1`. How it works: `src/core/cards.js`.

**2.43.0 (28 Dec 2026):** a **Progress bar** (Basics, from Level 3), as a bar (`40%`, `4 of 10`) or as named steps, set with `Bar.value`; and a **Photo gallery** (Media, Level 4), pictures from a table or list with words under them. A tap opens one big, with the ones before and after, the arrow keys and Escape.

**2.42.0 (28 Dec 2026):** getting around. **On every screen**, in Properties, shows a header, a Back button or anything else on all the screens, with what's inside it; *Shows on* leaves some out. It's made once, on its own screen, and its events go under All screens. A **Menu** (Layout, from Level 3) goes to each screen and marks the one people are on, with no events: a row, or one ☰ button. **Go back** goes to the screen before. In text: `every screen: yes; not on: "Welcome"`, `menu` and `- Go back` (`src/core/every-screen.js`).

**2.41.0 (28 Dec 2026):** a ready-made part (Number line, Timeline, Probability trials) is in the app's event text with all its settings: `- Line1: number line; smallest number: -6; largest number: 4`, and a line for each point, event or outcome under it. So an AI can make and change one, and the text brings the whole app back. A setting that can't work is pointed out on its own line. Text from before still reads. The form is in `event-core/LANGUAGE.md`, and the words come from each part's `face`, so a new part needs no code here (`src/core/ready-made-text.js`).

**2.40.0 (28 Dec 2026):** forms. **Must be filled in** goes on a Text input, Dropdown, Tick list or Toggle, and **Checks form** goes on the button. Pressing it shows what to fix under each box, in words that fit it (“Use a number from 7 to 12.”), and goes to the first. Each message goes as soon as its box is right. The button's clicked event still runs, so the maker writes `### SendButton.ChecksForm.passed == true` before saving. Only what's showing is checked, so a form in steps works. Labels of boxes that can be left empty say “(optional)” by themselves. A new object, **Tick list**, is for choosing any number: `ClubTicks.chosen` is a list, and a table's cell can put it back. Tests can write `Tick "Chess" in ClubTicks`. The rules are in `src/core/form-check.js`, and the wording and its reasons in `event-core/LANGUAGE.md`.

**2.39.0 (28 Dec 2026):** a table's rows can be kept in the maker's own **Supabase** project (the new **Supabase** extension, off by default). People sign in, on any device. **Who can use them** is set for each table: **Private** (each person's own rows), **Shared, edit your own**, or **Shared, edit each other's**. The rules are in Supabase, so choosing another gives new setup text, and Check it makes sure the two agree. A private table never becomes a shared one: that's a new table. Turning it on puts **Supabase** in the Project list, for the whole app: select it, and Properties has the project's address and publishable key, the tables to keep there, and the people. For each table, App Builder writes the setup text to paste into Supabase's SQL Editor, says what each part does, and checks the rules it made. **Try to break the rules** has one made-up person go after another's row, and **What could go wrong** covers secret keys, tables with no rules and AI tools. **Rows come from** is also in the Properties of a Table on the screen. Changes save by themselves; offline, they stay on the screen and are sent later; one Supabase refuses is undone. Sign-in works in Run and in the exported web page, never on a play link (links leave the project out and show the example rows). New trigger `Log failed`. App Builder still runs no server and never receives the rows or passwords. Plan and limits: `plans/supabase-plan.md`.

**2.38.1 (28 Dec 2026):** **Duplicate** on a Container or Tabs copies what's inside it too. Before, the copy was empty. Event text can say which copy something is in: `in: Card (copy 2)`. With no number it's the first, as before. Before this, something in a second copy was written as if it were in the first.

**2.38.0 (28 Dec 2026):** a **Text input** has a **Label** and **What people type** (Level 3): words, a long answer, a number, a date or a time, with limits for the last three. A number box gives a number, `YearInput.value`, so no `int(…)`; an empty one works like an empty number cell. In event text: `label: "Year level"; takes: "number"; from: 7; to: 12` (`event-core/LANGUAGE.md` › What a box takes), and the AI prompt teaches it. Limits guide the box but don't stop someone typing past them: checking a form is the next step. Older apps are unchanged. Code: `src/core/input-kinds.js`.

**2.37.0 (28 Dec 2026):** **Add an object → Ready-made** (Level 4): a **Number line**, a **Timeline** and **Probability trials** from waypoints-components, set up in a form instead of in HTML. *Properties* lists the event lines each one works with. The app keeps the component's name, version and settings, never its code, so an app with one can be shared by link (a pasted page still can't). A change that wouldn't work, such as a smallest number above the largest, is put back with the reason. It's still an Embed: no new event wording, and apps made before this don't change. Not yet: the AI prompt doesn't know about them, copied event text doesn't carry their settings (pasted back into the same app, they're kept), and Site Builder still treats an app with one as too big to edit by link. See *Shared components*. Tests `ready-made`, unit and browser.

**2.36.0 (28 Dec 2026):** the **Templates** window has new groups, by what a template is about: Everyday, Data & Media, Games, **Music & Sound**, **Maths & Science**, **Embeds** and Tutorial apps. Niche & Advanced is gone. The groups are `TEMPLATE_TIERS` in `src/templates.js`, and links to a template (`?template=`, `#template=`) are unchanged. A new template, **Make a Tune** (`src/templates/make-a-tune.js`): the Piano's notes go into a list, then play back on a chosen instrument.

**2.35.0 (28 Dec 2026):** events can change the sound a **Piano** makes, with **Set instrument** (`- Piano.instrument = "Organ"`, or `SoundPicker.value`). The **Jam Pad** template uses the Piano in place of its eight buttons. The Piano marks the notes of the scale chosen, or the next note of the song; the sound dropdown sets the Piano's instrument, which the beat grid uses too; and a plugged-in music keyboard plays the Piano. A to K still play the scale. A Minor starts on A4, as the Piano starts at C4. Tests `music`, `templates`.

**2.34.0 (28 Dec 2026):** **Options → Suggest an idea**, for asking for something App Builder doesn't do yet, shared with Site Builder. It's also at the bottom of **Extensions**. Two questions, plus the tool and version, go to a Google Form of its own. There's no link to their work and nothing about what they pressed, and it isn't offered in a locked lesson.

**2.33.0 (28 Dec 2026):** **Flips**, a behaviour for things with two sides, such as flashcards. A Button or Text has words on each side, and a Container has anything on either. A tap turns it, or only your events do. See *Behaviours* above. New blocks: `Card.Flips.flipped == true`, `Card.Flips.flipped = false`, `Card.Flips.back = "Paris"` and `Card.Flips.enabled = false`. Apps made before this don't change.

**2.32.0 (28 Dec 2026):** Music has a **Piano** to put on a screen: two octaves from middle C, played by mouse, touch (more than one finger, or sliding along) or keyboard (arrow keys move, Enter or Space plays). A note sounds for as long as its key is held. Its settings are the instrument, whether the note names show, and whether a plugged-in music keyboard can play it, which is the only one that makes the browser ask for MIDI. **Piano is played** (`## Piano played`) gives `Piano.note`, the MIDI number, and `Piano.noteName`, such as `F#`. **Highlight note** (`- Highlight Piano: note = 64`) marks a key with a colour, a dot and its name, and **Clear highlights** (`- Clear Piano`) takes them all off. The keys are drawn in `src/ui/piano.js`; the sound, events and highlights are in `src/core/runtime.js`; tests `music`.

**2.31.1 (28 Dec 2026):** five templates fixed. **5-Letter Word Guess** shows its letters, on a Text over each square, and colours each square by itself; before, one check decided the colour of the whole row. A double letter counts once. **Budget** takes its categories from the `categoryTotals` table, so a name is changed there, not in the events and two dropdowns. **Flashcards** has no messages for a page; the copy in Site Builder's Revision site still has them (`siteText`, `buildTemplate(id, { inSite: true })`), and hasn't changed. **Chronological Explorer** no longer opens with a problem. **Jam Pad**'s keys and row names follow the scale.

**2.31.0 (28 Dec 2026):** one **Music** extension, where there were three: Synth & Drums, Web MIDI and MIDI Instruments. **Play note** has an optional instrument (`- Play note 60 for 0.4: instrument = "Piano"`), and 0 seconds holds an instrument note, as it does the synth, until **Stop note**. **Play drum** takes a name or a General MIDI number, with an optional kit and velocity (`- Play drum 36: kit = "Acoustic", velocity = 90`). A setting left out is left out of the text. The browser is asked for MIDI only when the app has a MIDI event or uses `MIDI.` in a value, so an app that just plays notes doesn't ask. Fixed: the Add an action menu had no place for what an extension adds; it now has **Music** and **Export**. Saved apps and text with the old extension names, **Play instrument** and **Hit MIDI drum** open as before, and are written the new way when saved (`JOINED` in `src/core/catalog.js`, `was` in `src/core/extensions.js`, tests `music`).

**2.30.0 (28 Dec 2026):** a new template, **Reading Log (Pretend Users)** (`src/templates/pretend-users.js`), for showing how an app with several users works without accounts or real data. You choose who you are from a table of made-up people. Each row in `readingLog` has an `owner`, `Filter LogTable by "owner" == currentUser` shows your own, and a condition stops you changing someone else's. The app says it isn't a real sign-in. Everything stays in that browser.

**2.29.0 (28 Dec 2026):** a trigger can go with **any** of the conditions under it. With two or more there, the menu under the trigger says **ALL of these** or **ANY of these**. The trigger always has to happen. In event text, any is `## SaveButton clicked where score > 3 or lives > 0`, and all is still joined with `and`. It's saved as `or: true` on the event, as before, which used to be an error with a trigger. In event text, `or` straight after a trigger is an error that says to use `where`.

**2.28.0 (28 Dec 2026):** on the event sheet, each name has the icon for its kind, as in Construct 3: a button, a text, a variable, a list, System. They are the drawings Add an object and Add an action already had (`src/ui/component-ui.js`), with the kind in words as a tooltip and for a screen reader (`src/ui/target-icon.js`). Some are redrawn to tell them apart when small: Button is filled and raised, System is a gear, not a clock, Variables has a curly x, not one that looks like Delete, and Text input, Toggle and Group are clearer. A condition's name cell gets wider for a long name.

**2.27.0 (27 Dec 2026):** clearer names, made one way. Every template, sample, help example and the AI instructions say what a part is for, then what it is: `SaveButton`, not `SaveBtn`; `minutes` and `scores`, not `Minutes` and `Scores`, for what the app remembers: variables, lists and tables. The convention is in `event-core/LANGUAGE.md` under *Naming the parts*. It's a habit to teach, not a rule, so saved apps, and names you type, stay as they are. Fixed: renaming an object, a variable or an object's own variable now follows into the value boxes of a **Call** to a function. Before, they kept the old name and the app stopped working. It also follows into `{…}` in text when there are more quotes inside the brackets, such as `"{join(names, ", ")}"`, and into the names in **Download tables as Excel**.

**2.26.0 (27 Dec 2026):** on the event sheet, an event and the Elses after it read as one decision. A line down the side joins them (`src/core/else-chain.js`), with **If**, **Else if** or **Else** on it, level with that event's conditions. If shows only when there's an Else after it. **Add an Else** is greyed out, with the reason, where an Else could never run. Two or more conditions have a menu above them, **ALL of these** or **ANY of these**, with *and* or *or* to the left of each; before, only OR showed. One event can't mix the two. The ⋯ menu also has **Add an Else if below**, which asks for its condition straight away. Nothing changes in how events run, in event text or in saved files.

**2.25.0 (27 Dec 2026):** a number cell nobody has filled in stays **blank**, as in a spreadsheet. It used to turn into 0, so an average came out too low.
- **`max`, `min` and `average` leave blanks out.** A 0 someone typed still counts. **Show the steps** leaves them out too, when the list or table has some.
- **Everywhere else a blank still works as 0:** `row.mm + 1`, `row.mm == 0`, `+=` and `sum`. A variable is never blank: a blank put in one is 0. `row.mm == ""` is true only of a blank.
- **It shows as nothing,** in a table, in words and in a CSV file. Sort puts blanks last. A chart leaves a gap.
- **Where a blank comes from:** an empty cell in the table editor or in event text, **+ Row**, an empty text box put in a number field, and an empty cell (or words) in a number column of a Google Sheet. `float(Box.text)` of an empty box is still 0, and so is a number field that **Add row** leaves out.
- **Saved apps:** a cell already saved as 0 stays 0, as nothing says it was once blank. In the project it's `null` (`event-core/values.js`, `besideBlank` in `expr.js`).

**2.24.0 (27 Dec 2026):** functions for a list of numbers, or one field of a table.
- **`max`, `min`** and the new **`average`**: `max(scores)`, `average(trials, "time")`. `max(3, 8)` works as before, and can take more than two numbers.
- **`round`** can keep decimal places: `round(average(scores), 1)`.
- **They say what's wrong instead of guessing:** an empty list, words, or a field that isn't there gets a message. A blank item in a list is skipped. A blank in a table's number field is already stored as 0, so it counts as 0. `sum` is unchanged: it still gives 0 for an empty list or a wrong field name.
- **Show the steps**, in Find expressions beside `max`, `min`, `average`, `sum` and `round`: a function of your own that does the same job, using the app's own list or table. It's in `src/core/function-steps.js`. **A new ready-made function that's a shortcut for a loop goes in there too.**
- An app that already has its own function called `average` still uses its own (`NEW_NAMES` in `event-core/expr.js`: add a new function's name there).

**2.23.0 (27 Dec 2026):** on the event sheet, what a condition or action is about has a cell of its own, then what happens to it, as in Construct 3 and in Site Builder 0.66.0: `Total | Set text to …`, not `Set Total text to …`. A variable, list, table or function has its name there too, and a block that isn't about one thing has its section (`System | Every 2 seconds`). The cells go one above the other when the column is narrow. The words are in `src/core/block-cells.js`. Event text, saved files, the Add menu, the dialog and the lesson checks don't change.

**2.22.0 (27 Dec 2026):** **Snaps to grid**, a behaviour that works with Draggable and Moves with keys, and says which column and row something is on. See *Behaviours* above. An object with both Draggable and Moves with keys can now be tapped, then moved with the keys. Pale coloured buttons have dark words from the start, and coloured buttons to choose from are readable.

**2.21.0 (27 Dec 2026):** four more behaviours, from Level 3: **Counts down**, **One chosen**, **Moves with keys** and **Stays inside**, and **Show the events**, which opens each one up. See *Behaviours* above. New blocks: `Timer.CountsDown finished`, `Timer.CountsDown.secondsRemaining = 10`, `Answer.OneChosen.chosen == true`, `Answer.OneChosen.chosen = false`, and `enabled` for each. Apps made before this don't change. Buttons with One chosen are drawn as choices, and the arrows on the screen are one pad, as on a game controller.

**2.20.0 (27 Dec 2026):** **Behaviours**, ready-made abilities you attach to an object, starting with **Draggable** (from Level 3): see *Behaviours* above. It adds four blocks, `Card dragged`, `Card dropped`, `Card dropped on Bin` and `Card.Draggable.enabled = false`, and `Pointer.x` and `Pointer.y`. The blocks also work without the behaviour, so you can build your own dragging. In event text it's a line under the object: `- behaviour Draggable; dropOn: Bin; missed: "back"; lineUp: yes`. A test can say `Drag Card to Bin`.

**2.19.8 (27 Dec 2026):** words only. App Builder says *condition* where it said *check*, as Construct does: in messages about event text, the Map's counts, the AI instructions, the guide, and a function's **+ Condition** button (it was **+ Check**). The terms are at the top of `event-core/LANGUAGE.md`.

**2.19.7 (27 Dec 2026):** fixed: on a lesson page (`?lock=1`), **Options → Extensions** was missing, so students couldn't do the steps in four App features lessons that turn one on. It now shows at Level 4. Online data isn't offered there. Guided tutorials beside App Builder already had it.

**2.19.5 (27 Dec 2026):** words only. Site Builder's Behaviour tab is now called Events, so the AI instructions for web page messages say *Site Builder’s Events tab*, and the app spec's heading is *Screens, Components & Events (Event Text)*.

**2.19.4 (26 Dec 2026):** fixed: in an exported app, or one inside a Site Builder site, a recorded sound in a remembered table stopped playing once the page was left, because only its temporary address was kept. It now goes in the browser's media store, as it does in App Builder, and is read before the app starts. Sounds recorded before this can't be brought back. Three more templates remember: Grid Studio's picture, Jam Pad's beat, and the Timer & Scoreboard's scores and team names. `tests/templates.test.js` lists what each template keeps.

**2.19.3 (26 Dec 2026):** the Flashcards template has 12 cards in three topics, and talks to a page it's put in: it sends the `topic` of the card on show and when each topic is finished (`livingDone`, `spaceDone`, `geographyDone`), and gets `chooseTopic` to deal one topic (`all` deals them all). Fixed: after **Retry missed**, a card you then got stayed in the missed pile, so a round with a miss in it could never be finished. Site Builder's **Revision site** template has this app inside it.

**2.19.2 (26 Dec 2026):** the Field Guide template opens with six drawn finds at three places, in place of the star, smile and water icons, and it talks to a page it's put in: it sends `spot` when a find is picked, and gets `place` to show only that place's finds (`all` shows them all). A template can now bring its own pictures: name each with an `uploaded picture` line and put the files in the template's `pictures` (`src/templates/field-guide.js`). Site Builder's **Nature trail** template has this app on one of its pages.

**2.19.1 (26 Dec 2026):** the Linear Graph Explorer template talks to a page it's put in: it sends `direction` (up, flat or down) when that changes, and gets `slope`. Its slider now stops at tenths, so it can land on exactly 0. Site Builder's **Lesson with an app** template has this app inside it. After changing the template, run `npm run build` in `site-builder/` too: a test here fails until you do.

**2.19.0 (26 Dec 2026):** five things events couldn't do, chosen for quizzes and word games.
- **Shuffle** a list or table, `Shuffle Questions`: a new order with nothing repeated.
- **Sort** a plain list, `Sort scores`: numbers by size, or text A to Z. `Sort scores: order = "down"` is biggest first, as it already was for a table.
- **Disable** and **Enable** a Button, Text input, Toggle, Slider or Dropdown, or a group of them, `SubmitButton.enabled = false`. It stays on screen at half strength, and the mouse, touch and keys can't use it. Events can still change it. As with every action, under `## Answers clicked` a group means the one clicked: to turn them all off, call a function that has `Answers.enabled = false`. An object with a variable of its own called `enabled` keeps its meaning.
- **not** turns one check round, `### not Used contains Word`: a tick in the condition's dialog. It can't go on a trigger, a loop, **Every tick** or **Trigger once while true**.
- **Reset variables** puts every variable and list back to its starting value. Tables, remembered values, and objects' own variables stay, so a New game button doesn't wipe a high score.

The words are in `../event-core/LANGUAGE.md`. Saved apps don't change, and apps that don't use these play as before. The example is `tests/fixtures/quiz.events.md`.

**2.18.0 (26 Dec 2026):** the AI's instructions cover everything App Builder does. They now also say what each extension's blocks do, the values a line can use (formula functions, built-in pictures and sounds, keys, instruments), what every object can be read for, table field kinds, copies and object variables, taller screens, and Hide, `contains all` and biggest-first sorting. They're built from the tool's own lists, and `tests/ai-coverage.test.js` fails when something new is missing. Saved apps don't change.

**2.17.1 (26 Dec 2026):** four mistakes in reading event text, found by testing Site Builder's Text tab with broken text. Quote marks in an object's words (`6" ruler`, or `Say "a; b"`) no longer swallow or split the rest of its line, so those apps come back from text as they were. Rows under a table line that can't be read no longer stop the reader. An empty `in:` says what to write. A `copy` of an object in a container always has a size and a place.

**2.17.0 (26 Dec 2026):** **After** can go under an event. `### After 2 seconds` under `## Card clicked` counts from the click, and only the lines under it wait. Each click has its own wait, with the copy that was clicked and any loop's row or item. Values and checks are read when the time is up, a copy destroyed since is skipped, and changing screen drops the waits. It's allowed only under an event that runs once: a trigger, or one with **Trigger once while true**. A plain check, `Every`, a function and other triggers underneath are refused, and the message says what to do. In one big step of app time, timers now run in the order they were due. Why it's like this: `../site-builder/plans/events-text/after.md`.

**2.16.0 (26 Dec 2026):** one event language for App Builder and Site Builder, written down in `../event-core/LANGUAGE.md`. 24 lines of event text are reworded so every line has the same few shapes: `Results.item clicked`, `Name submitted`, `Send to Sim: param period = 2`, `Filter Results by "artist" == "Bach"`, `Sort songs by length: order = "down"`. **Trigger once while true** is written in front of its check, `## Once while score >= 10`, so `and` only joins real checks. A loop's checks go after `where`, `### For each row in songs where row.length > 3`, and can now be joined with `or`. **The older lines still read,** with a note, and **Fix these** updates them. Text starts with `- event text: 3`. A web page param's values are in quotes. A line that could mean two things with the same name is now an error. The two Embed blocks show a param and a value. Saved apps, play links, and the words lesson checks read don't change.

**2.15.0 (25 Dec 2026):** when the page round an app makes it full screen (Site Builder's **Let visitors open it full screen**), the app grows to fit and passes Escape back to the page. It uses a private channel, as messages do (`followScreen` in `src/core/web-page.js`), and works for an app with no messages. Nothing changes in an app by itself.

**2.14.0 (25 Dec 2026):** the app on its own (`app-player.js`) can be drawn bigger than its own size when the page gives it a big space (Site Builder's **Wide** and **Whole page**). Nothing else changes.

**2.13.0 (25 Dec 2026):** **Fit to what's in it** (*Fit to what's in it*, below): an app can be only as tall as its lowest object, for use inside a web page. Off by default. Apps without it play, save and export as before.

**2.12.0 (25 Dec 2026):** **messages between an app and the web page it's in** (*Web page messages*, below). Off by default. Apps without it play, save and export as before.

**2.11.0 (24 Dec 2026):** **Online data**, an extension that is off by default: a table can read a Google Sheet that anyone can open (*Online data*, above). **Made-up rows** on every table fills it with safe examples. Apps without online data work, save and export as before.

**2.10.0 (23 Dec 2026):** **Options → Report a problem** opens a review window shared with Site Builder. Describe what happened, remove any diagnostic detail, and optionally include a copy link or a Drive or OneDrive link. Opening the pre-filled Google Form shares reviewed details with Google; Submit there sends the report. Work links are off by default; Copy report is available if the form is blocked, too long or offline. Options remains keyboard accessible during locked lesson steps.

**2.9.6 (23 Dec 2026):** in **Create with text / AI**, someone types their idea and presses Copy prompt; the choices are folded into **More
options**. The prompt offers every extension, marks what belongs to each, and says to use one only when the idea needs it. App Builder turns
on the ones a reply uses and says which (`useExtensions` in `src/core/extensions.js`). The testing instructions are on. The browser agent's
`test()` also tries the app and looks at its layout, as `checker.mjs` does. Haiku's replies to five ideas (`run11-haiku`, with no
way to run code) all worked first time, and only the one that asked for a chart used an extension.

**2.9.5 (23 Dec 2026):** things that are cut off (`src/core/layout.js`). In event text, a Container or Tabs that holds things and has no
height is as tall as they need, or the space there is, and scrolls; it was 44 pixels, which for Tabs is only the bar. ChatGPT's book
swap (`run10-chatgpt-agent`) worked, but nothing in its Tabs could be seen. Tabs with no `value:` open on their first tab (five saved
replies opened on no tab at all). **Read it** also finds a Container or Tabs too small for
what's in it, with the size it needs, and anything past the edge of the screen. `checker.mjs` finds both, and tries the app too.

**2.9.4 (23 Dec 2026):** the AI window uses searches and filters too (`narrowing` in `src/core/try-app.js`): after choosing All, or emptying a
search, everything should be back, and part of a word should find something. ChatGPT's next two book swaps failed all three
(`run8-chatgpt-again`, 2.9.1's prompt; `run9-chatgpt`, 2.9.3's). When nothing broke, it also says if choosing a card does nothing: one
of them let you press Claim but never choose a book. An `If` written as an action, and a note written as a heading, say what to write.
The prompt shows a loop inside a function, says how filters stack, and asks for its version back at the end of the overview.

**2.9.3 (23 Dec 2026):** the right row in a filtered list. ChatGPT's book swap (`run8-chatgpt`, 2.9.1's prompt) claimed The Hobbit when Wonder was
clicked, because `clickedIndex` counts only the rows showing and the prompt had said to use it. The prompt now uses
`indexOf(tasks, TaskCards.clickedItem)`, and the AI window points at `clickedIndex` on a list that's filtered (`look-over.js`). The prompt
also shows `contains` for a search, which 2.8.9 had left out. A function or screen that's used but not there gets a line saying the
reply may have been cut short.

**2.9.2 (23 Dec 2026):** top bar updated to match Site Builder's three groups (**Your file:** name, **File**, Save, saved status with hover/focus tooltip; **Working:** Undo, Redo, Level; **Make and finish:** **Options**, **Create**, Share). Local dropdown menu helper (`src/ui/top-menu.js`, based on Site Builder's `menu.js`) with arrow-key and Escape navigation; retired `⋯ More` (`top-overflow.js`) in favour of wrapping onto at most two lines down to 600 px wide; guided lessons point at the parent menu button when a target is inside a closed menu.

**2.9.1 (23 Dec 2026):** two mistakes the AI window finds without running the app (`src/core/look-over.js`), after ChatGPT's first reply to
the new prompt read with no errors but couldn't remove a sponsor. **An empty Else** with the next step beside it, not inside it: that step runs
every time. And **something past the bottom of a Container or Tabs that doesn't scroll**, so nobody can press it. `index` used in a clicked event
now says to use `SponsorTable.clickedIndex`. The prompt's example shows a choice inside an Else, `clickedIndex` and `scroll: yes`. The
replies are in `tests/evals/replies/run6-chatgpt*`: its repair, made from 2.9.0's messages, kept the empty Else and removed the wrong row. Claude Haiku, given
the new prompt for four of the ideas, got all four right first time (`run7-haiku`; one reply each, and used by hand as well).

**2.9.0 (23 Dec 2026):** the AI window tries an app before it says **Ready** (`src/core/try-app.js`, tests `try-app` and
`create-share-export`). It runs a hidden copy with nothing plugged in, and uses each screen with the text boxes empty, then with `3`, then
with `Sam`: buttons, lists, dropdowns, switches, sliders, tabs, dialogs, keys and three seconds of timers. It reaches a screen by pressing
what goes there. What broke is listed with its event's line and goes into **Copy errors for AI**, and the app can still be made (**Make it
anyway**). A camera, microphone or web page isn't there, so it says it couldn't try those. It can't tell a wrong answer from a right one, or
see the layout. All the templates and samples pass (no false alarms), and each takes well under a tenth of a second. The prompt tests
(`tests/evals/run.mjs`) use it too, so ChatGPT's repaired tool finder now fails there, as it should.

**2.8.9 (23 Dec 2026):** better first replies from AI chats, after ChatGPT's two apps read well and didn't work
(`site-builder/plans/site-and-app-ai-plan.md`, part 1). The prompt's example shows typed text turned into a number, words joined with
`{ }`, a filter, a clicked row's column, a loop and a function. Lines that can't be read say what to do instead: `X.shows = …`, a
heading written with a `-`, and a filter's column with no quotes. A list shows a whole row as its words, not `[object Object]`, and
numbers in tables and cards lose tails like 4.800000000000001. "Maths needs numbers" (in `event-core/`) names `float(...)` as
well as `int(...)`, and for words joined with `+` it says to use `{ }`. ChatGPT's replies are in `tests/evals/replies/run5-chatgpt*`.

**2.8.8 (23 Dec 2026):** the word "null" no longer shows in Properties. A part the panel left out (**Inside**, when there's
nothing to put the object in; a second one on Tabs) was written out as text, since 16 Dec. Test: `tests/browser/props-panel.test.mjs`.

**2.8.7 (22 Dec 2026):** screen readers, contrast and touch, from a check with axe and an iPad-sized screen.
- The views (Design, Events, Map, Tests, Run) are a tab list that says which is open. Map pictures hold nothing to tab into.
- A box, slider or dropdown in a running app is named after its object ("Minutes Input").
- The top bar's boxes are darker than the bar, not lighter, so white words are at least 4.5 to 1.
- The resize corner takes a press from further out, and is bigger on touch screens. Save's ▾, the side panel's arrows (on touch
  screens) and the gaps between a tutorial's step dots are bigger. Tests: `tests/browser/a11y-touch.test.mjs`.

**2.8.6 (22 Dec 2026):** three fixes to Guide me through this step, found by the lesson audit.
- It never has the student rename an object the finished app still has. A step that needed a new Text had them rename one in
  use, then rename it back, adding the same action each time (8 of 102 open steps).
- An action or event the student has with other values is theirs to change; it no longer adds a second one beside it.
- The same action in several events isn't taken for going in circles (`leftToAdd` in `src/edu/plan-moves.js`).
The audit now reports a step where following Guide me loses an object or doubles an action.

**2.8.5 (22 Dec 2026):** Guide me through this step no longer lets go as the last letter of a value is typed. It looked at
Add before the box had switched it back on, took it for one that can't be used and handed back. Lesson audit, 102 open
steps: led all the way 14 → 57, handed back 66 → 24. The audit now reports letting go with Add ready as a problem.

**2.8.4 (22 Dec 2026):** the top bar no longer moves an item into ⋯ More when everything would fit without the ⋯ button
(it counted the button's own width too early).

**2.8.2 (22 Dec 2026):** no change for students or teachers. The event-sheet engine moved to `event-core/` at the top
of waypoints-tools, shared with the planned Site Builder (ROADMAP › Core kept reusable); App Builder passes in its
catalog. New `app-player.js`: the player as one file for pages that frame an app (README › Layout).

**2.8.3 (22 Dec 2026):** guided tutorials say what to do about the student's own tests in plain words: "Your test “Reset”
fails. Check your app first, then your test.", not "Take out: (fails)." (`ownTestWords` in `src/edu/tutorial.js`, the
same words as the lesson pages on the tutorials site). The checklist, Check my work and the hints all use them. What
passes a check is unchanged.

**2.8.0 (22 Dec 2026):** a **Tests** tab (Design · Events · Map · Tests · Run). Students write tests for their own app,
in the same form as a lesson's ```test blocks (`Test:` / `- steps` / `Expect:` / `- lines`), and see which pass and,
for a failing one, what happened. Tests are saved in the app as `project.tests` (text; older apps have none, and
nothing else in the format changes). Each test runs the app from a fresh start, away from the running app and its
remembered data (`src/edu/app-tests.js` over `src/edu/behaviour-tests.js`, cached by the project). + New test starts
one from the app's own names; chips under the box add a step or an Expect line. The Events tab shows "Tests 2 of 3"
beside the hint (click it to open the Tests tab).

The **Spec (.md)** export (and the handoff prompt) gains **Use Cases** (each test: actor, starting state, steps,
result, passes or fails) and **Data Flow**, a level-1 diagram in Mermaid drawn from what happened while the tests ran
(`src/edu/data-flow.js`): Yourdon/DeMarco shapes (user rectangle, event circles, variables, lists and tables as data
stores, drawn as cylinders since Mermaid has no open-ended box), labelled flows from the user (clicks, typed text) and
back (texts set, sounds played). Top-level events no test ran are listed under it ("Not in any test yet"). To record
it, the runtime gains optional hooks `onRead(object|variable, prop?)`, `onWrite(…)` (on every write, changed or not)
and `onEventCheck(id)`; `runTest` returns `flow` per test. Nothing else changes in how apps run.
Each use case in the Spec has a **step flow** (Mermaid: user input → event → data change and what's shown, step by
step, for one real run; failures in red) and a **test table** (step, input, event, data, output; then expected
against actual). **Test data:** a test can use `{name}` placeholders and a `Test data:` table (`| minutes | total |`,
one row per value: normal, boundary, invalid); each row runs as its own test, named with its values. In the Spec,
bold values are test data, rows that take another path through the events get their own flow with the differences
highlighted, and the DFD leaves off fixed values (data no event changes) and draws the user twice (in on the left,
out on the right) to cut crossing arrows.
**● Record a test** (Tests tab): the app plays beside the test text, from a fresh start with nothing remembered (its
own Player; the running app and saved data are untouched). Clicks, row clicks, typing (the last text per box), toggles,
dropdowns and key presses become steps as the student goes, written as a typed test would be ("Click SaveButton 3
times"); sliders, drawing, photos, recorders and grid clicks are listed as not recorded yet. At Stop the steps are
replayed headlessly and what changed is offered as Expect lines (data, texts shown, the screen, sounds), none ticked:
a recording says what did happen, the student ticks what *should* (`src/edu/test-recorder.js`).
An Else in a test's report and the Spec says what it's the else of, nested ones too ("else (not Glasses < Goal)").
**Sketches:** a test with only words under its `Test:` line is planned, not run (○ in the Tests tab, "planned" in the
Events badge and the Spec, where its words are the use case's Plan). A recording can make a sketch runnable: its steps
and Expect lines go under the words, which stay. `TotalText shows "…"` / `doesn't show` checks one text (the recorder
offers these). The Tests box is a coloured CodeMirror editor (`src/ui/tests-editor.js`): sketch words grey and italic
like comments, steps and Expect lines in their own colours, the app's names bold, test data in a table; mistakes are
underlined on their line, and steps and checks autocomplete from the app's names.
**Map tab: Screens | Data.** Data draws the data flow diagram live from the tests (`src/views/data-flow-view.js`), with
App Builder's own layout so arrows don't cross: the User as one tall box on the left (data in above each pair of
arrows, what's shown below), the events as circles in the middle, the data stores on the right, each level with the
events that use it. Events no test runs are dashed and grey. With no tests it points to the Tests tab.
**Layers of one test** (Tests tab): each test has Table (step, input, event, data, output, then expected against
actual: what happened, with real values), Flow (the same steps as boxes: user → event, then the data it changed and what
it showed) and **In the whole app →** (Map › Data with the events this test runs picked out, the rest faded). From
concrete to abstract: one run's values, its steps, the whole app's data flow (`testLayers` in `src/edu/data-flow.js`).
Next (Project doc claude/use-cases-and-dfd-proposal.md): the "test it" lesson.
**2.7.9 (22 Dec 2026):** a ▶ Try it button on the tutorial card, on steps that ask you to try something in the app. It opens the Run tab and shrinks the card to its bar, so the card no longer covers the app's buttons on small screens; clicking the bar brings the card back. Ticks and the Watch bubble keep working.

**2.7.10 (22 Dec 2026):** a Check in ↗ button on guided tutorials, at the end (What next?) and in the 💡 Hint panel. It
opens My progress (`tools/progress`) in a new tab with the tutorial filled in: the lesson, its unit from the tutorials
list (the same stop the lesson page's Check in will open), the Now you can lines and the steps done so far. All of it is
in the link's `#` part; nothing is sent, and My progress saves nothing until the student does (`edu/checkin.js`, which
uses `progress/link.js`; tests `checkin` and the Finish browser test).

**2.7.8 (21 Dec 2026):** clearer ways on in guided tutorials (Matthew: "not always clear how you go next"). A Watch ring
(`Watch minutes here while you use the app`) gets a **Next ›** in its bubble once the value has really changed (its
value, not just what the side shows, so a sorted table counts). Steps with nothing to build, try or play ("Run it and
write it down", "Share it") have a blue Next and no Watch ring. `tools/progress-audit.mjs --content <tutorials>/content`
walks every guided step done, clicks around and reports any step where nothing points the way on: 86 of 87 fine; the
other (reaction timer's wait, then NOW!) is fine when the student opens the Wait screen as its text says.

**2.7.7 (21 Dec 2026):** `random(a, b)` gives a whole number from a to b, both included (`random(1, 6)` is a dice roll;
`random(80, 300)` a spot across the screen). `random(n)` is unchanged (0 up to n - 1). The AI help prompt already
suggested `random(a, b)`, which errored until now.

**2.7.6 (21 Dec 2026):** behaviour tests can count an object's copies (`Star has 3 copies`), for Create copy and Destroy.

**2.7.5 (21 Dec 2026):** a behaviour test can stand in for an Embed's page: `Sim sends period 2.01` (for the
pendulum lab's Record).

**2.7.4 (21 Dec 2026):** behaviour tests can press a key (`Press Space`, `Press ArrowUp`), and `!=` reads as "should be
anything but …". The drafting tool also tries row clicks, pairs and threes of clicks, and leads with a screen change.

`tools/draft-tests.mjs --content <tutorials>/content [filter] [--out drafts.md]` (21 Dec 2026) drafts behaviour tests
for open steps that have none: it types into the boxes, clicks what the step's events listen to (rows too, and pairs
such as add then remove), switches toggles and waits, on the step's starter and its solution, and keeps what the
solution does differently. Drafts test what the solution happens to do, wording included, so read them before use.

**2.7.3 (21 Dec 2026):** a behaviour test can change the data first with `Do:` and any action as the Text view writes it
(`- Do: Add row to songs: title = "Zed", artist = "Ola", length = 9`), like a unit test run with other inputs, so an
answer typed in by hand fails. Check my work says "First the test changed the data: …".

**2.7.2 (21 Dec 2026):** more for behaviour tests, for the "On your own" lessons: `Click Player copy 1` (one copy of
an object, from 0), `The screen is Details`, `The background is dark` (or light), and a list whose rows changed but not
their number says so.

**2.7.1 (21 Dec 2026):** lesson pages tick by behaviour too. A Waypoints lesson step embeds App Builder with
`&tests={"step-4": "Test: …"}` (its checks' ```test blocks); every report to the page (`wp: 'run'`) then carries
`tests: { "step-4": [{ name, ok, lines }] }`, and the page ticks the check from those (plus its `how:` rules) in place of
its text rules; Check my work shows each failing test's lines.

**2.7.0 (21 Dec 2026):** behaviour tests on tutorial steps (issue log 26; Project doc claude/handoff-behaviour-tests.md).
A lesson step or task can carry a ```test block (`Test:`, steps such as `Click AddButton 3 times`, `Expect:` lines such
as `Glasses == 0` or `The screen shows "0 of 8"`). On such a step the tests decide the tick in place of its text rules,
so any route that works passes and the right text in the wrong event doesn't; a check's `how:` rules still apply where
the lesson's point is how. The checklist is the tests by name (no Show me on them), and Check my work lists what each
failing test did: the events each click ran, what changed, and what's wrong ("The screen still shows "25""). Each test
runs on a copy of the app from a fresh start (`edu/behaviour-tests.js`: in-memory remembered data, seeded random, a time
limit). `tools/lesson-tests.mjs --content <tutorials>/content` checks every lesson test passes on its step's solution
and at least one fails on its starter. Guide me stops when the tests pass.

## How-to: show people how to use an app (2.49.0, 28 Dec 2026)

**Create → How-to** (Level 4 for the AI buttons; hidden on locked lesson links). One script, kept in the app as `howto`:

    Video: Record a delivery

    Say: First, choose what came in.
    - Choose "Oat milk" in ItemMenu
    - Point to StockTable

    Expect:
    - The screen shows "24 added to Oat milk"

- **Steps** are the same lines as the Tests tab, plus `Point to X`. `Say:` lines are captions. Several `Video:` parts can go in one script.
- **It's tried in the app as you type,** and a line that can't work is named with its number. Play is off until it all works.
- **Play** runs it in a fresh copy of the app, with a pointer, a ring and captions, so nothing the app remembers changes.
- **Use the app once** writes the steps from what you do. **Ask an AI chat** copies a prompt; **Paste the reply** tries the answer.
- **Written steps** are the same how-to in words, to copy.
- **Record a video** (2.52.0) plays it on a layer of its own and records just the app and its caption: an MP4 where the browser can make one, else WebM. The browser asks to share the tab first. **Voice → My own voice** adds the microphone. The video isn't kept in the app. Chrome and Edge on a computer only, as no other browser can crop a tab; elsewhere it says so.
- **An AI voice** (2.55.0) is Kokoro, run in a worker in this browser, as in Waypoints Audio. **Make the voice** makes every line before anything plays; each caption then waits for its line. Lines already made are kept until the page closes, so only a changed line is made again. The library comes from cdn.jsdelivr.net and the voice from huggingface.co, only when asked for. If a network blocks them, it says so.
- Not written down by Use the app once: clicks on a grid, sliders, drawing and photos. Renaming an object doesn't change the script (nor the tests); the check then names the line.
- Code: `src/edu/howto.js` (read, check, words, prompt), `src/ui/howto-player.js`, `src/ui/howto-record.js`, `src/ui/howto-voice.js`, `src/views/howto.js`. Tests: `tests/howto.test.js`, `tests/browser/howto.test.mjs`.

## Recent apps and Undo after New (26 Nov 2026)

Loading another app (New, a sample, Open, Start again, a recent app) never loses the one you had: it goes into **Recent**
(the toolbar button beside Open; the last 5 apps, kept in this browser under `<store key>.recent`, so the media tidy-up
keeps their pictures and sounds), and **Undo** straight after brings it back. Empty apps aren't kept. Locked lesson links
show no Recent button.

## Whose records are whose (29 Dec 2026)

`src/records.js`. What Remember between visits keeps goes under a different key for each app:

- **On the plain address,** by the app's own name, `appId` in the project: `appbuilder.prototype.v1.app.<appId>.remember.<name>`.
  New, a template, Open a copy and an app from text get a new one. Recent, Undo, a saved file and a Continue link keep theirs.
- **An app with no `appId`** (made before this) keeps using the shared place it always has. Nothing was moved.
- **An app from text** keeps the open app's when it came from **Edit this app** or has the same name. If there are records it could
  use, a tick box shows it, so it can be changed.
- **In a lesson** (`?lesson=`, `?store=`, `?sample=`) the address already has a place of its own, so nothing changed.
- **A play link** still keeps its own records, by link. It carries the `appId`, and this browser notes which links of that app it
  has opened. A link with no records yet offers the newest earlier link's. It asks first and never copies by itself: the
  `appId` can be read in any link, so someone else could make an app that claims to be yours.
- **An exported web app,** or one in a Site Builder site, keeps its records under its name. A renamed one takes the records from
  the name before, if both exports carry the `appId`.
- Records of an app that has dropped out of Recent stay in the browser: better kept than deleted without asking.

## Share by link (26 Nov 2026)

**Share** (toolbar) makes a link with the whole app inside it, after the `#`, compressed (`src/core/share-link.js`;
deflate-raw with CompressionStream, base64url): nothing is uploaded and there's no server. `index.html#play=…` opens
just the working app, full size (`src/play-page.js`, the Player only), with Restart and **Open a copy in App Builder**
(`#open=…`: loads it as the viewer's own copy; their current app goes to Recent). The original never changes; a changed
app needs a new link. A shared app's Remember between visits data stays in each viewer's browser (its own key per link).
Apps with their own pictures or sounds (uploads, recordings) are too big for a link: Share says so and offers Save.
So are apps with their own web pages (Embed), or an Embed linking a site off the usual list.
Typical links are 1–3k characters; over 8k, the dialog warns that some chat apps cut long links. Inside the tutorials,
the link points at the tutorials site's copy of App Builder, so a student can send a teacher their app from a lesson.

## Continue on another device (26 Nov 2026)

For carrying on at home or on another computer, with no accounts and no server (`src/carry.js`). One shape travels:
the app, what Remember between visits kept, and, in a guided tutorial, the step and what's been tried
(`progress`: `{ tutorial, link, step, tried, title }`, read from the tutorial panel's own keys).
- **Other device** (toolbar) makes a link, `<the tutorial's address>#continue=…`, plus a QR code for tablets (links up
  to 2,000 characters; `qrcode-generator`, MIT, bundled). Opening it loads the app as the student's own (the app they
  had on that computer goes to Recent), puts back what it kept, and carries on at the same tutorial step. It's a copy
  made at that moment: nothing syncs back.
- Apps with their own pictures or recordings (or kept data holding them) don't fit in a link: Other device offers Save,
  suggesting the student's OneDrive or Google Drive folder, then Open… on the other computer.
- **Saved files carry the step too** (`progress` in `project.json`, beside `remembered`). Opening one in the same
  tutorial carries on at that step. Opened anywhere else (plain App Builder at home, say), App Builder asks: **Go to the
  tutorial** (the app, its kept data and the step are put in place for that tutorial's page first, and anything already
  being built there goes to that page's Recent) or **Just the app**. Older files and links without progress open as
  before.
- Signing in to save straight to a student's own drive could come later as one more place for the same shape
  (ROADMAP › Sign in to save to your drive).

## Your drive: OneDrive and Google Drive (26 Nov 2026)

Like Construct 3's cloud saving: students sign in with Microsoft or Google only to let App Builder use their own drive.
No App Builder accounts, no server, nothing kept by App Builder (`privacy.html`).
- **Save ▾ and Open ▾** (toolbar) offer each drive that has a client ID in `src/drive/config.js`, beside this
  computer: Save to OneDrive… / Save to Google Drive… / Save to this computer…, and Open from… the same. (No client
  IDs: Save and Open work as before.) The account and **Sign out** are in both menus and the dialog.
  - A drive's dialog signs in first if needed. **Save** mode: save as a new app (a name, the app's own by default;
    a number is added if it's taken) or **Save over** one already there (asks first; the file keeps its name).
    **Open** mode: the apps there, each with Open.
  - Both list a 🗑 **Delete** for each app: it asks, then moves it to the drive's bin (OneDrive recycle bin, Google
    Drive bin), never deleting it for good.
  - **Save** (and Ctrl+S) goes back to wherever the app was last saved or opened: a drive file or a file on this
    computer. Not saved anywhere yet, it opens the Save ▾ menu. Ctrl+Shift+S opens the menu.
  - A drive save holds everything Continue does: the app, what it kept, the tutorial step.
- **Where files go:** an App Builder folder in the student's own drive.
  - OneDrive asks for `Files.ReadWrite.AppFolder` (Apps/App Builder). Microsoft's docs disagree on whether school
    accounts allow it, so if one refuses, the dialog asks once more for `Files.ReadWrite` and uses the same folder by
    path.
  - Google asks for `drive.file` (only files App Builder made) and keeps them in a folder called App Builder.
- **Sign-in:**
  - Microsoft: the authorization code flow with PKCE for a single-page app, by hand (no library). The sign-in window
    returns to `auth.html`, which hands the code back to the page and closes.
  - Google: Google Identity Services, loaded from Google only when a student chooses Google. Google gives a page no
    lasting token, so after an hour the student signs in again (usually one click).
  - Tokens are kept in `sessionStorage`, so closing the tab on a shared computer signs out.
- **Schools:** an admin may have to allow App Builder first. The dialog says so when a sign-in is refused for that
  reason, and Save to a file still works.
- Tests: `tests/drive.test.js` (against a pretend network). Signing in itself needs real registrations.

### My apps (29 Dec 2026)

`my-apps.html` (`src/my-apps.js`, built by `npm run build`) is for using a saved app, not editing it. It lists what's in the App Builder folder, with the same sign-in and permissions.
- **Records are a file of their own** (`src/drive/home-records.js`): `<app>.<end of the app file's id>.records.json`, beside the app. So saving a new version from App Builder never touches
  them. The first time, if the app was saved with rows in it, it asks whether to start with those.
- **Before each save it asks the drive whether the file has changed.** Things changed on only one device all come together. The same thing changed on two: the owner chooses, and the other goes in
  a `records copy` file. Google has no sure way to join the check and the save, so two devices saving within the same second could still lose one.
- **Nothing is lost quietly.** With no internet, or a sign-in that ran out, the change stays on the page, it says so, and closing the page asks first.
- One person. Several people with their own sign-ins is what the Supabase extension is for.
- Recordings made in an app stay on the device. A table that reads a Google Sheet or Supabase works as it does elsewhere.
- Tests: `tests/home-records.test.js`, `tests/browser/my-apps.test.mjs` (a pretend drive).

### Getting the client IDs

Register with an account you own (not a school account), since the tool is yours. Client IDs aren't secret: they go
in `src/drive/config.js`.

**Microsoft (Microsoft Entra)**
1. You need a directory (tenant): a personal Microsoft account alone can't register apps any more. Sign up for a free
   Azure account (azure.microsoft.com/free) with your personal Microsoft account; it makes a Default Directory with
   you as its admin. (Or use an existing tenant you own.)
2. Go to entra.microsoft.com › Applications › App registrations › **New registration**.
   - Name: App Builder (students see this when they sign in).
   - Supported account types: **Accounts in any organizational directory and personal Microsoft accounts**. Choose
     this now: it is hard to change later.
   - Redirect URI: platform **Single-page application (SPA)**,
     `https://tools.learningwaypoints.com/app-builder/auth.html`.
3. Register. On the Overview page, copy **Application (client) ID**: that's the client ID.
4. Authentication: add more SPA redirect URIs for every other address App Builder runs at, each ending in
   `auth.html` (for local testing, `http://localhost:8765/app-builder/auth.html`; the tutorials site's copy, if it
   offers Drive). No client secret, and leave implicit grant off.
5. API permissions › Add › Microsoft Graph › Delegated: `Files.ReadWrite.AppFolder`, `Files.ReadWrite`,
   `offline_access`, `openid`, `profile`. Don't grant admin consent for your own directory: schools grant it in theirs.
6. Branding: home page `https://tools.learningwaypoints.com/app-builder/`, privacy
   `https://tools.learningwaypoints.com/app-builder/privacy.html`.
7. Test with your personal Outlook account (no one else's approval needed), then a CGGS account: CGGS's admin will
   probably have to consent first. For other schools, Microsoft's publisher verification (a free Microsoft Partner
   ID) makes the sign-in screen show you as a verified publisher.

**Google (Google Cloud)**
1. console.cloud.google.com with your own Google account › new project "App Builder".
2. APIs & Services › Library › enable **Google Drive API**.
3. Google Auth Platform (OAuth consent screen):
   - Audience **External**, app name App Builder, your email.
   - Home page and privacy page as above; authorised domain `learningwaypoints.com`.
   - Scopes: `drive.file`, `openid`, `email`, `profile`.
   - Leave it in **Testing** and add test users (up to 100) by email. No Google verification is needed while testing.
4. Clients › Create client › **Web application**.
   - Authorised JavaScript origins: `https://tools.learningwaypoints.com` (and `http://localhost:8765` for local
     testing). No redirect URIs needed.
   - Copy the **Client ID** (ends in `.apps.googleusercontent.com`).
5. Before other schools use it: publish the app, and Google's brand verification (name, logo, privacy page).
   `drive.file` is a non-sensitive scope, so no security assessment. Google Workspace for Education admins have to
   allow App Builder for under-18 accounts.


## Browser agent API

In the AI dialog, **Ask the AI to test the app** (More options) adds the agent-enabled URL, API reference,
direct downloadable [checker.mjs](https://tools.learningwaypoints.com/app-builder/checker.mjs), example Node commands,
and a chat-only fallback to the copied prompt. On by default; the normal paste-ready reply format stays the same.
Agents can choose the available route and report actual test outcomes. No automatic model calls are made.
Eval prompts have it too, unless you add `--no-agent-testing`: `npm run eval:prompts -- /tmp/app-prompts --no-agent-testing`.


For a coding agent that already has JavaScript access to a browser page (e.g. Playwright's `page.evaluate`).
Open [App Builder with agent access](https://tools.learningwaypoints.com/app-builder/?agent=1), or append
`&agent=1` to an existing unlocked Level 4 project URL. The agent must have access to **that browser tab**;
opening the URL in a separate browser does not connect to your local app. No model calls, MCP server, REST endpoint,
or remote control connection is added. The opt-in flag is a UI/feature gate, not an authentication or security boundary.
It is not available in play-only links, guided or sample lessons, embedded editors, locked/custom or lower-level editors.

Methods on `window.AppBuilder.agent` (version 1), returning plain JSON-compatible objects:

| Method | Result |
|---|---|
| `getProject()` | Current complete Event Text, name and revision number |
| `validate(text)` | Parser errors and compatibility notes; no app changes |
| `test({eventText, actions, screen})` | The layout and every control tried (`problems`), then an isolated interpreter test, including variable values, table rows, object properties, errors and toasts. Omit eventText to test the current app. |
| `apply(text, revision)` | Validates a complete replacement, stages it in a review dialog and returns proposalId. Never applies it automatically. |
| `getProposalStatus(id)` | pending, applying, applied, rejected or failed (only latest proposal) |
| `start(screenName)` | Opens the real Run tab on a named screen (optional) |
| `getRuntimeState()` | Live variables, tables, object instances and properties, current screen, runtime errors and app time |
| `interact(action)` | Sends a logical input to the running app, redraws the real preview and returns its state |
| `stop()` | Closes the Run preview |

Example with Playwright (existing agent-enabled tab):

```js
const project = await page.evaluate(() => AppBuilder.agent.getProject());
const result = await page.evaluate(() => AppBuilder.agent.test({
  actions: [{op: 'click', target: 'AddButton'}]
}));
const proposal = await page.evaluate(({text, revision}) =>
  AppBuilder.agent.apply(text, revision), {text: revisedEventText, revision: project.revision});
// Wait for the human to approve/reject in the editor, then query getProposalStatus(proposal.proposalId).
```

For `test` and `interact`, actions are `{op:'click', target:'AddButton'}`, `{op:'type', target:'Name', value:'Sam'}`,
`{op:'change', target:'Toggle1', value:true}`, `{op:'submit',target:'Name'}`,
`{op:'drag',target:'Card',onto:'Bin'}`, `{op:'itemClick',target:'List1',index:0}`, `{op:'gridClick',target:'Grid1',row:0,col:0}`,
or `{op:'key',key:'ArrowUp',down:true}`. Targets name a single visible, enabled instance; use an instance ID
from the runtime state when there are copies. For isolated tests only, `{op:'advance',ms:1000}` advances app time.
The isolated test has no real browser media, embed execution, external device connections or remembered data.
Live Run uses the actual player and its normal side effects; use logical inputs to check app logic and actual
browser interaction/screenshots when testing layout, focus, audio, Embed or device behaviour.

Always read a fresh revision before proposing edits. Review shows the current Event Text and the proposed text
(including any supplied Embed fences) before approval. Normal project loading preserves the old app in Recent
and Undo; existing named media are reused, missing uploaded files are reported, and a stale proposal is rejected.
This is a whole-app text replacement, not a collaborative merge or surgical ID-preserving patch.
The standard copy/paste AI workflow and downloadable `checker.mjs` remain available for chat-only and
code-only agents. Nothing is sent to an AI by App Builder.


### Shared components

The reusable linear graph and Reading Analysis widget are maintained in [waypoints-components](https://github.com/edu-matthew-pham/waypoints-components). `shared-components.json` pins the source commit, version and SHA-256 of each vendored asset. The normal build verifies the local copies; it does not fetch code or rebuild HAX. To upgrade, check out the new shared release, run its `npm ci` and `npm run build`, copy the two assets to the manifest's paths, update the pin and run the App Builder unit and browser checks. Do not edit the vendored files here.

**Ready-made components** (the picker) are pinned under `readyMade` in the same file: the release's `catalog.json` and each component's page, in `components/<version>/`, plus `src/core/component-contract.js`. A component is in the picker when its catalogue entry has an `interface`; its label, hint, settings and messages come from there, so a new one needs no App Builder code apart from an icon in `src/ui/component-ui.js`. The build puts the small ones inside App Builder (`tools/ready-made-files.mjs`). A page over 50,000 characters (the 3D viewer, Before and after, and the three made with HAX) stays in `components/<version>/` and is fetched from our own site when an app uses it, so **a copy of App Builder needs that folder beside it**. An exported app carries only the ones it uses, and works offline. Nothing is fetched from another site. To add a release, add a folder and an entry, and **keep the old ones**: saved apps name the version they were made with.

### Rearrange on phones (2.63.0)
In Design, with no object selected, tick **Rearrange on phones** (not offered at Phone size). In a space 560 pixels wide or less, the app's things go one under another at their own size, and the page scrolls; anywhere wider it looks as it was designed. In Run, **Phone** shows it at a phone's width. In Event Text it's `- rearrange on phones: on` under `# App`.

- **The order** is how a page is read: bands from the top, and in each band one column, then the next. A label stays beside its box, and buttons stay side by side while they fit. A coloured Box stays behind what's on it. What's hidden takes no room, and when an event shows something further down, such as a form, the page moves to it.
- **Sizes:** boxes, lists and tables fill the width, pictures keep their shape, words get the height they need, a long list takes about half the screen and scrolls, cards go in one column, and a menu that's too wide becomes the ☰ button.
- **Some screens keep their own arrangement,** shown smaller as before, and the setting says which and why: something can be dragged, moves with keys or is moved by events, events use Pointer, or something sits on a picture.
- Only where things are drawn changes. The design, `x` and `y` in events, and what's remembered are the same, so turning a phone sideways loses nothing. An app in a small frame on a web page (less than 360 pixels tall) isn't rearranged.
- Code: `src/core/phone-layout.js` works out the places (no DOM); `#layOut` in `src/ui/stage.js` measures and puts things there; `player.js` says which screens may.

### Fit to what's in it (2.13.0)
In Design, with no object selected, tick **Fit to what's in it** and set **Space at the bottom** (16 to start). The app is then as tall as its lowest object plus that space, never taller than its screen size. Hidden objects count, and several screens share the tallest one's height. A dashed line on Design shows where it ends; Run says when something has moved past it. Design keeps its full size and nothing is moved. In Event Text it's `- fit: 16` under `# App`. The height is worked out in `../shared/app-size.js`, which Site Builder uses too.

### Web page messages (2.12.0)
In Design, with no object selected at Everything level, tick **Send messages to the web page it’s in**. Each param has optional allowed values. In Events use WebPage as the page object; in Run the **The web page** panel lets you try its messages. An existing object or group named WebPage must be renamed before enabling this setting.
