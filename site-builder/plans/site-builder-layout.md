# Site Builder: one layout for every page

Agreed with Matthew from mock-ups on 22 Dec 2026. **Built:** the layout in 0.10.0, and the settings side in 0.21.0. Kept as the reasons behind it.

## Why it changed
It had grown one feature at a time. Matthew noticed that the code was in two places, full screen was hard to find, and Preview was away from the
page it shows.

## The layout
| | Built page | Typed page |
|---|---|---|
| **Top of the left panel** | Add, which folds up and stays on both tabs | No Add |
| **Left panel tabs** | **Outline** (can be changed), **Code** (read-only) | **Outline** (read-only), **Code** (type here) |
| **Middle** | The page | The page |
| **Right** | Settings only | Settings only |

- **`index.html` and `css/style.css` are tabs inside Code,** on both kinds of page.
- **Full screen is a button on the Code tab.** The page itself has none, as designing uses Add, the outline, the page and the settings together.
- **Preview is a button by the page tabs.** It becomes "Back to editing". Links work there, and it has tablet and phone widths.
- **The top bar is for the whole site only:** its name, File, Save, Undo, Redo, Parts, Options, Templates, Export (since 0.34.0; `site-builder-top-bar-plan.md`).
- **The tabs don't change a page** from built to typed.
- **This page and Whole site** are always at the top of the right side. Picking something shows only its own settings.

## How it behaves
- **Picking something never switches tabs.** It's marked in the outline, the page and the code.
- **The last tab is remembered,** separately for built and typed pages. They start on Outline and Code.
- **Escape leaves Preview and full screen.** In the typing box, the first Escape leaves the box and the next leaves full screen.
- **"See them"**, in the message about new CSS rules, opens Code at `style.css`.
- **Add takes up to 45% of the left panel,** then scrolls, so the outline always has room.

## Widths
35% left, at least 280 px or 21% for settings, and the rest for the page. The mock-up had 38% and 22%, but at 1366 px the page was then so narrow that
rows stacked as on a phone.

**With the lesson panel open** (280 px, folding to 40 px). Measured at 1366 × 650 with standard text, in 0.21.0:

| | Left | Page | Settings |
|---|---|---|---|
| No lesson | 478 | 571 | 287 |
| Panel open, built page | 380 | 448 | 228 |
| Panel open, typed page | 478 | 578 | none: the panel takes their place |
| Panel folded | 464 | 553 | 278 |

## What it costs
- **The outline and the code are never side by side.**
- **With Add open, about 15 lines of code fit** at 1366 × 768.
- **With the lesson panel open, rows on a built page stack** as on a phone, as they do under 544 px. Preview or folding the panel shows them side by side.
