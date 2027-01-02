# App Builder: what we plan to add, and how

Guiding rules: every addition is **one registry entry** (component or catalog item) plus a test; each is placed in a **level** so
beginners don't see it until needed; and anything that can run without a screen (the interpreter) stays testable in Node.
Years 7–8 are the main audience, not the ceiling: advanced options can be added at higher levels (hidden from beginners)
so the tool can grow with older students and bigger projects (25 Nov 2026).

## Behaviours (started 2.20.0, 27 Dec 2026)
**Where it's up to:** Draggable (2.20.0), and Counts down, One chosen, Moves with keys and Stays inside (2.21.0) Snaps to grid (2.22.0), Flips (2.33.0), Must be filled in and Checks form (2.40.0) Can be reordered (2.45.0) Has blanks (2.96.0) and Needed only when, on Must be filled in (2.100.0), are built: see `README.md` › Behaviours. Nothing else is agreed.

- **Agreed:** they're called behaviours. When one adds something new an object can do, it gets basic blocks too. In anything students read, clear comes before short: a shortcut comes after the thing it's short for, and can be opened up.
- **Later, no date:** making your own behaviours. It starts from a ready-made one: swap it for its events (Show the events has them), change them, then save them as your own. How they're saved and written is still open.
- **Two behaviours that control the same thing** (2.21.0): Draggable wins while something is held, and the keys move it again after. Stays inside has the last word on both. Their words can't clash, as each one's values are under its own name (`Card.Draggable.enabled`), and an event can switch one off while the other works.

## 1. Components (the "Add an object" picker)

The picker groups tiles by category and only shows what the current level / lesson allows. Contract (see `core/components.js`):
`id, label, hint, category, base, props` in core; `ICONS[id]`, `RENDER[id].make/write` in `ui/component-ui.js`; a level in
`edu/features.js`; conditions/actions in `catalog.js`. `tests/components.test.js` fails if a step is missed.

| Category | Components | Level | Notes |
|---|---|---|---|
| Basics | Button, Text, Text input *(done)* | 1-2 | |
| Choices | Toggle (on/off), Slider, Dropdown, Checkbox | 2 | Each has a value you can compare and an "on changed" trigger. Reuse `onChanged`. |
| Media | Image (+ asset panel, built-in icons), Emoji/icon | 2 | Assets stored as data URLs in the project file (size cap and warning). |
| Data | List (shows items), Repeater (one row per list item), Gallery | 3-4 | Needs the list value type and "for each" first (section 4). |
| Layout | Stack (row/column), Container, Tabs, Scroll area | 3-4 | Needs children inside containers (section 5). |
| Advanced | Custom HTML widget (sandboxed iframe) *(the Embed object, §13; phase 1 built 28 Nov 2026)* | 4 | Escape hatch; talks to events through postMessage. |

## 2. Input events

All new triggers are catalog entries with a `trigger: true` flag, so the existing rules apply (first condition, top level only).
Pointer Events cover mouse, pen and touch with one code path, so nothing depends on a mouse.

| Event | Kind | Level | How |
|---|---|---|---|
| Object **pressed** / **released** | trigger | 2 | `pointerdown` / `pointerup` on the object |
| Object **double-clicked**, **long-pressed** | trigger | 3 | Timer on pointerdown (long press 500 ms) |
| Pointer **enters / leaves** object (hover) | trigger | 3 | Desktop only; hidden on touch devices |
| **Key pressed** `{key}` / **key released** | trigger | 2-3 | Keys offered in a picker: Enter, Escape, Space, arrows, letters, digits. `Enter` in a text input is the beginner case ("submit"). |
| **Key is down** `{key}` | condition, every tick | 3 | Held keys; same mechanism as every-tick events |
| Text input **changed** / **submitted** | trigger | 2 | `onChanged` exists; add `onSubmitted` (Enter) |
| Object **is visible / is hovered / has focus** | condition | 3 | |
| **Swipe** left/right/up/down on screen or object | trigger | 4 | Pointer delta threshold |

Runtime: add `rt.key(name, down)`, `rt.hover(id, over)`, `rt.pointer(id, 'down'|'up')` next to `rt.click`. Keys only reach the
app when the preview has focus, so the preview shows "Click the app, then press keys" until it does. Headless tests feed these
calls directly, just like clicks today.

## 3. Time and chance

| Item | Kind | Level |
|---|---|---|
| **Every N seconds** | trigger | 2 |
| **After N seconds** (once) | trigger | 2 |
| **Wait N seconds, then...** | built in 2.17.0 as `### After 2 seconds` under an event, not as an action | 2 |
| Random number / pick from list | expression function (`random` exists) | 2 |
| Current time / date | expression functions | 3 |

Time runs from the interpreter's tick counter, not the wall clock, so tests are deterministic (`rt.advance(ms)`).

## 4. Data

- **Lists** as a value type: `add / remove / clear / count / item N / for each`. "For each" works like picking: it narrows to one
  item, runs the actions, and sub-events inherit it. The expression language gets `list.count` and `list[1]` (no loops, no eval).
- **Remember between visits** (localStorage-backed variables; fails safe when storage is blocked). *Built 25 Nov 2026.*
- **Tables (records you can see)** *(proposed 24 Nov 2026; built 25 Nov 2026, see README › Tables; paste rows, the highlighted
  row, the linked-table field type and the nested view built the same day)*: a list of records, each row with the same named fields. Construct's
  Array, Dictionary and JSON are invisible until the debugger; here the data shape is always on screen.
  - Sidebar: edited like a small spreadsheet (columns are fields, rows are records).
  - While running: the table's live values show in the sidebar (as variables' values do), the row in use highlighted, so
    For each is seen stepping through rows.
  - A **Table** object shows one on screen; clicking a row works like a list item (ClickedIndex).
  - Expressions `item(Songs, 2).artist`, `LoopItem.artist`; actions add row, set field, remove row, sort by field. No
    built-in filter: filtering is For each + a condition + add a row to a results table (it's the algorithm to learn).
  - Fields are text or number (number makes sort and totals behave); yes/no later.
  - One record alone (a dictionary) shows as a two-column field/value table: no separate concept.
  - Saves as JSON with "Remember between visits". Sheet text gets `table Songs = [title, artist, length] 3 rows` for lesson checks.
  - Full spec and the Data apps course outline: tutorials Project doc `data-apps-and-tables-plan`.
- **Linked tables** *(advanced option, proposed 25 Nov 2026; field type built 25 Nov 2026: Links to <table>, README › Tables)*: two tables joined by a shared value, such as Playlists (name)
  and Songs (title, artist, playlist). "Songs in this playlist" is For each + a condition, as students already know. Later, a
  field type that links to another table (a dropdown of its rows when editing). Relational thinking without nesting; leads
  towards SQL. Higher level only, so beginners never see it.
- **Nested view of linked tables** *(advanced, proposed and built 25 Nov 2026)*: in the read-only JSON view, an option such as
  "Show Songs grouped by playlist" builds the nested version from two linked tables, to look at and copy, never to edit or
  store. Shows "store flat, send nested". Tutorials use it to show the idea; writing that conversion in code stays a task
  for the Python and web courses. Only after linked tables.
- **Grid** *(later idea)*: a table found by row and column number (`cell(Seats, 2, 3)`), for seating plans, bingo cards or
  timetables. Same sidebar editor in a second mode. Only if real projects ask for it.
- **Tables inside tables** (nesting): not planned for now. Hard to show and edit, and expressions get long
  (`item(item(Playlists, 1).songs, 2)`); linked tables cover most needs. Revisit if advanced projects need it.
- **Screen stack**: "Go back" action alongside "Go to screen".
- **Rename** objects, variables and screens with references updated in events and expressions (rewrite identifiers via the tokenizer).

## 5. Layout *(built 16 Dec 2026)*

Decided with Matthew (16 Dec 2026):
- One **`Container`** component (Level 3+, `Layout: Column / Row / Free`, `gap`, `padding`, `align`, `justify`, `wrap`, `scroll`, `border`, `color`) — named `Container` rather than `Stack` to align with HTML flex containers and avoid colliding with the CS stack data structure — plus upgraded **`Tabs`** in-place (backward-compatible with 44px tab-bar-only apps; expands to hold attached tab panels that keep state when switching).
- **Flat `screen.objects` with `parent` / `tab` / `fill` on child instances** (no nested `children` arrays), matching App Builder's flat object/instance model and keeping `runtime.js`, `rename.js`, `scopeFor`, and `sheet-text.js` clean.
- **Flat Event Text** (`in: ParentName; tab: "TabName"; fill: yes`, omitting `x`/`y` for flow-layout children) — no indentation-based nesting.
- **Delete prompt when non-empty:** deleting an empty container deletes immediately; deleting a container/tabs with children asks whether to keep children on screen (default, unparents them) or delete all.
- **Explicit nesting only** (decided 16 Dec 2026): moving objects into/out of containers or between tabs is explicit via Properties **Inside**, **+ Add object inside**, or sidebar `⋯` (**Move out to screen**). Canvas dragging stays strictly inside the current parent (moving `x`/`y` in free layout or reordering siblings in a Row/Column container) so clipped containers never make dragged items vanish or accidentally pop out of a tab. Design mode also supports clicking tab headers on stage and a collapsible nested tree in the sidebar.

## 6. Sound, video, notifications, output (later)

Play sound (built-in set), vibrate, show a toast message, copy text. Each is a small action; sound needs a user gesture first.

- **Sound object** *(proposed and built 25 Nov 2026, README › Sound and Video. FreePD closed in 2025, so the built-in
  pack is eight sounds made in code (CC0, `tools/make-sounds.mjs`); FreePD tracks can be added from a mirror by the
  manual workflow once the mirror is checked)*: plays a sound by name, like the Image object shows a picture.
  - **Built-in starter pack:** about 6–8 short instrumental tracks (trimmed to about 30 s) from FreePD (CC0, no credit
    required; credit kept anyway: title and "FreePD, CC0" beside each), served by the site, so every school gets the same
    tracks with nothing to set up. Works offline, so clips and lesson checks can use it.
  - **Uploads:** a teacher's or student's own audio (a school band, a composition), stored in the project like pictures,
    with a size cap per upload (project storage in the browser is about 5 MB in all; built-in tracks don't count).
  - Actions: play, stop; a "Sound is playing" condition and an "ended" trigger later. A table field can name a track, so a
    playlist row plays its sound when clicked (Data apps course).
- **Video object** *(built 25 Nov 2026, with Open link; Safari/iPad playback of Commons WebM still to check)*: link only, never uploaded (video is too big for project storage).
  - Default source: **Wikimedia Commons** (or any direct video file link, e.g. the Internet Archive or a school's own web
    storage), played in the browser's own player: no ads, no recommendations, no tracking, clear licences. Show the file's
    credit and licence (often CC BY-SA). Check Safari/iPad playback of Commons' WebM files before relying on it.
  - **YouTube** (youtube-nocookie) as an opt-in setting, off by default: a school that is happy with YouTube turns it on.
  - An **Open link** action (new tab) as a fallback that works anywhere.

## 7. Teaching and checking

- Lesson mode tasks: *trace a tick*, *put the events in order* (Parsons), *find the bug*.
- Headless project checks for lesson pages: "click 3 times, then `minutes` should be 30".
- Events -> JavaScript read-only view, then a *Run script* action (Level 4), so students can graduate to code.
- Teacher view: share a project link with `?level=` / `?allow=` / `?lock=1` (done); later, a starter-project link.

## 8. Map view (wireflow) *(proposed 25 Nov 2026; built 26 Nov 2026 except Save a snapshot)*

Built: Map tab (all levels), screen cards with a small picture, arrows from `Go to screen` labelled with their conditions
(routes that would pass behind other screens go underneath), Start / Can't be reached / No way out / Not linked yet flags and a
plain list of things to check, + Add screen, click to open. `core/map.js` (`screenMap`, `mapProblems`) has no DOM, so lesson
checks can use it. Not yet: Save a snapshot, storyboard strip. Notes are shown as things to check, not errors, so planning
screens first doesn't look wrong.


A **Map** tab beside Design and Events: a wireflow of the whole app.
- Every screen as a card with a small live render of its layout; clicking a card opens that screen.
- Arrows drawn **automatically from events**: each `Go to screen` action becomes an arrow from its screen to the target,
  labelled with its trigger (for example "SaveButton is clicked").
- Flags **unreachable** screens (nothing goes to them) and **dead ends** (no way out).
- An **Add screen** button on the map, so every screen can be named before it has content.

Decided:
- **Read-only for links.** No drawing arrows on the map: links come only from ordinary events (a button's
  `is clicked` → `Go to screen`), so students learn the real event from lesson one. Skeleton-first and screen-first both
  work; the map shows whatever exists.
- No separate sketch mode: placing objects with no events is already a UI prototype.

- **A tool, not a method.** The Map shows what exists; it doesn't prescribe how students plan. Teachers can use it for
  skeleton-first planning, alongside a paper plan, for debugging, or not at all. Tutorials use it where it helps (for
  example, spotting a dead end) and leave planning approaches to the teacher's own unit.

Also on the map: **Save a snapshot** (optional) keeps the map as it is now, so it can be shown beside the current app
later with screens and links added, removed or changed highlighted.

Why: debugging (missing links and dead ends at a glance); a picture of the whole app that can't drift from it; checks
(sheet text already holds the screen-change events, so a rule such as "every screen reachable" is cheap).

Later (optional): a **storyboard strip** (click a route through the map, such as Home → Add → Saved, and lay it out left
to right with a caption box under each frame); a per-screen note of which variables and lists it reads or writes
(probably too much for Years 7–8).

## 9. AI help *(current workflow live; see §17 and §18)*

App Builder's optional **Create with text / AI** workflow copies a prompt to use in an external AI chat. It can describe
a new app or include the current app's Event Text for an edit. The prompt asks for a plain-language logic overview and
purpose comments in the returned Event Text. **Read it** checks the reply against the catalogue, reports errors by line,
and offers **Copy errors for AI**. **Make the app** opens the validated app in the editor. The portable `checker.mjs`
(§17) also runs Event Text headlessly. Every lesson can be used without AI.

**Original classroom proposal (agreed 29 Nov 2026, pending):** track blocks a learner has previously added by hand in
that browser. For each suggested event, ask the learner to explain what it does before accepting familiar blocks,
then guide them to add any unfamiliar blocks themselves. A teacher could disable one-click acceptance for a class.
This per-event review and guided assembly is separate from the live whole-app import.

Search by meaning without AI was also proposed: tag catalogue entries with phrases such as “count up” or “save between
visits”. Built-in model calls are outside the plan because the external-chat workflow avoids keys, backend costs and
student accounts.

## 10. Make your own media *(proposed 26 Nov 2026, agreed with Matthew; steps 1–3 built 26 Nov: the media store, Drawing and Photo, Recorder with trim, zip Save and Open; README › Media store, › Drawing and Photo, › Recorder, › Saving and opening. Recording video: not planned, see point 2)*

Settled with Matthew (26 Nov 2026): load the media an app uses into memory when it opens and keep new media in the
background (events stay instant); move uploads out of a project whenever it opens, keeping data: URLs readable; camera
and mic switched on per app by a project setting in Design (like Allow YouTube links); a hand-written zip (store-only
writer, Open also reads compressed zips with the browser's own DecompressionStream). If odd zips ever cause trouble,
the fallback is the fflate library (about 8 KB, MIT notice to ship with it).

Apps where the user makes the content: a drawing gallery, a plant or science photo log, voice notes, a sound board.
The same principle as tables: a row holds a *reference* to a picture or recording, and the file lives elsewhere, the way
real apps and databases keep images. Construct 3 covers the same ground (Drawing Canvas, User Media for camera and mic,
its Local Storage plugin on IndexedDB, `.c3p` projects as a zip with image and sound folders), so this keeps App Builder
a fair stepping stone to it.

1. **Media store.** Pictures and recordings are kept in IndexedDB (site data for this site only, like localStorage: in
   the browser profile on that device, nothing sent, not the cache; usually hundreds of MB rather than about 5 MB, and
   files rather than base64 text). Table fields and lists hold a short reference, `media:7f3a`, shown as a thumbnail or a
   play button in the sidebar and the JSON view. Variables and text or number tables stay in localStorage (instant to
   read, so the runtime stays simple). Uploaded pictures and sounds move there too (today they sit in the project as
   data: URLs and can fill the 5 MB). Media nothing points to any more is tidied up. Ask for persistent storage; show
   how much is used and warn before it runs out.
2. **Make media**, in this order: a **Drawing** object (pen, colours, clear, undo; `Drawing.picture`) and a **Photo**
   object (camera snapshot, shrunk to a small JPEG) with a **picture** field type and **Set image to** an expression
   (`ClickedItem.picture`); then a **Recorder** object (record, stop, play back; a time cap of about 10–20 s) with a
   **sound** field type, played by Set sound to the one named (taking a reference too); video last, as it is several
   MB a minute. *(Built 26 Nov except video. The Recorder caps at 20 s and has a basic trim: a play range on the
   reference, `media:7f3a09c2#t=1,4.5`, with no re-encoding. Recording video is not planned (Matthew, 26 Nov): other tools,
   or perhaps a separate tool of its own one day; App Builder keeps video link-only.)*
3. **Save and Open** (option 2: design plus the data made while running). Save writes one zip: `project.json` (rows
   say `picture = media/7f3a.png`) plus a `media/` folder; plain JSON as now when there is no media. A tick box chooses
   "include data made while running" or design only (a teacher sending out a starter). Open puts each file back into
   IndexedDB, giving it a new id (and updating the rows) if that id is taken. A student hands in one file with the app
   and what they made with it. *(Built 26 Nov: Save asks only when something was kept; Open also reads zips
   re-compressed on a computer.)*
4. **Privacy and school rules.** Camera and mic are off unless the teacher turns them on for the app (like Allow YouTube
   links); the browser asks permission and some school devices block it, so say so plainly when it does. Media stays in
   that browser; Forget saved data clears it. Lessons use photos of objects and made-up recordings, not students' faces
   or personal stories. Shared computers that wipe profiles at log-out lose it all: Save is the backup.

## 11. Sharing events between screens *(proposed and agreed 26 Nov 2026)*

Construct has two ways to avoid writing the same events again: **functions** and **including one event sheet in another**.
App Builder has neither yet, so a Home button on four screens needs the same event four times. Both are smaller jobs than
§10, so they go first (Matthew, 26 Nov 2026).

**All screens sheet** (Level 3+; *built and live 26 Nov 2026*). One extra event sheet whose events run on every screen, alongside that screen's own
(they run first). It covers the usual reasons for an include (shared navigation, a timer, key shortcuts) without students
managing which sheet includes which. Objects are matched **by name** (option a): "HomeButton is clicked → Go to screen
Home" works on every screen that has a HomeButton. An event that mentions an object the current screen doesn't have is
skipped on that screen (quietly: it isn't a mistake). Shared objects (one HomeButton drawn on every screen, like
Construct's global layers) were considered and left for later: they need new Design tab and layer work. The Map draws a
shared Go to screen as an arrow from each screen it applies to.

**Functions** (Level 4, advanced; *design agreed 26 Nov 2026; built and live 26 Nov, see README › Functions*). Whole-app, named, with parameters: "Define function
SaveEntry(text)", then an action "Call SaveEntry with …". Matches Construct's functions, with less switched on at first:
- **Where:** a Functions row in the side panel under All screens; each function opens in the Events tab.
- **Body:** a small event sheet (conditions, sub-events and Else allowed). Students first see it as a list of actions
  (a sequence); sub-events inside functions are switched on later, like Else and sub-events now.
- **Built now, switched on later:** return values ("Set return value", then `Total(price, qty)` as a value) and
  **Copy picked** (the function works on the objects the calling event picked, e.g. only the clicked Tile; off by default,
  so a call starts fresh, as in Construct).
- **Parameters** have no type, like variables (so §10 media references pass through). Inside the function they are plain
  names (`text`) and can't share a name with a whole-app variable. Objects are not passed in: Copy picked does that job.
- **Objects** are matched by name, like All screens: actions on an object the calling screen doesn't have are skipped quietly.
- **Names** are single words (`SaveEntry`), so they become real function names in "show as code".
- **Not planned:** asynchronous functions (App Builder has no Wait action; things that take time end in a trigger, like "has
  ended", and `After` can go under an event but not in a function), mapped functions, object-only custom actions.
- The Map follows calls: a function that goes to a screen gives an arrow from every screen that calls it.

**Families (later, Level 4).** A family groups different objects (HomeButton, SaveButton, BackButton as `MenuButtons`) so
one event works on all of them, as in Construct 3 (note: families have been limited to paid Construct licences, so check
before relying on them in a Construct unit). Groups that change while the app runs use object variables instead (`selected
= true`), so no separate tags or HTML-style classes. Plan ahead now: objects and families share one set of names (rename
checks cover both), and an All screens event that mentions a family runs on a screen with any of its members. In "show as
code" a family becomes an HTML class. Also plan class projects that use families (Matthew, 26 Nov 2026).

**An object on every screen (later; idea agreed 26 Nov 2026).** Like Construct's Global objects, but suited to apps: add
an object once (a nav bar, header, Home button, later a Sound that keeps playing) and it appears on every screen as one
copy that keeps its text, position and variables when the screen changes. Pairs with the All screens sheet (shared
object + shared events). Now, objects reset when you go to a screen; whole-app variables and All screens events cover
most needs, so this waits. Check then: how it shows in Design (edited once, not per screen), a screen that hides it, and
names (it would clash with a same-named object on a screen).

## 12. An everyday tool, like Word or Sites *(idea, 26 Nov 2026, Matthew; not planned in detail)*

Taught in Year 7, then used by any student in any subject, the way they use Word, Excel or Google Sites: a science data
logger, a revision quiz, a budget, a timeline. No accounts, so school approval is easier. Gaps, biggest first:
1. **Share by link.** A link that opens just the working app (the standalone player, `src/player.js`). Most apps fit in
   the link itself, compressed after `#`, so no server; apps with photos or recordings need the file (or 2). *(Built 26 Nov, in v1: README › Share by link.)*
2. **Work in one browser.** Projects live on one device unless saved; saving to Google Drive or OneDrive would close the
   gap without App Builder running accounts.
3. **Easy layout and good-looking defaults** (§5; and the visual refresh before v1).
4. **Templates:** a gallery of starting points (quiz, tracker, photo log), fed by the samples plan.
5. **Teacher confidence:** a "for teachers" page (what it is, privacy, collecting work) and time being reliable in class.
6. **iPad and phone,** at least for running apps.

## 13. Embed object *(proposed and agreed 28 Nov 2026, Matthew; phase 1 built and live 28 Nov, 1.12; the bridge, prompt and sample built 28 Nov, 1.13: README › Embed)*

**Why.** A trial with teachers making their own apps. Teachers already use an AI chat to make single-file simulations
(as Matthew did for science). Embed lets them bring one in and build the app around it with event sheets: questions, a
table of readings, checks. It keeps the agreed stance of no built-in AI (§9): a copyable prompt does the AI part. What
Google Sites embeds can't do is the two-way bridge (phase 2) between the embedded tool and event sheets.

**Phase 1, the object** *(built)*:
- Sources: paste HTML, upload an `.html` file, or a link. A link that refuses to be framed: an Open ↗ link in its corner.
- Pasted or uploaded HTML must be one self-contained file (scripts and styles inside, libraries from a CDN). Several-file
  sims go through the link route. Default hosting for teachers: none, the HTML lives inside the app. GitHub Pages is for
  keen teachers, or a shared Learning Waypoints collection later.
- Storage: a page is an upload (`project.pages`) in the media store. Zip and drive saves write it as `embeds/<name>.html`.
  Share by link: like other uploads, an app with its own pages is shared as a file, which also keeps arbitrary HTML off
  public learningwaypoints.com links (so is one linking a site off the list).
- Sandbox, only inside Embed iframes: apps without an Embed (all current tutorial apps) are unchanged, and the
  interpreter keeps running student logic with no eval. Pages: `sandbox="allow-scripts"` only (an object URL in a
  sandboxed iframe, rather than `srcdoc`: the same blank origin, and the page streams from the media store). Never
  `allow-same-origin` (it would run as App Builder's origin and reach IndexedDB, localStorage and drive tokens); no top
  navigation, popups or forms. Links: `allow-scripts allow-same-origin` (their own site's origin; PhET, Desmos and
  GeoGebra need it) plus forms and popups. If App Builder later adds a Content-Security-Policy, allow blob: frames and
  the permitted link sources.
- Levels and students: Level 4. Technically safe for students (the sandbox protects App Builder whoever pastes). Links
  are limited to PhET, Desmos, GeoGebra and Wikimedia Commons unless the app's Allow any website is ticked (like
  Allow YouTube links). The learning risk is skipping the event sheets: lessons can require the bridge events.

**Phase 2, the bridge** *(built, 1.13)*:
- Event "When the embed sends `<name>`", with the value available in the event. Action "Send to embed `<name>` `<value>`".
- `postMessage` `{ name, value }`: plain text or numbers only, a size cap, accepted only from that iframe's own window.
  Messages are data, never evaluated, and join the event queue like a click. Interpreter tests fake messages without an iframe.
- As built: the Embed lists the names in Properties (Sends, Listens for), so the sheet offers them, expressions check
  `Sim.period`, and only listed names get through; true and false are plain values too; text up to 1000 letters.

**Then** *(built, 1.13)*:
- Prompt helper: a copyable prompt asking an AI chat for one self-contained HTML file that sends named values by this
  protocol (e.g. "send `period` whenever it changes").
- A sample: a ready-made pendulum that sends `period`, with an app around it (a readings table, questions, checks). The
  basis of an advanced lesson (the student builds the app around a given sim and never writes HTML) and of the teacher
  trial's templates.

**Separate from the build:** a teacher trial, 3–5 teachers starting from templates (sim + questions, vocab drill, prac
data logger, exit ticket), watching what they change and where event sheets stop them.
**Not planned:** a built-in AI widget (cost, keys, privacy, school approval).

## 14. Event Text *(printer, parser and editable sheet live; README › Event text)*

A whole app as Markdown that converts both ways with the editor, like MakeCode's Blocks ↔ JavaScript. Full proposal and
reasons: Project doc `claude/event-text-proposal.md`. Decided 13 Dec: sub-events are headings (not indents), no
"When", `Always`/`Else`, the whole app (variables, objects with optional places, events; uploads by name),
framework-agnostic, one-way bindings later.

1. **Printer** (app → text), spec in README, frozen v1 snapshot, "Show as text" and Copy. *(done 13 Dec: the Events
   tab's Blocks / Text switch at Level 4 or a lesson's `ui.text`, with a Whole app tick and Copy. It first shipped as
   read-only. Matthew chose the switch over a separate dialog so the text view never moves.)*
   *(13 Dec, branch event-text-concise: lines in the agreed short, code-shaped form, "events v2": a `text` template per
   catalog entry beside its English label, `lineText`; Project doc `claude/event-text-concise-syntax.md`.)*
2. **Parser** (text → app): errors (red: can't read the line) and warnings (amber: unknown name, missing screen, Else
   with nothing above), "did you mean", Paste. Round trip for every sample and lesson app (the todo test).
   *(14 Dec, branch event-text-parser, 2.4.0: `core/event-text-read.js` and **New app from text…** beside Copy. Agreed
   with Matthew 14 Dec: kept simple (two passes, nesting by counting #, no syntax tree); a line that can't be read stops
   Paste (fix it and read again); old forms read with a note and Fix these; a single variable on the left reads as the
   variable check, anything else as Compare; new apps only. Round trip: every sample, every lesson project
   (`tests/fixtures/lessons`) and an app with every block.)*
3. **Editable Text view (live):** edit the current screen, All screens sheet or function in CodeMirror 6.
   The editor offers a snippet palette, context-aware autocomplete, syntax colouring and inline errors and notes.
   Valid edits sync to Blocks and the preview. While the text has errors, Blocks and the preview keep the last valid
   sheet. The **Whole app** view is read-only and copyable. Use **New app from text…** to import a complete app.
   Standalone `//` comments round-trip with Blocks (§18).
4. **Lessons**: ```` ```events ```` fences in lesson.md, drawn as blocks on the site, checks against whole events.
5. **Teachers**: the Create page and the teacher prompt for App Builder lessons.
6. Later: one-way bindings, "Show as JavaScript", catalogs for other tools (core and catalog kept separate).

Guide (14 Dec 2026, 2.3.0): "Blocks and event text", every block as a block and as event text with a Try it app, is
built with App Builder (`guide-src/`, `guide/`; README › The guide) and linked from the Events tab. Drafted on the
tutorials site, moved here so it stands alone like robotsim (Matthew, 14 Dec).

## 15. Year 10, Extensions and Embed *(plan, 16 Dec 2026, Matthew)*

Explored using Jam Pad as a stress test for App Builder's flexibility, and growing App Builder from a Year 7–8
prototype tool into a **flagship, marketable free tool spanning Years 7–10** (strong enough to replace Python for
mixed-ability Year 10 classes where classical OOP is a reach).

**The 3-layer rule:**
- **Core** stays lean and general-purpose (layout, data-driven UI, themes, Editable Event Text) — approachable for
  Year 7, polished enough for Year 10.
- **Extensions** (off by default, toggled on per project) cover as many specialised, heavy, or browser-permissioned
  capabilities as possible as first-class blocks — giving flagship range across subjects without bloating Year 7–8.
- **`Embed`** is strictly for things Core + Extensions don't provide, **or** for Year 10 students to hand-code a small
  40–80 line HTML/CSS/JS version of an extension and wire it into their own app via `Sends` / `Listens for`.

**Phased plan:**
1. **Phase 1 — Core polish & Year 10 text foundation:**
   - `Dropdown` component + project-level **Themes** (`Light`, `Dark`, `Warm`, `High contrast` + accent colour) and
     `disabled` state so built apps look modern out of the box.
   - **Editable Event Text** (§14 step 3: CodeMirror 6, autocomplete from `nameKinds`/`matchLine`, red/amber underlines,
     side block palette).
   - **Layout & state-preserving views** (§5: `Stack` row/column with optional scroll, `Tabs` that keep state).
   - **`Repeater`** (data-driven cards stamped per row of a Table/List, with `Card.row` / `Card.index`).
2. **Phase 2 — Extensions system & starter packs:**
   - `project.extensions = []` (Event Text: `- extension charts`), opt-in Extensions dialog (hidden at Levels 1–3,
     off by default at Level 4). Registry-driven (`src/extensions/<id>.js`), testable headlessly in Node, lazy-loading
     any heavy browser libraries only when enabled.
   - First 3 packs (proving visual, audio, and browser-permission extensions):
     - **`charts`** (`Chart` bound to a Table: bar, line, pie, scatter),
     - **`synth`** (Web Audio notes/drums + wave/attack/release/volume, optional GM instruments),
     - **`midi`** (Web MIDI in: `MIDI note pressed/released`, `MIDI CC`, connecting directly to Pico instruments).
     - *Since 2.31.0, `synth`, `midi` and the later `instruments` are one extension, `music`.*
   - Next wave: **`model`** (loads Pattern Trainer `../trainer/` `my_model.json` ~210 KB heads for Pictures, Body poses
     and Sounds — plain JS forward pass, no TF.js needed, lazy-loading MediaPipe + `.tflite`/`.task` from `../trainer/`
     for zero-install ML apps on Chromebooks/iPads), **`serial`** (micro:bit/Pico sensors into a Table), **`map`**,
     and **`webdata`** (allow-listed JSON `fetch`).
3. **Phase 3 — `Embed` upgraded for Year 10:**
   - In-editor code box for `Embed` (reusing CodeMirror, with a 15-line `postMessage` starter) and a **"Show on
     screen"** toggle (off = headless component, like `Sound`'s "Show a player").
   - Year 10 flow: build an app with an Extension + Editable Event Text, then turn off the extension and recreate a
     lightweight version in `Embed` (e.g. Web Audio synth, piano strip, Canvas visualiser, SVG gauge).
4. **Phase 4 — Flagship front door & sharing (free layer):**
   - Drop "(prototype)" and settle on a distinct name; add a Landing / "For Teachers" front door with 5–6 live
     showcase apps; polish `play-page.js` ("Made with …" + optional Remix); add Table/Drawing Export (`.csv`/`.json`/`.png`).
5. **Phase 5 — Later sustainability (parked until adoption):** see §16.

**Built 16 Dec 2026 (Phases 1–3 + anti-redundancy):** `Dropdown` (options, List, or Table column), Project Themes,
CodeMirror Editable Event Text, `Tabs`, `Cards` (Repeater), Extensions (`charts`, `synth`, `midi`), in-editor
CodeMirror `Embed` box with starters + headless toggle, Run full-screen toggle, collapsible dark `● LIVE` table
monitor, `Set list` (`[…]`, `split()`, `indexOf()`, `find()`), `Key.last`, and `Create copy` / `Destroy` (visual OOP).

**Next structural priorities (cannot be substituted by a Function):**
- **Shared objects ("Show on all screens")** (§11): persistent nav bar, `Tabs`, or headless `Embed` across screens.
- **Design align & distribute** (§5): complement `Container` flow layout (built 16 Dec 2026) for free-positioned canvases.
- **Need-to-know feature library & guide (16 Dec 2026, Matthew):** instead of a strictly sequenced Year 9–10 course,
  advanced features live in `waypoints-tutorials` as a pick-and-choose extension library (`code/apps-features/`, mirroring
  `code/construct-features`) using `guide: open` checks with no video clips (works in Blocks or Editable Event Text) and
  feeding the **Tutorials** modal automatically via `appbuilder-tutorials.json`. **Done in App Builder (16 Dec):**
  `guide/index.html` gained a **Design & app features** section with template links; the tutorial Hint drawer gained a
  **Blocks guide ↗** link; `core/sheet-text.js` reports `theme`, `extension`, `group`, `grid` source, `container` layout,
  `tabs`, and `chart` type for new lesson checks without changing existing v1/v2 sheet text; Windows CRLF fixed in
  `tools/lesson-audit.mjs` and `tests/browser/helpers.mjs`; full Chromium audit of all 23 existing lessons passed
  (41 guided steps, 0 problems).

## 16. Flagship positioning and later sustainability *(idea, 16 Dec 2026, Matthew; not planned in detail)*

Aim: make App Builder a flagship, marketable tool for schools — focus on the **free layer first** so built apps look
genuinely good out of the box and spread by word of mouth, with paid options parked for later.

- **Free layer (now / next):** keep the core builder, good-looking defaults (themes, layout/tabs, `Dropdown`,
  `Repeater`), zero-account browser use, share links, and guided tutorials free. Add a proper landing / "For Teachers"
  front door, 5–6 showcase templates, a distinct name (dropping "prototype"), and a clean shared-app player ("Made
  with …" + optional Remix).
- **Avoid gating core UI/polish:** splitting "free = wireframe, paid = nice UI" hurts word-of-mouth, breaks free
  lessons, and doesn't fit a static zero-account app.
- **Later paid / sustainability options (only once adoption justifies a backend or licensing):**
  - *Teacher / school workflow & hosting:* collecting student work and viewing guided-tutorial progress in one place;
    short hosted URLs for apps with media/embeds; class showcase galleries; teacher authoring / curriculum packs.
  - *Standalone export (Pro):* export an unbranded standalone web app / PWA ready to host anywhere.
  - *Commercial licence:* already framed by PolyForm Noncommercial (free for education and personal use; paid for
    commercial workshops, tutoring centres, or paid products/services).

## 17. Create with text / AI, Share & Export *(built 16 Dec 2026, Matthew; Phase 2 `guide: open` tutorials parked)*

Aim: let teachers, makers and prototypers create apps quickly from text (optionally assisted by an external LLM), share
or host them cleanly, and hand them off as specs — reusing Event Text (`core/event-text.js`, `core/event-text-read.js`),
`screenMap()`, and `player.js` without adding a server, built-in AI, or a second JS transpiler.

**Decisions settled (16 Dec 2026, Matthew):**
- **No Level 5:** Levels 1–4 stay the *learning* ladder (`4: Everything` is already the unlocked default). Create/AI and
  Exports live in unlocked Level 4 and stay hidden on guided tutorials (`?lesson=`), locked links (`?lock=1`), and
  Levels 1–3. *Why:* levels gate blocks, not user roles; naming a level "Teachers" narrows prototyping/startup use, and
  Extensions already gate heavy/niche capabilities.
- **Lives inside App Builder** (no separate `/create/` page like Tutorials Create). *Why:* App Builder already has the
  visual editor, live preview, Event Text parser, and Share links; one tool to maintain.
- **Top-bar button + honest learning framing:** Unlocked Level 4 gets a top-bar button (low `data-ov` priority so it
  folds into `⋯ More` first on narrow screens) for starting from a prompt/text, plus a "Copy prompt to edit" route in
  the Text view. No built-in LLM or API keys (§9): copyable prompt only, auto-generated from `catalog.js` /
  `components.js` / `extensions.js` so Event Text syntax never drifts, paired with a paste → `readEventText()` →
  **Copy errors for AI** loop. The dialog opens with a plain, non-preachy note: made for quick prototyping and classroom
  tools; if you're trying to learn, ask the AI to *guide you step by step* rather than building the app for you (plus
  the §9 school-AI note).
- **`Embed` in LLM-assisted apps (matches §15's 3-layer rule):** The prompt instructs the LLM to use **Core** first,
  then **Extensions**, and only use **`Embed`** for a specific widget/sim they genuinely can't do — keeping screens,
  state, and events in App Builder via `Sends` / `Listens for` (never dumping the whole app into one Embed). Whenever
  it uses `Embed`, the LLM must explain what gap it fills (useful feedback for future Core/Extensions) and warn the
  user of the trade-offs: no `#play=` link (use standalone `.html` or `.app.zip`), and the widget lives as HTML/JS
  rather than Design/Blocks. In the prompt builder, **"Allow custom HTML Embed if needed"** is an explicit toggle (off
  by default for `#play=`-linkable apps); when used, the prompt asks for Event Text first and each Embed as a separate
  named HTML block.
- **Save vs. Share & Export (unified `Share` button):** Keep `Save` strictly for editable project files (`.app.json` /
  `.app.zip` / Drive) and `Share` for finished outputs (top-bar label stays `Share`; dialog titled "Share & export" at
  unlocked Level 4; Link-only on locked links and Levels 1–3). Three sections at Level 4:
  1. **Link** *(default)*: `#play=` working app, `#open=` editable copy, plus a small "Classroom starter" fold
     (`?level=`, `&lock=1`).
  2. **Web app (`.html`)**: Construct-style standalone single-file `.html` bundling `player.js` + `core/` + project
     (with images, sounds, and sandboxed `Embed` pages inlined). Subtle, non-disruptive *"Made with App Builder"*
     branding (unbranded export stays parked in §16). Heavy ecosystem dependencies (such as Pattern Trainer `model` /
     MediaPipe) stay loaded from `tools.learningwaypoints.com` when used rather than bloating the exported file. Also
     serves as the natural fallback inside `Share` when an app with media or `Embed` pages is too big for a link.
  3. **Spec (`.md`)**: both **Export App Spec (`.md`)** (overview: device, theme, extensions; Mermaid screen flow +
     transitions from `screenMap()`; data model; full Event Text; Embed code and uploaded asset list) and **Copy as
     Dev / AI handoff** (the same spec wrapped with a prompt header to implement it in vanilla HTML/JS, React, Python,
     etc.). *Why:* standalone `.html` (100% faithful, zero drift) + Spec (clean path to editable source code in any
     stack, plus student design folios) avoids maintaining a brittle full-app readable-JS transpiler; a small "Show as
     JavaScript" teaching bridge for core blocks stays separate for later (§7, §14).
- **Phase 2 (parked): semi-guided Markdown tutorials (`guide: open`).** Reuse `parseLesson()` (`src/edu/tutorial.js`) so
  an AI prompt can generate a `guide: open` Markdown tutorial (step text, starter, `check` rules — no fragile `clip:`
  selectors needed) and App Builder can load a pasted `.md` straight into its tutorial panel — letting teachers create
  custom guided builds or students ask an AI to guide them step by step instead of doing the work for them.

**Logic overview:** the New and Edit AI prompts ask for 3–5 plain-language bullets above the Event Text. The bullets
explain what starts the main actions, what data changes, and how the app decides what to show. The whole reply can be
pasted back. The overview stays in the AI conversation.

**Purpose comments (§18):** the AI prompt asks for a one-line purpose comment before the first event on each screen
and in each function, and before related runs of events. The worked example shows the syntax. The prompt eval flags
replies without any purpose comments and grades their Event Text and runtime as before.

**As built (16 Dec 2026):** `core/ai-prompt.js` (prompt generated from `components.js`, `catalog.js`, `extensions.js`),
`ui/ai-create-dialog.js` (top-bar **AI** button, label kept short so the bar still fits at 1920 px; **Edit with AI…** in
the Text view), `core/spec-export.js`, `standalone-export.js` + `standalone-player.js` (built to `player-shell.html`,
about 250 KB against 1.1 MB for `index.html`), `ui/share-dialog.js`. **Open…** also reads an exported `.html` back in
(the project JSON sits between `/*__AB_PROJECT_START__*/` and `/*__AB_PROJECT_END__*/`), so a lost `.app.json` can be
recovered. Old exports keep running because each bundles its own player; they only reach out for built-in sounds and
the Pattern Trainer files (`tools.learningwaypoints.com/app-builder/sounds/`, `/trainer/`), so don't rename or move those.

**Prompt evals (16 Dec 2026).** Evals suit this tool: `readEventText()` and the headless `Runtime` score a reply
objectively, with no judging by another model. Method: 5 app ideas (exit ticket with Tabs and a table, two-screen
flashcards, dark water tracker, timer with the synth extension, pendulum lab with an Embed and a chart) went through
`buildCreatePrompt()`; each was answered by `flash_lite` and `flash` subagents that could not see the codebase, then
graded on parse errors, old-syntax notes and runtime errors. Run 1: `flash` 5/5 clean on the first try, `flash_lite`
2/5. The failures named four prompt gaps: the Embed bridge (`Sim.period`, `postMessage({ name, value })`), `Toggle.on`
only takes `true` / `false`, bound tables update by themselves (no `Table.shows = …`), and Synth `Play note` takes a
MIDI number. After adding those lines, `flash` was still clean and `flash_lite` reached 3/5 on the re-run apps. Its
remaining slips were swapped `sends:` / `listens:` and a stray `-` before `### Else`, both reported with line numbers by
**Copy errors for AI**, so one paste back fixes them. Takeaways: re-run this after any change to `ai-prompt.js` or a
new block; the model-name examples in the prompt matter more than extra rules. Kept in the repo (16 Dec 2026): the
five cases (`tests/evals/cases.json`), the runner (`node tests/evals/run.mjs prompts` writes the prompts, `grade <dir>`
scores `<id>.md` replies; also `npm run eval:prompts` / `eval:grade`) and every reply from the two runs
(`tests/evals/replies/`). `tests/evals.test.js` checks the grader against those saved replies; it doesn't call a
model, so a changed prompt still needs fresh replies. Not tested: Claude, ChatGPT or
other chat models. Only Gemini-family subagents were used, so treat the pass rates as one family's, not all models'.

**Comments trial (17 Dec 2026).** Added a points-counter case with an explicit function so the eval covers both
screens and functions. For replies that parse, the grader reports how many sheets with events start with a comment
and names any that do not. Comment coverage is advisory. Older replies remain compatibility fixtures.
The six fresh Codex replies in `tests/evals/replies/run3-codex/` all parsed and ran in the one-second headless smoke
check, with opening comments on eight of eight eligible sheets. Codex wrote the replies in the same session as the
grader change. This is a smoke trial rather than an independent model comparison. Comments such as “Only add complete
cards so Reveal always has a meaning to show” explain an intent. Opening-comment coverage alone cannot judge that.

**Portable checker (16 Dec 2026).** `tools/check-app.mjs`, bundled by `tools/build.mjs` to `app-builder/checker.mjs`
(zero dependencies, Node 20+): `node checker.mjs app.md --click AddBtn --type Input=hi --advance 1000 --json` checks the
text, runs the headless `Runtime` and prints variables, object text and toasts; exit code 0 means pass. For AI tools with
a code sandbox (the §9 step 3 idea); linked from the AI dialog. Chat AIs without one use Read it → Copy errors for AI.
Tests: `tests/check-app.test.js`. Not tried yet inside a real LLM sandbox.

## Suggested order *(from Nov 2026, nearly all built)*

**What's next is in `NOW.md`.** This is kept for the reasons.

Done (24–25 Nov 2026): toggle, slider, keys, timers, image and assets, lists, tables, linked tables, nested view, paste
rows, Sound and Video. Next (26 Nov 2026, Matthew: both are useful whatever classes say; map view first as the smaller job):

1. §8 Map view (built and live 26 Nov; snapshot still to do).
2. §11 All screens sheet (built and live 26 Nov), then §11 Functions (built and live 26 Nov; agreed 26 Nov: smaller than media, help every app; media doesn't need
   them and they don't need media).
3. §10 media store in IndexedDB (built 26 Nov; upload caps raised from about 1 MB to about 5 MB for pictures and sounds).
4. §10 Drawing and Photo, with the picture field and Set image to an expression (built 26 Nov; Level 3).
5. §10 Recorder and the sound field (with a basic trim: start and end marks, no re-encoding; Matthew 26 Nov: useful if cheap); zip Save and Open with the data made while running (built 26 Nov).
6. §9 AI copy, inspect and import workflow (live; the classroom review proposal is pending).
7. Layout and Tabs (live, §5) and Grid (live); yes/no table fields remain on the list.
Alongside: Data apps tried with a class; its feedback can reorder this.

## Testing *(built 27 Nov 2026, 1.9.2; Matthew asked after two bugs reached the live site)*

Runs by itself on every pull request, and every push to main, touching `app-builder/` (GitHub Actions, `.github/workflows/app-builder-tests.yml`),
so a branch shows ✓ or ✗ before it is merged to main:
1. **Unit tests** (`npm test`): running events, expressions, renames, sheet text, map, levels, files, links, the
   education layer (lessons read as guided tutorials, their checklists, the Tutorials list).
2. **index.html is built from src/**: a `src/` change without a fresh build fails.
3. **Browser tests** (`npm run test:browser`, `tests/browser/`): real Chromium with every request answered from disk.
   Saving (Save ▾ → this computer; Ctrl+S; opening the file again); guided tutorials (a student who only follows the
   ring through steps of four real lessons copied into `tests/fixtures`, the card never flip-flopping, on four
   screen sizes, Try the finished app, Step done, progress kept, work saved before a lesson renamed something);
   Choose a photo and Choose a sound with camera and microphone off; a Sound with no player; the Tutorials list.
   Each was checked to fail on the bug it guards against.
4. **Lesson audit** (`npm run audit:lessons`, weekly and on demand in Actions): the same student through every guided
   build step of every published lesson, reporting steps that get stuck, flip or error.
Still to do: a test per condition and action in the catalog (each added through the editor, its dialog completed, its
sheet text checked); refresh the lesson fixtures when lessons change (the audit notices first).

## Automation hooks *(done, 24 Nov 2026)*

For lessons, tests and (later) guided tutorials:
- **Stable labels:** every button, menu item, tile, dialog button and field carries `data-ab="..."` (for example `add-event`,
  `add-condition`, `group:System`, `group:object:SaveButton`, `entry:onClicked`, `param:value`, `done`, `tab:events`,
  `object:SaveButton`, `prop:x`, `menu:delete`). Every object on the app itself carries `widget:<Name>` (copies share it; tell
  them apart with `data-id`). Change a label only with the lessons and tests that use it.
- **Open a project from the page:** `?sample=<id>` (and `-start`), `?code=<project JSON>` with `?id=` or `?store=` (each keeps its
  own saved work), or `postMessage({ type: 'appbuilder', cmd: 'start' | 'reset' | 'get', project })` (src/embed.js).
- **Report back:** `{ type: 'appbuilder', event: 'project', project, sheet }` after every change, and for Waypoints lesson steps
  `{ wp: 'run', kind: 'appbuilder', id, quiet, code: sheet }`. `sheet` is one plain line per event (core/sheet-text.js).
- **No drag needed:** arrow keys move the selected object (Shift: 10 px), Alt + arrows resize it, the Properties panel has X, Y,
  Width and Height boxes, and events are reordered from their ⋯ menu.
- Tests: `tools/embed-test.mjs` (also in `npm run test:ui`).

## Core kept reusable *(26 Nov 2026, Matthew: small, low-priority; Project doc handoff-app-builder-core-split)*

Keep the event-sheet core usable apart from the education tool (in case it ever leads to a separate low-code product).
Done 26 Nov, with no change to behaviour or the project format: levels moved to `src/edu/features.js`; `src/player.js`
runs a project with only `core/` and the stage (the editor's Runner wraps it); the sound folder and extra list are
set in `app.js`; `tests/layers.test.js` keeps core and the player from reaching the editor or `edu/`.
Left, on purpose:
- `core/project.js` still writes `features: { level: 4 }` into new and older projects. That is part of the project
  format, so it stays; core just carries it. A separate product could ignore it.
- `videoSource` (core/assets.js) still knows Wikimedia Commons and YouTube link forms. That is link recognition rather
  than a list of media, so it stays in core; which sources are allowed is already a project setting (Allow YouTube links).
- Lesson URL settings (`?level`, `?allow`, `?lock`, `?sample`) and the Waypoints embed messages stay in the app shell
  (`app.js`, `embed.js`), which is the education tool.

**Shared with Site Builder (22 Dec 2026, branch `event-core`; Project docs handoff-event-core, site-builder-proposal):**
the engine moved to a top-level `event-core/` that neither tool owns (its README says what a tool provides). App
Builder passes in its catalog (`core/catalog.js` › `CATALOG`) and extends the engine's runtime with what its objects
do (`core/runtime.js`); `core/shared.js` and `core/functions.js` bind the catalog. Levels were already out of core.
`app-player.js` is the player as one file (README › Layout). event-core has its own tests against a tiny made-up
catalog, run in CI with App Builder's. No change to behaviour or the project format. Left for later, on purpose:
- Event text's whole-app reader and printer stay in App Builder; only the line template, line matching and the
  heading-per-event shape moved. The rest moves when Site Builder's design text is designed, so that spec shapes it.
- `expr.js` still knows App Builder's built-in names (`Pictures`, `Sounds`, `Screen`, `Dialog`, `MIDI`, `Model`).
- The tutorials' vendored copy of App Builder is untouched until the next re-vendor (which also re-records clips).
  If vendoring copies `src/` rather than the built files, it will need `event-core/` too.

## Guided tutorials *(built 26 Nov 2026, App Builder 1.1; README › Guided tutorials)*

Was a later idea (Markdown tutorials like MakeCode's, waiting for class feedback). Matthew, 26 Nov 2026: build it now,
and share the same source as the tutorials website. So there is no separate tutorial format: `?lesson=<course>/<lesson>`
reads the lesson's own `lesson.md` (text, `check` rules for ticks, `clip` selectors for the pointer, `try` starter and
level, `expect:` lines on the running app for Try it ticks, and variables the text names for the watch ring; a Try the
finished app step opens that app in a player over the editor). One edit to a lesson changes the website, its clips and
the guided tutorial together.
Possible next steps, only if classes need them:
- smaller steps: one per numbered line of a lesson step (today it is one per lesson step, with the ring walking
  through the clip);
- the finished-app player showing variable values (the lesson text mentions them; the player has no sidebar);
- a link from each App Builder lesson page on the tutorials site ("Open as a guided tutorial");
- a generator that drafts a lesson's steps from a finished project, for a teacher to edit.

**Locked, in parts (1.17, 2 Dec 2026).** Matthew found guided mode fiddly: it either highlighted or listed checks in no
order, never both cleanly. Now: highlighted means locked (only that works; exact typing, with Copy); no highlight means
"Your turn", one instruction at a time; long steps a part at a time, at the clip's captions. Later, maybe: a more
independent level with the instructions and a hint icon that shows the highlight only when asked. Open question: an
explicit per-step `guide:` setting in lessons rather than working the mode out from the clip (see the chat of 2 Dec).

**Event controls (1.19.3, 3 Dec 2026, Matthew agreed).** Every editable event keeps + Condition and + Action visible;
the ⋯ menu is on the event it acts on, and using a control selects that event. Readonly sheets remain readonly.
This removes the need to open and cancel an item just to select a row, including nested events. Clips can target
the row by its own condition (with `data-ab-target` for an object name); a skipped, already-built event is targeted
directly rather than selected first. The practice tracker Build 3 remains guided, hands over after Set text and the
preview test, and only ticks when the student changes Add 15 to the typed-input expression. Locked and open steps
keep their existing behaviour; no check rules changed.

**First practice tracker tutorial (3 Dec 2026, Matthew agreed):** four locked build steps, with display and typed
input checked separately; Reset and session counting/display are unchecked optional practice. The fixture and
regressions follow the new lesson, while separate guided/open tests preserve coverage of the release behaviour.

## Continue on another device *(built 26 Nov 2026; README › Continue on another device)*

Matthew, 26 Nov 2026: guided progress should carry across devices. Chosen: no accounts for now (option 3 of the Project
doc handoff-app-builder-accounts), a Continue link with a QR code, and the tutorial step inside saved files, all through
one shape in `src/carry.js`, so a drive can be added later as one more place for it.

## Sign in to save to your drive *(live 26 Nov 2026: 1.3–1.6; README › Your drive)*

How saving fits together (Matthew, 26 Nov 2026):
- **Files are the main way to keep apps:** one file per app, kept wherever students keep work. A synced school
  OneDrive or Google Drive folder works with no approval at all.
- **Browser storage and Recent** are automatic, on that computer. **Continue and Share links** move or share one
  app (the app is inside the link); they're not for keeping a collection.
- **Drive sign-in is a convenience** for schools whose IT approves it. App Builder never depends on it.
- **Not wanted:** App Builder's own accounts, including email sign-up. They'd need a server holding minors' data,
  and schools vet those harder than drive sign-in.

Status, 26 Nov 2026 (Matthew tested sign-in and saving on the live site with personal Microsoft and Google accounts:
both work):
- **Microsoft:** registered in Matthew's own directory (client ID in `src/drive/config.js`).
  - learningwaypoints.com is DNS-verified there and set as the app's publisher domain.
  - Not yet a verified publisher (needs the Microsoft AI Cloud Partner Program: an @learningwaypoints.com email,
    business details, a few days' vetting). Until then no school user can approve App Builder themselves, so each
    school's IT grants admin consent once.
  - CGGS: the sign-in reaches "Approval required" (asking only for the app folder, profile and offline access);
    waiting on CGGS IT.
- **Google:** Google Cloud project "Learning Waypoints", app name App Builder, in Testing (test users only). Before
  other schools: publish, plus brand verification (domain via Search Console; `drive.file` is non-sensitive, so no
  security assessment). Google Workspace for Education admins must still allow it for under-18 accounts.

Matthew, 26 Nov 2026: build both now (CGGS uses Microsoft; Google for other schools), the Construct 3 way: sign in only to
use the student's own drive, no App Builder accounts. Hidden until client IDs are set in `src/drive/config.js`. The
plan as written before building:

Optional, never required: "Sign in to save to your drive", Microsoft (MSAL, the OneDrive app folder) and Google
(Identity Services, `drive.file`), entirely in the browser, as new places for `carry.js`'s shape. Data stays in the
student's own school drive; App Builder stores nothing. One provider first: whichever a trial school uses.
- Costs: free app registrations; Microsoft publisher verification (free Partner ID); Google brand verification; a
  privacy page; upkeep as the sign-in libraries change.
- Each school's admin has to allow it: Microsoft school tenants usually need admin consent, and Google Workspace for
  Education blocks unconfigured apps for under-18 accounts. Schools that don't still have Continue and files.
- Pictures and recordings (IndexedDB) must go to the drive too; plan for a drive copy and a browser copy drifting
  apart (last saved wins, with a warning).
- The providers' file pickers need the same registration and sign-in, so they belong here too.
- Start when a school asks, or class trials show links and files aren't enough. Not planned: App Builder's own
  accounts on a server (minors' data, privacy obligations, running costs).

## Considered, not planned

- **Editing media** (Matthew, 26 Nov 2026): picture editing fits (drawing on a picture is built; simple edits such as crop
  or rotate could come later). Sound and video editing is left to tools made for it (Audacity, an online trimmer), then
  uploaded or linked: no point reinventing them. The one exception is a basic trim of recordings (§10 step 5).
- **How-to videos of an app: planned** (Matthew, 28 Dec 2026), made from a text script and recorded in the maker's browser:
  `plans/how-to-videos.md`. The note below judged video's worth for teaching; with full prototypes as the aim, it's worth more.
  Recording or uploading video *inside* an app is still link-only.
- **Recording or uploading video** (Matthew, 26 Nov 2026): video is a hook, not a necessity, for learning to build
  apps. A size cap only works with compression on upload, and compressing in the browser isn't cheap (real-time
  re-recording, WebCodecs plus an MP4 muxer, or ffmpeg.wasm at ~30 MB). So App Builder keeps video link-only. A
  **separate video tool** might be worth more anyway: students sharing videos for discussion, or questions placed in a
  video (like Edpuzzle). Note that sharing between students needs a server, unlike today's tools, which keep
  everything in the browser.
  **Reopened as an idea** (Matthew, 28 Dec 2026): this was judged on educational value; now the aim is full-featured
  prototypes, video is worth more. Not planned in detail; the size and compression problems above still stand.

- **Code snippets (HTML/CSS/JS inside App Builder)** *(25 Nov 2026)*: **changed since, and built** (Matthew, 29 Dec 2026: "worth building"), as code parts and the Code box, 2.50.0 and 2.53.0: `plans/code-plan.md`. The note from November: speculative, probably never. Teachers usually move a
  class to text code at a unit boundary rather than mixing the two; "show as code" (a read-only JavaScript view of the
  events) plus the App Builder → web bridge course is the link to text code. If ever revisited: Level 4+ only, run in a
  Web Worker or sandboxed iframe that returns values only (no page access), and expect sheet-text checks not to see inside.

## Templates library *(22-app tiered plan, 16 Dec 2026)*

Replacing the flat `Samples…` dropdown with a **Templates** gallery modal (`src/templates.js`, `?template=<id>`) organized by tier (Common → Data & Media → Games & Interactive → Niche & Advanced, plus Tutorial apps so `?sample=` links keep working unchanged).

**All 22 showcase templates complete (16 Dec 2026 — 22 showcase templates + 7 tutorial apps):**
- **Tier 1 — Common (6/6):** `checklist` (Checklist & Habit Tracker), `timer-scoreboard` (Timer & Scoreboard), `flashcards` (Flashcards & Quiz Trainer), `toolkit` (Calculator & Converter Toolkit), `budget` (Budget & Expense Tracker), `logbook` (Personal Logbook & Journal).
- **Tier 2 — Data & Media (7/7):** `catalogue` (Recipe Box & Catalogue), `kanban` (Kanban Task Board), `data-logger` (Experiment & Prac Data Logger), `linked-tables` (Playlist & Track Manager), `sketchbook` (Sketchbook & Drawing Gallery), `field-guide` (Field Guide with Photo, Drawing & Voice), `story-guide` (Branching Story & Decision Guide, multi-screen for Map tab).
- **Tier 3 — Games & Interactive (4/4):** `memory-match` (Memory Match), `word-guess` (5-Letter Word Guess), `grid-studio` (2D Grid Studio), `reflex-arcade` (Reflex Target Arcade).
- **Tier 4 — Niche & Advanced (6/6):** `jam-pad` (Jam Pad with `Grid`, `synth`, `midi`), `soundboard` (Soundboard & Sampler Deck with `Grid`, `Recorder`, `midi`), `ai-shapes` (AI Shape Classifier with lazily fetched `templates/shapes-model.json`), `pendulum` (Pendulum lab Embed + live `Chart`), `custom-embed` (Visual SVG Gauge + Headless JS Prime Factor helper), `loan-tracker` (Maker Lab & Gear Loan Tracker with `export` extension, date/time math, `colourField`, and dialogs).

**Lightweight data-tool features (16 Dec 2026):**
- **Date/time math (`expr.js`):** `minutesBetween(start, end)`, `daysAgo(n)`, and `weekday(date)` (using injectable `clock`).
- **Range filters (`catalog.js`, `runtime.js`):** added `≠`, `<`, `≤`, `>`, `≥` to `filterView`, keyed per `(field, op)` so lower and upper bounds stack cleanly on the same field.
- **Data-driven row/card colour:** optional `colourField` property on `Cards` (`repeater`) and `Table`.
- **In-stage Toast & Confirm/Prompt dialogs (Level 3–4):** `showToast`, `askConfirm`, `askInput`, `onConfirmed`, and `Dialog.value` / `Dialog.tag`.
- **Opt-in `export` extension (`Export & Backup`, `src/core/export.js`):** `exportCsv`, `exportXlsx` (multi-sheet `.xlsx` via `zip.js`), `exportBackup`, `importBackup` + `onBackupRestored`, and `printTable`.

**Additional Wave 3 language & redundancy improvements (16 Dec 2026):**
- Added `sum(list)` / `sum(table, "field")` to `expr.js` (simplifies dashboard totals alongside `count(filter(...))`).
- Updated `indexOf` in `expr.js` to check row-object identity (`x === v`) first, so `indexOf(Tasks, FilteredCards.clickedItem)` finds the exact underlying row even on filtered views.
- Refactored `jam-pad`, `sketchbook`, `budget`, `kanban`, `logbook`, and `timer-scoreboard` to remove boilerplate using `Grid`, `sum()`, `indexOf`, and `Groups`/copies.

**Post-Container & Tabs template refinement pass (16 Dec 2026):**
- Converted all 5 tabbed templates (`toolkit`, `catalogue`, `field-guide`, `ai-shapes`, `loan-tracker`) to native state-preserving `Tabs` panels (`in: Tabs; tab: "..."`), removing 12 visibility `Groups`, 5 tab-switching event/function blocks, and ~50 `hidden: yes` flags.
- Adopted `Container` flow layouts (`row`, `column`, `fill`, `wrap`, card panels) across 18 templates (`toolkit`, `catalogue`, `field-guide`, `ai-shapes`, `loan-tracker`, `flashcards`, `checklist`, `timer-scoreboard`, `budget`, `logbook`, `kanban`, `data-logger`, `linked-tables`, `sketchbook`, `custom-embed`, `soundboard`, `grid-studio`), replacing fake `box` backgrounds and manual toolbar `x`/`y` positioning while keeping 5 templates (`memory-match`, `word-guess`, `reflex-arcade`, `jam-pad`, `pendulum`) free-positioned where coordinates are part of the mechanic or test contract.
- Fixed a `style.css` selector regression (`.w-tabs > .tabs-bar` → `.w-tabs .tabs-bar`) on the `warm` and `contrast` themes.
- **Note on event redundancy (agreed with Matthew, 16 Dec 2026):** cleaned up clear readability wins (`flashcards` `ActionRow`, `loan-tracker` `GearBtns`, `checklist` `AddHabit()` / `count(filter(...))`, `custom-embed` `SetGauge()` / `RunFactor()`, `story-guide` `# All screens` `BagText`), but small pockets of event repetition are intentionally left alone unless they clearly improve readability — no need to over-normalize every template.

**App Builder limitations uncovered and fixed during Wave 1 (16 Dec 2026):**
- `Cards` (`repeater`) previously checked `isPicValue(pic)` only (`media:`/`data:`), ignoring built-in/uploaded picture names like `star` or `water` in a `picture` field; fixed in `src/ui/component-ui.js` to match `Table` rendering via `p.pictureFields`.
- Pattern Trainer `Model` only exposed `label`, `confidence`, `scores`; added `Model.classes` and `Model.probs` (`src/core/pattern-model.js`, `runtime.js`, `project.js`, `event-text-editor.js`) so AI classifier templates build score charts dynamically for any user-uploaded model.
- **Language & ergonomics additions (agreed with Matthew, 16 Dec 2026):**
  - `tableAddTo` (`Table[i].field += value`, Level 4): Python/JS users expect `+=` on table number fields even if not explicitly taught in Year 7–8.
  - `Backspace` added to `KEYS` (`catalog.js`): supports direct-on-canvas keyboard typing alongside `Text input`.
  - `today()` (`YYYY-MM-DD`) and `time()` (`HH:MM`) added to `expr.js` with an injectable `clock` option in `Runtime` for deterministic tests.
  - **OR blocks & expression logic:** whole-event Construct-style OR toggle (`ev.or`, no mixing `and`/`or` in one event heading, no triggers/loops/`Trigger once` inside OR blocks, picking unions matched copies), plus full mixed `and` / `or` with parentheses (`and` tighter than `or`) inside `if(...)` expressions so expressions stay powerful.

## Later ideas

- **From Thunkable:** open the app being built on a phone (QR code beside the link, never instead of it), share a finished app as a
  play-only link, and screen templates for prototype lessons. Not native device APIs, app stores or a block editor.
- **Editor dark mode** *(parked 16 Dec 2026, Matthew)*: currently only the app stage supports Light/Dark/Warm/High-contrast
  themes while the editor chrome stays light. When editor dark mode is added later, keep the read-only `● LIVE` table
  monitor as a recessed darker surface with an accent border (like a DevTools console) rather than inverting it to light.

## 18. Comments in event sheets

- **Standalone comments.** In Blocks, use **+ Add comment**, then edit, move or delete it with its row controls.
  Event Text uses `// purpose` on a line before or between top-level events, after a screen's object declarations.
  Comments work in screen, All screens and function sheets. They survive text round trips and are skipped by the
  runtime and by the sheet text used for lesson checks. Guided lessons can show comments.
- **Comments only.** A toggle on a sheet with comments hides events. Open a comment to see the events below it up
  to the next comment. Events above the first comment can be opened separately.
- **AI and spec export.** The AI still explains the logic in the chat and also adds purpose comments to the app.
  The exported spec uses those comments as headings in its Event Sheet Logic section and includes the full Event Text.

**Later, separate:** a generated **summary** (per screen: events grouped by trigger, variables and tables, which events
change what). Mechanical, so reliable, but it says what, not why; build it after comments.

**Parked: real event groups** (a named container every event must live in, as Construct 3's groups). Not now: they change
the data model, interpreter, Blocks/Text round-trip and every lesson; `#` and `##` already mean screen and event in event
text, so a group needs new syntax; and switching a group on or off isn't needed in Years 7–8. If comments prove too loose,
try a *section* comment that owns the events beneath it before building containers.

## Tools page trials

The Tools home page lists Pico Simulator, standalone Jam Pad and Jam Pad Pure under **Trials**. The Pure link opens
the Run view from `jampad-pure.events.md` and keeps edits in its own browser storage so visitors can explore the event sheet.

**Instruments in Music** (the MIDI Instruments extension until 2.31.0). `Play note` plays each note with its own preset or General MIDI program.
It shares Jam Pad’s SpessaSynth and GeneralUser GS assets and plays an oscillator sound while samples load.
`Play drum` with a number, a kit or a velocity uses the General MIDI percussion note and velocity. Acoustic uses the shared sample kit, and
Electronic uses synthesised drums. Jam Pad Pure uses one kit selector for channel 10, pad clicks and the sequencer.

Pure creates a native card per USB input or pretend player. Each card has its own Pad and Piano tabs, layout and sound.
Control changes 20, 22 and 32–63 carry the key, layout and pad notes for 4×4 and 8×4 Picos. In Split mode the
left half uses the drum kit and the right half uses the player instrument. Mouse and MIDI hits visibly flash the
matching cell. Containers can copy their designed contents and Grid copies can show their own rows.

## 19. Browser agent interface (17 Dec 2026, Matthew)

Agreed: keep external AI chats and the portable checker. Add a lightweight page-local JavaScript API first;
no REST/MCP server or integration with a user's browser session. Opt in using `agent=1` at unlocked Level 4.
The interface gives a browser-capable coding agent compact, structured access to Event Text, parser validation,
isolated Runtime tests and live Run inputs/state, without repeatedly finding UI controls or interpreting screenshots.
A revision-checked replacement is staged for human approval using the normal project loader (Recent/Undo),
not applied silently. Preserve named media and reject missing uploads. No lesson workflow changes.
Implementation: `src/agent-api.js`, small shell/Run hooks; usage in README › Browser agent API;
unit and Chromium integration tests. Real-time multi-agent editing, remote session access and MCP are not in scope.

### Agent testing prompt and functional eval (17 Dec 2026, Matthew)

The AI dialog now offers an unchecked **Include agent testing instructions** option. The generated prompt links to
`?agent=1`, the API reference and hosted `checker.mjs`, gives example browser and Node calls, asks agents to test
meaningful outcomes and fix failures, and retains the manual copy/paste fallback. A shared-tab edit requires human
review; the agent may not approve it. No model service or MCP added. `eval:prompts -- <dir> --agent-testing` generates
the same optional instructions for the six existing eval tasks.

Trial: existing Codex reply fixtures still pass 6/6 parser/startup smoke tests. Three fresh replies (exit ticket,
points/functions, timer/synth) were authored by Codex in the same session as this change, not a blind or independent
model comparison. All three initially parsed and started (3/3), but functional checks uncovered an exit-ticket issue:
the default Tabs value was "Overview" rather than an actual tab, so the form was hidden. Fixed the reply, added an
explicit initial Tabs value instruction and corrected the prompt example. A single 60-second simulated advance also
skipped timer events (the runtime deliberately caps catch-up); updated the testing instructions to use small repeated
advances, not the runtime. Retested: 3/3 functional scenarios passed (browser API: row values/count/tab, countdown
pause/resume/zero/reset; bundled portable checker: score and reset). No real synth/Embed output, external AI
independence or live hosted checker download was established by these tests. The replies and tests are in
`tests/evals/replies/run4-codex-agent/`, `tests/browser/agent-prompt-eval.test.mjs` and `tests/evals.test.js`.

## 20. Extension modules, one file per feature *(idea, 17 Dec 2026, Matthew; not designed in detail)*

Problem: a new block touches many places today (the block catalog, the synth engine or runtime, `block-examples.js`,
`block-try.js`, `guide.yml`, the levels and extensions lists, the tests). It is easy to miss one, and the build only
catches some. Long term this makes every feature costlier and pushes capabilities into the core.

Idea: an **extension module format**. One file per extension (say `extensions/music.js`) holds everything about the
feature: its blocks (label, parameters, help, what each does), the level it appears at, one example and Try it app per
block, the guide wording, and its own tests. App Builder loads the modules and builds the catalog, add menus, guide page
and checks from what they declare, so a half-finished feature can't leave the guide or tests out of step. Extensions stay
switchable per app; the core stays small (§ 15's Core, then Extensions, then Embed). Later, a teacher could write a small
extension without touching the core.

- **First module: Music and MIDI.** Done in 2.31.0: one extension, and instrument hold and release (`Play note` for 0
  seconds, then `Stop note`). Done in 2.32.0: a Piano object. Still to do: the module format itself,
  Program Change (a `MIDI.program` property or trigger; the MIDI bridge passes note on/off and CC only today), the General
  MIDI instrument list shared with the Pico code and Jam Pad. Pairs with the Jam Pad instrument-change work.
- **Cost:** moving the existing extensions over first, with every test still passing. Not a rewrite or a new stack: App
  Builder stays plain ES modules bundled into one file.
- **Smaller companions:** JSDoc or TypeScript checking on the catalog and runtime; audio timing in an AudioWorklet only if
  real use shows a need; Embed stays the escape hatch for audio-heavy apps.
- **Check first:** how the extensions are structured now (`src/core/extensions.js`, `src/edu/features.js`), before the
  format is fixed.


## 21. Embed finished apps in websites (17 Dec 2026, Matthew)

Matthew embedded Pocket Toolkit in Google Sites successfully. Keep App Builder focused on interactive apps, widgets
and programming logic; let Google Sites or other website builders handle website navigation, content and aesthetics.
Do not add a separate widget design mode or change the existing device sizes, layout or proportional scaling.

Built: Share › Link › Embed in a website (also in the simple student Share dialog). Copy the embed URL for Google
Sites, or iframe HTML with width and height adjustable in pixels, defaulting to the project's device dimensions.
Existing play links detect when they are framed; `?embed=1#play=…` explicitly selects the compact player.
Keep Restart and Open a copy in App Builder; offer Open app (the normal play link, in a new tab) and Full screen
only where permitted by the host. Existing link eligibility and browser-local storage are unchanged; embeds can
have separate or blocked storage depending on browser privacy. Standalone HTML export remains the fallback for
apps that cannot be shared by link. Canva's arbitrary web app embedding is not verified.

Tests: unit HTML escaping/dimensions; Chromium cross-origin iframe with and without fullscreen permission,
resize/ratio, retained running state, copy buttons and Level 4/locked UI. Google Sites itself was tested by Matthew
with the pre-existing play link; its permissions for the new fullscreen control still need a live check.

Canva compatibility experiment (17 Dec 2026): Google Sites already accepts the player; Canva accepted a separate
blog but not App Builder or the Learning Waypoints home page. Both Waypoints sites lacked Open Graph metadata.
Add standard description, Open Graph and Twitter sharing tags to the generated editor page, with a real screenshot
of the sample practice tracker. No changes to framing permissions, player URLs, runtime or standalone export.
These tags help link discovery and previews; Canva live embedding remains unverified and may require a supported
rich-media provider. Do not advertise Canva support until tested.

### Shared Web Component pilot (17 Dec 2026)

Matthew agreed to prove reuse before creating a third repository. `src/shared/linear-graph.js` is the canonical first component: a host-independent native Custom Element with JSXGraph supplied by the host, slope/intercept properties, a user-only `slope-change` event, resize and disconnect cleanup. The optional Interactive Graphs extension exposes Linear graph at level 4; the existing moved condition and set-value action use Graph.value (slope, −5 to 5). Intercept is a design property. Tutorials has a byte-identical pinned source copy and a standalone pilot, not a migration of its existing boards. Keep the copies in sync explicitly until there is a reason to extract a versioned components repo. The pinned JSXGraph dependency is bundled into the editor and a separate graph-enabled standalone player to preserve offline play; normal standalone exports remain lightweight. Review lazy loading in the editor before adding more graph types.

### Component adapter and example templates (18 Dec 2026)

Matthew agreed to finish the HAX feasibility pilot, then drive extensions from real app examples rather than redesign all extensions in advance. The built-in Embed bridge already supports sandboxed named primitive messages; reuse it for external components instead of adding scripts to the editor or making HAX a core dependency. `src/shared/component-adapter.js` maps explicitly declared properties/actions/events to a host-provided transport; the reading wrapper exposes a question property, retry action and result/correct/attempts values. No student selection text or xAPI learning record is forwarded. A restrictive CSP prohibits external connections; HAX assets are bundled locally, including Latin/Latin-extended fonts and the icons used by the pilot. HAX 26.12.0 is pinned at build time; the optional HTML asset is fetched only when the template opens, then embedded in the project and standalone export. The bundle is large (~1.24 MB uncompressed), so prefer standalone HTML / saved project to a share URL; do not add this cost to all apps.

Examples by extension family: retain Budget and Experiment Data Logger (Charts), Jam Pad and Soundboard (Synth/Web MIDI), AI Shape Classifier (Pattern Trainer), Maker Lab & Gear Loan Tracker (Export & Backup), and Pendulum Lab (Embed/Charts). Add Linear Graph Explorer (Interactive Graphs), Instrument Sound Lab (MIDI Instruments, a smaller counterpart to Jam Pad) and Reading Evidence (HAX via Embed). Existing examples do not need changing just to demonstrate an extension they already use. The new reading template is a fixed fictional passage pilot, not yet a general reading authoring UI or a new native palette component.

Next: use the same adapter in a Tutorials lesson with teacher review, then compare other HAX candidates and native board candidates; extract a shared versioned repository only when the second host proves the contract. Further work: accessibility/multilingual asset testing, authoring content and sharing large components efficiently. Do not migrate all native extensions or existing Tutorial boards yet.

### Dedicated shared-components repository (Matthew's go)

The source of the reusable linear graph and HAX reading widget is now `edu-matthew-pham/waypoints-components`, version 0.1.0. Both hosts pin the exact source commit and SHA-256 of their local assets; the initial assets are byte-identical to the existing pilots. App Builder keeps its own templates and event adapters. Its build verifies the vendored copies rather than bundling HAX again, so HAX dependencies and its widget build-only source live in the shared repository, not here. No migration of other extensions or change to generated runtime pages is intended.

### Number Line Explorer template

The optional number-line Embed uses the same native source as Tutorials; its version 0.3.0 standalone distribution is approximately 6 KB, offline and sandboxed. It sends numeric value and listens for set_value. The phone-sized sample shows the app responding to movement and resetting the point through an event block. No new native palette kind or core dependency.

### Lever Labelling (HAX)

Optional 0.4.0 shared image labelling bundle, using the same original lever schematic as Tutorials. The template reports result/correct/attempts and accepts retry; the optional sandboxed bundle is fetched only when this template opens, not added to the editor bundle. Use a project or standalone HTML export rather than a long share URL for such large widgets.

### Shared probability trials template

Use the dependency-free shared fair-event simulator as an optional advanced Embed template. The app receives trial count, successes, theoretical probability and relative frequency and sends run/reset actions. The component remains independent of App Builder and works in standalone exports. Existing simulation templates and chance functions remain unchanged.

### Shared spreadsheet grid template

The Materials Estimator uses the small, offline shared sheet distribution (fixed named numeric input/output mapping, no raw learner text through the bridge). A host button sends a quantity, grid edits recalculate formulas, and app events report total and errors, including an unavailable result rather than a stale total. Keep App Builder's existing tables and the full Tutorials sheet distinct.


### HAX image comparison template

Pin the optional 0.7.0 HAX image comparison bundle (approximately 230 KB), not a new editor dependency. The Image Comparison template demonstrates a numeric position report and app buttons sending explicit before/after/reset positions. Fictional storm diagrams are shared with the Tutorials Geography pilot; the percentage describes the slider, not the magnitude of erosion. Keep the app editable and standalone-exportable; no runtime network dependency, no new extension or general HAX authoring interface.

### Chronological explorer template

Optional native shared timeline (0.8.0, about 5.4 KB). The app receives the selected zero-based index and event count; buttons send an index to the Embed. Four fictional town records match the optional History tutorial. This is an ordered narrative, not a scaled date axis, and is independent of both hosts. No new core extension.

### Image and text identification templates

Pin shared 0.9.1 (offline HAX question and reveal icons). Image Hotspots wraps HAX, while Text Identification is a small native exact-selection activity for authored words, tokens or lines. Both use the same template factory and named result/attempt/retry event contract, with no new picker kind, editor dependency or network requirement. The code example selects all occurrences of score; the original switch diagram demonstrates spatial identification. Keep HAX optional; after these pilots, review community-driven general-purpose components for student-created apps as well as learning activities.

### Shared component picker and AI discovery (19 Dec 2026, Matthew; picker built 28 Dec 2026, 2.37.0)

**Built, first version:** Add an object → Ready-made, with Number line, Timeline and Probability trials (README › 2.37.0 and Shared components). Decisions, 28 Dec, from the plan Matthew agreed:
- The app saves a component's name, version and settings, not its HTML, so sharing by link works.
- Level 4 only, beside Embed. The object is an ordinary Embed, so there's no new event wording.
- Three small components first. Templates and custom Embeds stay as they are.
- The component files are inside App Builder (about 20 KB), not fetched from our site as the plan first said: they work offline, in shared links and in the tutorials' copy.

**Built since:** event text and AI instructions for the settings (2.41.0), then the other seven components and a 3D viewer (2.47.0). "Slope explorer" is the shared linear graph: App Builder already has an object called Linear graph.

The tutorials' copy of App Builder has had them since 28 Dec 2026. The original proposal follows.

The shared library is an implementation source, not a new layer of required runtime features. Keep Core lightweight. The normal route for a specialised self-contained shared UI is an optional Embed with a deliberately small public property/action/event interface; the existing native Interactive Graphs extension is an example of a closer integration. Prefer existing Core/Extensions for capabilities they already cover; use a dedicated extension when the feature needs deeper runtime or event-sheet integration, e.g. MIDI, synthesis, export or privileged browser capabilities. Do not replace working core objects merely to turn them into web components.

Proposed next UX: an optional Components picker (potentially within the existing Embed flow), driven by machine-readable entries from [waypoints-components](https://github.com/edu-matthew-pham/waypoints-components). Start from the current catalogue and working templates rather than a second editor or marketplace. Let a user select, insert and configure a component without authoring HTML/JS; actions, incoming values and events then appear through the existing event-sheet/Embed interface. Retain a custom Embed for capabilities not covered by curated components.

The same versioned metadata should serve humans and AI-assisted creation: stable component ID/version, short purpose/use cases, supported config properties/types/defaults/constraints, named actions and incoming values/events with payload types, required/optional assets, and an example. Expose the relevant subset to the Event Text prompt, checker and agent API so an agent can discover, configure, connect and validate a known component instead of producing custom JavaScript or guessing names. Load only chosen assets and preserve offline standalone export; avoid large embedded asset blobs in prompts. The adapter handles conversion to host-compatible primitive messages; do not expose all upstream internals or assume every component is fully programmable.

Success: one catalogue contract powers both the picker and agent discovery, an example app is composed without custom JS or a dedicated extension, validation rejects unsupported properties/actions/events, and existing Embed projects remain compatible. Scope is proposed, not implemented; design the contract and pilot with a few existing components before expanding the catalogue/UI. See the canonical component design direction in the shared repo.

### Proposed: community contributions and integration options (19 Dec 2026, Matthew)

Longer-term aim: let independent developers contribute reusable capabilities, similar in spirit to MakeCode's extension ecosystem. Build for the open web first; do not invent an App Builder-only component standard or require contributors to adopt Lit. A standard custom element has its own HTML/JS interface and works independently of App Builder. The optional App Builder adapter and catalogue entry describe how to use a chosen subset in the visual event sheet. Reuse the same manifest for the picker and AI workflow above.

Possible integration routes, from least to most specialised:
1. **Declarative adapter (preferred when sufficient):** a manifest maps documented custom-element attributes/properties, public methods and custom events onto named Embed config, actions and values/events. Explore generating the sandboxed wrapper from these mappings; straightforward components should not need handwritten App Builder code.
2. **Custom Embed adapter:** an independent self-contained HTML distribution with a small explicit message bridge when configuration, lifecycle, payload conversion or library internals need extra handling. The existing HAX and native shared component pilots demonstrate this route. Preserve the same typed catalogue contract and keep the component useful on its own.
3. **Native extension (exception):** a reviewed App Builder module when the capability truly needs tighter coupling, host services, privileged browser interfaces or richer event-sheet operations. Avoid rewriting core or requiring this path for every external UI.

A future contribution package could contain the upstream source/release reference, pinned distributable and hashes, licence/provenance and dependencies, a manifest of typed properties/actions/events and declared capabilities, optional adapter, independent demo, minimal App Builder example and tests. Start with curated submissions and review security, accessibility, offline/export behaviour, compatibility and maintenance; no unrestricted marketplace, arbitrary remote scripts or implicit permission grants. Network-dependent components must explicitly declare their requirements and have a reviewed consent/privacy and export/offline story; location access or external map services are not enabled by default.

Example: a colleague's standalone geospatial overlay/map component might expose local map geometry/configuration, alignment controls, selected point/coordinate events and reset/zoom actions. Start with static or fictional map data and explicit coordinates; GPS, map tiles or external providers are separate optional capabilities requiring review. The same component could support fieldwork, navigation prototypes or other unrelated student apps. Keep the mapping logic inside the reusable component rather than teaching every builder to write custom JS.

This is an architectural proposal, not a package format or security model already implemented. First prove the manifest plus generated/manual Embed adapters using current curated components, then document and test a contributor workflow before opening submissions.

### Proposed: open distribution with tiered endorsement (19 Dec 2026, Matthew)

Keep components independently shareable rather than requiring marketplace approval for all use. Three distribution levels can use the same manifest and integration contract:
- **Official:** maintained by Learning Waypoints and listed in the component picker.
- **Community:** independently maintained, reviewed against published compatibility, security, accessibility and provenance criteria, and listed with clear contributor attribution and endorsement status.
- **Custom/unlisted:** users can share a versioned component manifest/package URL or import a local package directly, without applying for catalogue listing. Make this an explicit user import with source, licence, version, integrity and capability information, not silent installation from arbitrary links. The component remains portable to other web hosts.

Review determines catalogue discovery/endorsement, not the right to independently author and distribute a component. All tiers still need format, compatibility and security checks; unreviewed code must run through the restricted Embed sandbox and allowlisted messages, never acquire native/privileged extension access implicitly. No arbitrary scripts in the App Builder editor, automatic remote updates, or bypass of school privacy/network controls. Prefer downloading/pinning the reviewed or user-selected version and verifying its content, with a clear offline/export story and explicit updates; external services and permissions need separate consent and policy. Distinguish community endorsement from official maintenance. This is a proposed distribution model, not an implemented marketplace or URL importer; begin with the curated catalogue, then pilot an unlisted sandboxed package/link import before widening distribution.

### Proposed: component-scoped WebAssembly capability and parametric CAD (19 Dec 2026, Matthew)

Keep native extensions and web components complementary: a portable component owns the interface, a library/engine supplies specialised logic and a host adapter exposes the appropriate properties/actions/events. A niche capability such as CAD should not be included in the default editor. [OpenSCAD Playground](https://github.com/openscad/openscad-playground) demonstrates a browser WASM engine plus a 3D viewer; consider an optional bounded parametric product configurator (App Builder sliders/buttons set dimensions or design options, a headless OpenSCAD engine generates geometry, a viewer displays it). Investigate the headless engine, worker/cancellation needs, performance and size, local model/export formats and GPL/dependency licence obligations; avoid adopting the full editor merely to support a few parameters. Proposed, not yet prototyped.

A WebAssembly requirement is a useful future manifest capability, not necessarily a native App Builder extension. Prefer component-specific least privilege for curated packages: disclose Wasm requirements, use a narrow `script-src 'wasm-unsafe-eval'` allowance only in that component's own CSP when justified, never allow general JS `'unsafe-eval'` for this purpose, retain opaque iframe isolation and allowlisted messages, and keep unrelated package policies unchanged. Network, workers, storage, GPU/AR and downloads are separate requirements to assess; do not create an unrestricted permission switch for arbitrary code. A future picker can make this optional capability visible during insertion/review. Current App Builder uses `sandbox="allow-scripts"` for local pages but does not uniformly inject a strict CSP into arbitrary HTML uploads: distinguish packaging policy from host-enforced permissions when designing future import controls.

**Model-viewer compatibility demonstrated:** the [shared experiment](https://github.com/edu-matthew-pham/waypoints-components/tree/main/experiments/model-viewer) passes headless desktop/narrow standalone iframe tests with a pinned local GLB, preset camera actions and part-selected events. The upstream unmodified bundle eagerly initialises Wasm even for an uncompressed model; its component-specific CSP with only the extra Wasm token resolves the observed error. The actual App Builder Run and standalone HTML export (ccfb443) now also pass offline via ordinary Embed events, with no external requests and exactly the existing iframe sandbox. No host runtime change, new native extension or global policy toggle required for this sample. Keep it an experimental compatibility proof until configurable asset validation, licence/notice review, real-device/accessibility checks and the optional curated template are ready. Tutorials has not yet been integrated.
