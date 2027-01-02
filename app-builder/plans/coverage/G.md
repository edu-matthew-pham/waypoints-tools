# G · Teacher assessment and independent practice

## Where it's up to

2 January 2027, ChatGPT. Started against App Builder 2.105.0, fixed SHA `9ebe76ce06775a575f237faa774c516439c24d63` (local detached checkout verified). G01–G05 provisionally assessed; next G06–G10 and targeted runtime/browser verification. No changes to tools. Draft PR #148.

| ID | Prototype / route | Everyday / route | Dependencies | Evidence | Blockers | Smallest useful change |
|---|---|---|---|---|---|---|
| G01 | Yes / Events | Unknown / Events | None | E1 | Reopen check pending | Rubric template |
| G02 | Yes / Visual | Unknown / Visual | PDF extension, local PDF | E2 | Combined resize/zoom/reopen trial pending | Regression test |
| G03 | Partial / Events | Partial / Events | Export, browser print | E3 | No batch page-per-learner print | Page break per card/record |
| G04 | Yes / Events | Partial / Missing | Supabase for shared records | E4 | No mutual blind review release | Server-enforced assigned reviewers and release gate |
| G05 | Yes / Events | Unknown / Events | None | E5 | Exact denominator and persistence trial pending | Item analysis template |

## First-five evidence (checkpoint; final notes will replace this)

- E1: `app-builder/tests/needed-when.test.js`, “a saved mark can’t be changed without a reason”: Ash 12 → 14 blocked without reason, accepted with reason. `MustBeFilledIn.when` supports expressions; suggested score can be computed separately and stored as a distinct field. `src/templates/write-feedback.js` shows remembered records. Unit test run yielded pass for the mark case; exact override fixture pending.
- E2: `app-builder/src/core/pdf.js` normalised marks and `resizeBoxCorner`; `src/ui/pdf-view.js` maps pointer coordinates to page fractions and redraws them at current canvas dimensions. `tests/pdf.test.js` exercises corner resizing, and `tests/browser/pdf.test.mjs` uses a local PDF, moves a box and reopens a renamed original. Browser trial underway.
- E3: `app-builder/tests/print-page.test.js` filters out Other job; `tests/print-parts.test.js` prints cards for rows showing. `src/core/print-page.js` CSS avoids splitting a card but does not request a new page per card. `src/player.js #printHtml` opens a print window for each Print call; manual individual sheets work, not one batch.
- E4: `app-builder/tests/supabase.test.js` and `tests/supabase-rules.test.js` show own rows, shared rows, organiser and hiding until each row is sent. No joint release based on two reviewers' submissions. Separate synthetic local records plus reveal button simulate it, but hiding a screen is not security.
- E5: `app-builder/tests/list-functions.test.js` tests blanks vs zero; `event-core/LANGUAGE.md` supports filter, count, conditional expressions and remembered tables. Exact attempted-answer count fixture pending.
