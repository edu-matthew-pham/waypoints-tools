# Visual controls for CSS

> A control changes the same CSS people can see and edit. It never keeps a separate copy, and never changes something without showing it.

## Where it's up to
**31 Dec 2026** · **PR 1 (Stages 1 + 2) merged and live from `site-builder-visual-css` (Site Builder 0.76.0, format v28):** extended `core/css-edit.js`, added `core/css-controls.js` and `core/component-looks.js`, moved My components' Surface/Align/Border into Your CSS with v26/v27→v28 migration and per-rule Preview safety. GitHub run 52852472078 on 43e30dc6 passed all six jobs. Pre-merge review found two gaps: duplicate managed declarations could be replaced, and turning off a look could remove hand-edited declarations. Both have regression tests and small fixes; Plan it first merged first as 0.75.0 / v27, so this branch now includes it, with 0.76.0 / v28 and a test for migration of a saved plan alongside component looks. The fresh full run [52876785362](https://github.com/edu-matthew-pham/waypoints-tools/actions/runs/52876785362) passed on `9a6ec4c2` (all six jobs, 387 local unit tests). The newer main commit `4c32e593` changes notes only, which are incorporated before merging. PR [#125](https://github.com/edu-matthew-pham/waypoints-tools/pull/125) fast-forwarded `main` to `4d969915`. [Publish site 52877553207](https://github.com/edu-matthew-pham/waypoints-tools/actions/runs/52877553207) and [main CI 52877553205](https://github.com/edu-matthew-pham/waypoints-tools/actions/runs/52877553205) passed. Live HTML matched the built file byte for byte, and the live editor opened without changing the saved project. Real Safari/tablet/phone and screen reader checks are still outstanding. **PR 2 (Site Builder 0.77.0: Visual controls + Any property + Inline style rename)** passed all 6 GitHub CI jobs ([run 52888172009](https://github.com/edu-matthew-pham/waypoints-tools/actions/runs/52888172009)) on `4f7acc42` and merged to `main` (no saved format change, stays format 28).

**Decided (Matthew, 31 Dec)** · **Rename the Everything inline-style fold from "Just this part" to "Inline style",** keeping "Every card" / "Just this card" for the visual controls (in PR 2). *Why:* "Just this card" and "Just this part" sit next to each other and sound alike.
**Decided (Matthew, 31 Dec)** · **Two PRs:** PR 1 = Stages 1 + 2 (core helpers + My components → Your CSS, format v27), PR 2 = Stages 3 + 4 (Visual controls + Any property). Build in `core/css-edit.js` compatibility, `class-style.js` linked-variable preservation, and skipping "Every container" for bare-div `container`s.

**Decided (Matthew, 25 Dec)** · **A rule shows as one table,** with a row for each line of CSS and the same CSS as text underneath. Any CSS property can go in it, with a control where one suits and a text box for the rest. *Why:* editing the table is editing the CSS, and any property fits. *Turned down:* three groups, Space, Border, and Colour and text, which only had room for some properties.
**Decided (Matthew, 25 Dec)** · **Any property** is only in **Everything.** Layout has buttons for the common ones. *Why:* it may be a lot for beginners. *Turned down:* showing it in both.
**Decided (Matthew, 25 Dec)** · **Just this card** gives the card a name (a class) and writes a rule for it. *Why:* the name can be reused, and all the CSS stays in one place. *Turned down:* a style on the card itself, which can't be reused and only fits Everything.
**Decided (Matthew, 25 Dec)** · The controls show in **Layout** and **Everything**. *Why:* that's where Your CSS starts, so people can see and edit what a control writes. *Turned down:* Everything only, and Components and up.
**Decided (Matthew, 25 Dec)** · **One way of writing CSS at every level, with the CSS itself introduced later.** My components' Surface, Align and Border buttons will write ordinary rules into Your CSS, like the controls. *Why:* otherwise learners
almost learn a fake way that CSS works. *This replaces* "keep both for now", chosen earlier the same day. How is in *One way of writing CSS*, below, and is suggested.

**Suggested by Matthew, 25 Dec** · A guided tutorial makes the connection between the buttons and the CSS, so the panel doesn't explain it. What that needs is in *What a guided lesson would need*, below.

**Agreed already** · Someone can write a rule, see what it does, and later use a visual tool to change that same rule ("How the two builders fit together" in `custom-css-plan.md`).
Writing, scopes and **Why purple?** are live, as 0.45.0, 0.49.0 and 0.50.0.

## The mock-up
Download [index.html](visual-css-mockup/index.html) and open it. It's the real Site Builder 0.50.1 with one new section, **Change its CSS**, so everything around it works too. The dark strip jumps to
each moment and starts it afresh. It keeps nothing and can't touch real saved sites.

| Moment | Picture |
|---|---|
| 1. Changing a rule that's there | [Border made thicker and teal](visual-css-mockup/1-change-a-rule.png) |
| 2. Starting with no CSS | [Which ones?](visual-css-mockup/2-which-ones.png) · [The new rule](visual-css-mockup/2-new-rule.png) |
| 3. What else changes | [3 banners on 2 pages](visual-css-mockup/3-what-else-changes.png) |
| 4. A change that doesn't show | [Another rule wins](visual-css-mockup/4-does-not-show.png) |
| 5. Any other CSS | [A calc() and letter-spacing](visual-css-mockup/5-any-other-css.png) · [The unit menu](visual-css-mockup/5-units.png) |
| 6. Buttons first, CSS later | [Border: Show in Components](visual-css-mockup/6-components.png) · [The same rule in Layout](visual-css-mockup/6-layout.png) |
| 7. After a hand edit | [Your own border](visual-css-mockup/7-hand-edit.png) |
| Tablet, 1180 × 820 | [Moment 1](visual-css-mockup/tablet-1180.png) |

Its code is in `visual-css-mockup/src/`, and `build.mjs` joins it to a copy of the real `src/`. Treat it as a sketch: it has no tests in the repo. It doesn't move older sites across: that's described below, not built.

## How it works · suggested
**1. Say what's changing.** The top line reads "Changing every “Club banner” `.club-banner` · 3 on 2 pages". **Show** draws both pages small with the banners marked, before anything changes.

**2. Change the table.** The rule is shown as a table with one row for each line. How each row gets its control is in *Which control a row gets*, below.

| Property | Value |
|---|---|
| `border` | A number, its unit and a slider, then a choice of line, and a colour |
| `padding` | A number, its unit and a slider, or a text box when it's something like `calc(1.5rem + 1vw)` |
| `text-align` | A list to choose from |
| `box-shadow` | A text box |

- **Under the table** are buttons for the common properties that aren't in it yet, then, in Everything, **Any property**, with suggestions. **Enter** or **Tab** after the value adds the row and gets ready for the next one.
- **Adding a common property changes nothing at first.** It starts at the size or colour the part has now, and the slider changes it from there. *Two exceptions:* a part with no border gets a thin black one, and a see-through part gets a white background.
- **× takes a row out,** and the part goes back to how it was.
- **Lines copied from somewhere else** can be pasted into **Any property**, several at once.
- **Each property's name** opens its page on MDN, the web's usual reference.

**3. Or type the CSS.** The same rule is at the bottom as text. Type there and the table follows; change the table and the text follows. The last line changed is marked, with what it was before.
While the text is half-typed the table waits. **See all of it** opens the whole of Your CSS.

**4. Go back.** One drag, or one run of arrow keys, is one Undo.

**What it borrows.** Webflow has controls for common styles and a separate place for any other property. Here they're one table, so the same thing can't be set in two places. This is from its
[help page](https://help.webflow.com/hc/en-us/articles/33961265610259-Custom-CSS-properties-and-values), not from using it.

In Layout, a property typed or pasted into the CSS text still gets its row. Only the box for adding one is missing.

### Which control a row gets
A control where one suits and a text box for the rest is decided. How it's worked out is suggested.

Nobody has to choose a control for each property. CSS has a published grammar that says what each property takes, and Site Builder already includes a copy in `css-tree`, the code that reads Your CSS. So the table asks it:

| It takes | The row shows | Such as |
|---|---|---|
| A size | A number and a unit | `padding`, `height`, `letter-spacing` |
| A colour | A swatch and its name or code | `color`, `outline-color` |
| Only certain words | A list | `text-align`, `position` |
| A plain number | A number | `font-weight`, `line-height` |
| Anything else, or a mixture | A text box | `box-shadow`, `transform` |

- **Then it looks at the value.** If the value there doesn't fit the control, such as `padding: 1rem 2rem`, the row is a text box. So nothing is lost, and every property works.
- **A slider is an extra,** only where there's a sensible least and most: spacing, borders, corners, text size, letter spacing, widths and `opacity`. That short list is written by hand.
- **Also by hand:** the plain words under common names, shorter lists where the full one is long (`display`), and `border`, which is three things on one line.
- **How far it goes:** of the 521 properties in that grammar, about four in five get more than a text box. A property too new to be in it gets a text box.

### Sizes: a number and a unit · suggested
*Matthew's idea, 25 Dec:* choose `rem`, `vw` and so on from a menu, with an expression as the special case.

| Unit | Its words in the menu |
|---|---|
| `rem` | Grows if the reader picks bigger text |
| `px` | Always the same size |
| `em` | Grows with the text around it |
| `vw` | A share of the screen's width |
| `%` | A share of the space it's in |
| **expression** | Mix units, such as `calc(1rem + 2vw)` |

- **Each row lists only the units that suit it.** Padding has `rem`, `px` and `vw`; a border has `px` and `rem`. A unit the person already typed is always kept in the list.
- **Changing the unit keeps the size the same** at that moment, so nothing jumps. It's one Undo. With `vw`, that means at the width of the page on screen now.
- **Expression** turns the row into a text box, starting from the size that was there, such as `calc(2rem)`, ready to add to. `calc()` written by hand opens this way, and isn't touched until it's changed.
- **Going back** from an expression to a unit works out its size now. If it can't, as with a `%` mixed in, it says so and changes nothing.
- **A border** has no expression in its menu, as it shares its line with two other values. It can still be typed in the text.

### The way in, with no CSS yet
Pick a card and the section asks **What should change?** Pointing at a choice marks those cards on the page.

| Choice | What it writes | Where |
|---|---|---|
| **Every card** · 6 on 2 pages | `.card { padding: 2rem; }` | Top of Your CSS |
| **Just this card** | Adds a class, such as `learn-card`, and writes `.learn-card { padding: 3rem; }` | End of Your CSS |

- **Nothing is written until a property is added.** Then the class, rule and line arrive together, as one Undo.
- **Why top and end:** both rules are equally strong, so the later one wins. This way one card's own rule still wins if every card is changed afterwards.
- **Why a class:** the name can be reused. Give a second card the same name and it changes too, which is the idea worth learning. It also works in Layout, where a style on the part itself isn't offered.
- **Saved components go in between:** every card, then a saved component, then just this card. So the more particular one wins.
- **It only skips the question** when the part already has a named rule in Your CSS.

### What the table will and won't change
- A control swaps one number, word or colour in the text. `border: 3px solid blue; /* was 2px */` stays one line, with its comment. *This goes further than `custom-css-plan.md`, which had shorthands read-only.*
- Anything a control can't change safely gets a text box with the whole value: `calc()`, variables, a value for each side, or colours such as `rgb()`. A property set twice shows as two rows.
- A value that isn't finished, such as `calc(2rem`, isn't written until it is. A value the browser doesn't know gets a message. Nothing that loads a file or web address can go in the table.
- Rules inside `@media` aren't shown. They're in the text.
- It never adds `!important`, a stronger selector or an inline style. If another rule wins, it says which and links to it, using the same check as **Why purple?**
- If Your CSS has a missing bracket, the table waits and links to the editor.

### Style, My components or a control?
| Use | For |
|---|---|
| **Style** | The whole site's look: its colours, corners and headings |
| **My components** (Surface, Align, Border) | A quick ready-made look for saved parts. From Components up, and written in the same rule as a control |
| **Change its CSS** | An exact change to one kind of thing, or to one thing |

Style changes the variables at the top of `style.css`. A control writes a rule after them, so it wins, and that part stops following Style for that one property. Taking the row out makes it follow again.
There's a link to Style under the table.

## One way of writing CSS · suggested
**Today** there are two. The buttons save a choice, such as `border: 'yes'`, and Site Builder writes the CSS from it each time (`componentCss` in `core/components.js`). Your CSS is text the person owns.
So a button and a control could disagree about one border.

**Instead,** both change the same rule in Your CSS, and the saved choice goes away. **Border: Show** writes this, and moving the border control changes that line:

```css
/* My component: Club banner */
.club-banner {
  border: 1px solid var(--line);
  padding: 1.5rem;
  border-radius: var(--radius);
}
```

| Set | What people see |
|---|---|
| **Components** | The buttons, as now. The rule can be read in **Code**, as now, but there's no editor or controls yet |
| **Layout and Everything** | The same buttons, now beside the controls and Your CSS. The rule they've been making is already there to open |

**Which button is on** is read from the rule, never saved separately. **Border: Show** is on when the rule has exactly that line.

### When someone has edited the rule by hand
Say the rule now has `border: 3px solid blue`.
- **No Border button is on.** In its place it says "Your own: `3px solid blue`". Surface and Align still work as usual.
- **Pressing a button replaces only the lines it's about,** here the `border` line. The message says what was replaced, and Undo brings it back. Everything else in the rule stays, comments too.
- **Turning a look off** takes out only lines that are still exactly what the button wrote. A padding someone changed stays.
- **If it can't be changed safely,** such as unfinished CSS or a border set twice, the buttons wait and say why. In Components they say to choose Layout to fix it.

### What a guided lesson would need
The panel stays plain: the buttons and the rule are there, with no added words about how they're connected. A lesson can ask someone to press **Border: Show** in Components, then open Layout and find the line they made.
Lessons can't point at that yet. *Suggested, when a lesson is planned:*
- **New places to ring** (`PLACES` in `core/lesson-guide.js`): the Border buttons, the **Parts** menu, the rule at the bottom of the panel, and **Your CSS**.
- **New checks** (`core/lesson-checks.js`): a rule has a certain line, such as `.club-banner` has `border`, and **Parts** has been changed to Layout. Today's checks look at the page, not at Your CSS.
- **A way to change set partway.** A lesson has one `level:` for the whole lesson. Either the learner changes **Parts** as a step, which works if the lesson isn't locked, or a second lesson starts in Layout with their site from the first (`from:` does this now).

### Moving saved components across
When an older site opens, each component's rule is copied, exactly as Site Builder writes it now, to the top of Your CSS, in the same order. Then the saved choice is dropped.
- **It should look the same,** because `style.css` comes out the same. I compared the file before and after for every kind of component and every mix of buttons, with and without CSS of the person's own: 378 cases, all identical.
- **One difference:** a saved component that nothing uses leaves its rule out of `style.css` today. Afterwards the rule is there, but matches nothing.
- The saved format goes up by one, so an older copy of Site Builder can't open the new file. The file on the person's computer doesn't change until they save.

### What else has to change with it
- **Your CSS would appear in Components,** because it shows whenever a site has any. There, show it only if it holds something the buttons didn't write.
- **One unsafe line hides all of Your CSS in Preview** today, such as a `url()`. That would now take the buttons' looks with it. Leave out only the unsafe rule instead.
- **Pause my CSS** would pause these looks too. That's honest, as they're now the person's CSS, but the button should say so.
- **Renaming a component** changes its class only while the site has no CSS. Sites with a look will now have some, so the class keeps its first name. The panel already shows that name.
- **Deleting a component** takes its rule out only if it's still just what the buttons wrote. Otherwise the rule stays.
- **Style stays as it is.** It changes the variables at the top of `style.css`, which is a real way CSS works, and the rules above use them.

## First release · suggested
**Two steps, each merged on its own.** First the buttons write into Your CSS and older sites move across, with nothing new on screen. Then the controls. It makes the job bigger, but doing it the other way round would mean two ways at once.

The table, with buttons for text colour, background, text size, padding, margin, border and corners, and **Any property** in Everything. For built pages and whole-site rules only.

**Much later,** a bigger tool can be a better control for its own row. Matthew's idea is a box model viewer, where margin and padding are dragged. Others could be an alignment grid for `justify-content` and `align-items`, and column sizes for `grid-template-columns`.
There's no order for these yet. Also later: page-only rules, hover, phone-only rules, and picking one of the site's colours.

## For whoever builds it
- **Wait for Behaviour to merge.** It plans to move the class lookup (`classUses()`) out of `css-editor.js` so both can use it. Use that for counts and names; the mock-up has its own copy. It also adds a Design and Behaviour switch: this
  belongs in Design. At `6038bb2` it hadn't changed `css-editor.js` yet, so check again.
- **Joins:** one call in `renderProps` (`ui/props.js`) and an export of `snapshot` in `ui/css-why.js`. The text edits belong in `src/core/`, with tests. The controls need no new saved format, as only Your CSS and `classes` change. Moving My components across does.
- **Which control:** `kindOfValue()` and `words()` in the mock-up's `controls.js` ask `css-tree`'s `lexer`. Move them to `src/core/`, with tests. It adds almost nothing to `index.html`, as the grammar is already in it.
- **Changing to or from `%`** is worked out from the parent's width. In a grid it's the width of the cell instead, which the mock-up doesn't handle.
- **Settings redraws** when something changes. The mock-up puts the focus, the cursor and the scroll position back afterwards. A build should update the section in place.
- **Settle in the build:** the panel is long, as Classes and the folds sit below. In Everything, **Just this card** (a class) and the fold **Just this part** (inline) sound alike, so one needs a new name.
  Typed pages are counted, but have no controls yet.

**Checked** in Chromium at both sizes: dragging, typing, arrow keys, Undo, taking rows out, adding and pasting properties, typing in the CSS, half-typed values, both choices for a card, a winning page rule, the My components buttons, changing units there and back, and which control 23 different properties get.
**Not tested:** learners, Safari, a real tablet, a screen reader, very long style sheets, and the full suite, as nothing in the tool changed.

## Brief for the mock-up · done
<details>
<summary>The orchestrator's brief, 25 Dec 2026</summary>

**For** Gemini on Neon, in a new chat. **Make** a clickable mock-up Matthew can judge, and turn this file into a short plan. Don't change `src/`, `event-core/` or App Builder.

**Start from what's been worked out.** Read these parts of `custom-css-plan.md`: *How the two builders fit together*, *Visual styling after the first release* (with its suggested screen)
and *Why purple?*. That screen is a starting point, not a decision. Then try the live CSS tools in Site Builder: **Your CSS**, **Classes**, **Write a rule**, **Just this part** and **Why purple?**

**What the mock-up has to answer:** can someone who doesn't know CSS change how a card looks with a control, see which line of CSS changed, and tell what else on the site changed with it?

**Show these moments,** at 1366 × 768, with the real Site Builder around them:
1. **Changing a rule that's there.** Pick a banner that uses `.club-banner`, and change its border width and colour. The CSS line changes as they do it.
2. **Starting with no CSS.** Pick a card nobody has styled, and give it more space inside. Where does the new rule go, and how do they choose between this card and every card?
3. **What else changes.** "3 banners on 2 pages", with a way to see them before changing anything.
4. **A change that doesn't show,** because another rule wins. Use what **Why purple?** already knows.
5. **CSS a control can't edit safely,** such as `calc()` or a variable. Show the value, and a way to the line in the code.

Moments 1 and 2 need to be clickable. Pictures are enough for the rest. Add one view at tablet width, 1180 × 820.

**Moment 2 is the gap in the earlier thinking.** It only edits rules that exist, so people would have to write CSS before a control could help them. Matthew wants learners to understand how CSS works
without having to type it all by hand. Suggest a way in.

**Keep the first release small.** *Suggested:* text colour, background, text size, padding, margin, border and corners. Draggable box model, flexbox and grid editors come later: say in a
line or two how the same screen would make room for them.

**Keep to these**
- One source. The control edits the CSS text itself, and one change is one Undo.
- Never add `!important`, a stronger selector or an inline style just to make a change show.
- Keep the person's units and comments. Don't flatten a shorthand or a variable into pixels.
- **Style** (looks, colours, corners) already changes things across the site. Say when someone should use Style and when a control, so there aren't two confusing ways to do the same thing.
- Everything works by keyboard and by typing a number, not only by dragging.
- Look at how App Builder's design settings group and reset things, and match it where it fits.
- *Suggested:* offered from Layout up, where Your CSS starts. **Matthew hasn't decided this yet.**

**How to work**
- Branch `site-builder-visual-css-mockup`, from `main`. Push when you start, after each piece, and when you stop to ask something. Keep "Where it's up to" current.
- Put the mock-up in `site-builder/plans/visual-css-mockup/`. Skip the full test suite, as nothing in the tool changes.
- The Behaviour chat (`site-builder-behaviour`) is changing the workspace and `src/ui/css-editor.js`. Read its plan, and say what a build here would need from it. A build waits until that merges.

**When it's ready,** give Matthew the mock-up and only the choices that are really his, one at a time, each with your suggestion. Then stop. The build gets its own brief.

</details>
