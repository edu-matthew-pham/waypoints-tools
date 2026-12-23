# Site Builder top bar: plan (23 Dec 2026)

**Agreed by Matthew (23 Dec):** the three groups and their menus, Save, Undo and Redo as plain buttons, the levels switch in the top bar, and Site
Builder first. Items marked *suggested* are advice he hasn't settled.

## Where it's up to (23 Dec 2026)
- **Done:** mock-ups of both tools' bars, agreed. Levels is on `main` (0.32.0), so nothing is in the way.
- **Built and merged:** 0.34.0, with 0.33.0's lesson panel on the left, which it was checked beside. The words "Press **New**" in Lessons 2 to 4 change on the
  tutorials `main` with it.
- **After it:** the AI button (`site-builder-design-text-plan.md`). App Builder's bar comes later.

**Why:** every button had the same weight, so what's used all the time sat beside what's used once. Site Builder had 11 controls with AI added.
App Builder has 16, some folded into a "More" menu. The two should match, so knowing one means knowing the other.

## The bar
| | Site Builder | App Builder, later |
|---|---|---|
| **Your file** | Name, **File**, Save, whether it's saved | The same |
| **Working** | Undo, Redo, **Parts** | Undo, Redo, Level |
| **Make and finish** | **Options**, Templates (later **Create**), Export website | **Options**, **Create**, Share |

| Menu | Site Builder | App Builder, later |
|---|---|---|
| **File** | New, Open, Save as (once there's a file to save beside), then the recent sites | New, Open, Recent, Save to, Other device |
| **Options** | Text in Site Builder: standard, easier reading, easier reading on cream | Screen size, Extensions, For teachers |
| **Create** | Templates, and Create with text / AI | Templates, Tutorials, and Create with text / AI |

- **Create waits for AI.** A menu with one thing in it is a wasted click, so until then, and always in a lesson or on a locked link, it's a plain
  **Templates** button. The place for AI (`[data-slot=ai]`) stays beside it.
- **Parts** is the levels switch, moved from the Add heading. It stays when you go to a typed page, so the bar doesn't jump. `&lock=1` still hides it.
- **The saved note has a fixed width,** so Undo doesn't move when the words change.
- **Keyboard:** the arrow keys move in a menu, Escape closes it and goes back to its button. Ctrl + O, S and Shift + S still work.
- **`data-do` names stay the same** (`new`, `open`, `save-as` and so on), so tests and guiding can still find them.

## It has to fit
One line at 1280 and 1366 wide, with standard text and Easier reading, with and without a lesson, and in GitHub's wider font. When there isn't room, the site's
name and the saved note get shorter first.

## What names a button that's moving
Only **New, Open, Recent, Save as** and **Easier reading** move into menus. Save, Undo, Redo, Templates and Export website keep their names and stay in view.

| Where | Says now | Needs |
|---|---|---|
| Lesson 1, steps and guiding (new version) | Save | Nothing |
| Lesson 1, teacher notes (`same-page-two-ways`, `type-your-first-page`) | "press **Open**", three times | "press **File**, then **Open**" |
| Lesson 2, one step | "Press **New**" | "Press **File**, then **New**" |
| Lesson 3, two steps and a hint | "Press **New**" | The same |
| Lesson 3, teacher notes | **Open**; "**Recent** in the top bar" | "**File**, then **Open**"; "the recent sites under **File**" |
| Lesson 4, one step | "Press **New**" | "Press **File**, then **New**" |
| Browser tests | 57 lines in 12 files, and the switch's own | A small helper opens the menu first |

The lessons are in `waypoints-tutorials`. Their words should change when this goes live, not before. App Builder's guided lessons don't point at any button that
would move there; a few name Templates and Extensions in their words.

## Decided, and what was turned down
| Decided | Why | Turned down |
|---|---|---|
| The switch is in the top bar | Matches App Builder. Matthew missed it beside Add, and it changes more than Add: Outlines, Boxes and AI too | Beside Add |
| Save, Undo and Redo stay as buttons | Used all the time, and Lesson 1 points at Save | Putting Save in File |
| Recent sites are listed in File | One click fewer than a menu inside a menu | A Recent button |
| Called Options | The right-hand panel already holds a page's settings | Settings |
| Site Builder first | Fewer lessons and tests to change, and the AI button is waiting for it | Both at once |

## Found while building
- **Guiding relied on the switch by accident.** With Add scrolled, the ring only hid because the switch covered the middle of the buttons. It now counts
  what Add's own heading covers.
- **On a tablet the bar wraps** (below 1130 wide, or 1270 with Easier reading), and menus shift to stay on the screen.
- **Messages say "Recent, in the File menu",** as there's no Recent button to look for.

## Building it
1. `src/ui/menu.js`: one menu, used by File and Options, and by Create later.
2. `src/ui/files.js` (File), `src/app.js` (the bar), `src/ui/outline.js` (the switch leaves), `src/style.css`.
3. Tests: the menus by mouse and keyboard, the switch, and the bar's height at each size above.
4. Matthew looks at it, then it's merged. The lesson words follow.
