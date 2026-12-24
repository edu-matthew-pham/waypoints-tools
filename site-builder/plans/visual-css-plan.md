# Visual controls for CSS

> A control changes the same CSS people can see and edit. It never keeps a separate copy, and never changes something without showing it.

## Where it's up to
**25 Dec 2026** · Mock-up ready. **Waiting for Matthew: should My components keep its own Border buttons as well as the controls?** That's the last choice.
Mock-up and planning only. **No build is approved.**

**Decided (Matthew, 25 Dec)** · **Just this card** gives the card a name (a class) and writes a rule for it. *Why:* the name can be reused, and all the CSS stays in one place. *Turned down:* a style on the card itself, which can't be reused and only fits Everything.
**Decided (Matthew, 25 Dec)** · The controls show in **Layout** and **Everything**. *Why:* that's where Your CSS starts, so people can see and edit what a control writes. *Turned down:* Everything only, and Components and up.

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
| 5. CSS a control can't edit safely | [A calc()](visual-css-mockup/5-not-for-a-control.png) |
| Tablet, 1180 × 820 | [Moment 1](visual-css-mockup/tablet-1180.png) |

Its code is in `visual-css-mockup/src/`, and `build.mjs` joins it to a copy of the real `src/`. Treat it as a sketch: it has no tests in the repo.

## How it works · suggested
**1. Say what's changing.** The top line reads "Changing every “Club banner” `.club-banner` · 3 on 2 pages". **Show** draws both pages small with the banners marked, before anything changes.

**2. Change it.** Three groups: **Space**, **Border**, and **Colour and text**. Each control has a plain name with the CSS name beside it. Type a number, press the arrow keys, or drag.

**3. See the CSS.** The rule stays at the bottom of the panel. The changed line is marked, with what it was before. **Edit CSS** opens that line in the editor that's there now.

**4. Go back.** As in App Builder, a setting nobody has changed says "the usual", and **Usual** takes the line out again. One drag, or one run of arrow keys, is one Undo.

### The way in, with no CSS yet
Pick a card and the section asks **What should change?** Pointing at a choice marks those cards on the page.

| Choice | What it writes | Where |
|---|---|---|
| **Every card** · 6 on 2 pages | `.card { padding: 2rem; }` | Top of Your CSS |
| **Just this card** | Adds a class, such as `learn-card`, and writes `.learn-card { padding: 3rem; }` | End of Your CSS |

- **Nothing is written until a control moves.** Then the class, rule and line arrive together, as one Undo.
- **Why top and end:** both rules are equally strong, so the later one wins. This way one card's own rule still wins if every card is changed afterwards.
- **Why a class:** the name can be reused. Give a second card the same name and it changes too, which is the idea worth learning. It also works in Layout, where a style on the part itself isn't offered.
- **It only skips the question** when the part already has a named rule in Your CSS.

### What a control will and won't change
- It swaps one number, word or colour in the text. `border: 3px solid blue; /* was 2px */` stays one line, with its comment. *This goes further than `custom-css-plan.md`, which had shorthands read-only.*
- It leaves alone `calc()`, variables, a value for each side, a property set twice, colours such as `rgb()`, and rules inside `@media`. It shows the value and a link to the line.
- It never adds `!important`, a stronger selector or an inline style. If another rule wins, it says which and links to it, using the same check as **Why purple?** If that check can't tell, it says so.
- If Your CSS has a missing bracket, the controls wait and link to the editor.

### Style, My components or a control?
| Use | For |
|---|---|
| **Style** | The whole site's look: its colours, corners and headings |
| **My components** (Surface, Align, Border) | A quick ready-made look for saved parts |
| **Change its CSS** | An exact change to one kind of thing, or to one thing |

Style changes the variables at the top of `style.css`. A control writes a rule after them, so it wins, and that part stops following Style for that one property. **Usual** makes it follow again.
**Colour and text** has a link to Style.

## Choices for Matthew
One at a time. The third is being asked now.
1. ~~Just this card: a name, or a style on the card?~~ A name. See *Where it's up to*.
2. ~~Which sets show it?~~ Layout and Everything. See *Where it's up to*.
3. **My components has its own Border buttons.** *Suggested: keep both for now.* The control wins if they disagree, which could puzzle someone, so watch for it in the trial.

## First release · suggested
Text colour, background, text size, padding, margin, border and corners, for built pages and whole-site rules only.

**Later, on the same screen:** the box model diagram could become draggable inside **Space**. A row or card row could gain a **Layout** group with an alignment grid or column sizes. Each would still show the rule and its line.
Also later: page-only rules, hover, phone-only rules, and picking one of the site's colours as a variable.

## For whoever builds it
- **Wait for Behaviour to merge.** It plans to move the class lookup (`classUses()`) out of `css-editor.js` so both can use it. Use that for counts and names; the mock-up has its own copy. It also adds a Design and Behaviour switch: this
  belongs in Design. At `6038bb2` it hadn't changed `css-editor.js` yet, so check again.
- **Joins:** one call in `renderProps` (`ui/props.js`) and an export of `snapshot` in `ui/css-why.js`. The text edits belong in `src/core/`, with tests. No new saved format, as only Your CSS and `classes` change.
- **Settings redraws** when something changes. The mock-up puts the focus, the cursor and the scroll position back afterwards. A build should update the section in place.
- **Settle in the build:** the panel is long, as Classes and the folds sit below. In Everything, **Just this card** (a class) and the fold **Just this part** (inline) sound alike, so one needs a new name.
  Typed pages are counted, but have no controls yet.

**Checked** in Chromium at both sizes: dragging, typing, arrow keys, Tab, Undo, Usual, both choices for a card, a winning page rule, and unfinished CSS.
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
