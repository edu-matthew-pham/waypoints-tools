# Coverage audit coordination

## Where it's up to

2 January 2027 (Sydney). Matthew confirmed this chat will coordinate and that A, B and G are underway. He wants every worker and coordinator to keep the repository updated so another chat can resume without losing work. No feature implementation or publishing is authorised by the audit.

Plan PR [#145](https://github.com/edu-matthew-pham/waypoints-tools/pull/145), branch `app-builder-coverage-plan`, open at this checkpoint. Worker PRs target that branch until the plan is on main. The fixed assessment baseline is App Builder 2.105.0, `9ebe76ce06775a575f237faa774c516439c24d63`.

## Assigned batches and last verified checkpoint

| Batch | Status | Report / PR | Last verified report commit |
|---|---|---|---|
| A | 10/10 reviewed; unresolved checks below | [#146](https://github.com/edu-matthew-pham/waypoints-tools/pull/146), `coverage-a` | `da2f92c64deeb22698748672dfeda45df421b22d` |
| B | 10/10 reviewed; unresolved checks below | [#147](https://github.com/edu-matthew-pham/waypoints-tools/pull/147), `coverage-b` | `19230fa61f76ecfbec068bb7b8f9fd825c74e46a` |
| G | 10/10 reviewed; unresolved checks below | [#148](https://github.com/edu-matthew-pham/waypoints-tools/pull/148), `coverage-g` | `b6944df7ed667a341c37ef572db613e1e9f6b9b1` |
| C | Next wave assigned; claim unconfirmed | `coverage-c` | — |
| D | Next wave assigned; claim unconfirmed | `coverage-d` | — |
| E | Next wave assigned; claim unconfirmed | `coverage-e` | — |
| F | Next wave assigned; claim unconfirmed | `coverage-f` | — |
| H–J | Unassigned | — | — |

30 of 100 briefs have reviewed scores. All three reports contain ten unique IDs and are ready for review (not drafts). This is a snapshot; consult current PRs and report headers for the latest state. All three workers are ChatGPT chats. Scores are accepted provisionally for synthesis; unknowns and noted interpretations stay visible. No reports merged.

## Wave 1 review (2 January)

| Batch | Prototype Yes / Partial / No / Unknown | Everyday Yes / Partial / No / Unknown |
|---|---|---|
| A | 10 / 0 / 0 / 0 | 6 / 0 / 0 / 4 |
| B | 10 / 0 / 0 / 0 | 6 / 3 / 0 / 1 |
| G | 9 / 1 / 0 / 0 | 6 / 2 / 0 / 2 |
| Total (30 assessed) | 29 / 1 / 0 / 0 | 18 / 5 / 0 / 7 |

Business/community A and B: prototype 20/20, everyday Yes 12/20. Education G: prototype 9/10, everyday Yes 6/10. No Yes requires custom code or external services. These are counts for a deliberately selected partial sample, not percentages of market coverage or certification for deployment.

Coordinator read all three reports, checked every ID and the aggregate counts, and spot-checked underlying baseline source/test definitions at the fixed SHA:
- A01: event-core/computed.js computedIn supports computed variables and columns; A report's recipe cost and price-change fixture supports the route. A05/A07: own-rows.js optimistic independent writes and supabase-client.js Account.change's conditional version filter support the race/atomicity cautions.
- B02: core/calendar.js date helpers/row-based dates support finite occurrence rows, and B's runtime plus browser/reopen check is directly relevant. B08: core/export.js makeBackup clones remembered values only at baseline; current main (2.107.0) src/backup-files.js now includes referenced file bytes. Queue fresh-context restore on newer main. Retain baseline Partial.
- G01: tests/needed-when.test.js saved mark/reason guard and reported synthetic trial support the score. G03: core/print-page.js card CSS avoids splitting cards but does not guarantee separate pages. Retain Partial on the batch print interpretation; manual individual prints might be possible.
- A05 versus B01: same exclusive-claim problem, different verdict justified. A05 signed-in hosts might use one organiser-lock allocation row, but confirmation timing and role suitability are untested (Unknown). B01 public customers also need privacy-safe public access, absent from demonstrated route (Partial). H06 should compare against both. A07 needs a guarded ledger insert/stock invariant even if the single-row claim works.
- All three tested synthetic runtime fixtures. B additionally ran browser scenarios. A used a Map-backed runtime store, G used real storage adapter with Node file-backed Web Storage; neither ran new browser tasks successfully. Their local Yes scores describe proven core single-user scenarios, with browser polish not independently certified. The coordinator inspected source and reports; did not rerun worker tests.

## Ranked candidates so far (not final priorities)

| Possible change | Current evidence | IDs requiring it or potentially benefiting |
|---|---|---|
| Server-enforced shared claim and confirmed/refused event result | Known limits; locked-row option needs testing | A05, B01, later compare H06; B01 also needs public access |
| Guarded atomic stock ledger / idempotent transaction | Multi-row writes independent; single-ledger workaround needs testing | A07 |
| Batch printing with selected records and separate pages | Concrete G03 gap | G03 |
| Optional durable scheduling with delivery and retry | Cannot run while closed at baseline | B04 |
| Server-enforced independent submissions and release | Existing roles lack demonstrated joint release | G04 |
| Recipe, hire, assessment and practice templates | Most tested workflows supported using Events | A01/A02/A03/A08/A09/A10, B02/B03/B05/B06/B09/B10, G01/G05–G09 |

## Test queue

- A04 print ticket revision on paper; A06 and B07 real barcode/camera; G02 PDF resize/zoom/reopen; G10 separate editable copies in independent browser contexts.
- A05 two signed-in hosts race for one versioned allocation row with confirmed winner and rejected loser; A07 single-transfer ledger refusal, retry and simultaneous requests. Use local Supabase test environment where possible; ask before using Matthew's live project. B01 needs additional public access design.
- B08 restore photo backup after clearing local media on 2.107.0. Check newer main before proposing work.

## Next actions

1. Send C, D, E and F as the next wave, using README.md's worker prompt. Assignments are pending remote claims. Do not assume a chat is active merely from the assignment. They may be new chats or reuse completed A/B/G chats.
2. Compare stock and concurrency evidence across A07, E07 and subsequent event/booking workflows; compare approvals/privacy across D04 and G04; keep baseline fixed. After reviewing C–F, start H–J, and review H06 against A05/B01.
3. Preserve report SHAs and status in this log. Coordinator owns this log and eventual SUMMARY.md; worker owns its own report. Do not merge or publish under audit authority. If plan merges separately, retarget open worker PRs.
4. Handover: read this log and README.md, then current reports and PRs. Resume the first outstanding review action.

## Decision record

- 2 January: Matthew chose this chat as coordinator and confirmed first wave A, B and G was underway.
- 2 January: Matthew confirmed that all chats, including the coordinator, should persist progress in the repo for handover. This log is the coordinator's own file, so workers can update their reports independently.
- Coordinator choice: retain the original baseline so scores stay comparable even as feature PRs merge. Review newer main before recommending improvements.

- 2 January: Wave 1 completed. Coordinator reviewed the 30 score rows, compared A05/B01, and selected C–F for wave 2. Await remote branch claims.
