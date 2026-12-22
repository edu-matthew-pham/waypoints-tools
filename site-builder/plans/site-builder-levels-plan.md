# Site Builder levels: plan (23 Dec 2026)

**Agreed by Matthew:** the four sets, their names, the switch beside Add, both kinds of page at every level, and a place for an AI button.

## Where it's up to (23 Dec 2026, 9:40 am)
- **Done:** `src/core/levels.js` (the sets, what each offers, and what the address and lesson ask for) and `tests/levels.test.js`, on the
  branch `site-builder-levels`, with `main` at 0.31.0 brought in. Nothing on screen has changed.
- **Next:** *Left to do*, at the end of this plan. Start with Add and its switch.
- **Waiting on Matthew:**
  1. Which assistant builds the rest. Only one should work on this branch at a time.
  2. Another card, list item or column inside something already on the page: offered in every set? Built as yes. See question 3 below.
- **Before merging:** Matthew sees it first.

**Why (Matthew):** a lesson link shows only what that lesson needs, and people move up over time.

## The four sets
On screen they go by name, not number. Each set adds to the one before.

| | Adds these parts | Also shows |
|---|---|---|
| **1 Basics** | Heading, Paragraph, Image, List, Link, Button | |
| **2 Components** | Navbar, Hero, Card row, Text section, Gallery, Footer, App | My components, Outlines |
| **3 Layout** | Table, Form, 2 columns, 3 columns, Picture + text | Boxes, Box model, Put in a row |
| **4 Everything** | Custom HTML | Anything not placed yet, and a place for an AI button |

- **At every level:** typed pages, pages, Style, Code, Preview and its widths, uploads, sounds, Templates, Save and Export.
- **Dragging works the same in every set.**
- **AI button:** only its place is part of this job, not the button. It shows only at Everything, and never in a lesson or on a locked link, as in App Builder.
- **Events on a page** aren't built. When they are, they can go in Everything or get their own set.

## The switch
- **Where:** on the Add heading's row, "Parts shown: Basics". It takes no extra height and nothing from the top bar. It isn't on typed pages, as it
  changes nothing there.
- **The lesson sets it:** `level: 2` beside `name: site-builder` in the lesson's `tool`, or `?level=2` in the address. Learners can still change it.
  `&lock=1` hides the switch.
- **The plain address shows everything,** and so does New there. New in a lesson goes back to the lesson's set.

## Compared with App Builder
| | App Builder | Site Builder |
|---|---|---|
| **Same** | A lesson link sets it, there's a switch, the plain address shows everything, `?level=` and `&lock=1`, and nothing already made is hidden or removed | The same |
| **Different: place** | Top toolbar | Add's heading, as the top bar is nearly full |
| **Different: name** | "L2: Conditions" | "Components", as "Level 1" is a heading's setting |
| **Different: kept** | In the app's file | In the browser. Opening a site never changes what's offered, and the saved file stays the same |
| **Left out for now** | A lesson can list its own exact blocks (`allow`) | No lesson needs it yet |

## Three questions, answered
1. **"Level 1" already means the main heading.** Never say "level" for the sets on screen. Only whoever makes the link sees the number.
2. **Typed and built pages: limit neither.** Both can be made in every set. A set only changes what Add offers on built pages. Typed HTML always
   works, whatever tags it uses.
3. **A site with parts above its set works fully.** They show, and can be changed, moved, copied, saved and exported. They just can't be added new,
   from Add or from the **+** between things. *Suggested while building:* another card in a card row that's already there, another list item, or
   another column in a row counts as changing it, so those are offered in every set.

## Lessons
None of them has a `level` yet.

| Lesson | Set | Needs more than it shows? |
|---|---|---|
| 1 Same page, two ways | Basics | No |
| 2 What's inside a component? | Components | No |
| 3 Your page | Layout | No. At Components it would be missing 2 columns, which it suggests |
| 4 One change, whole site | Components | No |

Lesson 4 shows less than Lesson 3, as the link gives only what's needed.

## Decided, and what was turned down
| Decided | Why | Turned down |
|---|---|---|
| Four sets | Events on a page aren't built, so a set for them would be empty | Five sets, with one for behaviour |
| Basics has six parts to add | Lesson 1 builds a page from parts as well as typing one | Basics as typed HTML only |
| Names on screen, not numbers | "Level 1" is already a heading's setting | "L2: Components", as App Builder does |
| The switch is on Add's row | It changes only what Add offers, and the top bar is nearly full | The top bar, as App Builder does |
| The set is kept in the browser | Opening a site never changes what's offered, and saved files stay the same | Keeping it in the saved file, as App Builder does |
| Dragging is the same in every set | Dragging never makes a new row (only Put in a row does), so there's nothing to hide | Dragging side by side only from Layout |
| Only a place for the AI button, at Everything | Same as App Builder | Building the button in this job |

## Left to do
- Join it to the screen: `src/ui/outline.js` (Add and the switch), `src/ui/preview.js` (**+**, Outlines and Boxes), `src/ui/props.js` (Box model, Put in a row).
- `src/lesson-steps.js` reads `level`.
- One line in each lesson, in the tutorials repo.
- **Watch the guiding:** its ring goes round the first set of Add buttons (`.add .tiles`). Run `tests/browser/lesson-guide.test.mjs`.
- Every new part must be given a set. A test on the branch fails if one is forgotten.
