# Coverage audit D · Professional services and events

## Where it's up to

3 January 2027 (Sydney), ChatGPT. **Complete D01–D10; ready for coordinator review.** Next: coordinator records counts and reviews D03/D04/D07/D08 alongside A05/A07/B01/G04; queue the unresolved checks below. Fixed baseline App Builder 2.105.0, `9ebe76ce06775a575f237faa774c516439c24d63`, including Site Builder at that SHA. Report branch `coverage-d`, PR #152 against `app-builder-coverage-plan`. Only this report changed. No implementation, merge, publish, real customer data, AI evaluation or live services.

## Scorecard

| ID | Prototype / route | Everyday / route | Dependencies | Evidence | Blockers | Smallest useful change |
|---|---|---|---|---|---|---|
| D01 | Yes / Events | Yes / Events | None | E1 | None; supply closure dates, weekends built in | Enquiry tracker template |
| D02 | Yes / Events | Yes / Events | None | E2 | Blank filter means no filter; explicit Unbilled state | Timesheet and bill ledger template |
| D03 | Yes / Events | Partial / Missing | Supabase, client teams; private file store if collecting links | E3 | No native per-client group read/write/file policy in one shared deployment | Scoped team membership and linked-row/file policies |
| D04 | Yes / Events | Unknown / ? | Supabase, separate sign-ins | E4 | Strict lock with take-back off not exercised on real DB by this audit | Configure back:false, test submitter/organiser direct requests |
| D05 | Yes / Events | Yes / Events | CSV saved from spreadsheet | E5 | No direct XLSX import; UI preview shows proposed values rather than old/new diff | Instructions: stable unique ID, match, preview |
| D06 | Yes / Events | Unknown / ? | Site Builder, Google Forms/Sheets, authenticated organiser import | E6 | Real submission, private sheet and organiser import end-to-end not verified; pull not push | Test public form → private sheet → Get registrations |
| D07 | Yes / Events | Unknown / ? | Supabase, two connected gates; optional scanner | E7 | Stale peer writes and optimistic confirmation; versioned organiser alternative untested | Confirm/refuse shared single-row claim, test race first |
| D08 | Yes / Events | Partial / Missing | Hosted checkout provider, trusted confirmation, possibly Supabase | E8 | URL only, no authenticated payment callback or reservation settlement; manual route untested | Trusted confirmation/order ID and idempotent reservation |
| D09 | Yes / Events | Unknown / ? | Export extension, browser/physical printer | E9 | One-sheet output and badge stock alignment not verified | Print-fit preview/label layout only if real paper trial needs it |
| D10 | Yes / Events | Yes / Events | None | E10 | None; stable participant IDs | Session attendance template with distinct total |

**Prototype: 10 Yes, 0 Partial, 0 No, 0 Unknown. Everyday: 4 Yes, 2 Partial, 0 No, 4 Unknown.** Professional services D01–D05: 5/5 prototype Yes, 3/5 everyday Yes. Events D06–D10: 5/5 prototype Yes, 1/5 everyday Yes. No everyday Yes requires custom code or an external service. Two prototype Yes (D06/D08) simulate an external dependency; no live service success claimed; D06 also uses Site Builder; D03/D04/D07 simulate shared users on one device rather than exercising security. Local success is scoped to one user/device, the plan's default. D03/D08 have known integration/policy gaps; D04/D06/D07/D09 retain Unknown because a plausible existing or companion route remains unverified.

## Briefs and evidence

Paths below relative to `app-builder/` unless otherwise indicated. All source references are to fixed baseline. E1–E10 are actual local parser+Runtime fixture runs, not a maker UI or real-world trial. Exact script in appendix; recorded outcomes also below. Reopened records use a fresh Runtime with a Map-backed store (structuredClone on read/write), not actual browser localStorage. For D03/D04/D07/D08 the buttons represent users or provider events, explicitly a simulation.

### E1 · D01 Track enquiries by stage. A follow-up due on a closed day moves to the next working day.

- Source inspection: `../event-core/expr.js` addWorkingDays and `../event-core/computed.js` computedIn; `src/templates/kanban.js` stage board and `src/templates/document-checklist.js` follow-up dates. addWorkingDays skips weekends/closure dates, but zero days returns original date. To preserve an already-open intended date, use addWorkingDays(addDays(wanted,-1),1,closed,"day"), guard blank wanted with if(wanted == "", "", ...).
- Test run: remembered closed table 25 Jan 2027, enquiries Ada/New/23 Jan and Bea/Contacted/26 Jan. Expected both due 26 Jan, then Ada stage Contacted after clicking Move and reopen; observed exactly. `tests/working-days.test.js` “working days skip weekends”, “and the dates in a table or a list”, “in a column, it follows the table of dates” passed. Browser test read `tests/browser/working-days.test.mjs` phone/laptop dates; not rerun.
- Remaining: calendar for actual business (weekend openings not modelled by helper; can use explicit day table/loop if necessary), blank and timezone checks, complete maker UI. Ordinary working-week assumed. B02 likewise supports explicit calendar dates with local state; no background reminder asserted in D01.

### E2 · D02 Log billable time. Exclude entries already invoiced when preparing the next bill.

- Source inspection: `src/core/runtime.js` table changes, computed columns/filtering, `src/templates/logbook.js` timestamps, `src/templates/budget.js` totals and `tests/print-page.test.js` invoice rendering. Bill ledger: stable entry ID, hours, bill ID or Unbilled, client ID in a full app. Mark with one bill ID after the bill is finalised, calculate totals from Unbilled not through subtracting old bills.
- Test run: T1 2 h INV1, T2 3 h Unbilled; computed total = sum(filter(entries,"bill","Unbilled"),"hours"). Log T3 1.5 h Unbilled. Bill loops unbilled rows and sets INV2. Expected 3→4.5→0; repeated bill click remains 0 and reopen 0; observed. Initial attempt with empty-string filter returned 5 rather than 3; confirmed `../event-core/expr.js` FUNCS.filter deliberately returns all if target empty. Explicit state fixes it. A reusable instructional note, not new feature. Existing table/list tests passed.
- Remaining: invoice layout/customer-specific totals and payments outside brief. A08 status/ledger guard and A10 open orders similarly derive from explicit state. No multi-user, accounting or tax certification implied.

### E3 · D03 Collect documents from client teams. Colleagues share a checklist but other clients cannot see it.

- Test run simulation: remembered docs A/ID/Missing and B/Permit/Missing. Update A to Received, switch B and see Permit only, switch A and see Received; reopen persisted status. Passed. The full runtime can still read both rows, so this demonstrates role-specific visible workflow, NOT access control.
- Source/template inspection: `src/templates/document-checklist.js` supports reminders, file links, arrival/check dates; files stay in their original drive, no automatic upload into team folders. `src/core/supabase.js` setupParts/editRules/WHO/RULES_SAY, LIST, followBody, photoPart: private rows one owner; shared rows entire signed-in group; organiser sees everyone's rows across organiser tables; linked rows follow parent permissions. No team membership predicate or per-client organiser in the supported policy generator; a client field/filter is not a permission. Private file links need existing provider ACLs too. Existing `tests/supabase.test.js` own, shared, organiser and linked examples passed using network stand-ins. `tests/supabase-rules.test.js` real database cases skipped. No sign-in or external file tried.
- Everyday Partial for one shared app, not a blanket No: collection/status works. Separate app and separate Supabase project per client with their own accounts and privately shared folders may be a reasonable manual isolation workaround (untried, duplicated administration, no central checklist). Require server-side group membership for a single multi-client deployment. Test client A's two members can read/update A's checklist, client B cannot read A even by direct API or guessed ID/file URL, reverse direction, revoke member, reopen. Related C03/C08/H school roles and G04, but G04 additionally needs delayed joint release.

### E4 · D04 Review expenses. A submitter cannot approve their own claim or edit it after submission.

- Test run simulation: A submits $25 Draft, attempts edit to $99 and approve; state stays Submitted/$25; B approves and state reopens Approved. Passed. Server policy generation also exercised: setupText with status Draft/Submitted, only decision, back:false, all:false, remove:false contains waypoints_own and waypoints_sent, and lacks the take-back exception. This is a generated SQL assertion, not a database execution.
- `src/templates/request-and-decide.js` is almost exact, including expense, receipt picture and decision. Its default lock sets back:true, shows Take it back to change it. For strict wording, set back:false and remove/hide the take-back action; otherwise a submitter can reopen and change. `src/core/supabase.js` lockBody distinguishes own row even for organisers, onlyCheck protects decision fields, owner locked after send, and version increments. An organiser can decide another's claim; the template hides Add for organisers, so to allow them to submit, add a submission action and retain server restriction. Do not rely on typed sentBy/answeredBy or visibility as identity.
- Existing tests run: `tests/supabase.test.js` “locking: the text is made from the settings, and only sound ones are used”, “a locked table: a stale change isn’t saved, and a refusal says why” passed. Existing test read: `tests/supabase-rules.test.js` “rows lock once they’re sent, in a real database” includes organiser trying to approve own row, ordinary owner can't change sent, back:false refuses return to Draft; skipped locally (no RULES_PSQL). Browser test `tests/browser/supabase.test.mjs` “rows lock once they’re sent: set up, tried, and used on two devices” includes self-approval refusal; baseline CI passed as a suite, not rerun here. Baseline NOW documents prior Supabase software trial, not a real project. Strict configuration and two-role direct requests not newly exercised; Everyday Unknown, no known missing primitive. Compare G04: joint blind release not supported; simple own-row lock is supported. Do not combine as one missing feature.
- Retest on local Postgres or authorised isolated Supabase: submit as ordinary person and as organiser; owner attempts update, approve, delete and return to Draft; second organiser approves exact version; permission and unchanged state after refresh; test receipt attachments. No approval on Matthew's project requested.

### E5 · D05 Import a corrected spreadsheet. Match existing clients by ID and preview changes before saving.

- Source: `src/core/catalog.js` importCsv; `src/core/runtime.js` pasteAnswer/readAnswer/putAnswer; `src/core/ai-chat.js` readAnswer matches fields, detects repeated incoming IDs or blank matching key, and separates change/add; `src/ui/open-file.js` openCsv accepts CSV/TSV/text; `src/ui/ai-chat.js` chooseAnswer displays proposed rows and counts before Put in the table, disables when problems. Not direct binary XLSX. Preview shows proposed values (first 50 plus count), not a field-by-field old/new diff; if the brief requires a full diff, treat that as an enhancement. Source inspection confirms UI behaviour, not a new UI trial.
- Test run: clients C1 Alice old@example.com, C2 Ben ben@example.com, CSV C1 Alice new@example.com, C3 Cy cy@example.com. readAnswer gives one change/one add; existing data unchanged before confirm; putAnswer accepted; reopened C1 new, C2 unchanged, C3 added. Duplicate incoming ID C1 twice raises problems and doesn't mutate. All passed. Existing `tests/outside-world.test.js` CSV matching in app and other tests passed; `tests/ai-chat.test.js` “match fills in the row that is there, in the columns that came back” read, full file couldn't start due missing samples.js. Existing IDs must be unique (readAnswer Map uses first matching existing row if duplicates; add app-specific uniqueness check). Case-insensitive match; use stable string IDs with leading zeros preserved and no case-only collision.
- Remaining: actual file picker/preview and cancellation, >50 rows and duplicate pre-existing keys; if needed add old/new diff and duplicate-existing-ID refusal. Default everyday Yes for demonstrated local unique-ID and CSV route, not Excel live synchronisation. No custom code needed in the actual app.

### E6 · D06 Publish registration through a site. A submitted registration reaches a private organiser list.

- Source/template inspection: companion `../site-builder/src/core/google-form.js` readPrefilled/matchFields/sendAddress/cleanGoogle permits form ID and question mapping, not sheet/edit URL; `../site-builder/plans/google-form-plan.md` says form public but sheet private, linked from Responses. Site Builder generated form posts to Google's formResponse, or public Google Form button. `src/templates/website-messages.js` collects in organiser app with Import form answers; `src/ui/form-answers.js` getFormAnswers signs into Google and reads only selected sheet, manually initiated, not on arbitrary exported standalone address. No sheet marked public needed. Private data does not belong in a public shared app definition. Keep recipient app in My apps or ordinary private local run, and sheet ACL private; disable public response summaries. This is more than a mere external link: App Builder imports and manages registrations (dedup, attendance, filtering).
- Test run: synthetic Site Builder form prefilled ID MADE-UP maps Name and Session to entry.1 and entry.2 and correct destination URL. Runtime Import form answers to registrations receives synthetic CSV with Ada Art and Bea Music both same timestamp; expected two rows first, zero repeated, two after reopen; observed. No POST to Google, no published site or live account. Existing `tests/form-answers.test.js` “each answer comes in once” read (couldn't load grow-cards.js in partial checkout); `tests/browser/form-answers.test.mjs` sign-in, sheet picking and once-only tests read; Site Builder `tests/google-form.test.js` page/field mapping read; suite CI passed. NOW notes earlier real form test but not this exact private registration/workflow.
- Everyday Unknown: existing companion + Google route plausible; not automatic live arrivals in App Builder, organiser presses Get registrations. Test anonymous visitor sees only form, real synthetic response submitted, organizer alone reads Sheet, Get registrations imports once and reopens, other visitor denied direct sheet URL. Test account/service needed, no actual registrations sent. If brief needs automatic pushed update rather than manual import, that is a separate connector/scheduling gap. Related B01 lacks public exclusive booking, whereas D06 registration is not an exclusive slot and can use form answers.

### E7 · D07 Check tickets at two gates. A repeated ticket is flagged at either gate.

- Test run simulation: remembered T1/used=no, buttons Gate A and Gate B trigger Check(). First marks used yes and displays Admit; second shows Already used, also after reopen. Passed; no two clients, no claims about actual cameras. Typed ticket code or keyboard scanner suffices for core; `src/templates/hire-desk.js` and `src/ui/scan-view.js` support Scanner if wanted, B07 also uses serial duplicate scan guard.
- Source: `src/own-rows.js` OwnRows.changed/save/pass queues optimistic local edits; `src/supabase-client.js` Account.change conditional version check on versioned rows; `src/core/supabase.js` lockBody only organiser table lock generated. Ordinary shared rows can be stale, both gate operators see no, both could signal Admit; eventual single used flag is not reliable duplicate admission prevention. Single pre-existing versioned ticket row with organiser role and guarded confirmed/refused response plausible, but broad rights and delayed optimistic UI complicate it. Existing Supabase stale change test passed with mocked fetch, two-device browser tests read; A05/B01 already found same issue. A07 is related but multi-row stock invariants differ. No safe confirmed cross-device claim demonstrated.
- Everyday Unknown: simultaneous scans at two gates and sequential scan with stale second device not tested. Gate A and B same T1 with controlled network delay, confirm exactly one admission before opening gate; rejected gate sees Already used/refresh, offline/timeout says Not confirmed rather than admit, repeat retry idempotent. Try one versioned row before recommending a new server-guarded claim action. Real hardware optional; if actual optical scans used test B07 too.

### E8 · D08 Sell workshop places via hosted checkout. Only confirmed payment secures a place.

- Test run simulation: Open "https://checkout.example.com/workshop" intercepted via Runtime openLink hook, no network. Pending booking Ada/paid=no, total secured 0 after click and checkout-return button, simulated provider confirms -> 1; confirm twice and reopen still 1. This demonstrates state machine, NOT payment proof. `src/core/catalog.js` openLink opens a new tab, `src/core/runtime.js` openLink invokes hook. `src/core/web-data.js` allowed external feeds are predefined public data; `src/core/extensions.js`/catalog/runtime/templates searched, no checkout integration, server payment notification, signed webhook, or reservation transaction found. Browser-return URL, user checkbox, pasted receipt or claimed card payment is not trusted confirmation. Do not embed provider secrets or accept card details.
- Everyday Partial for integrated checkout: App Builder can link out and maintain place/payment state but lacks verified provider result. A trusted organiser checking paid status in provider's dashboard and only then recording a payment/order ID may work for a small manual process; not tested, no automatic claim or live stock guarantee. If hosted checkout service by itself handles allocation, that does not count as App Builder coverage. Assumption: acceptance includes trustworthy linkage of confirmation to booking, not merely a button.
- Smallest useful change if automatic needed: optional server-side adapter for a chosen provider, verifies signed confirmation against order, amount/currency/status and stable booking ID, handles repeated events idempotently, never marks paid on cancel/pending, capacity confirmed transactionally if finite places. Test synthetic signed event stand-in, failure/retry and race; provider sandbox only with approval. No payment was taken. Related A05/B01 allocation and A07 atomic ledger, but payment proof independent.

### E9 · D09 Generate name badges. Print one sheet for selected attendees without duplicates.

- Source: `src/core/print-parts.js` cards and grid map visible rows to one designed or default Card each; `src/core/print-page.js` grid columns, card break-inside:avoid and margins; `src/core/runtime.js` printParts produces one HTML document. Select via remembered per-ID boolean, not appending selected person to another list; keeps one row/person. If data has multiple registrations per person, build unique attendee table before printing. Print Container holding filtered Cards, rather than Print Cards (latter prints table). 
- Test run: attendees A/Ada picked yes, B/Bea no, C/Cy yes; click Select Ada twice, reopen, Print Sheet. Exactly two cards, Ada and Cy once each, Bea absent; observed generated HTML and wrote scratch `/tmp/audit-d-badges.html`. Existing tests `tests/print-parts.test.js` “Cards, designed or not, print a card for each row showing” and “only what’s showing is printed” passed. Browser test `tests/browser/print-page.test.mjs` Container print read; exact baseline CI suite passed. Headless Chromium attempt failed: wrapper /usr/bin/chromium points to missing /usr/lib/chromium/chromium; no PDF and no paper trial.
- Everyday Unknown for bounded one-sheet selection (two badges) because actual page count, size, alignment and print output untried. If literal one sheet for an arbitrary number, impossible without sizing/limit; use practical selection capacity, then more sheets. Compare G03 Partial: explicit one page per learner is not provided; D09 wants a grid on one sheet, existing grid is suitable but physical fit untested. Test actual A4/PDF and badge stock size with 2, full sheet and overcapacity, no duplicates, select after reordering. Only request print-fit preview/label dimensions if trial finds gap, not automatic new page per card.

### E10 · D10 Compare attendance by session. Count a returning participant once in the event total.

- Source: `src/core/runtime.js` for-each loops, remembered tables, `../event-core/expr.js` contains/count/filter, `../event-core/computed.js` computed counts; A09 uses comparable grouped counts, G05 distinguishes individual denominator from row count. One log row per person/session, unique participant list rebuilt from log rather than incrementing event total on each attendance; display per-session counts in table or chart. 
- Test run: A Art, B Art, A Music: Art=2, Music=1, event=2. Revisit logs B Music guarded by count of matching participant/session zero; click twice, Art=2/Music=2/event=2, reopen same values. Actual Event Text loop adds only if contains(people,row.person)==false; no custom code. Passed. Existing `tests/list-functions.test.js` aggregates & `tests/tables.test.js` remembered table tests passed. 
- Remaining: stable ID not displayed name, configurable session list, simultaneous gates distinct from this one-device analysis brief, volume/performance. No new distinct-count function required though a helper might make it easier.

## Test record and limits

- Direct clone attempted via GitHub and configured git host: SSL certificate errors. Reconstructed the relevant baseline files through authenticated GitHub fetch at exact SHA, verified version.js 2.105.0. Local Node v24.24.0. No full repo checkout, npm build or browser run claimed.
- Clean baseline subset: `cd app-builder && node --test tests/{working-days,supabase,supabase-rules,print-parts,print-page,list-functions,tables,outside-world,online-data,contact-money}.test.js`: 146 passed, 0 failed, 6 skipped (local real Postgres tests; no psql/RULES_PSQL available). Initial run with form-match/form-row added: 163 passed, six skipped, six failed from missing form fixtures/apps (partial retrieval). Additional ai-chat/form-answers files failed to load due missing samples.js/grow-cards.js. Not product failures or claimed passes. Read related browser tests only. Ten custom fixtures in appendix passed after syntax corrections and the blank-filter discovery.
- Existing exact baseline CI verified, not rerun: App Builder [53227127439](https://github.com/edu-matthew-pham/waypoints-tools/actions/runs/53227127439) unit/event-core, builds, all four browser shards plus code Firefox/WebKit succeeded; lessons skipped. Site Builder [53227127335](https://github.com/edu-matthew-pham/waypoints-tools/actions/runs/53227127335) unit, build, WebKit and four browser shards succeeded. Hand checks [53227127306](https://github.com/edu-matthew-pham/waypoints-tools/actions/runs/53227127306) cancelled. Prior tests do not replace task-specific trials. Headless print via `chromium --headless --no-sandbox --disable-gpu --user-data-dir=/tmp/audit-d-chrome --no-pdf-header-footer --print-to-pdf=/tmp/audit-d-badges.pdf file:///tmp/audit-d-badges.html` failed missing Chromium binary. 
- Newer main comparison (not scored): at this checkpoint App Builder 2.107.0 (seven commits ahead); runtime form-recheck and backup-media changes, print-page white-space:pre-line for table cells; no relevant native team policy/payment/confirmed gate change observed in compare file list. History/backup useful for records, not a claim that any D gap closed. Retest current main after synthesis, especially permissions and print layout.

## Handover for coordinator

- D01/D02/D05/D10 already covered for local use. Templates/instructions rather than generic feature work; D02 blank filter deserves explicit guidance, D05 stable unique IDs and preview existing/proposed differences if users need more.
- **Tenant/team access** D03 requires per-client group permissions in shared deployment; may unlock additional team/tenant workflows (C03/C08 etc; compare their reports, don't add scores yet). Distinct from G04 mutual blind release.
- **Confirmed shared claim** D07 aligns with A05 and future H06, B01 additionally public customer access; A07/E07 need guarded multi-row or ledger invariants. Test one versioned row first. 
- **Trusted hosted checkout** D08 is separate dependency from claim/stock: payment authenticity, ID correlation, idempotent confirmation and if capacity-limited, atomic settlement. A manual external-dashboard workaround should be tried before feature commitment.
- **D04** strict no-take-back existing lock likely enough; configure and test actual server. **D06** private Google registration path likely enough for organiser pull; test privacy + reopen. **D09** test A4/label sheets, not G03's page-per-learner gap.
- Ready for review; no change to coordination index (coordinator owns it). No publish needed. Next person can copy script below into fixed baseline for exact reproduction and run missing browser/device/service checks independently.

## Appendix · Reproduce the ten runtime checks

Checkout fixed SHA in a separate worktree. Save the following as `app-builder/audit-d.mjs` temporarily (do not commit) and run `cd app-builder && node audit-d.mjs` under Node 24. It never calls a live service, even D08's link is intercepted. Expected output: ten passed lines. It writes print HTML to /tmp only; no real paper print. These are deliberately small synthetic fixtures, not complete deployable apps. Remove scratch script after use.

```js
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {readEventText} from './src/core/event-text-read.js';
import {Runtime} from './src/core/runtime.js';
import {readPrefilled,matchFields,sendAddress} from '../site-builder/src/core/google-form.js';
import {setupText} from './src/core/supabase.js';
const store=()=>{const m=new Map();return {load:k=>structuredClone(m.get(k)),save:(k,v)=>m.set(k,structuredClone(v)),remove:k=>m.delete(k)}};
function run(body,s=store(),hooks={}){const p=readEventText('# App Audit\n- event text: 3\n'+body);assert.deepEqual(p.errors,[]);const rt=new Runtime(p.project,{store:s,hooks});rt.start();rt.tick();assert.deepEqual(rt.errors,[]);return rt}
const click=(r,n)=>{r.click(r.instancesOf(n)[0].id);r.tick();assert.deepEqual(r.errors,[])};
const val=(r,n)=>r.globals.get(n),txt=(r,n)=>r.instancesOf(n)[0].props.text;
const d1=`
- table closed: day (remembered)

  | day |
  |---|
  | 2027-01-25 |

- table enquiries: client, stage, wanted, due (computed) (remembered)
  - computed due = addWorkingDays(addDays(wanted, -1), 1, closed, "day")

  | client | stage | wanted |
  |---|---|---|
  | Ada | New | 2027-01-23 |
  | Bea | Contacted | 2027-01-26 |

# Screen Home
- T: table; shows: enquiries
- Move: button "Contacted"

## Move clicked
- enquiries[0].stage = "Contacted"
`;
let s=store(),r=run(d1,s);assert.deepEqual(val(r,'enquiries').map(x=>x.due),['2027-01-26','2027-01-26']);click(r,'Move');assert.equal(val(run(d1,s),'enquiries')[0].stage,'Contacted');console.log('D01 passed');
const d2=`
- table entries: id, hours (number), bill (remembered)

  | id | hours | bill |
  |---|---|---|
  | T1 | 2 | INV1 |
  | T2 | 3 | Unbilled |

- computed total = sum(filter(entries, "bill", "Unbilled"), "hours")

# Screen Home
- T: table; shows: entries
- Amount: text "{total}"
- Log: button "Log"
- Bill: button "Mark invoiced"

## Screen starts
- Filter T by "bill" == "Unbilled"

## Log clicked
- Add row to entries: id = "T3", hours = 1.5, bill = "Unbilled"

## Bill clicked
### For each row in entries where row.bill == "Unbilled"
- entries[index].bill = "INV2"
`;
s=store();r=run(d2,s);assert.equal(txt(r,'Amount'),'3');click(r,'Log');assert.equal(txt(r,'Amount'),'4.5');click(r,'Bill');click(r,'Bill');assert.equal(txt(r,'Amount'),'0');assert.equal(txt(run(d2,s),'Amount'),'0');console.log('D02 passed');
const d3=`
- variable team = "A"
- table docs: client, what, status (remembered)

  | client | what | status |
  |---|---|---|
  | A | ID | Missing |
  | B | Permit | Missing |

# Screen Home
- T: table; shows: docs
- Arrive: button "A arrived"
- A: button "Team A"
- B: button "Team B"

## Screen starts
- Filter T by "client" == team

## Arrive clicked
- docs[0].status = "Received"

## B clicked
- team = "B"
- Filter T by "client" == team

## A clicked
- team = "A"
- Filter T by "client" == team
`;
s=store();r=run(d3,s);click(r,'Arrive');click(r,'B');assert.deepEqual(r.viewItems(r.instancesOf('T')[0]).map(x=>x.what),['Permit']);click(r,'A');assert.equal(r.viewItems(r.instancesOf('T')[0])[0].status,'Received');assert.equal(val(run(d3,s),'docs')[0].status,'Received');console.log('D03 simulation passed');
const d4=`
- table claims: owner, amount (number), status (remembered)

  | owner | amount | status |
  |---|---|---|
  | A | 25 | Draft |

- variable who = "A"

# Screen Home
- T: table; shows: claims
- Send: button "Submit"
- Edit: button "Edit"
- Approve: button "Approve"
- Other: button "Reviewer"

## Send clicked
- claims[0].status = "Submitted"

## Edit clicked
### claims[0].status == "Draft" and claims[0].owner == who
- claims[0].amount = 99

## Approve clicked
### who != claims[0].owner and claims[0].status == "Submitted"
- claims[0].status = "Approved"

## Other clicked
- who = "B"
`;
s=store();r=run(d4,s);click(r,'Send');click(r,'Edit');click(r,'Approve');assert.deepEqual(val(r,'claims')[0],{owner:'A',amount:25,status:'Submitted'});click(r,'Other');click(r,'Approve');assert.equal(val(run(d4,s),'claims')[0].status,'Approved');const claimTable={name:'Claims',table:{fields:[{name:'status',type:'text'},{name:'amount',type:'number'},{name:'decision',type:'text'}]},value:[]};const sql=setupText(claimTable,'claims','organiser',{column:'status',open:'Draft',sent:'Submitted',only:['decision'],back:false,all:false,remove:false});assert.match(sql,/waypoints_own/);assert.match(sql,/waypoints_sent/);assert.doesNotMatch(sql,/and not \(tg_op = 'UPDATE' and was = 'Submitted'/);console.log('D04 simulation and lock generation passed');
const d5=`
- extension export
- table clients: id, name, email (remembered)

  | id | name | email |
  |---|---|---|
  | C1 | Alice | old@example.com |
  | C2 | Ben | ben@example.com |

# Screen Home
- T: table; shows: clients
- Load: button "Import"

## Load clicked
- Import CSV to clients: match = "id"
`;
s=store();r=run(d5,s);click(r,'Load');let csv='id,name,email\nC1,Alice,new@example.com\nC3,Cy,cy@example.com';let preview=r.readAnswer(csv);assert.deepEqual(preview.problems,[]);assert.equal(preview.change.length,1);assert.equal(preview.add.length,1);assert.equal(val(r,'clients')[0].email,'old@example.com');r.putAnswer(csv);assert.deepEqual(val(run(d5,s),'clients').map(x=>[x.id,x.email]),[['C1','new@example.com'],['C2','ben@example.com'],['C3','cy@example.com']]);click(r,'Load');let invalid='id,email\nC1,x@example.com\nC1,y@example.com';assert.ok(r.readAnswer(invalid).problems.length);assert.ok(r.putAnswer(invalid).problems.length);assert.equal(val(r,'clients')[0].email,'new@example.com');console.log('D05 passed');
const d6=`
- extension formanswers
- table registrations: timestamp, name, session (remembered)

# Screen Home
- T: table; shows: registrations
- Fetch: button "Get registrations"

## Fetch clicked
- Import form answers to registrations
`;
s=store();r=run(d6,s);click(r,'Fetch');csv='Timestamp,Name,Session\n03/01/2027 10:00:00,Ada,Art\n03/01/2027 10:00:00,Bea,Music';let got=r.putAnswers('registrations',{text:csv,extra:'',seen:{}});assert.equal(got.add.length,2);assert.equal(r.putAnswers('registrations',{text:csv,extra:'',seen:got.seen}).add.length,0);assert.equal(val(run(d6,s),'registrations').length,2);const form=readPrefilled('https://docs.google.com/forms/d/e/MADE-UP/viewform?entry.1=Name&entry.2=Session');assert.deepEqual(matchFields([{label:'Name'},{label:'Session'}],form.questions),['entry.1','entry.2']);assert.equal(sendAddress(form.form),'https://docs.google.com/forms/d/e/MADE-UP/formResponse');console.log('D06 synthetic mapping/import passed');
const d7=`
- table tickets: code, used (remembered)

  | code | used |
  |---|---|
  | T1 | no |

# Screen Home
- Status: text ""
- GateA: button "Gate A: T1"
- GateB: button "Gate B: T1"

## GateA clicked
- Check()

## GateB clicked
- Check()

# Function Check()
### tickets[0].used == "yes"
- Status.text = "Already used"
### Else
- tickets[0].used = "yes"
- Status.text = "Admit"
`;
s=store();r=run(d7,s);click(r,'GateA');assert.equal(txt(r,'Status'),'Admit');click(r,'GateB');assert.equal(txt(r,'Status'),'Already used');r=run(d7,s);click(r,'GateB');assert.equal(txt(r,'Status'),'Already used');console.log('D07 simulation passed');
const d8=`
- table bookings: person, paid (remembered)

  | person | paid |
  |---|---|
  | Ada | no |

- computed secured = count(filter(bookings, "paid", "yes"))

# Screen Home
- T: table; shows: bookings
- Total: text "{secured}"
- Checkout: button "Checkout"
- Return: button "Checkout return"
- Confirm: button "SIMULATED provider confirmation"

## Checkout clicked
- Open "https://checkout.example.com/workshop"

## Return clicked
- Toast "Waiting for payment confirmation"

## Confirm clicked
- bookings[0].paid = "yes"
`;
s=store();let links=[];r=run(d8,s,{openLink:l=>links.push(l)});click(r,'Checkout');assert.deepEqual(links,['https://checkout.example.com/workshop']);assert.equal(txt(r,'Total'),'0');click(r,'Return');assert.equal(txt(r,'Total'),'0');click(r,'Confirm');click(r,'Confirm');assert.equal(txt(run(d8,s),'Total'),'1');console.log('D08 simulation passed');
const d9=`
- extension export
- table attendees: id, name, picked (remembered)

  | id | name | picked |
  |---|---|---|
  | A | Ada | yes |
  | B | Bea | no |
  | C | Cy | yes |

# Screen Home
- Sheet: container; width: 360; height: 400
- Badges: cards; shows: attendees; titleField: "name"; in: Sheet
- Pick: button "Select Ada"
- PrintButton: button "Print"

## Pick clicked
- attendees[0].picked = "yes"

## Screen starts
- Filter Badges by "picked" == "yes"

## PrintButton clicked
- Print Sheet: title = "Badges"
`;
s=store();r=run(d9,s);click(r,'Pick');click(r,'Pick');r=run(d9,s);click(r,'PrintButton');let main=r.lastPrint.html.match(/<main>([^]*)<\/main>/)[1];assert.equal((main.match(/class="card"/g)||[]).length,2);assert.match(main,/<b>Ada<\/b>/);assert.match(main,/<b>Cy<\/b>/);assert.doesNotMatch(main,/Bea/);writeFileSync('/tmp/audit-d-badges.html',r.lastPrint.html);console.log('D09 HTML passed');
const d10=`
- table attendance: person, session (remembered)

  | person | session |
  |---|---|
  | A | Art |
  | B | Art |
  | A | Music |

- list people = []
- computed art = count(filter(attendance, "session", "Art"))
- computed music = count(filter(attendance, "session", "Music"))

# Screen Home
- Total: text "{count(people)}"
- Sessions: text "{art} / {music}"
- Revisit: button "Record another Music entrant"

## Revisit clicked
### count(filter(filter(attendance, "person", "B"), "session", "Music")) == 0
- Add row to attendance: person = "B", session = "Music"
- Refresh()

## Screen starts
- Refresh()

# Function Refresh()
- Clear people
### For each row in attendance
#### contains(people, row.person) == false
- Add row.person to people
`;
s=store();r=run(d10,s);assert.equal(txt(r,'Total'),'2');assert.equal(txt(r,'Sessions'),'2 / 1');click(r,'Revisit');click(r,'Revisit');assert.equal(txt(r,'Total'),'2');assert.equal(txt(r,'Sessions'),'2 / 2');r=run(d10,s);assert.equal(txt(r,'Total'),'2');assert.equal(txt(r,'Sessions'),'2 / 2');console.log('D10 passed');
```
