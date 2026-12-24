# Visual controls for CSS

> A control changes the same CSS people can see and edit. It never keeps a separate copy, and never changes something without showing it.

## Where it's up to
**25 Dec 2026** · Started by Claude on `site-builder-visual-css-mockup`. Matthew asked for a mock-up. **Mock-up and planning only. No build is approved.**

**Agreed already** · Someone can write a rule, see what it does, and later use a visual tool to change that same rule ("How the two builders fit together" in `custom-css-plan.md`).
Writing, scopes and **Why purple?** are live, as 0.45.0, 0.49.0 and 0.50.0.

## Brief for the mock-up (orchestrator, 25 Dec 2026)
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
