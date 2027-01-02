# C · Trades and property

## Where it's up to

3 January 2027 (Sydney), ChatGPT. **Complete C01–C10 (10/10), ready for coordinator review.** Next: review C03 against G04, C04 against A05/A07, C06 against B08/G03, C07 against G02; queue real-world checks below. Baseline App Builder 2.105.0, `9ebe76ce06775a575f237faa774c516439c24d63`, verified from src/version.js. Branch `coverage-c`, PR [#151](https://github.com/edu-matthew-pham/waypoints-tools/pull/151), base `app-builder-coverage-plan` (plan PR #145 open at claim). No other files edited, no feature work, merge or publish. No real customer records, services, messages or paid AI.

## Scorecard

| ID | Prototype / route | Everyday / route | Dependencies | Evidence | Blockers | Smallest useful change |
|---|---|---|---|---|---|---|
| C01 | Yes / Events | Yes / Events | None | E1 | No feature blocker; freeze accepted values | Quote snapshot template with rate and materials |
| C02 | Yes / Events | Yes / Events | None | E2 | No feature blocker; author must guard completion paths | Checklist-aware Kanban example |
| C03 | Yes / Events (simulation) | Partial / Missing | Supabase, separate signed-in people | E3 | Per-assignee server read policy absent; owner fixed to creator, organiser sees all | Assignable private rows and server-side access policy |
| C04 | Yes / Events | Partial / Missing | Supabase; device/network | E4 | Open-app retry works in mock, unsent notes lost across close or offline cold start; real reconnect untried | Auth-scoped durable offline outbox with stable keys |
| C05 | Yes / Events | Yes / Events | None; export extension | E5 | No feature blocker for local record/statement; guard duplicate conversion | Quote-to-invoice and payment ledger template |
| C06 | Yes / Events | Unknown / ? | Browser media store and print | E6 | Photo pairs survive fixture reopen and print HTML; real media reopen/paper untried | Retest newer Rental Condition Record, not a new template |
| C07 | Yes / Events | Yes / Events | PDF extension, local PDF | E7 | No feature blocker; full fault-history UI trial pending | Extend Site Plan Jobs with stable fault ID and history table |
| C08 | Yes / Events (simulation) | Unknown / Supabase (Visual) | Supabase, authenticated tenants | E8 | RLS source and mock positive, real DB/tenant separation not run here | Verify private organiser row setup on local database |
| C09 | Yes / Events | Yes / Events | None, device clock | E9 | No feature blocker; unique owner IDs and as-of cutoff | Expiry register variation of Document Checklist |
| C10 | Yes / Events | Yes / Events | None, device clock | E10 | No feature blocker for staff-entered custody record; not proof of identity | Key loan register with unique key/hand-over IDs |

Prototype: 10 Yes, 0 Partial, 0 No, 0 Unknown. Everyday: 6 Yes, 2 Partial, 0 No, 2 Unknown. Trades C01–05: prototype 5/5 Yes, everyday 3/5 Yes, 2 Partial. Property C06–10: prototype 5/5 Yes, everyday 3/5 Yes, 2 Unknown. No everyday Yes requires custom code or external services. C04 fieldwork interpretation includes closing/reopening offline; its narrower open-session acceptance passes mocked retries, but actual reconnect is unverified. C08 is Unknown, not a missing private-row feature. C07 Yes for a single-device engine journey with existing baseline PDF browser coverage, not certification of a new real-device workflow.

## Method and test results

- Read AGENTS, coverage README, COORDINATION, briefs, A/B/G reports and baseline App Builder NOW/HANDOFF/README/ROADMAP/device checks, relevant engine language, templates, source and test files. Git clone failed due to mirror authentication after using the available CA. Fetched 210 baseline source/test modules through authenticated GitHub connector, using exact SHA (two guessed template paths invoice.js/index.js were absent; the actual template registry and print tests were inspected). Scratch checkout is not a complete repo.
- Existing targeted unit tests run: from app-builder, `node --test tests/{computed,tables,print-page,print-parts,pdf,supabase,supabase-rules,dates-remove,drawing-photo,needed-when,row-filters,utility-export}.test.js`: **132 pass, 0 fail, 6 skipped** (real SQL tests need RULES_PSQL, no psql installed). Existing `node --test tests/templates.test.js`: 40 passed, 3 failed due missing templates/shapes-model.json (two) and site-builder/src/core/starter-apps.js (one). Kanban and linked-table tests passed. No full build, npm install or full local suite claimed.
- Eight scratch Event Text runtime fixtures parsed without errors and passed visible values/rows/HTML and fresh runtime reopen checks; cloned Map-backed store exercises the persistence contract, not actual browser storage. Three added scratch tests use unchanged baseline supabase.test.js helper with synthetic mock HTTP responses; all three passed, including the test demonstrating a lost note. No live database accessed. Exact fixtures in appendix.
- Baseline CI [run 53227127439](https://github.com/edu-matthew-pham/waypoints-tools/actions/runs/53227127439), exact SHA (also verified by A): checked jobs, unit, event-core, build consistency, all four browser shards, code Firefox/WebKit successful; lessons skipped. Hand checks run 53227127306 cancelled, according to A; no proof of DB-specific conditional tests or physical devices. Browser test sources read separately. Attempted local Chromium headless print of C06 report HTML, but wrapper /usr/bin/chromium points to missing /usr/lib/chromium/chromium; no PDF produced. No new browser or physical-device trial succeeded. Do not treat read tests or suite-level CI as a fresh run of task-specific fixtures.

## Briefs and evidence

Paths relative to app-builder unless stated. Prototype simulations do not certify privacy or online data durability.

### E1 · C01 Quote labour and materials. Changing the rate leaves accepted quotes unchanged.

- Source: event-core/computed.js computedIn; src/core/runtime.js table actions; src/templates/linked-tables.js related line items; tests/print-page.test.js invoice and quote filtering. Existing tests run: computed.test.js “they work in a running app, on cards too”; tables.test.js “remember between visits: saved on change, loaded on start, forgotten on request”. Both passed.
- Runtime: rate 100; Q1 2 hours + 20 materials = 220; Q2 3 hours + 10 = 310. Accept Q1 copies current rate to remembered acceptedRate and sets state Accepted, draft Q2 remains computed from live rate. Rate rises to 150. Expected/observed visible totals 220,460; both same after reopen. Expressions and rows in appendix.
- Full quote should snapshot accepted labour hours, quantities, item description, rate and material costs into immutable accepted version; do not recalculate from current catalogue after acceptance. This fixture changes only rate as required. Local logical guard, not server enforced lock. No commercial quoting rules or external payment asserted. Like A01 costing but deliberately freezes accepted price rather than always recomputing.

### E2 · C02 Move jobs through a work board. Block completion while a required check is open.

- Source: src/templates/kanban.js MoveTask and filtered Cards; row-filters.js; src/core/needed-when.js and form validation are related. Existing tests run: templates.test.js “kanban runtime: moves tasks across filtered Cards columns and updates counts”; row-filters.test.js “runtime applies maker where…”; needed-when.test.js “a saved mark can’t be changed without a reason…” passed.
- Runtime: J1 Doing, J2 Done; each has one required Open check. Complete condition count(filter(filter(checks,"job","J1"),"status","Open")) == 0. First click shows “Required check open” and DoingCards still J1. Close J1 check and retry, DoneCards J1/J2 even though J2 check stays open; reopen same. No new workflow engine required. Add separate required flag if optional checks also tracked; avoid direct editable status bypass. A single-device work board is assumed; concurrent authorisation across multiple devices not tested.

### E3 · C03 Allocate site visits. A technician sees only assigned jobs after signing in.

- Source: src/templates/pretend-users.js explicitly simulates identity; src/core/supabase.js SHARES, MINE, mineOrOrganiserSql, setupText, mayChange; owner defaults to auth.uid(), add own policy checks creator, ordinary users see their own; shared read all; global organiser sees and changes everyone’s, not a subset. Linked rows inherit organiser-parent rules, not a row's arbitrary technician value. Organiser's own membership list is maker-managed; changing ordinary row fields is not transferring owner. Existing tests run: supabase.test.js private/organiser/shared cases; real SQL test read for forbidden owner reassignment, skipped in local run.
- Runtime simulation: fictional jobs J1 tech Ada, J2 Ben. Filter JobCards where row.tech == technician. Switch simulated technician; cards J1 then J2; both rows still in globals. Prototype allocation/display demonstrated, **not sign-in security**. Native private rows cannot be centrally allocated to another owner by ordinary organiser operations; shared rows plus filter would leak data. Individual technicians creating all their own rows is not dispatch. Custom SQL with an assignee column/RLS may work but not demonstrated as existing native route.
- Everyday Partial; records and sign-in supported, missing per-assignee enforced access and reassignment. Smallest reusable change: dispatcher role creates/assigns jobs to authenticated account ID(s), read rule for assigned person and dispatcher, independent write limits, no client fallback exposing demo/live rows. Test direct API as Ada/Ben/dispatcher/unassigned, reassignment revokes old read, linked repair notes/photos inherit, offline cache and session switching. Compare G04 (blind paired review also needs row-specific read policy but mutual release is a separate blocker) and B01 (public/anonymous access distinct).

### E4 · C04 Capture job notes offline. Reconnecting twice saves a single copy.

- Source: src/own-rows.js OwnRows.changed/save/pass/addOne keeps pending/known in memory, uses stable row IDs; 23505 duplicate falls back to change of same row. src/supabase-client.js Account.request/Account.change; src/player.js online/pagehide/beforeunload attempts save; src/online-loader.js prepare empties connected rows, canChange denies changes until loaded. Existing unit run supabase.test.js “offline, a change stays on the screen and is sent later”, “a change Supabase refuses is undone, and the others are kept” passed. Browser test read: tests/browser/supabase.test.mjs “set up, sign in as two people, save, go offline, and export”; baseline CI browser shards pass, not this double-reconnect experiment.
- Scratch mock network trial: existing project()/running() helpers; loaded row B1, then offline add one “J1 note”. First save fails, server rows unchanged and pending true. First reconnect POST commits exactly once, mock throws TypeError (reply lost). Offline again; second reconnect POST hits duplicate stable UUID (409 / SQLSTATE 23505), retry PATCH same row, refresh. Expected/observed one note at server, one on screen, pending false; new Runtime reads one. This deliberately tests ambiguous acknowledgement, not merely disconnect before sending.
- Separate negative trial: add “offline job note” offline, save fails; stop online runtime still offline, then fresh instance after connecting. Expected for durable field workflow: note eventually saved; observed missing. Beforeunload warning is not durable storage; a cold offline start cannot load rows to edit. Local remembered standalone note-taking is possible but its sync is not implemented. Thus **Partial** everyday for fieldwork including a closed/backgrounded browser; narrow acceptance with app left open is supported by the mocked trial, would remain Unknown for physical network behavior until tested. If coordinator intends only uninterrupted open sessions, flag interpretation for reconciliation.
- Smallest reusable improvement: durable user-and-project-scoped outbox across reload/close with stable idempotency key and visible pending/confirmed/conflicted status; handle signout without exposing another user’s notes; offline initial work with cached assignments if C03 also fixed. Test device airplane mode, crash/close before acknowledgement, lost reply, two reconnects, sign-out/switch, refusal and conflict. Compared A07 guarded stock ledger, A05 shared last-slot and B01: retries are not capacity invariants or transactions. C04 first requires durable outbox; don't promise exactly-once side effects generally.

### E5 · C05 Convert accepted work to an invoice. A partial payment reduces the balance on the next statement.

- Source: tests/print-page.test.js “an invoice: who from and for, only the rows on the screen, money, dates and totals”; src/core/print-page.js printPage; src/core/catalog.js table actions/Print; event-core/computed.js. Existing print-page, computed, tables tests passed.
- Runtime: accepted J1 amount 220, MakeInvoice uses empty job.invoice guard, creates I1 then records invoice ID on job. Second click produces only one invoice. Payment record I1 amount 80; balance = sum matching invoices.total minus sum matching payments.amount. Reopen shows 140; Print Statement I1 lastPrint HTML includes $140.00; visible Due text “Balance $140.00”. No actual payment collection implied, no compliance claim. Uses local one-user flows; separate online invoice and accepted-job writes would not be atomic (A07); optionally derive invoice directly from accepted snapshot/unique ID if using shared service. Payment ledger should identify each payment and refuse duplicate reference, invalid amount; correct reversals via ledger. Printing on paper not required for statement balance acceptance (C06 does require print). Compare A08 return ledger, B05 credit ledger.

### E6 · C06 Compare inspections room by room. Print matching before and after photos.

- Source: src/templates/case-timeline.js and fieldwork-log.js photo records; src/core/print-parts.js partsHtml renders designed Cards and row picture fields; src/core/print-page.js printPage; src/media-store.js stores imported media by references. Baseline Image Comparison template (src/templates/image-comparison.js) is an Embed for slider, not needed. Existing tests run print-parts.test.js “Cards, designed or not, print a card for each row showing” and “things side by side on the screen are side by side on the page”; drawing-photo.test.js. Browser test read tests/browser/kept-entries.test.mjs “pictures imported in a shared link, or an exported file, are still there after a reload.”
- Runtime: rooms Kitchen and Hall, each with distinct before/after picture field names. Generate four valid 80×60 solid-color PNGs (red, green, blue, gold) as synthetic stand-ins via PIL; runtime hook pictureUrl maps each named ref to own data URL. Designed Cards inside printable Container, room title and Before/After labels plus two images placed side by side. Fresh Runtime with remembered table; Print Panel produces exactly four figures, image URLs in KitchenBefore/KitchenAfter/HallBefore/HallAfter order, Kitchen and Hall titles before correct pairs. This proves pair linkage and HTML generation, not original photo capture, IndexedDB reopen or paper. Local Chromium print attempt failed missing executable; no physical paper or print layout verified.
- Everyday Unknown as A04: no known core blocker for ordinary local printing; queue import/capture four actual images, reopen same browser and print/PDF, check orientation, pair order, page break and labels; then physical printer. Unlike G03, brief does not require separate pages per room. At baseline a portable backup cannot restore referenced files into fresh context (B08), not an explicit C06 check but important for field records. **Newer main 2.107.0 already has src/templates/rental-condition.js (rooms, move-in/out photos, single report) and src/backup-files.js (referenced file bytes).** Retest it before requesting new features. No newer feature credited to score.

### E7 · C07 Pin faults on a floor plan. Selecting a pin opens the linked repair history.

- Source: src/templates/site-plan.js uses PDF marks: jobs, PlanPdf.mark clicked and selectedRow; src/core/runtime.js handles markClicked, lookup of row and event; src/core/pdf.js normalized marks plus file tags; src/ui/pdf-view.js overlay. src/templates/linked-tables.js filters detail by parent ID. Existing tests run pdf.test.js “Runtime handles markAdded, markUpdated (no duplicate)…”, “marks: with where shows only those rows, and selectedRow is still the place in the table”, “the chosen mark is followed as its table is sorted or a row is removed”; all passed. Browser test read “Site Plan Jobs: renders PDF viewer … drops a pin on a real PDF”, “a pin is dragged … a wobble only chooses it…” asserts Chosen: Door catches on floor, and “marks stay with a PDF that is closed and opened again, under another name too”; baseline suite passed.
- Runtime: remembered two PDF fault rows F1 Leak pin(.2,.3), F2 Crack pin(.8,.4), repair rows F1 Tightened, F2 Filled, F1 Tested. Trigger actual runtime PDF markClicked rowIndex 0, set selected to faults[Plan.selectedRow].id, filter History by fault; status Leak, only Tightened/Tested visible. Fresh Runtime markClicked rowIndex 1 shows Crack/Filled only. No stable history key based on row order; assign a unique fault ID on mark added, preserve it on moving/sorting, and use it in all repair rows. Map-backed store, no PDF file opened in this new trial. Everyday Yes given exact runtime path and existing browser pin-select/reopen coverage; no new real-device trial. If required to handle a new scanned/vector plan with revision or coordinate transforms, test that separately. G02's resize+zoom geometry/reopen is more demanding, remains Unknown.

### E8 · C08 Collect repair requests. A tenant cannot read another tenant's request.

- Source: src/templates/request-and-decide.js explicitly for repairs with example persona switching and Supabase private rows with organiser. src/core/supabase.js setupText emits RLS, read own or organiser, add own check, restricted update and photo rules. For tenant-facing shared repair app use private with organiser (authorised property manager), not shared table; each tenant creates own record under signed-in account.
- Mock HTTP trial: using baseline test helpers, sign in Ana, add “Ana leaking tap”, save; sign in Ben, sees zero rows, add “Ben cracked tile”, save; Ben sees only his, fresh Ana sees only hers; server contains two. Existing unit run supabase.test.js “each person gets only their own rows…” plus organiser policy generator passed. These mocks implement policy behavior, not proof of actual RLS. Existing database test read tests/supabase-rules.test.js “the rules hold in a real database”: Ana A, Ben B, Olive A/B when organiser, anon refused; direct Ben update/delete/owner spoof refused. Local six real DB tests skipped, no psql. Existing browser test read tests/browser/request-and-decide.test.mjs “two people and an organiser, each signed in…” checks Ben cannot see Ana’s request and organiser can, but conditional on PSQL && STORAGE, baseline normal CI job success does not establish this conditional test ran.
- Prototype Yes (Events, mock), everyday Unknown because protection must work on real test DB/API, no missing native policy identified. Unlike C03/G04, private creator/organiser model exactly matches this brief. Signed-in individual tenants only, not anonymous intake; separate app/account scope and appropriate admin membership required. Test local Supabase setup two independent tenant sessions and manager: each own read, direct REST query other’s ID returns no rows and writes denied, photos if used also denied; reopen and signout; never use Matthew’s live project without approval. Tenant privacy isn't established by filtering or hidden controls. Once confirmed, likely Visual route (Supabase setup + form behaviours); no need to invent a custom tenant-access capability.

### E9 · C09 Track document expiry. Prepare one reminder per owner listing all expiring documents.

- Source: src/templates/document-checklist.js computed per-person totals and WriteMessage loops through documents for selected person, opens email only on click; no automatic reminders asserted. event-core/expr.js today/addDays, nested loops and filter; tests/dates-remove.test.js adding days to a date, tests/tables.test.js and computed tests passed.
- Runtime with injected local date 3 Jan 2027: cutoff addDays(today(),30) = 2 Feb. Owner A Insurance Jan20, Licence Jan15, Other Mar1; owner B Cert Jan30. Prepare clears drafts then iterates owner IDs once, accumulates nonblank expiry <= cutoff docs for that owner, creates a draft when nonempty. Expected A “Insurance; Licence; ” and B “Cert; ”, no Other. Observed same and only two drafts on repeat and reopen after regenerating. In fuller example add expiry text, recent-expiry policy (fixture includes overdue dates), contact field and review/send manually; deduplicate owner IDs and use stable owner key. No background execution required; compare B04, which needs actual unattended sending, and A10 draft only. Template variation rather than scheduler.

### E10 · C10 Arrange key handovers. Record who accepted each key and when it came back.

- Source: src/templates/loan-tracker.js LogLoan stamps today/time and return state; src/templates/logbook.js; event-core/expr.js today/time, tests/tables.test.js remembered rows passed. Related existing runtime B07 and B09.
- Runtime: remembered unique K1 row holder, acceptedAt, returnedAt; injected clock 3 Jan 09:00 click Ada accepts, guard holder blank; reopen, clock 15:00 click Return, guard return blank; repeat at 16:00 leaves original return timestamp. Reopen shows “Ada: 2027-01-03 09:00 / 2027-01-03 15:00”. Staff-entered record, not identity-proof signature or two-device checkout. Use one ledger row per handover ID rather than overwriting older history when next issued; optional signature drawing and unique key selection. No need for hardware or feature addition for this brief.

## Coordinator comparisons and priorities (advice)

1. **Row-specific authorisation (C03):** private owner/organiser already fits C08, not dispatch where the creator must assign to a different signed-in person. G04 additionally needs independent judgments and mutual release; a general assignee policy helps but cannot alone unlock G04. B01 additionally needs anonymous/public booking and atomic claim. C03 could be unlocked by assignment-aware RLS and supported dispatcher actions; retest linked notes/photos and server direct reads.
2. **Durable outbox (C04):** the baseline already retries with stable IDs in one loaded run, even after server commit and lost response, but cannot preserve pending remote writes across offline close. One durable authenticated outbox may unlock C04 after device testing, and help A05/A07 and later D07/J04 with unreliable networks; not enough to enforce last-slot winners or stock invariants. Keep distinct from shared transactions/confirmed/refused events, and from B04's background email delivery.
3. **Print/media and PDF test queue:** C06 likely solvable with baseline print parts and newer Rental Condition Record/portable backups (also B08). Compare G03's explicit one learner per page, still separate pagination gap; C06 does not demand page breaks. C07 pin-to-history works; G02 resize+zoom/reopen remains a different combined UI test. Verify C06 on main before proposing build, G02 before changing PDF geometry.
4. **Existing reusable templates:** C01 snapshot + C05 invoice/receipt ledger relate to A01/A08/B05/B09; C02 guarded transition relates to G01 validation/B10 maintenance; C09 grouped reminder mirrors Document Checklist and A10 draft, not B04 automatic delivery; C10 custody mirrors B07/B09 without hardware. These six everyday Yes scores suggest examples/workflows before more primitives. C08 queue real RLS verification, not feature development.

## Appendix: reproducible scratch evidence

In a separate checkout at the fixed SHA, put these **temporary** files under app-builder; don't commit them. Use Node 24 (verified v24.24.0). No data services contacted. First build four synthetic picture fixtures (requires Pillow only to generate test PNGs, not to build the app):

```python
from PIL import Image
from pathlib import Path
import base64,json
out={}
for name,col in zip(['KitchenBefore','KitchenAfter','HallBefore','HallAfter'],[(220,30,30),(30,220,30),(30,30,220),(220,180,30)]):
    im=Image.new('RGB',(80,60),col)
    im.save(name+'.png')
    out[name]='data:image/png;base64,'+base64.b64encode(Path(name+'.png').read_bytes()).decode()
Path('c-pictures.json').write_text(json.dumps(out))
```

Save the following as c-audit.mjs and run `node c-audit.mjs`. Expected eight PASS lines. C06 writes c-inspection.html (actual Print output). Optional local headless print command: `chromium --headless --no-sandbox --disable-gpu --no-pdf-header-footer --print-to-pdf="$PWD/c-inspection.pdf" "file://$PWD/c-inspection.html"`; inspect PDF at full size. Browser command failed here because the executable was absent.

```javascript
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {readEventText} from './src/core/event-text-read.js';
import {Runtime} from './src/core/runtime.js';
const data = new Map();
const store = {load: n=>structuredClone(data.get(n)),save:(n,v)=>{data.set(n,structuredClone(v));return true}};
let clock = ()=>new Date(2027,0,3,9,0);
const start=(src,hooks={},reset=true)=>{if(reset)data.clear();const r=readEventText('# App Audit\n\n- event text: 3\n'+src);assert.deepEqual(r.errors,[]);const rt=new Runtime(r.project,{store,hooks,clock:()=>clock()});rt.start();rt.tick();return rt};
const reopen=(src,hooks={})=>start(src,hooks,false);
const inst=(rt,n)=>rt.instancesOf(n)[0];
const click=(rt,n)=>{rt.click(inst(rt,n).id);rt.tick();assert.deepEqual(rt.errors,[])};
const get=(rt,n)=>rt.getVar(n);
const rows=(rt,n)=>rt.tableOf(n);
const txt=(rt,n)=>inst(rt,n).props.text;
function trial(id,fn){try{fn();console.log(id,'PASS')}catch(e){console.error(id,'FAIL',e);process.exitCode=1}}
trial('C01',()=>{
const s=`- variable rate = 100 (remembered)
- table quotes: id, hours (number), materials (number), acceptedRate (number), state, total (computed) (remembered)
  - computed total = hours * if(state == "Accepted", acceptedRate, rate) + materials

  | id | hours | materials | acceptedRate | state |
  |---|---|---|---|---|
  | Q1 | 2 | 20 | 0 | Draft |
  | Q2 | 3 | 10 | 0 | Draft |

# Screen Home
- Result: text ""
- Accept: button "Accept Q1"
- Raise: button "Raise rate"

## Accept clicked
### quotes[0].state == "Draft"
- quotes[0].acceptedRate = rate
- quotes[0].state = "Accepted"

## Raise clicked
- rate = 150

## Every tick
- Result.text = "{quotes[0].total}, {quotes[1].total}"
`;
const rt=start(s);assert.equal(txt(rt,'Result'),'220, 310');click(rt,'Accept');click(rt,'Raise');assert.equal(txt(rt,'Result'),'220, 460');assert.equal(txt(reopen(s),'Result'),'220, 460');
});
trial('C02',()=>{
const s=`- table jobs: id, state (remembered)
  | id | state |
  |---|---|
  | J1 | Doing |
  | J2 | Done |
- table checks: job, status (remembered)
  | job | status |
  |---|---|
  | J1 | Open |
  | J2 | Open |

# Screen Home
- Complete: button "Complete J1"
- CloseCheck: button "Close J1 check"
- Status: text ""
- DoingCards: cards; lists: jobs; where: row.state == "Doing"
- DoneCards: cards; lists: jobs; where: row.state == "Done"

## Complete clicked
### count(filter(filter(checks, "job", "J1"), "status", "Open")) == 0
- jobs[0].state = "Done"
- Status.text = "Complete"
### Else
- Status.text = "Required check open"

## CloseCheck clicked
- checks[0].status = "Closed"
`;
const rt=start(s);click(rt,'Complete');assert.equal(txt(rt,'Status'),'Required check open');assert.equal(rows(rt,'jobs')[0].state,'Doing');assert.deepEqual(rt.viewItems(inst(rt,'DoingCards')).map(x=>x.id),['J1']);click(rt,'CloseCheck');click(rt,'Complete');assert.equal(rows(rt,'jobs')[0].state,'Done');assert.deepEqual(rt.viewItems(inst(rt,'DoneCards')).map(x=>x.id),['J1','J2']);assert.deepEqual(reopen(s).viewItems(inst(reopen(s),'DoneCards')).map(x=>x.id),['J1','J2']);});
trial('C03',()=>{
const s=`- variable technician = "Ada"
- table jobs: id, tech
  | id | tech |
  |---|---|
  | J1 | Ada |
  | J2 | Ben |

# Screen Home
- JobCards: cards; lists: jobs; where: row.tech == technician; titleField: "id"
- Switch: button "Pretend Ben"

## Switch clicked
- technician = "Ben"
`;
const rt=start(s);const shown=()=>rt.viewItems(inst(rt,'JobCards')).map(x=>x.id);assert.deepEqual(shown(),['J1']);click(rt,'Switch');assert.deepEqual(shown(),['J2']);assert.equal(rows(rt,'jobs').length,2);});
trial('C05',()=>{
const s=`- extension export
- table jobs: id, state, agreed (number), invoice (remembered)
  | id | state | agreed | invoice |
  |---|---|---|---|
  | J1 | Accepted | 220 | |
- table invoices: id, job, total (number) (remembered)
- table payments: invoice, amount (number) (remembered)
- computed balance = sum(filter(invoices, "id", "I1"), "total") - sum(filter(payments, "invoice", "I1"), "amount")

# Screen Home
- MakeInvoice: button "Invoice"
- Pay: button "Receive 80"
- PrintButton: button "Statement"
- InvoiceTable: table; shows: invoices
- Due: text ""

## MakeInvoice clicked
### jobs[0].state == "Accepted" and jobs[0].invoice == ""
- Add row to invoices: id = "I1", job = "J1", total = jobs[0].agreed
- jobs[0].invoice = "I1"

## Pay clicked
### balance >= 80
- Add row to payments: invoice = "I1", amount = 80

## PrintButton clicked
- Print InvoiceTable: title = "Statement I1", money = "total", totals = "Balance due: {asMoney(balance)}"

## Every tick
- Due.text = "Balance {asMoney(balance)}"
`;
const rt=start(s);click(rt,'MakeInvoice');click(rt,'MakeInvoice');assert.equal(rows(rt,'invoices').length,1);assert.equal(get(rt,'balance'),220);click(rt,'Pay');const r=reopen(s);click(r,'PrintButton');assert.equal(get(r,'balance'),140);assert.match(r.lastPrint.html,/\$140\.00/);assert.equal(txt(r,'Due'),'Balance $140.00');});
trial('C06',()=>{
const s=`- extension export
- table rooms: name, before (picture), after (picture) (remembered)
  | name | before | after |
  |---|---|---|
  | Kitchen | KitchenBefore | KitchenAfter |
  | Hall | HallBefore | HallAfter |

# Screen Home
- Panel: container; x: 0; y: 0; width: 600; height: 500
- RoomCards: cards; shows: rooms; in: Panel; width: 580; height: 470
- Name: text "{row.name}"; x: 0; y: 0; width: 400; height: 30; in: RoomCards
- BeforeLabel: text "Before"; x: 0; y: 30; width: 180; height: 30; in: RoomCards
- AfterLabel: text "After"; x: 200; y: 30; width: 180; height: 30; in: RoomCards
- BeforePhoto: image; picture: row.before; x: 0; y: 60; width: 180; height: 100; in: RoomCards
- AfterPhoto: image; picture: row.after; x: 200; y: 60; width: 180; height: 100; in: RoomCards
- PrintButton: button "Print"

## PrintButton clicked
- Print Panel: title = "Inspection"
`;
const refs=['KitchenBefore','KitchenAfter','HallBefore','HallAfter'];const urls=JSON.parse(readFileSync('c-pictures.json','utf8'));
const hooks={pictureUrl:v=>urls[v]}; const rt=start(s,hooks);assert.equal(rows(rt,'rooms').length,2);const r=reopen(s,hooks);click(r,'PrintButton');const html=r.lastPrint.html;writeFileSync('c-inspection.html',html);const positions=refs.map(n=>html.indexOf(urls[n]));assert.ok(positions.every((n,i)=>n>=0&&(i==0||n>positions[i-1])),positions.join());assert.equal((html.match(/<figure/g)||[]).length,4);assert.ok(html.indexOf('Kitchen')<positions[0]&&html.indexOf('Hall')>positions[1]&&html.indexOf('Hall')<positions[2]);});
trial('C07',()=>{
const s=`- extension pdf
- variable selected = ""
- table faults: page (number), mark, id, job (remembered)
  | page | mark | id | job |
  |---|---|---|---|
  | 1 | pin:0.2000,0.3000 | F1 | Leak |
  | 1 | pin:0.8000,0.4000 | F2 | Crack |
- table repairs: fault, note (remembered)
  | fault | note |
  |---|---|
  | F1 | Tightened |
  | F2 | Filled |
  | F1 | Tested |

# Screen Home
- Plan: pdf; marks: faults
- History: table; shows: repairs
- Status: text ""

## Plan.mark clicked
- selected = faults[Plan.selectedRow].id
- Filter History by "fault" == selected
- Status.text = faults[Plan.selectedRow].job
`;
let rt=start(s);rt.userChange(inst(rt,'Plan').id,{markClicked:{rowIndex:0}});rt.tick();assert.equal(txt(rt,'Status'),'Leak');assert.deepEqual(rt.viewItems(inst(rt,'History')).map(x=>x.note),['Tightened','Tested']);rt=reopen(s);rt.userChange(inst(rt,'Plan').id,{markClicked:{rowIndex:1}});rt.tick();assert.equal(txt(rt,'Status'),'Crack');assert.deepEqual(rt.viewItems(inst(rt,'History')).map(x=>x.note),['Filled']);assert.deepEqual(rt.errors,[]);});
trial('C09',()=>{
const s=`- computed cutoff = addDays(today(), 30)
- table docs: owner, name, expiry (remembered)
  | owner | name | expiry |
  |---|---|---|
  | A | Insurance | 2027-01-20 |
  | A | Licence | 2027-01-15 |
  | A | Other | 2027-03-01 |
  | B | Cert | 2027-01-30 |
- table owners: id
  | id |
  |---|
  | A |
  | B |
- table drafts: owner, message
- variable message = ""
- variable who = ""

# Screen Home
- Prepare: button "Prepare reminders"
- Results: table; shows: drafts

## Prepare clicked
- Clear drafts
### For each row in owners
- who = row.id
- message = ""
#### For each row in docs where row.owner == who and row.expiry != "" and row.expiry <= cutoff
- message = "{message}{row.name}; "
#### Always
##### message != ""
- Add row to drafts: owner = who, message = message
`;
const rt=start(s);click(rt,'Prepare');assert.deepEqual(rows(rt,'drafts').map(r=>[r.owner,r.message]),[['A','Insurance; Licence; '],['B','Cert; ']]);click(rt,'Prepare');assert.equal(rows(rt,'drafts').length,2);const r=reopen(s);click(r,'Prepare');assert.equal(rows(r,'drafts').length,2);});
trial('C10',()=>{
const s=`- table keys: id, holder, acceptedAt, returnedAt (remembered)
  | id | holder | acceptedAt | returnedAt |
  |---|---|---|---|
  | K1 | | | |

# Screen Home
- Accept: button "Ada accepts"
- ReturnKey: button "Return"
- Status: text ""

## Accept clicked
### keys[0].holder == ""
- keys[0].holder = "Ada"
- keys[0].acceptedAt = "{today()} {time()}"

## ReturnKey clicked
### keys[0].holder != "" and keys[0].returnedAt == ""
- keys[0].returnedAt = "{today()} {time()}"

## Every tick
- Status.text = "{keys[0].holder}: {keys[0].acceptedAt} / {keys[0].returnedAt}"
`;
let rt=start(s);click(rt,'Accept');clock=()=>new Date(2027,0,3,15,0);rt=reopen(s);click(rt,'ReturnKey');clock=()=>new Date(2027,0,3,16,0);click(rt,'ReturnKey');assert.equal(txt(reopen(s),'Status'),'Ada: 2027-01-03 09:00 / 2027-01-03 15:00');});
```

For C04/C08: copy baseline tests/supabase.test.js to tests/c-audit-supabase.test.js and append below. Run `node --test --test-name-pattern 'C04|C08' tests/c-audit-supabase.test.js`. Three tests pass; second pass confirms the **gap**. Stand-in server simulates duplicate UUID after lost acknowledgement; it is not actual PostgreSQL or a live network. No test code is being shipped.

```javascript
test('C04 consecutive reconnects including lost first acknowledgement', async () => {
  const p = project([row(1)]), real = p.fetch; let lose = false;
  p.fetch = async (url, opts) => {
    if (opts.method === 'POST' && url.includes('/rest/v1/')) {
      const b = JSON.parse(opts.body);
      if (p.down) return real(url, opts);
      if (b.some(r => p.rows.some(x => x._row_id === r._row_id))) return {ok:false,status:409,text:async()=>JSON.stringify({code:'23505',message:'duplicate'})};
      const result = await real(url,opts);
      if (lose) {lose=false;throw new TypeError('lost reply after commit')}
      return result;
    }
    return real(url,opts);
  };
  const t=await running(p);p.down=true;
  t.act({type:'tableAdd',table:'Log',values:{book:'"J1 note"'}});
  await t.save();assert.ok(t.online.unsaved);assert.equal(p.rows.length,1);
  p.down=false;lose=true;await t.online.refresh('Log');
  assert.equal(p.rows.filter(r=>r.book==='J1 note').length,1);assert.ok(t.online.unsaved);
  p.down=true;await t.online.refresh('Log');p.down=false;await t.online.refresh('Log');
  assert.equal(p.rows.filter(r=>r.book==='J1 note').length,1);assert.ok(!t.online.unsaved);assert.equal(t.log().filter(r=>r.book==='J1 note').length,1);
  const fresh=await running(p);assert.equal(fresh.log().filter(r=>r.book==='J1 note').length,1);
});
test('C04 closed before reconnect loses unsaved private row', async () => {
  const p=project([row(1)]), t=await running(p);p.down=true;
  t.act({type:'tableAdd',table:'Log',values:{book:'"offline job note"'}});await t.save();assert.ok(t.online.unsaved);
  await t.online.stop();p.down=false;const fresh=await running(p);
  assert.equal(fresh.log().some(r=>r.book==='offline job note'),false);
});
test('C08 private request submitted and isolated across sessions (mock server)', async () => {
  const p=project(), ana=await running(p,{who:'ana'});
  ana.act({type:'tableAdd',table:'Log',values:{book:'"Ana leaking tap"'}});await ana.save();
  const ben=await running(p,{who:'ben'});assert.equal(ben.log().length,0);
  ben.act({type:'tableAdd',table:'Log',values:{book:'"Ben cracked tile"'}});await ben.save();
  assert.deepEqual(ben.log().map(r=>r.book),['Ben cracked tile']);
  const fresh=await running(p,{who:'ana'});assert.deepEqual(fresh.log().map(r=>r.book),['Ana leaking tap']);
  assert.equal(p.rows.length,2);
});
```

Handover: report finished; coordinator can review and request retests. Retarget PR to main if plan merges. Do not merge or publish under this audit.
