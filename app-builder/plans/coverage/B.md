# Batch B · Appointments and hire

## Where it's up to

2 January 2027 (Sydney), ChatGPT. Fixed baseline App Builder 2.105.0, `9ebe76ce06775a575f237faa774c516439c24d63` (including companion tools). B01–B05 provisionally assessed; next B06. Pinned local checkout obtained with proxy CA; synthetic Runtime fixtures tested; browser/targeted tests underway. No live services used. Draft PR #147.

| ID | Prototype / route | Everyday / route | Dependencies | Evidence | Blockers | Smallest useful change |
|---|---|---|---|---|---|---|
| B01 | Yes / Events (simulation) | Partial / Missing | public link; shared server for real booking | E1 | anonymous access; atomic reservation; confirmation after commit | server-owned slot claim and public booking surface |
| B02 | Yes / Events | Yes / Events | none | E2 | no recurrence editor; finite series rows work | recurring booking template |
| B03 | Yes / Events | Yes / Events | none | E3 | manual model for skills, times and clean-up | resource booking template |
| B04 | Yes / Events (simulation) | Partial / Missing | optional scheduled backend, delivery provider | E4 | no execution or automatic offer delivery when closed | server-side scheduled offer expiry and delivery |
| B05 | Yes / Events | Yes / Events | none | E5 | ledger must guard duplicate reversals | visit-credit ledger template |

## Evidence (checkpoint)

- E1 (B01, Offer public appointment slots. Two clients choosing the last slot get only one confirmation.) **Runtime trial:** one remembered booking table and a button checks count of selected slot before adding. One local runtime confirms, next attempt refuses; two independent runtimes both confirm. Reopen first preserves one row using memory-backed store. **Source:** `app-builder/src/core/supabase.js` setup SQL grants authenticated users only, creates a synthetic UUID primary key rather than slot uniqueness. `app-builder/src/supabase-client.js` Account.add posts rows, change can use row version for locked rows. `app-builder/src/own-rows.js` OwnRows locally edits before saving, PAUSE=250. Separate inserts do not conflict by slot, and no public anonymous booking route; no server-side uniqueness/transaction or post-commit confirmation demonstrated. Local simulation not real concurrency. Needs privacy-preserving public slots and an atomic claim operation, observable failure/success.
- E2 (B02, Book weekly lessons. Move one occurrence without moving the series.) **Runtime trial:** Repeat 3 times with addDays("2027-01-04", index * 7), series L1. Change Jan 11 to Jan 12 by editing just matched row; after reopen Jan 4/12/18. `event-core/expr.js` addDays; `app-builder/src/core/calendar.js` row-based calendar; Hire Desk shows remembered bookings. Finite occurrences, not a recurrence rule. Browser reopen still to try.
- E3 (B03, Allocate a qualified worker and room. Include clean-up time in clash checks.) **Runtime trial:** qualified Ada R1 09:00–10:00 + 15 min cleanup; attempted Ada R2 at 10:00 refused, at 10:15 accepted. Qualified Noor R2 clash refused; unqualified Lee in empty room at 11:40 refused. Store/reopen preserved both valid records. Numeric minute intervals and qualification test with separate worker OR room checks; `event-core/expr.js` minutesBetween; `app-builder/src/templates/hire-desk.js` SaveButton overlap example. Browser reopen not yet tried.
- E4 (B04, Fill cancellations from a waitlist. An expired offer passes to the next person while the app is closed.) **Runtime trial:** simplified labelled simulation: offer person 1, After 2 seconds increments remembered offered person to 2; reopen keeps 2. **Source:** `event-core/runtime.js` app-time timers, `app-builder/plans/reminders-plan.md` not approved/built; no closed-app tick and notification. No actual delivery or background work tested. Standalone staff queue workable when open; robust real workflow needs durable deadline, atomic next offer, idempotency and notification.
- E5 (B05, Record prepaid visits. Reversing a mistaken check-in restores one credit.) **Runtime trial:** five credits minus computed count of used visit rows. Check in ID 1 -> 4; reverse only status used -> 5; repeat reversal -> 5; reopen -> 5. Remembered ledger retains reversed row. `app-builder/src/core/computed.js` and `event-core/runtime.js` remembered values. Browser reopen still to try.

Scores provisional until remaining verification. No source files changed.
