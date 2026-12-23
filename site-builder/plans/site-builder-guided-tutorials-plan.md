# Site Builder: guided tutorials (updated 23 Dec 2026)

| Part | Status |
|---|---|
| Lesson link, starter, the lesson panel | Live, 0.24.0 to 0.26.0 |
| Ticks, Check my work, progress in the saved file | Live, 0.28.0 |
| Guiding, for Lesson 1's *Build your page* | Live in the tool since 0.30.0. The lesson's side is merged but not published |
| Guiding for the other steps | **Next. Matthew says when** |
| Link tests | Agreed, not started |

## What lessons here are for
**Building.** A lesson in Site Builder teaches making and changing pages. Planning a website is a different skill: a lesson can show a finished plan and use it, but learners plan
their own on paper or in class, not in the tool (Matthew, 23 Dec 2026; rule T27 in `roadmap/rules.md`, waypoints-tutorials). So don't add forms to fill in to the lesson panel.

## The lesson panel
- **A link opens the lesson:** `?lesson=code/<course>/<lesson>` for a published one, `?tutorial=<address of lesson.md>` for one that isn't. The starter is
  already open, so there's no pasting.
- **One set of words (Matthew):** the panel shows the website lesson's own text, so write it once to work in both. A step done in the tool can't
  refer to one the panel leaves out.
- **Only the steps done in the tool.** Predictions and paper steps stay on the website, so step numbers differ between the two. A step with two or more
  `###` tasks shows as a step each.
- **Each lesson has its own site, step and ticks** in the browser, apart from your own site. **Start the lesson again** puts the old work in Recent first.
- **It's never over anything.** It takes the settings' place on a typed page, sits beside them on a built one, and folds to a strip.
- **Words (Matthew):** be concise and show what to do visually, with some context around it. People shouldn't have to read a lot to unpack a
  series of steps. This is an intent to judge by, not a word limit. Examples: `roadmap/site-builder-lessons.md` in the tutorials repo.

## Ticks
1. **They read the site, never the screen,** so any way of getting there counts.
2. **Pages are found by kind, not name:** typed or built.
3. **They stay once earned.** A later step may ask people to break what an earlier one asked for.
4. **"Was, then is":** something done and then put back is noticed only while its own step is open (`in-order`).
5. **They wait for a pause in typing.**
6. **Next always works.** Nothing is scored or sent.
7. **The line at the bottom says what's left,** one thing at a time: where to look, not the answer. It replaced **Check my work** (23 Dec 2026), as an unfinished step looked like a box to tick.
   `did:` notices what the site can't show: Preview, coming back, Save, Style, Code and Outline, while that step is open. `ask: 2` asks the step's own question as part 2, and messages about the code wait for the answer.
   `part: 2` on a check gives that numbered part its own ✓. `own: true` leaves out the words a new thing comes with. `{count}` in `say` is how many there are so far.
8. **A step with nothing to check** has a box to tick by hand. That suits looking and comparing.

The words a lesson can use are at the top of `src/core/lesson-checks.js`. Lesson 1 is the example. **Lessons 2 to 4 have no checks yet,** so every step in
them is ticked by hand.

**What a tick can't tell:** whether the words are any good, or whether someone looked before moving on.

## Guiding
An orange ring goes round the place for the part of the step they're on, and that part is lit in the panel. **Guide** in the panel turns it off, and it
stays off.

**Matthew's rules,** from what went wrong in App Builder:
- **One step first, shown to him before the others.** He has seen *Build your page* and is happy with it.
- **The lesson says what to light up.** The tool doesn't work it out.
- **Explicit, or off** (23 Dec 2026): one thing at a time, with a `label` saying what to do. This replaced ringing all the Add buttons, which left him not knowing why they were lit. Where finding the answer is the point, leave the guide out.
- **Only point.** Never change anyone's work, scroll the screen or lock anything.
- **If there's nothing sensible to point at, show nothing.**
- **Test it with a pretend learner who wanders off:** another page, Preview, Undo, a folded panel, Add scrolled out of view.

**How a lesson says it,** from *Build your page* (shortened):
```yaml
guide:
  - { part: 1, page: built, at: + Page, until: made }
  - { part: 1, page: built, at: [Page name, This page], until: named }
  - { part: 2, page: built, at: Add, until: [{ has: img }, { has: ul }] }
  - { part: 3, page: built, at: [Level, Outline rows], until: [{ has: h1 }] }
```
- The place names are in `src/core/lesson-guide.js`. Add one when a lesson needs it.
- `at` can list a few places. The first one that's on the screen gets the ring.
- Nothing is remembered. The part they're on is read from the site each time, so Undo just works.

**Why no locks:** these steps ask people to look around, go back and compare, and there's often more than one right move. App Builder's lock suits it because
each move there usually has one right control. *Suggested:* add a lock only where beginners are seen to get lost.

**For the next steps** (*suggested*):
- Looking steps, such as *Lose a closing tag* part 2, need care: once the Outline is open, the ring shouldn't hurry people on before they've looked.
- Steps with no numbered parts don't need guiding.

## Link tests
**Why:** a tick can say a link is there, but not that it works.
**What:** a new kind of check that starts on one page, follows the links, and says whether a visitor can reach another, such as from Home to Club times.
- It goes in `src/core/lesson-checks.js`, so Lesson 1 doesn't change. `src/core/pages.js` already works out where links go, and counts a link only if it
  would work in the exported site.
- **"No broken links" isn't enough:** it also passes with no links at all.
- **Links only, to start with.** Forms only pretend to send, and an embedded app can be tested in App Builder.
- **Have it ready before the first lesson with links between pages.**
- *Suggested, to discuss and mock up first:* learners write their own. "Someone new wants to find out when the club meets. Can they?"

## Later ideas
- Starter HTML in a link (`#code=`), with no lesson.
- A site map: pages, with arrows for links, drawn from the site.
- A tick for a typed page with no mistakes. An empty page passes, so pair it with something the page must have.
