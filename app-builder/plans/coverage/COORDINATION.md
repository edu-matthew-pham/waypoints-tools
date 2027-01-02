# Coverage audit coordination

## Where it's up to

2 January 2027 (Sydney). Matthew confirmed this chat will coordinate and that A, B and G are underway. He wants every worker and coordinator to keep the repository updated so another chat can resume without losing work. No feature implementation or publishing is authorised by the audit.

Plan PR [#145](https://github.com/edu-matthew-pham/waypoints-tools/pull/145), branch `app-builder-coverage-plan`, open at this checkpoint. Worker PRs target that branch until the plan is on main. The fixed assessment baseline is App Builder 2.105.0, `9ebe76ce06775a575f237faa774c516439c24d63`.

## Assigned batches and last verified checkpoint

| Batch | Status | Report / PR | Last verified report commit |
|---|---|---|---|
| A | 5/10 provisional; next A06 | [#146](https://github.com/edu-matthew-pham/waypoints-tools/pull/146), `coverage-a` | `f49b4c4272eb05f1d039615e430a2b86a9d3f896` |
| B | 10/10 reported; coordinator review pending | [#147](https://github.com/edu-matthew-pham/waypoints-tools/pull/147), `coverage-b` | `19230fa61f76ecfbec068bb7b8f9fd825c74e46a` |
| G | 10/10 reported; coordinator review pending | [#148](https://github.com/edu-matthew-pham/waypoints-tools/pull/148), `coverage-g` | `b6944df7ed667a341c37ef572db613e1e9f6b9b1` |
| C–F, H–J | Unassigned | — | — |

25 of 100 briefs have reported scores, including five preliminary scores. This is a snapshot; consult current PRs and report headers for the latest state. All three workers are ChatGPT chats. No scores have been accepted by the coordinator yet.

## Review notes and next actions

1. Review B and G, then A once complete. Check the ten IDs, evidence and verdicts; spot-check at least one Yes and one gap in each report. Read the complete report, rather than inferring from its title. In A05 and B01 distinguish signed-in host allocation from public booking. Both need a verified exclusive claim for the last resource; B01 additionally needs public access and confirmation after commit. A05's locked-row route is still untried. Keep Unknown where the check cannot be established.
2. Early candidate gaps: server-enforced reservations (A05/B01), scheduled actions (B04), batch print page breaks (G03), server-enforced independent reviews (G04). These are provisional, pending cross-batch review. B08 photo restore needs a retest against the newer Rental Condition Record/backup release if present on main. A04, B07, G02 and G10 include real device/browser checks still needed.
3. After comparing A05 and B01, hand out C–F in the next wave, then H–J. Review H06 against A05/B01 later. Assign only one chat per batch; use the worker prompt in [README.md](README.md).
4. Maintain this log as the coordinator's checkpoint. Workers continue to own their own reports and push after five briefs, at completion, and before any pause or handover. Record reproduction details, unresolved checks and exact next steps. The coordinator owns this log and eventually SUMMARY.md. Do not overwrite other workers' reports or merge audit PRs without an explicit decision.
5. If moving to a new coordinator, give it the coordinator prompt in README.md. It should check this log, the latest reports, branches and PRs, then pick up the first outstanding action. An open PR is a saved checkpoint; it is not evidence of completed review.

## Decision record

- 2 January: Matthew chose this chat as coordinator and confirmed first wave A, B and G was underway.
- 2 January: Matthew confirmed that all chats, including the coordinator, should persist progress in the repo for handover. This log is the coordinator's own file, so workers can update their reports independently.
- Coordinator choice: retain the original baseline so scores stay comparable even as feature PRs merge. Review newer main before recommending improvements.
