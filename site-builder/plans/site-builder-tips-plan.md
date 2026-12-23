# Site Builder: Accessibility tips plan

## Where it's up to
**Merged in 0.36.0 (23 Dec 2026).**
- Core (`src/core/tips.js` + `tests/tips.test.js`) and built-page UI (`src/ui/tips.js`, wired into `panels.js`, `props.js`, `app.js`, `lesson-steps.js`, `style.css`, plus `tests/browser/tips.test.mjs`) are live.
- Clicking or pressing Enter on a tip unfolds its part in Outline and puts the cursor straight into the matching Settings box.
- Typed-page tips (empty links/buttons and unlabelled form boxes alongside `check.js`) are planned below, not built yet.

---

## Goal
Give students calm, friendly accessibility tips as they build — saying **what to do**, never what's wrong, and never marking or blocking anything.

---

## Decisions (with reasons and what was turned down)

1. **Four tips on built pages (`src/core/tips.js`):**
   - **Link or button with no words** (including blank inline Markdown links in paragraphs/list items): *"Add words to this link so people know where it goes."* / *"Add words to this button so people know what it does."*
   - **Form box with no label:** *"Add a label to box N in this form so people know what to type."* (or *"each box"* if more than one).
   - **Skipped heading levels** (after an earlier heading, so a new page starting with default Level 2 stays quiet): *"Use Level N here: heading levels show what belongs under what, not how big the words are."*
     - *Turned down:* suggesting a "smaller text" setting, because Site Builder doesn't have a per-heading size control.
   - **Picture with no description** (unless *Just decoration* is ticked): *"Describe what this picture shows, or tick “Just decoration”."*
   - **Left out:** colour contrast, because `src/core/looks.js` already guarantees readable text contrast and `props.js` already explains a low-contrast main colour under the picker.

2. **Where they appear — both Outline strip and Settings (`src/ui/tips.js`):**
   - **Foldable `💡` strip at the bottom of Outline** (open by default when there are tips; hidden completely at 0 tips; scrollable after ~3 rows). Clicking or pressing Enter on a tip picks that part (unfolding its card/gallery/hero if folded), opens its Settings, and puts the cursor directly into the matching Settings box (`alt`, `text`, `level`, or the first blank form label).
   - **Inline `💡` line at the top of Settings** for the picked part, clearing live as the student fixes it without losing focus.
   - **Same calm style as App Builder** (`sheet-hints.js` / `.ev-tip`): muted text, `💡` icon, never red/`⚠`, never in the top bar.
   - *Turned down:* top-bar badge (clutters the bar and feels like a mark); Settings-only (hides tips inside folded cards/heroes); Outline-only (loses the hint while editing the field); starting folded (beginners rarely click a folded bar to discover tips, and a clean page already takes 0 px).

3. **Toggle to hide (`Options` + `Hide` button):**
   - On by default, remembered in `localStorage` (`site-builder.tips`).
   - A quiet **Hide** button sits right on the strip (says *"Tips hidden. Turn them back on in Options."*), and **Show accessibility tips** sits inside the existing **Options** menu (`menuitemcheckbox`), keeping the top bar untouched.

4. **Lessons and Parts levels:**
   - **Hidden during lessons by default**, because the lesson panel already tells students what to do next and a half-built page collects tips for parts they haven't reached yet.
   - **Opt-in per lesson:** a lesson step can set `tool: { name: site-builder, tips: true }` (`src/lesson-steps.js`) to turn tips on for a future accessibility lesson.
   - **Outside lessons:** all four tips stay on at every **Parts** level (*Basics* through *Everything*), since a tip only fires for parts the student has actually added.
   - *Turned down:* gating skipped heading levels by Parts level (kept simpler; the one-sentence explanation teaches why levels exist).

---

## Next (typed pages — not built yet)
`src/core/check.js` already covers missing `alt` / placeholder `Describe the picture` and skipped heading levels on typed pages. Once `check.js` / `write.js` are free to edit:
- Keep **one** list on typed pages (*Things to check* in `write.js`, which already sorts mistakes before `tip: true` items).
- Add the two missing accessibility checks (empty `<a>`/`<button>` without text/img alt/`aria-label`, and `<input>`/`<textarea>`/`<select>` without a `<label>` or `aria-label`) as `tip: true` items so nothing is duplicated across two panels.
