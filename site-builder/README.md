# Site Builder (prototype)

Build a web page by arranging an outline, and see the HTML and CSS it makes as you go. App Builder's sister tool: App
Builder is for events and state, Site Builder is for structure and flow. Not on the tools homepage yet.

- **The outline is the HTML.** Things are added, reordered and nested, never placed at an x and y. What can go inside
  what follows HTML's own rules, and a move that isn't allowed says why.
- **A component is ordinary elements in one element with a class.** Hero, card row and footer open up in the outline, so
  every part can be picked and changed. The hero's centred layout is one more class.
- **The code view is the download.** The code, the preview and the zip come from one place (`src/core/generate.js`), with
  nothing of the builder in them. It's read-only: Site Builder writes the code, and students carry on by hand after
  exporting. In Layout or Everything, **Style → Whole site → Your CSS** lets students write their own rules at the end of the stylesheet.

## The site as text (Everything)

The **Text** tab, beside Outline and Code, holds the whole site: its look, pages, parts, CSS and page events. Change the text and the page follows at a pause in typing. If a line can't be read it's listed, and the page stays as it was until it's fixed. A click on a line picks its part.

- **With its apps** adds each app under the site, in App Builder's own text. **Copy** copies it all, and **Download** puts the site's pictures and sounds beside the text.
- Files are only named in the text, so they come from the open site. A picture that isn't there is listed with its description, to add or to stand in a drawing for.
- It isn't in lessons or on locked links. The forms are in `src/core/site-text.js`, and the events follow `../event-core/LANGUAGE.md`.

## Behaviours (Layout and Everything)

A behaviour is a ready-made ability you attach. There are two: **Only one open** for Show more, and **One chosen** for Action buttons.

**Only one open:** opening one Show more closes the others.

- Pick a Show more, then **Settings → Behaviours → + Only one open**. The ticks choose which Show mores share it.
- It goes on a class, so anything you give that class later joins in. The browser does the work: each `<details>` gets the same `name`, and no JavaScript is added. Older browsers (Chrome before 120, Safari before 17.2 and Firefox before 130) can leave several open.
- Only one in a set can start open. If more are set to, the first one does.
- As text: `- class questions: behaviour OnlyOneOpen`, under `# Page`.

**One chosen:** the button people press stays marked, and the others are cleared, such as for topics or filters.

- Pick an Action button, then **Settings → Behaviours → + One chosen**. The buttons beside it join in, and the ticks change that. **Starts with** picks one that's chosen when the page opens.
- It goes on a class, `choices` unless you change it. The chosen button gets class `chosen` and `aria-pressed="true"`. Buttons are outlined, and the chosen one is filled in with a tick. Your own CSS can change that with `button.choices.chosen`.
- It only marks the button. An event says what a choice does: one event for the whole class, with **Match class**, can show the parts that fit. An event can also choose a button, by adding class `chosen` to it.
- An exported site gets `js/one-chosen.js`. Without JavaScript the buttons don't work, as with any Action button.
- As text: `- class choices: behaviour OneChosen`, under `# Page`, and `@classes: choices chosen` on the one that starts chosen.

To add another behaviour, start in `src/core/behaviours.js`.

## Your CSS (Layout and Everything)

In Everything, choose **Add → CSS · This page only** or **This page only** above the HTML file. The rules go in the page head after the shared stylesheet. Choose a part and open **Just this part** to type declarations such as `color: purple;` in its style attribute. Shared parts change on every page where they appear.

Open **Why purple?** on a part and choose a property. The panel shows the value in Preview, links to source lines and explains which rule wins when it can verify the result. Try a blue border across the site, a green border on one page and purple on one part. Choose **Border colour (top)** to compare all three. Existing styles remain editable in lower sets.


- Type a whole-site rule or select a part and add a class without a leading dot. **Write a rule** opens its selector; **Find a class** lists uses across pages and links to rules in Code or Your CSS.
- **Expand** keeps the page beside the editor; **Pause my CSS** temporarily removes only these rules from Preview. The pause is not saved or exported.
- Line advice for unfinished CSS or common spelling slips never stops saving, sharing or exporting. Rules that attempt to load resources are omitted from Preview and block sharing/export until fixed. Typed HTML and Custom HTML retain their existing behaviour.

In Everything, **Create → Create with text / AI → Include custom CSS** adds CSS instructions to the copied prompt. It's off by default and can be used with **Include an app**. Paste the reply, press **Read it**, and open **Review CSS** to see the source and its lines before making the site. The prompt always describes Action buttons and page events, and the AI uses them only where they help; with an app ticked, the page and app can send each other messages. CSS that tries to load a file blocks creation; a spelling or syntax slip gives advice only. Pasted CSS is checked even with the box unticked. The text format makes new sites only; use Save for an editable copy of your existing site.

## Site values (Layout and Everything)
A site can have a short list of values that every page shares, such as `expert = false` or `found = 0`. They work without an app.
- **Make them** in Style → Whole site → **Site values**: a name, a kind (true/false, number or text), what it starts as, and **Remember between visits**. Without that tick, a value lasts until the visitor closes the tab.
- **Show when** in a part's settings hides it until a check is true, such as `Site.expert == true`. The Outline shows the check.
- **{Site.found}** in a part's words shows the value.
- **In Events,** *Change a site value* sets, adds or subtracts, and *Reset Site* puts them all back.
- **Preview** shows what they are now, with *Close tab, come back* and *Start again*.
- Hidden isn't secret: the part is still in the page's code. With scripts off, every part shows.
- An exported site has `js/site-values.js`, only on pages that use them. It runs in the head, so nothing hidden flashes up. Values are stored under the site's own key (`valuesKey`), so two sites at one address don't mix. A shared link keeps them only while it's open.
- Apps can't read them yet. An app can send a message, and the page event it starts can change one. See `plans/site-values-plan.md`.

## Two ways to make a page

- **Build it** from elements and components, in the outline and the preview.
- **Write the HTML** (on an empty page): the student types what goes inside `<body>`, and the page shows beside it. The
  lines round theirs show in grey and can't be changed. Common mistakes are listed with the line (`src/core/check.js`),
  since browsers quietly repair broken HTML. It gets the same looks, and typing a class such as `card` brings in its CSS.

The choice belongs to the page, not the site. A page stays as it was started for now; the two join up when there are custom
HTML blocks.

## Pages and links

- Pages are tabs above the preview. A page's name gives its file: "About us" is `about-us.html`. Home is always `index.html`.
  Double-click a tab (or F2) to rename it. The site's own name is in the top bar.
- The right panel shows what's picked. **This page** and **Whole site** are always at the top of it.
- On a built page, a link's destination is picked from a list or typed. Renaming a page updates links that match its file. HTML
  typed by hand is never changed; the student is told if it still uses the old name.
- **A link counts as working only if it would in the exported site** (`src/core/pages.js`): `about.html` does, `about` and
  `/about` don't, and the message suggests the right file. Clicking a link in the preview goes to that page in **Preview**,
  and always on a written page.
- On a written page the student types their own menu, so they learn how one works.

## Using it

- Click something in **Add** to put it inside, or after, what's picked. Or drag it into the
  outline or the preview.
- **Where things land depends on what you point at** (Matthew's standard for now; it can change with use):

  | Pointing at | Plain drop, or a click in Add | With Shift |
  |---|---|---|
  | Hero, footer | after it | inside |
  | Column, card, Container | inside, even with something in it | beside, where allowed |
  | A column, with a row | below the outer row | inside: once, and only in a row of two |
  | Something inside one of them | beside that thing | inside what holds it |

  The label says what will happen, and what Shift would do instead. A footer that's last stays last. Escape puts it back. By
  touch, press and hold first. Sites saved with deeper nesting open unchanged; the limit is for new moves.
- **Double-click words in the preview** to change them there; something just added opens for typing by itself. In a paragraph or list
  item, Enter starts another and Backspace on an empty one goes back. Elsewhere Enter finishes. Escape
  and clicking away finish too, and Undo takes the whole edit back.
- **The outline starts folded,** so a page reads as its big pieces first; Open all shows everything. Each row has an icon
  (coloured by kind), its name, the first few words, and its tag in the code's own colours. Pictures show a small copy and
  their alt text, or "No description". Pointing at a row shows the thing in the preview.
- **While dragging,** blue and dashed is what's moving, green is where it lands, in the outline and the preview at once.
- **The top bar** is for the whole site. **File** has New, Open, Save as (in Chrome and Edge, once there's a file to save beside) and the recent
  sites. **Save, Undo and Redo** are buttons. **Parts** sets how much is shown (`src/core/levels.js`). **Options** has easier reading: larger builder
  text with more space, on cream if they like; it never changes the student's page. **Create** has Templates and Create with text / AI; where AI isn't
  offered it's a plain Templates button. App Builder's bar will follow the same plan
  (`plans/site-builder-top-bar-plan.md`).
- **Preview**, by the page tabs, shows the page as a visitor uses it, at full, tablet or phone width. **Full screen**, on the Code tab, shows only the code.
- In the preview, dashed **outlines** show the containers (the button above turns them off), and **Boxes** shows computed margin, padding, content size and Grid/Flex tracks alongside a read-only **Box model (px)** diagram in Settings. Drag a container by its name, or point
  at a gap and press **+** to add something exactly there.
- Move with the arrows above the outline, or with **Shift + an arrow key**: up, down, in (→) and out (←).
  Arrow keys alone walk the outline. Delete removes, Enter goes to the properties, Ctrl + Z undoes.
- Picking in the outline, the preview or the code marks the same thing in all three.
- The site is kept in this browser (localStorage), and **Recent**, in the File menu, holds the last five you had open. If two tabs are
  open, the one saved over goes into Recent.
- **Save** writes an editable file (`bush-club.site.json`). In Chrome and Edge, saving again updates the same file; other
  browsers download one each time. **Open** reads it back, and says why if a file can't be opened.
- **Save is for editing here; Export is the finished website.** An export can't be opened here again.
- **Keep things together:** a **Container** (Layout and Everything) is a plain `<div>`, for a picture and its words, say. It has no look of its own until it's
  given a class. Add one and fill it, or use **Put in a container** in the properties, with the part above or below. If the box is a topic with its own heading,
  use a Text section, which is a `<section>`. App Builder's Container is the same idea. Its Group is one name for many objects, which is closer to a class here.
- **Side by side:** add a layout and fill its columns, or pick something that's already there and use **Put in a row** in the
  properties. Removing a row or a Container keeps what was in it.
- **Export website** downloads `index.html`, `css/style.css`, the pictures used, in `images/`, and the sounds used, in `sounds/`.

## Layout

    src/core/types.js      every element and component: name, fields, what it can hold, what a new one starts with
    src/core/tree.js       the project, moves on the outline (add, up, down, in, out, drop), reading a saved project
    src/core/components.js saved reusable starters ("My components") and their shared CSS class rules
    src/core/apps.js       embedded App Builder apps (apps/<slug>/index.html, app-player.js export)
    src/core/looks.js      styles, colours and what a student changes on top
    src/core/generate.js   project -> HTML and CSS lines, and the exported files
    src/core/pages.js      pages, their files, and where links go
    src/core/check.js      likely mistakes in typed HTML, in plain words
    src/core/tag-pairs.js  which opening tag goes with which closing tag
    src/ui/end-tags.js     adds the end tag as they type an opening one
    src/core/structure.js  what a browser makes of some HTML: what's inside what, and what a missing closing tag did
    src/core/structure-words.js  what that's called, and what to say where something was left open
    src/core/closing-spots.js  where a missing closing tag could go, for a student who asks: a suggestion, with its reason
    src/core/site-text.js  a site as text, how each part is written, and the reader (site-text-read.js)
    src/core/events-text.js      a page's events as text, there and back, from the Events tab's own words
    src/core/site-text-keep.js   the open site's text read back: parts that are still there keep their ids
    src/core/apps-text.js        the site's apps under it, in App Builder's own text
    src/ui/text-view.js    the Text tab: the whole site as text, to read, copy, change and download
    src/core/ai-prompt.js  the prompt to copy, made from the tool's own lists
    src/core/file.js       the editable file: writing it, and reading one back
    src/core/pictures.js   the built-in pictures (the ten newer ones are in drawings.js)
    src/state.js           the open project, what's picked, undo, autosave
    src/ui/                outline, preview (the page), properties (settings), code
    src/core/starters.js   the templates
    src/core/markdown.js   bold, italic and links in a sentence
    src/ui/google-form.js  where a form's answers go: the settings and the window (core/google-form.js reads the links)
    src/ui/form-boxes.js   a box's choices, and the app that fills it in (core/behaviour-messages.js joins them up)
    src/ui/try-form.js     a form that can be tried in the preview, and the pretend Send
    src/ui/drop-picture.js a photo dropped from outside the browser
    src/ui/format.js       the bar for them, and the help beside the text
    src/ui/templates.js    the Templates window
    src/ui/panels.js       the left panel: Add, the Outline, Code and Text tabs, full screen
    src/ui/typed-outline.js  the Outline tab of a page typed by hand: only for looking, with a box round what a mistake caught
    src/ui/pages.js        the page tabs
    src/core/shared.js     the navbar and footer that every built page has
    src/ui/write.js        writing a page's HTML by hand
    src/ui/files.js        Save, and the File menu: New, Open, Save as and Recent
    src/ui/menu.js         a button that opens a menu: File, Options and Create
    src/ui/ai-window.js    Create with text / AI: the prompt, the reply, and a look before making it
    src/ui/drag.js         the one drag that Add, the outline and the preview share
    src/app.js             the page: top bar, and keeping the parts in step
    ../shared/zip.js       the zip writer, shared with App Builder

`src/core/` has no DOM and imports only itself, so it runs in Node. `index.html` is built from `src/` and committed.

## Project format (version 26)

    { tool: 'site-builder', version: 16, name, look, navbar?, footer?, uploads?, sounds?, components?, apps?,
      pages: [{ id, name, file, title, menu?, events?, children: [{ id, type, props, children? }] }] }

The first page is home. A link is stored as the code will say it (`about-us.html#team`). A page written by
hand has `html`, exactly as typed, and no children. A page with `menu: false` is left out
of the navbar's menu. Uploaded pictures, sounds and embedded App Builder apps (`apps`) live in IndexedDB (`media:<id>` refs, exported to `images/` and `apps/<slug>/index.html` beside `apps/app-player.js`); an app with **Fit to what's in it** on keeps its shape as `fit` and gets its own `app-fit-<slug>` rule in `style.css`, and one without keeps `spare` for a note in its settings; sites with uploads or apps save as `.site.zip`, and sites without save as `.site.json`. Saved components (`components`) store a starter tree and a shared CSS class (`className` + theme-safe `look` options); copies share that class while their HTML stays independent. Custom HTML blocks (`type: 'html'`) hold raw HTML emitted inside `<div class="custom-html">`. Versions 1–8 still open: stars and brackets typed
in a sentence before version 9, which brought Markdown, are kept as they were. The JSON is the
true record: the code is made from it and never read back. Page-local event rows are optional; they store stable part keys and checked classes, not executable code or runtime state.

## Choices worth knowing

- **A sentence is written in a little Markdown** (`src/core/markdown.js`): bold, italic and links, in paragraphs and list items. The
  one being typed shows its symbols and the rest of the page shows how it will look; the code always shows the HTML. Matthew's
  reasons: Markdown is useful outside web pages too, and seeing one idea in two languages is a lesson in itself. Headings and
  lists come only from Add, so there's one way to make each. What doesn't make sense is left as typed, never a broken page.
- **A template is an ordinary, finished site** (`src/core/starters.js`), to explore first and change if they like. No checklist of words
  to replace: that would leave students the tedious part and make the interesting decisions for them.
- **A template with an app in it** is written as site text (`src/core/starter-slope-lesson.js`, `src/core/starter-field-guide.js`, `src/core/starter-flashcards.js`). Its app is one of App Builder's templates: `tools/starter-apps.mjs`
  lists which, and the build copies them to `src/core/starter-apps.js`. A site with an app is shared as a file, not by link.
- **One layout for every page**, built or typed: Add, Outline and Code on the left, the page in the middle, settings on the right. In a lesson, the lesson panel is beside the code; **⇆** moves it to the other side.
  The tabs never switch by themselves when something is picked, and the last one used is remembered for each kind of page.
  Escape leaves Preview or full screen; in the typing box the first Escape only leaves the box.
- **The navbar and a shared footer are kept once** (`src/core/shared.js`), and every built page holds that same object while the
  site is open, so there are no copies to keep in step. The menu is made from the page list. A page typed by hand gets neither:
  writing the menu is the point there. The menu wraps on a phone, with no script.

- **Button is a link** (`<a class="button">`): it takes you somewhere. A real `<button>` needs behaviour, which comes later.
- **Where on a thing you point never decides beside or inside.** Guessing from the edge or the middle is what makes drop lines
  unreliable, so the kind of thing decides, and Shift does the other one (`dropAim` in `tree.js`). If something can't go at that
  level, the nearest level out where it can is used. An empty container takes a plain drop, as there's nothing in it to be
  beside. A browser test drags to points all over the page and checks that what lands is what the label said.
- **Block and inline are left to the browser.** Links and buttons sit side by side; headings and paragraphs stack. The drop
  line is upright or flat from where things really are, so it follows wrapping and narrow screens.
- **Outlines, slots and lines are drawn over the preview**, never in the page, so they can't reach the code.
- **The preview runs no scripts and fetches nothing.** Its frame is sandboxed, with a content security policy that only allows
  what's already in it. On a built page what students type is always text, and links to `javascript:` and similar become `#`.
  On a written page the export is exactly what they typed.
- **A row is always side by side**, all the same width, and stacks at one media query. (A card row fits as many as it can and
  wraps.) So "3 columns" is three columns. The layouts in the Add menu are only a row with something in it.
- **One fixed class per kind of thing**; a variation is a second class (`row row-middle`). Nothing is generated for a single
  element, and ids are only there when a student names a section to link to.
- **A look is only variables.** Style, colours and the student's own changes (`src/core/looks.js`) set the top of
  `style.css`; the rules under it and the HTML never change. Tests check that words can be read in every one.
- **CSS is only written for what's used**, so adding a hero adds the hero's rules, and a fourth card adds nothing.

## Lessons beside the tool
`?lesson=code/site-builder/same-page-two-ways` opens a lesson from the tutorials site: its steps go on a card down the right, and its
starter opens on Home. `?tutorial=<address of a lesson.md>` does the same for one that isn't published, from the tutorials repo on GitHub
or a local copy. Each lesson keeps its own site, step and ticks in the browser, apart from your own site.

In the lesson, a step belongs here when its `step` block has `tool: site-builder`, or
`tool: { name: site-builder, starter: page.html#plant, done: "My page has four things in the list." }`. `starter` goes on the first of
them (HTML, or a saved `.site.json`), and `done` is what's beside the tick; without it, the words of the step's own `reflect` or
`code` check are used. A step with two or more `###` tasks shows as a step each, with their settings in `tasks:`.

Words in bold that are exactly what a button says (`**+ Page**`, `**Heading**`) are drawn like that button. In a code block, ` ```html find="</h2>" `
marks that piece. How to write for the panel: `roadmap/site-builder-lessons.md` in the tutorials repo.

A step ticks itself when its `tool` has a `check` (the words it can use are at the top of `src/core/lesson-checks.js`). It reads the
site, so any way of getting there counts, and it waits for a pause in typing. Without a check, students tick the step themselves.
The words it can use also cover things students do (`did: preview`), and a step's `ask: 2` puts its own question in part 2. A lesson that says `from:` opens with their page
from that lesson. Next always works either way. A saved file carries the lesson, step and ticks: open it in the same lesson to carry on.

A step's `tool` can also have a `guide`: the place for each numbered part, named by the lesson (`src/core/lesson-guide.js`). A ring goes
round it if it's on the screen; if not, there's no ring. It only points: it never changes the site, scrolls or locks anything.

    src/lesson-link.js     which lesson the address opens
    src/lesson-steps.js    what Site Builder takes from it (reading the lesson file itself is ../shared/lesson.js)
    src/core/lesson-checks.js  what ticks a step by itself
    src/core/lesson-guide.js  the places a guide can name
    src/ui/guide.js        the ring
    src/ui/lesson-card.js  the lesson panel
    src/ui/lesson-buttons.js  which bold words are drawn as buttons

## Working on it

    npm install
    npm test                 # core, in Node (generated HTML is checked with html-validate)
    npm run build            # writes index.html; commit it with src/ changes
    npm run test:browser     # needs `npx playwright install chromium` once

## Licence

Same as App Builder for now (see the repository's LICENSE), subject to the Learning Waypoints IP discussion.

## Credits
All the built-in pictures (`src/core/drawings.js` and `src/core/pictures.js`) were made for Site Builder with AI and are **CC0**:
anyone can use them for anything, with no credit needed.

Two palettes in `src/core/looks.js` come from open-source projects, both under the MIT licence:
- **Solarized**, copyright (c) 2011 Ethan Schoonover
- **Nord**, copyright (c) 2016-present Sven Greb, with its roles as set in daisyUI, copyright (c) 2020 Pouya Saadeghi

### Messages with an embedded app
In App Builder, tick **Send messages to the web page it’s in** and list the params and their possible values. In Site Builder, add or Replace the app, then use Options → Show Events. Choose an app's sent param or a class of Action buttons to start an event. Use **Send to an app** or **Match class**. Match keeps unrelated classes and removes the state class from the other targets. 
A class action has a small table for the class's **starting look**, which is its own rule in Your CSS, written once when the event is saved. **Set class style** then changes one line of that rule while the page runs, through a CSS variable (`background: var(--chosen-background, gold)`), so everything with the class follows. A sent value must be one plain colour, size or number, or nothing changes. Above the events, press a class to see its CSS, the parts that have it or could get it (solid and dashed outlines) and what each event does with it. In Everything, Add class and Remove class can take several classes, and **Clear classes** takes off what the page's events add, leaving the classes given in Design.

An app that sits straight on the page has a **Size on the page**: **Normal** (as wide as the text), **Wide** (past the text, up to 90rem) or **Whole page** (edge to edge, as tall as the window). **Keep in view while scrolling** holds a Normal or Wide app at the top of the window, except on a short screen. Each is plain CSS round the app, with no script. Preview's frame is as tall as the page and never scrolls, so `keepInView` in `src/ui/preview.js` moves the app instead.

**Let visitors open it full screen**, on an App or a Text section, puts a **Full screen** button on it. An app grows until its width or height fits, and carries on where it was. A section's words grow up to three times, in one column or two. **Exit full screen** or Escape goes back to the same place. `src/full-screen.js` does it in Preview and shared links, and is copied into the export as `js/full-screen.js`, only when a page uses it. The button stays hidden until that script runs. Built pages only: a typed page has no script. In Preview, Escape closes full screen first, then leaves Preview.

The app and page exchange only named, plain values; no page script runs inside the editor preview.
