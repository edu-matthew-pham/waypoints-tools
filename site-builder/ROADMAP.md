# Site Builder roadmap

The full design is the Project doc `claude/site-builder-proposal.md`. These are plans, not promises.

## Done
- **0.1.0** Outline with keyboard moves and dragging; hero, card row and footer; heading, paragraph, image, list, link and
  button; code view in step with the outline; undo; kept in the browser; zip export.

- **0.2.0** Building in the preview: container outlines, + slots, and dragging (beside, or inside with Shift), the same in
  the outline. Press and hold to drag by touch.

- **0.3.0** Rows and columns: 2 columns, 3 columns, picture + text; Put in a row; a block or inline note.
- **0.3.1** Says when rules join or leave `style.css`, and when something shares rules that are already there.

- **0.4.0** Typing on the page; a shorter, folded outline with icons and colour; drags shown in both places; Code can be
  hidden; Easier reading.

- **0.5.0** Looks: a style (Clean, Editorial, Playful) and colours (Ocean, Forest, Berry, Night), then your own
  background and main colours (accent where a style uses it), corners and heading font on top. Only the variables at the top of `style.css` change.

- **0.5.1** Two well-known palettes, Solarized and Nord; says when a style or colours have been changed, with a way back.

- **0.6.0** Save, Open and Recent.

- **0.7.0** Write HTML mode: a page can be typed by hand, with the page beside it and common mistakes explained.

- **0.8.0** Pages, links between them, and Try it.

- **0.8.1** From the first test reports: typing after adding, Enter and Backspace, two tabs, pictures missing from the download,
  links to any heading or row, and much better messages about typed HTML (48 examples in `tests/mistakes.js`).

- **0.8.2** Edit, Code and Preview views, with phone and tablet widths (in place of Try it); new rules for where things land; ten
  calmer pictures.

- **0.9.0** A navbar on every built page, filled in from the page list (any page can be left out), and one footer for every page.

- **0.10.0** One layout for every page: Outline and Code are tabs on the left, full screen is on the Code tab, Preview is beside the
  page tabs, and settings have the right side to themselves.

- **0.11.0** Templates: six finished sites to explore, or to change.

- **0.12.0** The Outline tab on pages typed by hand: what's inside what, as the browser reads it. Where a tag was left open, a box
  shows what it caught and the lines it's about, with a calm mark on the tab and a way there from the message under the code.

- **0.13.0** Where could it go? A student who asks is shown a likely spot for a missing closing tag, and why, or two when either could
  be meant. Nothing is typed for them, and with no good clue it says so.

- **0.14.0** Students' own pictures: upload PNG, JPEG, GIF or WebP (photos resized to 800 px and metadata stripped), stored in
  IndexedDB via `shared/media-store.js`, exported to `images/`, prompts for alt text, and saves as `.site.zip` when a site has uploads.

- **0.15.0** My components: save a customised card or section as a named component in Add → My components; copies start with those
  parts and share a look (Plain / Tinted / Solid surface, Left / Centred, border) through one CSS class in `style.css`.

- **0.16.0** Custom HTML blocks: drop a block of hand-typed HTML into any built page (`<div class="custom-html">`), with live
  mistake checks (`check.js`), automatic `style.css` rules and `images/` upload tracking, and the same script-free preview sandbox.

- **0.17.0** App Builder apps in a page: add an **App** component from `.app.json`, `.app.zip`, or standalone `.html`, stored in
  IndexedDB (saves as `.site.zip`), shown as a clean placeholder in Edit and live playable in Preview, and exported to
  `apps/<slug>/index.html` beside `apps/app-player.js` so it runs straight from an unzipped local folder.

- **0.18.0** More v1 parts: **Text section** (`section.text-section`), **Gallery** (`div.gallery` of images), **Table**
  (`table.data-table` with row/column editor in Settings), and **Form** (`form.site-form` with field editor in Settings).

- **0.19.0** Layout & Box-model view: a **Boxes** toggle beside Outlines shows computed margin, border, padding, content size,
  and Grid/Flex item tracks on the preview cover (never touching the student's code), plus a read-only **Box model (px)** diagram
  in Settings.

- **0.20.0** Bold, italic and links in a sentence, written in Markdown and shown beside the HTML it becomes. Escape keeps what was
  typed.

- **0.20.1** From the second test report: a site with lots of large pictures opens again; pictures, apps and links inside saved
  components are looked after like those on a page; and a mistake in a Custom HTML block stays in that block
  (`src/core/contain.js`).
- **0.20.2** A student's own picture isn't called a mistake in typed HTML, or as somewhere for a link to go. A name that's nearly right gets
  "Did you mean…?"
- **0.21.0** The panels: This page and Whole site have their own settings, and picking something shows only its own; the site's name is in the
  top bar and a tab is renamed by double-clicking; a note while typing says what symbols and keys do; what something is in gets a
  solid outline and a line down its code; the outline and code always have room on a small screen.
- **0.22.0** Choose image on a page typed by hand: a window with their own pictures, the ready-made ones and Upload
  (`src/ui/choose-picture.js`). The tag goes in where the caret was, with the description selected to write over
  (`src/core/put-picture.js`). Later: folders, and the same window on built pages.
- **0.23.0** Choose image also works in full screen code, and their own pictures can be removed from its window (not while something uses
  one). A picture that's only linked to is now in the exported site, and counts as used.

- **0.24.0** A lesson's steps beside the tool (`?lesson=code/<course>/<lesson>`, or `?tutorial=<address>` before it's published): only the
  steps done here, in the lesson's own words, with its starter already open. Each lesson keeps its own site. Ticks are the student's own for now.
- **0.24.1** The lesson card's tick stays in view, just above Back and Next.
- **0.25.0** Choose sound on a page typed by hand (`src/ui/choose-sound.js`): listen, then put in the whole `<audio controls>` tag. Their own
  (up to 5 MB) or App Builder's eight. It plays on the page and in Preview, through a real player laid over the page (the preview
  itself still fetches and runs nothing), and is in the saved file (version 10) and the export (`sounds/`).
- **0.26.0** The lesson panel is quicker to follow: numbered parts, buttons drawn like the real ones, and code marked where to look.
- **0.27.0** A form can be tried in Preview, and beside code being typed (`src/ui/try-form.js`). Send only pretends: a note says a real form needs
  a server, and lists what it would get. The exported form is unchanged. A photo can be dropped on the page from the desktop
  (`src/ui/drop-picture.js`), and an iPhone (HEIC) photo that can't be read says what to do.
- **0.28.0** Lesson steps tick themselves when the site shows they're done (`src/core/lesson-checks.js`), on typed and built pages.
  **Check my work** says where to look, only when asked. Ticks stay once earned, and are in the saved file with the step they were on.
- **0.29.0** Fixes from the third test report. A template, the example or a lesson's start isn't put in Recent until it's changed, so looking
  through the templates can't push out their own site. Each lesson has a Recent of its own, its site has the lesson's name, and New there says
  how to get its page back. A typed page's Preview and Full screen use the whole width beside a lesson. Double-clicking words selects them
  only while they're the ones the thing came with; otherwise the caret goes to the end. A new list opens ready to type in.
- **0.30.0** Guiding: a ring round the place a lesson names for the part of a step they're on (`src/ui/guide.js`), so far for Lesson 1's
  Build your page. It only points, and **Guide** in the lesson panel turns it off.
- **0.31.0** More from the third test report: a part's name in a lesson has its icon but isn't drawn as a button, code to copy has a Copy
  button, a shadow shows when a step has more to read, a message in a lesson waits for the next click or key, and a lesson's file opened
  and saved outside its lesson keeps its step and ticks.
- **0.32.0** Levels (`src/core/levels.js`): four sets of parts and tools (Basics, Components, Layout, Everything) with a **Parts shown**
  switch on Add's row, `?level=` and `&lock=1`, `level:` in lessons, existing parts above the active set kept working (including adding a
  card, list item or column to what's already on the page), and a place for an AI button at Everything outside lessons and locked links.
- **0.33.0** Lessons for complete beginners. The guide points at one thing at a time and says what to do, on the page and in the code too. Each part of a A mistake in typed code is named in the lesson panel, with the ring on it, and **Hint** can show the line put right. Tags light up in pairs, and only real tags are blue. New messages: words with no tag, things inside a heading, a missed `<`. The lesson panel is on the left, beside the code; **⇆** moves it to the right.
  step gets a ✓, and the panel says what's left. A step can notice Preview, Save, Style, Code and Outline, and ask its own question. The next lesson
  opens with the page from the last one. The first heading on a page is its main heading.
- **0.34.0** A calmer top bar: **File** (New, Open, Save as, Recent) and **Options** (easier reading) are menus (`src/ui/menu.js`), and the levels
  switch is in the bar as **Parts**, where App Builder has its own. Save, Undo, Redo, Templates and Export website stay as buttons, and nothing moves when
  the saved note changes. Guiding no longer rings the Add buttons when Add's own heading covers most of them.
- **0.35.0** Create with text / AI: a **Create** menu with Templates and AI, only at Everything, never in a lesson or on a locked link. Copy a prompt into any
  AI chat, paste the reply, fix or copy back the lines that can't be read, look at each page, then make the site. New sites only, from the parts the templates
  use. The text is written and read by `src/core/site-text.js` and `site-text-read.js`; the prompt is `src/core/ai-prompt.js`.
- **0.36.0** Accessibility tips (`src/core/tips.js`, `src/ui/tips.js`): calm, friendly tips on built pages for links or buttons with no words, form boxes with
  no label, skipped heading levels and pictures with no description. Shown in a foldable strip under Outline (clicking or pressing Enter unfolds the part and puts
  the cursor in the matching Settings box) and inline in Settings. Hidden during lessons unless a lesson sets `tips: true`, with **Hide** on the strip and a toggle in **Options**.
- **0.36.1** AI text reader and prompt improvements (`src/core/site-text-read.js`, `src/core/ai-prompt.js`, part 2 of `plans/site-and-app-ai-plan.md`):
  reads `Image: hills: words`, gives a Navbar-specific error when words follow `- Navbar:`, notes a page that has its own footer as well as the shared one,
  and reminds the AI that Navbar takes no words and page names should match what is on them.
- **0.36.2** Lesson steps in any order. A step that works on something they skipped says so, with a way back (`uses`), and nothing is locked. Done means correct: `closed` wants every end tag, and if something breaks later the panel says which line. Messages wait only while a question about them is showing. **Where could it go?** is beside the message, in place of **See in outline**. A tick is live while its step is open, and never comes while there's a mistake, half a line included. End tags are added as they type (`src/ui/end-tags.js`; off in **Options**, or with `end-tags: typed` in a step). Picture names nearly right get \"Did you mean\", an extra `<` or `>` is noticed, **Choose image…** is beside the code, and a double-click on **Next** goes on once.
- **0.37.0** Turn into parts (`src/core/html-to-parts.js`, `src/ui/convert-note.js`): a **Turn into parts** button in a typed page's settings makes a new built page
  (left out of the navbar's menu) and keeps the typed page untouched, with one-step Undo. HTML becomes a part only where Site Builder writes DOM-equivalent HTML back;
  anything else (including mistakes, with the mistake named) stays in a Custom HTML block, listed in a dismissible summary note with clickable items and pictures needing
  alt text. Hidden in lessons unless `turnIntoParts: true`. Also fixes a `structure.js` crash on `<meta content="...">`.
- **0.38.0** Share a site by link (`src/core/share-link.js`, `src/ui/share.js`, `src/view-page.js`): **Export website** moves into a **Share** menu with **Share by link…**. The site travels compressed after `#view=` (no server, nothing uploaded), with random node/page IDs stripped (keeping `components[].id`), a warning above 8,000 characters, a 20,000-character cutoff, and a file-sharing fallback for sites with uploaded pictures, sounds or apps. Includes a collapsed classroom starter `#open=` link fold (`?level=` and `&lock=1`). `#view=` opens in a sandboxed iframe (no scripts, no forms sent, no automatic redirects, external links shown without opening) beneath an always-visible bar with **Open a copy in Site Builder**, leaving `localStorage` untouched; `#open=` moves any existing site to **Recent** and **Undo** brings it back.
- **0.39.0** For the lessons from *What's inside a component?* on. A check can ask for a class (`class`, `not-class`), a page they've added (`made`, `named: new page`), or only look at a page with something on it, the ones added since, or the last one (`with`). It can also ask that nothing still has the words it came with (`finished`), and that a button goes somewhere (`linked`). A step can be just a question (`ask` with no check). **Example pictures:** `example` draws a finished page small in the hints, and `shows` in the step. **A plan to work from** (`plan`): each step shows the rows it needs (`from-plan`), with nothing to fill in, as lessons here are for building and planning is done on paper. When their own site isn't there, every step says whose this is (`stand-in`). `starter: bush-club` opens the example site. After the last step, the panel lists any steps that aren't finished, with a way back. The guide can point at more places on the page and in the code, and waits while a question is still to answer. **Home** and **End** go to the ends of the whole line in the code, even where it wraps.
- **0.39.1** What was typed while running an app in App Builder is left out when the app goes into a site, with any photos or drawings in it
  (`withoutTyped` in `src/core/apps.js`). App Builder's Save includes it unless you untick a box, so names could end up in a website's code. The app's own
  file still has it. The exported website leaves it out for sites made before this, too. `plans/edit-an-app-plan.md`, step 1.
- **0.40.0** Pictures from the web (`src/core/web-pictures.js`, `src/ui/web-picture-ui.js`): **Find a picture online** lists Pics4Learning and Openverse (opening in a new tab), with upload first and **Or paste a web address** second. Pasting a web address checks that the picture loads (with a specific message for web page addresses), requires a description and credit (**Made by** and **Where it’s from**), renders `<figure class="picture-credit">` + `<figcaption>` on the page, and marks linked pictures **"from the web"** in the Outline. Teacher setting (`?web-pictures=off|approved|any`, lesson `webPictures:`, and in **Share → Classroom starter link**) defaults to `any` in free-use and `off` in lessons. Broken web pictures show a calm placeholder in Preview; `#view=` shared links keep outside images hidden behind a trust warning with a **Show web pictures** opt-in button. Saved format version 11.
- **0.40.1** Custom HTML checks and website exports flag broken links in a block. Preview width changes keep the embedded app running. A closing tag that starts with a number is flagged on its own line.
- **0.40.2** Lesson audit fixes: exact Built/About page names, explicit picture choice, actual misspelt `heroo` class, style-independent question feedback, a wider lesson panel and in-viewport guide labels. Six lesson walkthroughs and the remaining scroll observations are in `plans/lesson-audit-report.md`.
- **0.40.3** Lesson panel width is responsive (280–340 px, about 301 px at 1366 px). Keeps the original typed and built workspace minimums and updates exact-width browser checks. See `plans/lesson-width-fix.md`.
- **0.42.0** Replace an app in a site (`plans/edit-an-app-plan.md`, step 2): moved the App part’s settings to `src/ui/app-field.js` and added **Replace…** under the chosen app (`replaceApp` in `src/core/apps.js`). Replaces the app everywhere it’s used (every page and My components) while keeping its folder (`apps/<slug>/index.html`), updates screen-reader titles that were blank or matched the old name, leaves custom titles and Custom HTML `<iframe>` titles untouched, strips typed/remembered data, refreshes Preview straight away, and supports one-step Undo.

- **0.43.0** **Options → Report a problem** opens a review window shared with App Builder. Add what you were doing and what happened, remove diagnostic details or recent commands, and optionally include a copy link or a Drive or OneDrive link. Opening the pre-filled Google Form shares the reviewed details with Google; Submit there sends the report. Work links are off by default, and Copy report works if the form is blocked, too long or offline. See `plans/report-a-problem-plan.md`.
- **0.44.0** Edit in App Builder (`plans/edit-an-app-plan.md`, step 3): adds **Edit in App Builder** beside **Replace…** under the chosen app (`canEditAppByLink`, `encodeAppForLink`, `appEditPlan` in `src/core/apps.js`; `src/ui/app-field.js`). Opens a copy in App Builder in a new tab via `#open=` (pre-built so browsers don't block the tab), or shows **Download to edit** (`.app.json`) when the app has its own pictures, sounds, web pages, non-standard Embed URLs, or is too big for a link. Also fixes `readAppZip` in `src/ui/app-upload.js` so `mediaFiles` paths (such as `pages/…`) in `.app.zip` are inlined on upload/replace.

- **0.45.0:** Your CSS in Layout. Whole-site rules, extra part classes, completion, colour picker, class uses/rule links, line advice and resource-loading checks in Preview/share/export. Saved format v12; no changes to existing HTML safety policy. Page/part CSS and Why purple? are release 2, Create with text / AI is release 3. See `plans/custom-css-plan.md`.
- **0.46.0:** Show more in Basics: native details/summary, editable label and start state, simple children, Preview and shared links, conversion and site text. Saved format v13. No exported JavaScript or events. See `plans/show-more-part-plan.md`.
- **0.47.0** Combined site + app AI prompt (`src/core/site-app-ai.js`, `src/ui/ai-window.js`, `src/ui/app-ai-loader.js`, `app-ai.js`, part 3 of `plans/site-and-app-ai-plan.md`): adds an **Include an app** tick box to **Create with text / AI** (with folded **Screen size**, theme matched to the site's colours, and App Builder's own prompt/reader/tryApp lazy-loaded from `app-ai.js?v=0.47.0` only when needed, keeping `index.html` single-file and unticked behaviour unchanged). Pasting an `# App` block ticks the box automatically; **Read it** checks **The site** and **The app** separately, lets you try the app live in the window before **Make the site**, keeps the good half across a single-half repair, auto-connects mismatched app names with a note, places an unplaced app at the end of the first page with a note, offers **Make the site without the app** when only the site reads, and highlights **Copy errors for AI** with **Make it anyway** when `tryApp` flags a problem.
- **0.48.0:** rebuilt `app-ai.js` with App Builder 2.11.0 (Online data). No change to what Site Builder does, and the combined prompt differs only in the App Builder version it names. In Preview, an app that reads a Google Sheet shows its example rows; the exported site loads the sheet.
- **0.48.1** **Share → Put your site online** opens the publishing guide (`publish.html`) in a new tab. It isn't in lessons, as web hosts have age limits. The teachers' page links to it too. See `plans/publish-guide-plan.md`.
- **0.49.0** adds This page only, Just this part and Why purple? in Everything. Saved format v14. See `plans/custom-css-plan.md`.
- **0.50.0** Create with text / AI accepts whole-site, page and inline CSS and extra classes, with an opt-in copied prompt and Review CSS before creating the site. Works alongside Include an app; saved format unchanged. Unsafe loads block creation, syntax advice does not. New sites only.
- **0.50.1** WebKit compatibility check: Escape leaves Preview after interacting with a sandboxed App Builder app, without changing the sandbox or exported app. Seven focused WebKit tests run alongside Chromium in CI; see `WEBKIT-REPORT.md`.

- **0.75.0** **Plan it first** in Create with text / AI (`src/core/site-plan.js`, `src/ui/plan-view.js`, `src/ui/ai-window.js`, `plans/plan-it-first-plan.md`): adds **Plan it first** beside **Just build it** on Tab 1 (with a unified light `## App` section when **Include an app** is ticked). Pasting a `# Plan` draws a rough clickable sketch (shared Menu bar strip, curved arrows for in-page Buttons and Links, optional **App** and **How people use it** sub-tabs, and **Worth sorting out first** gaps with **Copy these for AI**). **Make these pages** generates real starter pages (`Navbar`, `Footer`, `Hero`, `Text section`, working links, and starter `Form`/`Table`/`Card row`/`Gallery`/`Show more` shells) and saves `project.plan` in `.site.json` (saved format v27). Re-opening Create with text / AI defaults to **Finish this site**, sending both the starter pages and the agreed plan, and checks the finished site against the plan with **Copy what’s missing for AI**.
- **0.74.4** An app on the site can have functions that name values of their own, from App Builder 2.77.0's shared engine.
- **0.74.3** An app on the site can have **computed values**, from App Builder 2.75.0's shared engine.
- **0.74.2** **Small slips in an app's text are put right** when a site with an app is pasted, and shown under The app, with **Put them back**. It's App Builder 2.72.0's `core/mend.js`. The site's own text is read as before.
- **0.74.1** **Pages work in Safari.** In Safari, and in every browser on an iPhone or iPad, buttons on a page did nothing in Preview and in a shared link: events, Show when, menus, tabs. Safari won't call Site Builder's own listeners in a frame that has no `allow-scripts`, so there the frame has it, and the page's policy still stops every script in the page (`src/page-sandbox.js`, `tests/browser/page-sandbox.test.mjs`). A part dragged off the edge of the window in Firefox no longer stays stuck to the mouse. Every browser test now runs in Safari's and Firefox's engines each week.
- **0.74.0** **A changed app comes straight back.** Edit in App Builder opens the app there with an **Update my site** button (App Builder 2.64.0), which puts the new version in the site everywhere it's used, with no file to save and find. One Undo brings the old one back. Apps with their own pictures, sounds or web pages open directly too, so **Download to edit** is only for a browser that blocks storage. If the site is closed, the app waits in the browser and goes in when that site is next opened there. **Replace…** works as before. How: `plans/edit-an-app-plan.md`, step 4
- **0.73.1** **A pasted site that names an app** (`- App jam-planner, wide: …`) without the app itself used to say "App can’t be made from text yet. Leave it out", and Copy errors for AI told the AI to drop it. Now it ticks **Include an app**, keeps the site, says the app isn’t here yet and what to do, and **Ask AI for the app** copies a request for just the app. If the prompt copied was for a site alone, App Builder’s instructions go with it, as the AI has never seen them.
- **0.73.0** **An app can fill in a form, and forms ask for more.** Choose **Filled in by** under a form's box and pick an app on the same page: when it sends that message, the words go in the box, and visitors can still change them. So nobody types a class they've already tapped. A box can also ask for a **Number**, or offer **Choices** to pick from, which only take an answer on their list. All three work in Preview, the finished website, the Text tab (`@filled in by: class-finder.classChosen`) and Create with text / AI, and with a Google Form. Saved format v26. See `plans/website-to-app/`.
- **0.72.0** **A form that sends.** A Form's settings have **Where answers go**: nowhere, or the maker's own Google Form. Either the boxes stay on the page and are matched to Google's questions by its pre-filled link, or the form becomes a button that opens it. **Send a test answer** checks it arrives. Preview and shared links still pretend, and say what the finished website does. With nothing connected, a finished website's form says "This form isn't connected yet, so nothing was sent", and answers no longer go in the address. As text it's `@answers go to: <link>` under the Form line, and the AI's instructions have it. Saved format v25. See `plans/google-form-plan.md`.
- **0.71.0** **Options → Suggest an idea**, for asking for something Site Builder doesn't do yet, shared with App Builder. Two questions, plus the tool and version, go to a Google Form of its own. It isn't offered in a lesson.
- **0.70.0** **One chosen**, the second behaviour, for Action buttons: the one people press stays marked, and the others are cleared, such as for topics or filters. In Settings → Behaviours, press **+ One chosen**. The buttons beside it join in, and **Starts with** picks one to begin with. The chosen button gets class `chosen` and `aria-pressed`, and an event can choose one by adding that class. An exported site gets `js/one-chosen.js`. As text it's `- class choices: behaviour OneChosen`. Saved format v24.
- **0.69.0** **Container**, a plain box that keeps things together, such as a picture and its words. It's a `<div>` with no look of its own, in Layout and Everything, beside the columns
  (that heading in Add is now **Layout**). It can have an id and classes, be saved in My components, and hold what a Text section can, or another Container. **Show or hide** works on it, where
  it only worked on a Text section or a Hero. **Put in a container** keeps a part with the one above or below, and a button takes the box away again. **Turn into parts** reads a typed `<div>` as one.
  Its icon matches App Builder's Container, and Text section's is now a box with a heading. Saved format 23.
- **0.68.0** Each name on an event has the **icon for its kind**, as in Construct 3: a button, a heading, a class, a site value or an app. It has the kind in words too, as a tooltip and for a screen reader. **When this happens** and **What to change** open a window of tiles with the same icons, like App Builder's, in place of menus, which can't show pictures in every browser. Each button, class with buttons, app param and site value has its own tile, and a long page gets a search. Button, Action button, Section and Form are redrawn: a section is a container, and its lines looked like text. Saved files don't change.
- **0.67.0** Clearer names. When an event needs a button's id, Site Builder now makes one that says what it is: a button that says What to bring? gets `what-to-bring-button`. An id you typed, or one a site already has, stays. The Slope lesson, Nature trail and Revision templates use the same names (`show-two-button`), and the AI instructions ask for them. The convention is in `event-core/LANGUAGE.md` under *Naming the parts*. Rebuilt with App Builder 2.27.0, so the apps in those templates have clearer names too.
- **0.66.0** Lessons can use **page events**. A lesson that says `events: true` has the Design and Events tabs from the start, and learners can add events of their own; without it, a lesson still has only the events its site comes with. Ticks can see an event that adds a class (`event: add`), a class's CSS that has changed (`changed: css`), and an event that has run, and the ring has places in Events. The lesson panel, the events and the page now sit side by side: the panel used to cover the page there. First used by *A button that changes the page*. Each condition and action has what it's about in a cell of its own, as in Construct (**Menu** | **is clicked**, **Tip** | **Add class big**), and its window has plainer words and App Builder's order: **What to change**, then **Action**, then the details.
- **0.65.0** The first **behaviour**, a ready-made ability you attach: **Only one open**, for Show more (Layout and Everything). In Settings → Behaviours, press **+ Only one open** and choose which Show mores share it. Opening one closes the others. It goes on a class, `questions` unless you change it, and the page's HTML gives each `<details>` the same `name`, so there's no JavaScript. Older browsers (Chrome before 120, Safari before 17.2 and Firefox before 130) can leave several open. As text it's `- class questions: behaviour OnlyOneOpen`, which the AI's instructions include, and **Turn into parts** reads it from typed HTML where the name is also a class. Saved format v22.
- **0.64.1** Rebuilt with App Builder 2.19.8: the AI instructions for an app say *condition* where they said *check*.
- **0.64.0** The **Behaviour** tab is now called **Events**, as in App Builder: **Options → Show Events**, then **Design** and **Events**. Its messages, and the script in an exported site, say events too. Only words change: the saved format is the same, and old sites, shared links and event text open as before. *Behaviours* is kept for pieces you attach to one thing, an idea that isn't built. Rebuilt with App Builder 2.19.5.
- **0.63.1** Rebuilt with App Builder 2.19.4: in an exported site, a sound recorded in an app (such as the Nature trail's field guide) still plays after you leave and come back. Preview still forgets what an app keeps, as its apps run apart from the browser's storage.
- **0.62.0** A ninth template, **Revision site**: a home page, study tips, and App Builder's Flashcards on Practise. Choose a topic and its cards are dealt, each card lights up the topic it's from, and a finished topic is marked as done. **Lesson with an app** is now three pages with a navbar: Learn, Slopes around you (new pictures of a ramp, stairs and a slide, which are in the picture chooser too) and Practise, with a graph of its own. The page forgets what's done when it's reloaded or left: remembering it waits for the shared store. Rebuilt with App Builder 2.19.3.
- **0.61.0** An eighth template, **Nature trail**: a website of three pages, with a navbar, pictures and App Builder's Field Guide on one of them. Choose a place on Explore and the guide shows what lives there; pick a find and its place lights up. It shows what a site adds around an app, where **Lesson with an app** shows only the messages. An app talks only to the page it's on. Rebuilt with App Builder 2.19.2.
- **0.60.0** A seventh template, **Lesson with an app**: a page about slope around App Builder's Linear Graph Explorer. An example on the page moves the line, and moving the line lights up the matching card. The app is App Builder's own template, copied in by the build. Preview now keeps an app in view while the page scrolls, as the exported page does.
- **0.59.1** Rebuilt with App Builder 2.19.0, so the instructions for an included app cover Shuffle, sorting a list, `not`, Enable and Disable, and Reset variables. Site Builder's own events don't have these, and nothing else changes.
- **0.59.0** Create with text / AI covers every part and setting: Text section, Gallery, Table, Form, your own colours and corners, and an app's size on the page. The AI can now write Action buttons and page events where they help, and with **Include an app** the messages between the page and the app. `tests/ai-coverage.test.js` fails when something new isn't in the instructions. The saved format doesn't change. Rebuilt with App Builder 2.18.0.
- **0.58.0** The **Text** tab, at Everything: the whole site as text, with its page events, and its apps in App Builder's own text if you tick **With its apps**. Change the text and the page follows; a line that can't be read is listed, and the page waits. **Download** gives the text with its pictures and sounds, and pictures a text needs are listed to add. The saved format doesn't change. Rebuilt with App Builder 2.17.1. Also, a line marked while typing HTML no longer sits a little out of step with the words. See `plans/events-text-plan.md`.
- **0.57.1** Rebuilt with App Builder 2.17.0, where **After** can go under an event. Nothing in Site Builder changes.
- **0.57.0** Behaviour uses the same words as App Builder: a button is **clicked**, and classes are added **to**, removed **from**, cleared **from** and toggled **on**. The words come from `../event-core/dictionary.js`, and the rules are in `../event-core/LANGUAGE.md`. The saved format doesn't change. See `plans/events-text-plan.md`.
- **0.56.0** **Let visitors open it full screen**, on an App or a Text section: a button on the page makes it fill the window. Saved format v20. See `plans/app-size-plan.md`.
- **0.55.0** An app straight on the page has a **Size on the page** (Normal, Wide or Whole page) and **Keep in view while scrolling**. Saved format v19. See `plans/app-size-plan.md`.
- **0.54.0** A fitted App Builder app takes its own shape on the page, and an unfitted one says how much empty space it has. Also keeps an app's messages when a site is saved. Saved format v18. See `plans/app-size-plan.md`.
- **0.53.0** Class looks: a starting-look table for class actions, Set class style, a class view with outlines on the page, several classes and Clear classes in Everything. Saved format v17. See `plans/app-size-plan.md`.
- **0.52.0** App messages, Match class and class-based Action button triggers. Saved format v16. See `plans/app-size-plan.md`.
- **0.51.0** Behaviour: optional Design/Behaviour workspace in Layout and Everything, page-local Action button events, ordered class changes and accessible Show or hide a section. Saved format v15; readable page JavaScript in Code and offline exports, no scripts run in the page preview. Repair missing references before sharing/export; old files still open. See `plans/events-plan.md`.

- **0.63.0** **Site values**: named values every page shares, with no app needed. **Show when** on a part, `{Site.found}` in words, and *Change a site value* and *Reset Site* in Behaviour, in the Text tab and in the AI's instructions. The Revision site's ticks now stay as you move between pages, and on the next visit. Saved format v21. See `plans/site-values-plan.md`.
- **0.76.0** **One way of writing CSS (My components → Your CSS) and core visual CSS helpers:** My components' Surface, Align and Border buttons now read and write ordinary rules in Your CSS (showing **Your own** after hand edits, keeping custom lines, and leaving out only unsafe rules in Preview). Older sites (v27 and below) migrate automatically on open to saved format v28 with identical `style.css`. Also adds the DOM-free CSS control grammar/target helpers (`core/css-controls.js`, extended `core/css-edit.js`) ahead of visual CSS controls. See `plans/visual-css-plan.md`.
- **0.77.0** **Visual controls for CSS ("Change its CSS"):** in Layout and Everything, edit any part's CSS rule in Your CSS as a table (sliders, unit menu with `expression`/`calc()`, colour swatches, dropdowns, common property buttons, and **Any property** in Everything) with the same rule editable as text underneath, "What should change?" + **Show** site-wide preview, winning-rule warnings, event-linked variable preservation, and live sync with My components buttons. Also renames Everything's inline-style fold from "Just this part" to **Inline style**. No saved format change (format 28). See `plans/visual-css-plan.md`.

## Next (v1)
- Read aloud
- More layouts as they're asked for
- Section styles (plain, tinted, solid); a few open-licence fonts in the download; calmer pictures
- Google Drive; learning and clean export

## Later
- Paste text or Markdown and it becomes parts of the outline (perhaps an extension)
- Repeated parts made from a table, as App Builder keeps its data
- A dedicated **Flex layout** block alongside Grid-based Rows (flagged 22 Dec 2026: Navbar already teaches `display: flex; flex-wrap: wrap` and the Box-model view inspects both Grid and Flex; a separate Flex block waits for later)
- Linked components / custom Web Component builder (agreed 22 Dec 2026: keep My components light as a shared CSS class for v1,
  with `project.components` IDs, kebab-case `className` and starter `template` ready for a later linked-structure mode that
  expands to plain HTML by default or optionally exports `js/components.js`)
- Typed pages: go over the students' wording and the look of the outline's notes and "Where could it go?", best after a class has used them
- Custom HTML follow-ups: a whole page with its `<head>` unlocked (turning typed HTML into parts came in 0.37.0)
- Detailed theme settings in their own window: text, tint, line and link colours, text size, spacing, fonts
- A light and dark switch for the finished site's visitors, as an advanced step (it needs a second set of colours and some JS)
- Form fields (*suggested*; Choices and Number came in 0.73.0): default values and optional grey hint text inside a box (note: grey hint text inside a box isn't a replacement for a label)
- Further event actions only if the trial shows a need; extensions, typed-page accessibility tips, custom HTML, CSS and JS, design text

## To decide
- `<main>`: pages have no `<main>` element yet. Add it when navbar and pages arrive, as something shown in the outline?
