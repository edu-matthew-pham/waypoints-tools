# Site values

> **A site is something you read and move around. An app is something you do.** You build an app by plugging in ready-made pieces, such as tables, charts, sound and instruments, and writing events that bring them to life.
>
> A site remembers what its pages share. An app remembers what only it needs.

## Where it's up to
**Step 1 is live in 0.63.0 (merged 27 Dec 2026).** Tested in Chromium. Still to try: real Safari, an iPad and a screen reader.

**Decided (Matthew, 26 Dec 2026)**
- The two builders can overlap here. The boundary was the cautious path until something justified it.
- Site Builder works by itself, without App Builder.
- It's called `Site`, as in `Site.expert`: it relates to the entire site, like Construct 3, and not to one page or screen. *Turned down:* `Store`, a Svelte word.
- What a site and an app are, as at the top of this page (27 Dec 2026).
- Build step 1, as in [the mock-up](site-values-mockup/index.html).

Everything else is *suggested*.

## Steps
| | What people can do | |
|---|---|---|
| **1. On pages** | Make values, use Show when, put `{Site.found}` in words, and set, add or subtract a plain value with an event | Built |
| **2. Apps share them** | Use `Site.found` in an app like any variable | Not approved |
| **3. Checks and sums on pages** | `### Site.found >= 6`, `### Else`, `Site.price * Site.tickets` | Not approved |
| **4. Lists, tables and loops on pages** | What an app's events can do with them | Only if a real site needs it |

## How it works
- `project.values` is the list, and `project.valuesKey` is the site's own name in the browser's storage. A part has `props.showWhen`.
- `src/core/site-values.js` has the rules, `src/site-values.js` runs on the page, `src/core/site-values-script.js` writes it for export, and `src/ui/site-values.js` is the screen.
- A value lasts until the tab closes (`sessionStorage`), or longer with **Remember between visits** (`localStorage`). If storage is blocked, it lasts for the page.
- The script runs before the page is drawn, so nothing hidden flashes up. With scripts off, everything shows.
- When a button hides itself, the keyboard focus goes to what took its place.
- A site with no values exports the same pages and CSS as before. A page with events has a few more lines in its script, as it always carries the whole of `behaviour-dom.js`.

## For step 2
- An app's remembered values are stored under the app's name only, so two sites at one address with a same-named app would mix. The site's key could go in front.
- An app starts before it connects to its page, so it has to wait briefly for the values.
- Preview's apps can't use browser storage. Site Builder would hold the values and pass them down the channel messages use.
