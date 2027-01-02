# Batch A: Café and retail

## Where it's up to

Started 2 January 2027. Assigned to ChatGPT. Baseline App Builder 2.105.0, `9ebe76ce06775a575f237faa774c516439c24d63`. Completed: A01–A05 (evidence collected); next: A06–A10, final review. No feature changes. Git clone blocked by authentication; exact baseline source retrieved through GitHub connector, focused Node runtime fixtures run locally, report writes use connector.

| ID | Prototype / route | Everyday / route | Dependencies | Evidence | Blockers | Smallest useful change |
|---|---|---|---|---|---|---|
| A01 | Yes / Events | Yes / Events | None | E1 | None for check | Recipe costing example |
| A02 | Yes / Events | Yes / Events | None | E2 | None for check | Recipe/prep planning example |
| A03 | Yes / Events | Yes / Events | None (manual) | E3 | Automatic unattended monitoring not claimed | Expected-check example |
| A04 | Yes / Events | Unknown / ? | Printer/browser | E4 | Physical print and superseded-paper handling untried | Revisioned ticket print trial |
| A05 | Yes / Events | Unknown / ? | Supabase; two signed-in devices | E5 | Ordinary shared writes lack row version; organiser-lock route untried for this task | Test two hosts and one locked allocation row |

### Evidence checkpoint

E1. Synthetic Event Text: milk 2→4 per unit, latte qty .5 at $5, toast qty 1 at $5. Runtime pass: shares 20%,20%→40%,20%; only latte in filtered Alerts, corrected $6.67. Reopened with memory store: 40%. Source `src/core/runtime.js`, `tests/computed.test.js` (run), older `tests/evals/plans/replies/haiku-2.76.0/cafe-vague.app.md` read (rounding and orphan-line problems in that older example; fixture used exact percentages).
E2. Synthetic active orders 12 and 6 rolls, 0.1 flour per roll. Cancel 12 twice: 1.8→0.6→0.6; runtime reopen 0.6. Recalculate from active records, do not subtract repeatedly.
E3. Synthetic scheduled check rows, missed morning and noon reading 8: status missed and out-of-range respectively, reopened. Read `src/templates/cool-room.js`: threshold/recording exists, periodic readings only while connected; no missed-slot tracker. Manual route tested, sensor accuracy untried.
E4. Synthetic station-filtered Print: order 7 rev1 Grill Toast, excludes Latte Coffee; amended qty3 generates rev2 with REPLACES previous revision, remembered revision reopens. `tests/print-page.test.js` and `tests/print-parts.test.js` run. No printer.
E5. Simulated two host buttons contend for one local table; first seats, second sees taken; one seat record after reopen. Shared all/edit each other's is supported; source `src/core/supabase.js` counts only locked or linked rows, `src/supabase-client.js` Account.change guards writes only there. `tests/supabase.test.js` stale locked row test passed with mock network. Both hosts as organisers using one versioned allocation row is a plausible alternative, not a verified shared workflow. No real service call.
