# Site Builder: taking over (23 Dec 2026)

For the next assistant working with Matthew. It covers where things stand and what isn't obvious from the code. **If this and
the code disagree, trust the code.** Read `../AGENTS.md` first for how Matthew works. Items marked *suggested* are advice, not
decisions.

## What it is
A tool for making small websites from parts, where the HTML and CSS are always in view and the download is ordinary files. It's App
Builder's sister tool: App Builder is for input, logic and data; Site Builder is for structure, pages and design. Beginners come
first. Later it should also suit experienced developers who want a quick prototype.

- **Release:** 0.74.0 (an app changed in App Builder comes straight back with Update my site; before it, 0.73.1, a pasted site that names an app is asked for the app, not told to leave it out; before it, 0.73.0, an app can fill in a form's box, and forms have Number and Choices; before it, 0.72.0, a form that sends to a Google Form; before it, 0.71.0: Suggest an idea; before it, 0.70.0, One chosen, a behaviour that keeps the pressed button marked; before it, 0.69.0, Container, a plain box that keeps things together; before it, 0.68.0, icons for what an event is about, and tiles for choosing it; before it, 0.67.0, the ids it makes for buttons end in button, and the templates' names are clearer; before it, 0.66.0, page events in lessons that ask for them; before it, 0.65.0, behaviours, starting with Only one open for Show more; before it, 0.64.1, rebuilt with App Builder 2.19.8, whose AI instructions say condition, not check; before it, 0.64.0, the Behaviour tab is now called Events; before it, 0.63.1, rebuilt with App Builder 2.19.4, which keeps recorded sounds in an exported site; before it, 0.63.0, site values, which every page shares, and Show when; before it, 0.62.0, the Revision site template, and Lesson with an app as three pages; before it, 0.61.0, the Nature trail template, a three-page site with an app on one page; before it, 0.60.0, a template with an App Builder app in it; before it, 0.59.1, rebuilt with App Builder 2.19.0; 0.59.0: the AI can write page events and messages; its instructions cover every part), https://tools.learningwaypoints.com/site-builder/. A prototype: it isn't linked from the tools homepage.
- **How it works:** `README.md`. **What each version added:** `ROADMAP.md`.
- **Lessons:** `edu-matthew-pham/waypoints-tutorials`, in `content/code/site-builder/`. How to write one: `roadmap/site-builder-lessons.md` there.

| Plan | What it covers |
|---|---|
| `plans/site-builder-levels-plan.md` | Showing only the parts a lesson needs. Built (0.32.0); `level:` in lessons waits for lesson changes |
| `plans/site-builder-guided-tutorials-plan.md` | The lesson panel, ticks, guiding, link tests |
| `plans/site-builder-top-bar-plan.md` | The top bar's menus, and App Builder's bar to match later. Built (0.34.0) |
| `plans/site-builder-design-text-plan.md` | Create with text / AI, and the text format. Built (0.35.0); one real AI reply tried (ChatGPT, 23 Dec 2026) |
| `plans/site-builder-layout.md` | What goes where on the screen, and why. Built |
| `plans/site-builder-test-report-3.md` | 18 problems found in 0.28.0, and what became of each |
| `plans/lesson-audit-report.md` | Lesson audit: seven findings addressed in 0.40.2; longer steps still scroll. Tutorial changes on tutorials main need publishing once 0.40.2 is live |
| `plans/site-builder-test-report-4.md` | Four faults and screenshots from a walkthrough; faults 2–4 fixed in 0.40.1. Exported forms (fault 1) are fixed in 0.72.0 |
| `plans/site-builder-tips-plan.md` | Friendly accessibility tips under Outline and in Settings, hidden in lessons unless asked. Built in 0.36.0 |
| `plans/site-builder-html-to-parts-plan.md` | Turning typed HTML into parts (one-way, DOM-equivalent, Custom HTML fallback + summary note). Built in 0.37.0 |
| `plans/edit-an-app-plan.md` | Changing an app that's in a site. Step 1 (0.39.1), Step 2 Replace (0.42.0) and Step 3 Edit in App Builder / Download to edit (0.44.0, `src/ui/app-field.js`) are built, and so is Step 4, Update my site (0.74.0, `src/ui/app-return.js`) |
| `plans/site-builder-web-pictures-plan.md` | Pictures from the web (Pics4Learning & Openverse finder, web link pasting with required credit, Outline badge, `?web-pictures=` teacher setting, `#view=` opt-in). Built in 0.40.0 |
| `plans/site-builder-share-link-plan.md` | Share menu (`Share by link…` + `Export website`), `#view=` read-only page, `#open=` copy/starter links. Built in 0.38.0 |
| `plans/show-more-part-plan.md` | Native Show more in Basics, with simple children; merged and live in 0.46.0. |
| `plans/custom-css-plan.md` | Your CSS in Layout. Everything adds page and inline styles and Why purple? in 0.49.0. See core/css-cascade.js and ui/css-why.js. Release 3 adds the optional CSS prompt and safe CSS review in Create with text / AI. |
| `plans/events-text-plan.md` | Page events as text, and an AI that can write them. Release 1, the shared words, and release 2, the Text tab (0.58.0), are built; the words follow `../event-core/LANGUAGE.md`. Release 3 isn't approved |
| `plans/site-values-plan.md` | Values every page shares, and Show when. Step 1 (pages) is built in 0.63.0; step 2 (apps) isn't approved |
| `plans/google-form-plan.md` | A form's answers go to the maker's own Google Form. Built in 0.72.0 (`core/google-form.js`, `ui/google-form.js`), except the ready-made form to copy, which Matthew has to make |
| `plans/events-plan.md` | Page events release 1 (the tab was called Behaviour then): guided event editor, shared runtime, accessible disclosure, class changes and readable JS export. |
| `WEBKIT-REPORT.md` (beside this file) | 0.29.0 and 0.50.0 tried in WebKit, the engine Safari uses; Escape fix in 0.50.1 |

## How it's put together
```
the project (JSON) ── src/core/tree.js, types.js
   ├─ generate.js ──> the HTML and CSS lines ──> the Code tab, the preview and the zip
   └─ file.js, site-file.js ──> the saved file (.site.json, or .site.zip once there are uploads)
```
- **The JSON is the only true record.** Code is made from it and never read back.
- **`src/core/` has no DOM** and imports only itself (apart from the local css-tree parser in custom-css.js), so it's tested in Node. `src/state.js` holds the open project, undo and autosave.
  `src/ui/` draws. `src/app.js` joins them up.
- **Change the project only through `commit()`** in `state.js`. It gives undo, autosave and redrawing. Views listen with `onChange`.
- **A typed page is saved only as text.** To know what's inside what, use `structureOf` in `src/core/structure.js`. The typed outline and
  the lesson ticks share it, so they always agree.
- **A new kind of part** goes in `types.js` (what it is and can hold) and `generate.js` (its HTML and CSS), with an icon.
- **Uploads live in IndexedDB** (`src/media.js` and `../shared/media-store.js`); the project holds only references.
- **Shared with App Builder:** `../shared/` has the zip writer and the lesson reader. **Changing them changes App Builder too,** so run its tests
  and rebuild both. (App Builder still has its own media store.)
- **Saved files are version 25.** Older files must still open. Older copies of the tool can't open newer files, so raise the number only when needed.

**Lessons beside the tool:** `lesson-link.js` (which lesson) → `../shared/lesson.js` (reads the file) → `lesson-steps.js` (the steps done here) →
`ui/lesson-card.js` (the panel). Ticks are in `core/lesson-checks.js`; guiding is in `core/lesson-guide.js` and `ui/guide.js`.

## Decisions to keep
Matthew made or agreed these.

**The page and its code**
- **The outline is the HTML.** Things are added, nested and reordered, never placed at an x and y. *Why:* free placing teaches that a fixed width fits any screen.
- **Plain, readable code:** one fixed class for each kind of thing and a second for a variation. No generated classes, inline styles, frameworks
  or builder-only names. *Why:* the code should look normal to a developer, and be worth reading.
- **Export is one-way.** Reading edited code back would be a different tool. It opens from a folder, offline.
- **A component is ordinary elements in one box with a class.** My components share a look through a class, not a structure. Think of a
  Construct object type, not a Unity prefab.
- **A look only changes variables** at the top of `style.css`.
- **A built page's menu is made from the page list; on a typed page you write your own,** because writing it is the point there.

**Two kinds of page**
- **Each page is either built or typed,** and one site can have both.
- **Typed pages get a calm mark, not an alarm.** Browsers repair a lot, and a mistake may not have broken anything. A missing `</li>` is only a tip.
- **A mistake in a Custom HTML block stays in that block** (`contain.js`), with a comment to say so. The learner's typing is never changed.
  Typed pages are left as a browser reads them, as seeing what a mistake does is the lesson.

**Using it**
- **Layout:** see its plan. Picking something never switches tabs.
- **A drop lands beside what's pointed at; Shift puts it inside.** Where on the thing you point never decides. The README has the exceptions. *Why:* guessing from the edge or middle was unreliable.
- **A sentence is written in a little Markdown;** the page shows the finished look and the Code tab always shows HTML. *Why:* Markdown is useful
  elsewhere, and seeing one idea in two languages is a lesson in itself. Headings and lists come only from Add.
- **Templates are finished sites to explore, not forms to fill in.** A "Change these first" list was built and taken out: it handed people the
  tedious part and took away the interesting decisions.
- **The tool can take over tedious steps, but the thinking stays with the learner.** This is behind most of the list. Check new features against it.
- **When something isn't decided, look at how App Builder does it,** and say what's the same, what's different and why, and what's extra. It's a starting point, not a limit.

**Safety**
- **The page preview runs no scripts and fetches nothing.** Its frame has `allow-same-origin`; an embedded app's frame has `allow-scripts`.
  **Never put both on one frame:** what's inside could then reach the tool and any work saved in that browser.
- **No accounts, no hosting, no built-in AI.** Help from AI is a prompt to copy out, as in App Builder.

**Lessons**
- **One source.** The panel shows the website lesson's own words, and only the steps done in the tool.
- **Ticks are feedback, not a gate.** Next always works, and a tick stays once it's earned.
- **Guiding is explicit, or it's off** (23 Dec 2026). The ring goes round one thing at a time, with a few words saying what to do. A step that needs less has no ring, not a vaguer one. The lesson names the place. It never changes work or locks anything. If the place isn't on the screen, there's no ring.
- **A step that checks itself has no box to tick.** Each numbered part gets a ✓, and the line at the bottom says what's left. The words a new thing comes with ("New heading") never count as the learner's. A box always means it's theirs to press.
- **Call it the "lesson panel".** "Card" confused him, as a card is also something you add to a page.

## What caught us out
**Working at the same time as others**
- **`index.html` clashes on every merge.** Take either side, then rebuild. Clashes in `ROADMAP.md` and `style.css` are common too.
- **Whoever merges second takes the next version number.** Check `src/version.js` on `main` just before merging.
- **Try your branch with the other person's before either merges.** It has caught problems that neither branch had alone.

- **Look at a branch on GitHub, and at who has the job, before carrying on.** Levels was passed to another assistant while the first still had the branch open.
- **The branch `site-builder-lesson-1` also changes `src/ui/preview.js`,** so whoever merges that later needs to combine it with the levels changes in `preview.js`.

**In the code**
- **Dragging never makes a new row.** It can put something into a row that's there. Only *Put in a row* makes one. The first levels plan had this wrong.
- **A card, list item and column aren't in Add.** They only go inside one kind of part, so a rule about "what Add offers" has to say what happens to them.
- **Copy a project before keeping it to compare with.** The lesson's starter was the same object that was being edited, so "has it changed?" was always no. Use `structuredClone`.
- **Clicks inside the preview don't reach the page,** as it's a frame. Listen for changes to the project instead.
- **`state.key` is new on every visit.** To recognise a site after a refresh, compare with the key it was last saved under.
- **Wait for a pause in typing** (0.7 seconds) before judging typed HTML. A half-deleted tag is normal.
- **Don't call anything `right`, `left` or `step`.** The lesson panel finds its place with `.right`, so a menu with that class put the panel in the top bar.
- **Hidden text still counts** for tests and may be read aloud. Add words only when they should be there.
- **Long lines hide mistakes.** A comment added in the middle of one switched off the code after it.

**Lessons and guiding**
- **`?lesson=` opens the published lesson.** To try one that's only on a branch, use `?tutorial=<raw GitHub address of lesson.md>`. The two keep separate
  work, and a file saved in one isn't recognised by the other.
- **A slip in a lesson's `check` or `guide` stops it opening** and names the slip. Open every changed lesson before publishing.
- **The first version of guiding was too clever.** It worked out its own way back, remembered what was done and scrolled the screen. It was dropped
  for one that does what the lesson says and reads everything fresh. App Builder had the same trouble: guidance is fragile.
- **The lesson-only publish also replaces the course page,** so it can link to lessons that aren't published yet.

**Testing**
- **A test that passes first time may be testing nothing.** Break the code on purpose and see that it fails.
- **GitHub's computer has a wider font.** The top bar has wrapped there before. Check at 1366 × 650 too, and with Easier reading on.
- **"Pages" sometimes fails to publish with "try again later".** Run it again: `gh run rerun <id> --failed`.

## Testing and merging
In `site-builder/`:
```
npm install
npm test                           # core, in Node: seconds
npm run build                      # writes index.html: commit it with the src/ change
npx playwright install chromium    # once
npm run test:browser               # about 5 minutes; set CHROMIUM_PATH to use an installed Chrome
node --test tests/browser/lesson-guide.test.mjs    # one file
```
At 0.39.0: 195 core tests and 187 browser tests pass. `tests/browser/typing-slips.test.mjs` makes every one-character slip in a lesson's typed steps; add a lesson to it when it has some.

1. **One branch for each job.** Show Matthew a mock-up first of anything people will see.
2. **While building:** the core tests, and the browser test for the part you're changing.
3. **Before merging:** bring in the latest `main`, set the version, add a line to `ROADMAP.md`, rebuild, and run every test once on the final version.
4. **Push and wait for GitHub to pass.** It takes 5 to 6 minutes, with the browser tests shared between 4 machines. All four have to pass.
5. **Ask Matthew before merging: `main` is live.** The exception is a small fix that puts right something broken without changing how the tool
   works. That can go in once every test passes; tell him afterwards.
6. **After merging,** check the version number in the live page's top bar. It only shows in a wide window.

The copies in `tests/lessons/` mean the tests don't need the internet. `type-your-first-page.md` and `built-second.md` (*Same page, two ways*) are the first two lessons: if their steps, checks or guide change, copy them in again. `same-page-two-ways.json` is the first lesson as it was until 0.32.0, kept because many tests are written on it.

**Keep the handoff true:** update this file and the plan you worked on in the same branch as the change.

## Where it's up to
- **Behaviours (0.65.0):** `core/behaviours.js` lists them, `ui/behaviours.js` is Settings → Behaviours. The page keeps `behaviours: [{ id, class }]`; a part has one by having the class. One chosen (0.70.0) is `src/one-chosen.js`, the same function in Preview, a shared link and the export. It binds after page events, as those need their buttons still hidden or disabled. The files named `behaviour*.js`, in the singular, are page events.
- **Container (0.69.0):** a plain `<div>` with no built-in class, so nothing is added to `style.css`. What can go in one depends on what the Container is in, so a row
  can't get into a card inside one: `cantHold` in `tree.js`, and `canPlace` in `html-to-parts.js` for typed pages. A typed div with a class has to convert whole, because its CSS may count on what's
  straight inside it. `CAN_HIDE` in `behaviour.js` lists what Show or hide works on. Called Container and not Group because App Builder's Group is one name for many objects.
- **What an event is about (0.68.0):** `ui/icons.js` has one drawing for each kind, used in the Add menu, the outline, the events (`targetIcon`) and the tiles. A new kind of part or target needs a shape there. `ui/target-picker.js` is the button and the window of tiles; tests use `tests/browser/pick-target.mjs`.
- **Events in lessons (0.66.0):** `state.newEvents` is on outside lessons, and in one that says `events: true`. A click on the page is inside its frame, so the lesson hears that an event ran from `onBehaviourResult`, which takes several listeners now. The window for an event covers the ring, so guide only as far as **+ Add event**; its parts tick together when it's saved.
- **Events (0.51.0, called Behaviour until 0.64.0):** Options → Show Events in Layout and Everything. Files, functions, CSS classes, `data-do` names and the saved `.behaviour` setting keep the old word, so nothing people have saved changes. *Behaviours* is kept for pieces you attach to one thing, if they're built. `core/behaviour.js` validates stable page-local keys and checked ids/classes; `core/behaviour-draft.js` prepares atomic changes; `ui/behaviour.js` edits rows; `behaviour-runtime.js` dispatches through the shared engine and `behaviour-dom.js` is the identical export binding. Existing events remain editable at lower sets. Broken rows keep their names for repair; save remains available, sharing/export is blocked. Typed HTML, shared parts and arbitrary selectors aren't targets. No page script execution in Preview. `plans/events-plan.md` has the tests and remaining limits.
- **Custom CSS in Create with text / AI (0.50.0):** `core/site-text-read.js` extracts indented CSS before parts; `core/site-text.js` writes it without changing the saved format (v14). `core/ai-prompt.js` and `core/site-app-ai.js` keep the off-prompt identical; `ui/ai-window.js` reviews the safe sources before making a site. Three fresh standalone replies are kept under `tests/evals/site-css-ai/` at the repo root. See the custom CSS plan for the checks and remaining limits.
- **Tutorials `main`:** Lessons 1 to 4. All four open in 0.31.0 with their steps showing. **Published:** only Lesson 1, in an earlier version without its guide.
- **Next is a full publish** of the tutorials site, with these lessons and App Builder 2.8.8. **Ask Matthew before any full publish.**
- **Tried in WebKit,** Safari's engine, on Windows (0.29.0, fixed on 0.31.0). Lesson 1 worked from start to finish; Backspace in the outline, touch double-tap, OGG filtering and attached file inputs are fixed.
- **Still needs a real iPad:** audio playback and uploads, HEIC photos, Safari's file picker and Save/Export sheets, software keyboard height over overlays (`.fbar`, `.linkbox`, lesson tick), native touch selection callouts over `.fbar`, real touch scroll/drag inertia, and IndexedDB `Blob` storage.
- **Not tested:** real beginners, a real iPad, tablet or trackpad, Safari itself, Firefox, a screen reader, and Chrome's own Save box.
- **Create with text / AI (0.35.0), not tried yet:** other AI chats (only one ChatGPT reply, a one-page site), a real AI reply with several pages, Safari, and a real tablet.

## What's left
**From the lesson review** (`roadmap/site-builder-lesson-review.md` in the tutorials repo has every decision and why)
- **Merged 23 Dec 2026** as 0.33.0. The first two lessons are on the tutorials `main`, not published yet: Matthew publishes once, after the top bar (0.34.0).
- **Merge the tool first.** The new lessons won't open in an older one.
- **Next:** **Show me** on open steps, **Same as page name** for the browser tab, exact typing with **Put this in**, then the panel's consistency with App Builder's.

**Agreed.** *The order is suggested*, so check it with Matthew
1. **Link tests:** a check that a visitor can really get from one page to another. Needed before the first lesson with links between pages. See the guided tutorials plan.
2. **Folders for pictures and sounds** in the Choose windows, and the same windows on built pages, so sounds can be added there too (number 18 in the test report).
3. **Add `level:` to the last three lessons** in `waypoints-tutorials` once the lesson redesign settles.

**Agreed, not scheduled**
- Saving to Google Drive, through App Builder's code.
- Export with or without the explaining comments.
- A place for an AI button, only at the fullest level. The button itself isn't planned yet.

*Suggested next:* sharing by link, then a link from the tools
homepage once levels are in.

**Small:** tinted sections, a `<main>` element, page description and language (always English now), page names in other alphabets, read aloud.

**Large, later.** The thinking so far, so it isn't lost:
- **Further event actions:** the first things to consider after a trial are a single page variable, has-class checks, changing text and tabs. No custom scripts or app messages in release 1.
- **Your own scripts** need a separate Run view with `allow-scripts` only. See Safety.
- **Extensions** (lightbox, tabs): one plain JS file and one CSS file each, added only if used. The page must work without them. Plain scripts, not modules,
  as browsers block modules when a site is opened from a folder.
- **Messages between a page and its embedded app:** named messages only. The page looks after where the app sits; the app looks after everything inside it.
- **Design text:** a whole site as Markdown that can be read back in, for AI and people who like text. Every setting needs a text form, and a line it can't read is an error, not a guess.
- **Turning typed HTML into parts:** only where the builder would write the same HTML back.
- **Repeated parts made from a table,** as App Builder keeps its data.

## Out of date in the other docs
- **`README.md`:** *Project format* says version 9 in its heading;
  it's 10. *Lessons beside the tool* says "card" for the lesson panel, and that part names are drawn as buttons; since 0.31.0 they have an icon only.
- **`ROADMAP.md`:** *Next (v1)* and *Later* aren't in order. Use the list above.

## Report a problem
Options → Report a problem uses the shared Google Form destination in `shared/report/model.js`. Signed-out access, local reporting tests and a synthetic submission passed; Matthew confirmed the report arrived; school-network access remains to be checked. See `site-builder/plans/report-a-problem-plan.md` from the repo root. Run both builders’ tests after shared changes.

**Options → Suggest an idea** uses the same window with two questions, its own form (`ideaPrefilled` in `model.js`) and its own private sheet. It sends only what's typed, the tool and its version. It isn't offered in a lesson.
