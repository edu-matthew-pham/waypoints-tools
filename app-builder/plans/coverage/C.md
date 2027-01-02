# C · Trades and property

## Where it's up to

3 January 2027 (Sydney), ChatGPT. Batch C; baseline App Builder 2.105.0, `9ebe76ce06775a575f237faa774c516439c24d63` (version verified). **Checkpoint: C01–C05 assessed (5/10).** Next C06–C10, cross-batch review, final counts and handover. PR #151 against `app-builder-coverage-plan`, open. Git clone required unavailable credentials; fetched 210 exact-baseline files into scratch with the authenticated connector (no feature edits). 132 selected existing unit tests passed; six database tests skipped (no local psql). No live service or browser/device trial. No merging or publishing.

| ID | Prototype / route | Everyday / route | Dependencies | Evidence | Blockers | Smallest useful change |
|---|---|---|---|---|---|---|
| C01 | Yes / Events | Yes / Events | none | E1 | snapshot accepted rate, quantity and materials | quote snapshot template |
| C02 | Yes / Events | Yes / Events | none | E2 | author must guard all completion paths | checklist-aware work board |
| C03 | Yes / Events | Partial / Missing | Supabase | E3 | assigned-person access policy missing | server-enforced assignee selection, not screen filtering |
| C04 | Yes / Events | Partial / Missing | Supabase | E4 | retries while open work, durable unsent changes across close/cold start absent | persistent outbox with stable keys |
| C05 | Yes / Events | Yes / Events | none; browser print optional | E5 | invoice/receipt IDs and status must be guarded | quote-to-invoice and payment ledger example |

E1: accepted Q1 two hours at 100 plus materials 20 => 220; Q2 three hours plus 10 => 310. Accept Q1 copies rate into a remembered field, state Accepted; raise rate to 150. Computed total = hours * if(state == "Accepted", acceptedRate, rate) + materials. Runtime and reopen: Q1 220, Q2 460. Source: event-core/computed.js; app-builder/tests/computed.test.js. Snapshot quantities/materials as well in a full quote. No payment system implied.

E2: remembered jobs J1 Doing, J2 Done and checks J1 Open, J2 Open. Complete if count(filter(filter(checks,"job","J1"),"status","Open")) == 0, else show "Required check open". Observed J1 refused, after closing its check moved Done despite J2's open check, persisted on reopen. Source: app-builder/src/templates/kanban.js, tests/row-filters.test.js. No separate workflow engine required.

E3: two fictional jobs J1 assigned Ada, J2 Ben; Cards where row.tech == technician, switch simulated user. Runtime showed only correct row for each, both remained in globals. Supabase source src/core/supabase.js uses owner, shared, shared-edit-own or global organiser; linked rows inherit parent's rules. Owner fixed to creator, organiser sees everyone's. No assignable per-job read policy. Local simulation not security. Requires server-enforced assignment/reassignment, direct API denial tests.

E4: copied existing scratch tests/supabase.test.js helpers project(), running(), row(); wrapped stand-in POST to commit then throw TypeError on first reconnect, answer 409 code 23505 on repeat UUID; PATCH falls back. Add "J1 note" offline, initial unsaved, reconnect (one server row but lost response), disconnect/reconnect again, refresh: one row, no pending; fresh Runtime sees one. This passed. Separate test closed/stopped while offline then started fresh after reconnect; note absent (confirmed). src/own-rows.js pending/known are in memory, pass/addOne handles duplicate ID; src/player.js online/beforeunload handlers attempt save, src/online-loader.js prepare empties live rows, canChange denies writes before load. Everyday Partial for fieldwork including offline cold-start/close; narrow same-open-session behaviour passes mock, real network/device not verified. Persistent user-scoped outbox with stable IDs; test lost ack, repeated reconnect, close/reopen and signout.

E5: accepted job J1 amount 220; create invoice I1 once (guard empty job.invoice), duplicate conversion leaves one; payments table append 80 linked to I1; computed balance = sum(filter(invoices,"id","I1"),"total") - sum(filter(payments,"invoice","I1"),"amount"). Reopen shows 140, generated Print Statement I1 HTML contains $140.00. Source app-builder/tests/print-page.test.js and event-core/computed.js. No actual money movement or accounting compliance claimed.

Resume note: remaining fixture ideas: two images per room printed in correct order; PDF pin selectedRow filters a repairs table by stable ID; private tenant rows with organiser and SQL rule evidence; group expiry reminders by owner; remembered key holder and timestamps. Compare A05/A07/B08/G02/G03/G04; do not credit newer main photo backup or Rental Condition Record template.
