# Plan it first: three small self-evals (31 Dec 2026)

**Where it's up to:** complete; no tool changes. Tested Site Builder 0.76.0 (Plan it first shipped in 0.75.0), main at 4d969915; reran on bd4c02c7 (notes-only changes). Waiting for Matthew: which checker improvements, if any, should we build?

## Method

Generated the real planning prompts from the cases, wrote the replies in the same ChatGPT conversation, imported them through the actual core reader, generated starter sites, saved/reopened each plan, generated the finish prompts and wrote finished replies. Reused Site Builder's existing grading function and App Builder's checked-in checker. This is a transparent self-eval, not an independent fresh-chat or multi-model test. No external model API was called; no real bookings/payments or personal data.

Reproduce with `cd site-builder && npm ci && node plans/plan-first-evals/run.mjs`. The saved replies are the first attempts, not repaired fixtures. The runner checks the parser, gaps, starter read, saved plan, finish prompt contents and finished-site check, plus six calculator outcomes. It does not visually test the layouts.

| Case | Pages | Plan/starter | Finished reply |
|---|---:|---|---|
| Gardening club | 1 | No gaps or errors | Read, all checked requirements found |
| Bicycle workshop | 3 | No gaps or errors | Read, all checked requirements found |
| Fundraiser calculator | 1 | No gaps or errors | Both site and app read, all checked requirements found |

The workshop explicitly replaces a live booking calendar and payment with direct arrangement instructions. Example prices are marked as examples. The club needs real meeting details and photos before publishing. The calculator's starter app placeholder is correctly not treated as a real app. It works for 2 adults + 3 children ($35), zero tickets ($0), one adult ($10), two children ($10), and rejects negatives and fractions in the checker.

## Deliberately broken controls

| Changed | Expected | Actual |
|---|---|---|
| Removed the gardening club gallery | Missing gallery | Caught |
| Moved the calculator to another page | Missing app on Home | Caught |
| Removed the meeting information Text section | Missing section | Missed |
| Left one form where the plan had two named forms | Missing second form | Missed |
| Removed a planned in-page button while Navbar still links to its destination | Missing button, but route remains | Missed as a button check; navigation still works |
| Journey said Open Home then See Prices on hidden Info, without pressing the button | Stuck journey | Missed |

The checker is a useful structural aid, not a guarantee the site meets the plan. It presently checks part kinds rather than counts or names, skips Hero/Text section, accepts any route to a page in place of a named link, and lets a See step move to another page. The strongest follow-ups are (1) stop See from moving pages implicitly, (2) check required Hero/Text sections and distinct planned parts (avoid demanding exact text for renamed headings), and (3) distinguish a working route from a missing planned button. These are proposed only; no implementation changes made. The next genuine model trial should give the generated prompts to a fresh model without showing the repo or these replies and include a clarification turn and a repair round if needed.
