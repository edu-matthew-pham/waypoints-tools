# Site Builder: turning typed HTML into parts — plan (23 Dec 2026)

**Agreed by Matthew:** the DOM-equivalent rule, one-way conversion into a new built page (kept out of the menu), partly matching containers, optional `</p>`/`</li>`, missing `alt`, typed `<nav>`, mistake reporting, and button placement.

## Where it's up to (23 Dec 2026)
- **Done:** Built and wired up on branch `site-builder-html-to-parts` with `main` (0.36.0) brought in: core converter (`src/core/html-to-parts.js`), summary note (`src/ui/convert-note.js`), **Turn into parts** button in **This page** settings (`src/ui/props.js`), one-step Undo, `menu: false` on the new page, `turnIntoParts: true` lesson opt-in (`src/lesson-steps.js`, `src/state.js`, `src/app.js`), styles (`src/style.css`), rebuilt `index.html`, and 14 browser tests (`html-to-parts.test.mjs`, `convert-note.test.mjs`).
- **Next:** Matthew tries the branch; once he gives the go-ahead (and after bringing in any new `main` commits such as `site-builder-any-order`), bump version, update `ROADMAP.md` and `HANDOFF.md`, rebuild, run full tests, and merge.

**Why:** Let learners who wrote a page by hand move to built parts without losing anything Site Builder doesn't have a part for, and without silently changing their HTML.

---

## The rule
A **Turn into parts** button on a typed page creates a **new built page** (e.g. `Home (parts)`) and leaves the original typed page untouched. It is one-way.

- **New page stays out of the menu** (`menu: false`), and the summary note says so. Learners can tick *Show in the navbar's menu* in **This page** if they want it there.
- **Same HTML back (DOM-equivalent):** an element becomes a built part only if `generate.js` would write back the same DOM structure, attributes and values, and collapsed text.
  - **Relaxed (safe):** indentation, blank lines, line wraps, quote style, attribute order, class order (`hero-centred hero` = `hero hero-centred`), `<img />` self-closing slash, Site Builder's own `<!-- Component: ... -->` comments, and optional closing tags (`</p>`, `</li>`).
  - **Relaxed with a note:** `<img>` with a recognised built-in or uploaded `src` but no `alt` attribute converts to an `Image` part with `alt: ''` and `decorative: ''` (**never** marked decorative), and is listed in the summary note as needing a description.
  - **Kept strict (stays Custom HTML):** extra or unknown classes, inline `style`, `data-*`, `target`, `rel`, `width`/`height` or any other attribute Site Builder doesn't emit; external or unrecognised `<img src>`; `<h4>`–`<h6>`; `<b>`/`<i>`/`<code>`/`<span>`/`<br>` inside `<p>` or `<li>`; links whose `href` would be altered by `cleanHref()`; typed `<nav>` (even `<nav class="navbar">`, because a built Navbar is shared and generated from the page list); and any element with a structural mistake (`unclosed`, `copyOf`, or `traced: false`).
- **Partly matching containers:** if a recognised container holds `html` (e.g. `hero`, `section`, `card`, `column`, `footer`, `row`), convert the container and keep only the unrecognised child (or adjacent group of unrecognised children) as a Custom HTML block inside it. If `holds()` does not allow `html` (`list`, `cards`, `gallery`, `table`, `form`), keep the whole container as typed in a Custom HTML block.
- **Grouping:** adjacent unrecognised sibling elements merge into one Custom HTML block, rather than creating many small blocks.
- **My components:** if a supported container has an extra class matching one of the site's saved components (`project.components`), link `props.component` so it converts cleanly.
- **Mistakes:** keep the original raw slice of typed HTML for any element affected by `unclosed`, `copyOf`, or `traced: false` (`contain.js` keeps it from breaking the built page on render/export). The summary note says what the mistake is (using `checkHtml` / `structureOf` wording) so learners can fix it on the typed page and try again.

---

## Where it lives on screen

### Before: in **This page** settings (right panel only)
Shown on a typed page when it is not empty. Hidden in lessons unless the lesson explicitly asks for it (e.g. `turnIntoParts: true` in the lesson's `tool:` block).

```text
This page   Whole site
──────────────────────────────
[ Choose image… ]  [ Choose sound… ]

You’re writing this page’s HTML.
[ Turn into parts ]
Makes a new built page and keeps this one.

Page name
[ Home                       ]
...
```

### After clicking **Turn into parts**
- The original typed page stays open and unchanged.
- The new built page (`<name> (parts)`, `menu: false`) opens beside it and becomes active.
- A calm, dismissible summary note appears at the top of **This page**:
  - Says the typed page is still there and the new page is left out of the menu.
  - Lists any Custom HTML blocks with a short reason (including the specific mistake if one caused it to stay Custom HTML, so they can fix it on the typed page and try again). Clicking an item selects that block in the outline.
  - Lists any converted `Image` that had no `alt` attribute as needing a description.
  - Offers a quick **Go back to `<typed page>`** button and **Dismiss**.

```text
Tabs:  [ Home ]  [ Home (parts) ● ]  [ + Page ]

Left (Outline):                     Right (This page):
  Page                       body   ┌──────────────────────────────────────┐
  ├─ ▾ Hero          section.hero   │ Turned Home into parts.              │
  │   ├─ Custom HTML  <h1 class…    │ Home is still here. This page isn’t  │
  │   └─ Paragraph    We meet…      │ in the navbar’s menu yet.            │
  └─ Custom HTML      <div class…   │                                      │
                                    │ 2 bits stayed as Custom HTML:        │
                                    │ • Line 2 (<h1>): has its own class   │
                                    │   (.big-title)                       │
                                    │ • Line 5 (<div>): no matching part   │
                                    │                                      │
                                    │ [ Go back to Home ]    [ Dismiss ]   │
                                    └──────────────────────────────────────┘
```

---

## Decided, and what was turned down

| Decided | Why | Turned down |
|---|---|---|
| DOM-equivalent matching, not raw text equality | Indentation, quotes and attribute order vary in hand-typed HTML | Byte-for-byte text match |
| Partly matching containers convert, keeping odd children as Custom HTML inside (where `holds()` allows `html`) | Lets learners work with the rest of the Hero/Card/Row instead of losing the whole container | All-or-nothing container conversion |
| Missing `</p>` or `</li>` converts | Optional in HTML; browsers close them cleanly and `structure.js` doesn't flag them | Keeping them as Custom HTML |
| Missing `alt` converts with empty `alt` (`decorative: ''`) and a note | Lets the image become a part while prompting for a description | Marking it decorative, or keeping as Custom HTML |
| Typed `<nav>` stays Custom HTML | Built `Navbar` is shared across every built page and generated from the page list | Turning `<nav>` into a shared Navbar |
| Button in **This page** settings only | Keeps the typing header and top bar uncluttered | Also putting it in `write-head` or the top bar |
| New page starts with `menu: false`, and the note says so | Doesn't alter the site's navbar automatically | Adding the copy to the menu immediately |
| Summary note names mistakes that kept HTML in a Custom HTML block | Learners can go back to the typed page, fix the mistake, and try again | Generic "couldn't convert" message |
| Hidden in lessons unless a lesson asks for it | Most typing lessons want students to stay in HTML | Showing it in every lesson |

---

## Five test cases (from hand-tracing)

### 1. Simple typed page
```html
<h1>My garden</h1>
<p>I grow <strong>herbs</strong> and <a href="about.html">flowers</a>.</p>
<img src="images/river.svg" alt="A river by the trees">
<h2>Jobs this week</h2>
<ul>
  <li>Water the mint</li>
  <li>Check the <em>tomatoes</em></li>
</ul>
```
- **Expected:** All parts (`Heading h1`, `Paragraph` with Markdown, `Image` `river`, `Heading h2`, `List` with two `List item`s). Zero Custom HTML blocks.
- **Also test:** `<img>` with no `alt` → converts to `Image` (`alt: ''`, `decorative: ''`) and appears in the note as needing a description; `<ul><li>One<li>Two</ul>` → converts to `List`.

### 2. Hero and a card row
```html
<section class="hero hero-centred" id="top">
  <h1>Welcome</h1>
  <p>Short intro.</p>
  <a class="button" href="#cards">See more</a>
</section>
<div class="card-row" id="cards">
  <article class="card">
    <img src="images/forest.svg" alt="Tall trees">
    <h2>Walks</h2>
    <p>Every Thursday.</p>
  </article>
  <article class="card">
    <img src="images/coast.svg" alt="Rocky coast">
    <h2>Beach</h2>
    <p>Every Friday.</p>
  </article>
</div>
```
- **Expected:** `Hero` (`layout: 'centred'`, `anchor: 'top'`) with `Heading`, `Paragraph`, `Button`; `Card row` (`anchor: 'cards'`) with two `Card`s. Zero Custom HTML blocks.
- **Also test:** a typed `<nav class="navbar">...</nav>` above the hero stays as Custom HTML.

### 3. Student's own classes
```html
<section class="hero">
  <h1 class="big-title">Space club</h1>
  <p>We meet on Fridays.</p>
</section>
<div class="callout">
  <h2>Next launch</h2>
  <p>Bring binoculars.</p>
</div>
```
- **Expected:** `Hero` containing a `Custom HTML` block (`<h1 class="big-title">Space club</h1>`) and a `Paragraph` (`We meet on Fridays.`); followed by a top-level `Custom HTML` block (`<div class="callout">...</div>`). Note lists both with reasons (`.big-title` class; no matching part for `<div>`).

### 4. Page with a mistake
```html
<h2>About us
<p>We build small sites.</p>
<section class="hero">
  <h1>Hello</h1>
  <p>Welcome
</section>
```
- **Expected:** `<h2>About us\n<p>We build small sites.</p>` stays as one `Custom HTML` block (flagged `unclosed`), and the summary note names the missing `</h2>` mistake so the learner can fix it on the typed page. `<section class="hero">` converts cleanly to `Hero` with `Heading` and `Paragraph` (`</p>` is optional).

### 5. Copied from another website
```html
<header class="site-header">
  <nav aria-label="Main"><ul><li><a href="/">Home</a></li></ul></nav>
</header>
<main class="container" style="max-width: 900px">
  <h1 data-testid="hero-title">News</h1>
  <p>Read the <a href="https://example.com" target="_blank" rel="noopener">article</a>.</p>
  <button type="button" onclick="alert(1)">Subscribe</button>
  <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>
</main>
```
- **Expected:** Grouped into **one** `Custom HTML` block, untouched. Preview continues stripping `<script>` / event handlers safely.

---

## Things to verify when building
- **Visual check of `.custom-html` inside containers:** test in a real browser that wrapping an odd child in `<div class="custom-html">` inside a **Hero**, **Row**, or **Card** does not break spacing, alignment, or colours (for example `.hero h1`, `.hero-centred`, `.row > *`, `.card`). If `.custom-html` interferes with a direct-child rule like `.row > *` or `.hero-centred`, check whether `style.css` needs `.custom-html { display: contents; }` or a targeted rule—without breaking normal Custom HTML blocks.
- **Core unit tests (`src/core/html-to-parts.js`):** test all five pages above plus round-trip verification (`pageHtml` of every converted part matches the input DOM).
- **Browser tests:** button visibility (typed page vs empty typed page vs built page vs lesson vs lesson with `turnIntoParts: true`), new page kept out of menu, summary note clicking to pick a Custom HTML block, and visual layout inside Hero / Row / Card.
