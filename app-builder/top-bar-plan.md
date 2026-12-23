# App Builder top bar: plan (23 Dec 2026)

**Agreed by Matthew (23 Dec):** match Site Builder's three-group top bar, keep App Builder's blue brand bar, keep Save, Undo, Redo, Level and Share in view (Save, Undo and Redo as plain buttons; Share as the primary white button on the right), retire `⋯ More` (`top-overflow.js`) and wrap onto at most two lines on narrow screens (600 px and wider), and keep the menu helper local to App Builder.

## Where it's up to (23 Dec 2026)
- **Done:** mock-ups approved; built on branch `app-builder-top-bar`, merged `main` (2.9.1) in, bumped to **2.9.2**, simplified **File** menu (one `Open…` and one `Save to…` hidden until saved), fixed `:focus-visible` highlight, added immediate hover/focus tooltip on saved status, rebuilt all generated files (`index.html`, `app-player.js`, `player-shell*.html`, `checker.mjs`, `guide/index.html`, `teachers.html`).
- **Verified widths (Level 4):** 1920, 1366, 1280 → **1 line** (52 px); 760, 683, 600 → **2 lines** (78–88 px); 400 → **3 lines** (113 px). 0 px overflow and all three menus stay on screen at every width.
- **Done (`waypoints-tutorials`):** lesson and teacher-note wording updates on branch `app-builder-top-bar-words` (left on its branch for now; `playground-appbuilder/` not updated yet).
- **Next:** Matthew tries the 2.9.2 copy, then merge when he says go.

**Why:** App Builder had 16 controls in the top bar (some folded into `⋯ More`), giving everyday actions the same weight as once-per-project actions. Matching Site Builder's three groups means knowing one tool means knowing the other, and half-screen windows stay usable without a hidden overflow menu.

## The bar

| Group | Controls |
|---|---|
| **Your file** | Brand (`⚡ App Builder`), Project name, **File ▾**, **Save**, saved status (`Only in this browser` / `Saved …`, fixed flex-basis so Undo doesn't jump) |
| **Working** | **Undo**, **Redo**, **Level** (`Level: [L1…L4 ▾]`, or locked tag when `&lock=1`) |
| *(flexible gap)* | `.gap` |
| **Make and finish** | **Options ▾**, **Create ▾** (hidden when `&lock=1`), **Share** (primary button) |

| Menu | Items |
|---|---|
| **File** | `New` (or `Start again` in a lesson/sample), `Open…` (`Ctrl + O`, opens computer/drive chooser when drives are configured), `Save to…` / `Save as…` (`Ctrl + Shift + S`, shown once saved to a file or drive), `Other device`, then **Recent** apps inline (omitted when `&lock=1`) |
| **Options** | **Screen size** (radio choices: Web page, Widescreen, Phone), `Extensions` (Level 4, unlocked), `For teachers` (unlocked) |
| **Create** | `Templates`, `Tutorials`, `Create with text / AI` (Level 4, unlocked) |

- **Local menu code:** `src/ui/top-menu.js` is based on `site-builder/src/ui/menu.js` (32 lines). Note this here so any bug fix or keyboard improvement in one can be copied to the other.
- **Keyboard:** `ArrowDown`, `ArrowUp`, `Home` and `End` move within a menu; `Escape` closes it and returns focus to its button; `Tab` closes it and moves on; `ArrowDown` on a menu button opens it. `Ctrl + O`, `Ctrl + S`, `Ctrl + Shift + S`, `Ctrl + Z`, `Ctrl + Shift + Z` all work.
- **`data-ab` names stay the same** (`new`, `start-again`, `open`, `save-as`, `continue`, `extensions`, `teachers`, `templates`, `tutorials`, `ai-create`), and menu buttons use `file`, `options`, `create`. Screen size radio items use `screen-size:web`, `screen-size:wide`, `screen-size:phone`.
- **Guiding (`src/ui/tutorial-panel.js`):** when a guided target lives inside a closed `.top .menu`, the ring points at its parent menu button (`File`, `Options`, or `Create`) first.

## Narrow screens and fit
- **1366 px and 1280 px (Level 1, Level 4, guided lesson):** one line, 0 px overflow.
- **760 px, 683 px, 600 px (Level 4):** wraps onto **at most two lines**, 0 px overflow, nothing off the edge, every menu shifts to stay inside the viewport.
- **400 px:** checked and line count recorded; nothing off the edge, every menu stays on screen.

## Decided, and what was turned down

| Decided | Why | Turned down |
|---|---|---|
| Retire `⋯ More` (`top-overflow.js`) and wrap on narrow screens | Avoids menus inside a menu, removes `ResizeObserver` DOM shuffling, matches Site Builder, and keeps Save/Undo/Redo/Level/Share directly reachable in half-screen mode | Keeping `⋯ More` below ~1100 px |
| Keep `src/ui/top-menu.js` local (based on `site-builder/src/ui/menu.js`) | Only ~35 lines; each tool has its own `ui/dom.js`; avoids coupling `site-builder/` or `shared/` | Moving `menu.js` into `shared/` |
| Keep App Builder's blue brand bar | Preserves App Builder's visual identity while adopting Site Builder's grouping, menu structure, and button hierarchy | Switching App Builder to a white bar |
| `waypoints-tutorials` wording on its own branch | Lesson pages run `playground-appbuilder/`, so wording and the vendored copy must change together later | Editing `waypoints-tutorials` `main` now |

## Building it
1. `src/ui/top-menu.js`: dropdown menu button + item helpers (based on `site-builder/src/ui/menu.js`).
2. `src/app.js`, `src/style.css`, delete `src/ui/top-overflow.js`.
3. `src/ui/tutorial-panel.js`: point at the parent menu button when a target is inside a closed `.top .menu`.
4. `guide-src/guide.yml`, `tools/teachers-page.mjs`, in-app messages (`src/app.js`, `src/ui/share-dialog.js`, `src/ui/ai-create-dialog.js`), then `npm run build`.
5. Browser tests: update `tests/browser/helpers.mjs` and affected tests; add menu keyboard/mouse tests and width checks at 1920, 1366, 1280, 760, 683, 600 and 400.
6. Run `npm test` and browser tests, push `app-builder-top-bar`, and push `waypoints-tutorials` wording branch.
