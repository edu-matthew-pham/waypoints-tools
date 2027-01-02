# Batch E · Agriculture and manufacturing

## Where it's up to

3 January 2027 (Sydney), ChatGPT worker, branch `coverage-e`, PR #154 against `app-builder-coverage-plan`. Fixed App Builder 2.105.0 baseline `9ebe76ce06775a575f237faa774c516439c24d63`. **Complete: E01–E10 (10/10).** Next: coordinator review two Unknowns, especially E07 vs A07 and E08 vs G04, and queue tests below. No feature work, merge or publish. Separate detached baseline checkout; all data fictional. No live services or paid models.

## Scorecard

| ID | Prototype / route | Everyday / route | Dependencies | Evidence | Blockers | Smallest useful change |
|---|---|---|---|---|---|---|
| E01 | Yes / Events | Unknown / ? | Maps, local media, optional GPS | E1 | Combined map/photo reopening not verified in browser | Combined fieldwork photo example and reload check |
| E02 | Yes / Events | Yes / Events | None | E2 | None for stated check | Unit conversion example |
| E03 | Yes / Events | Yes / Events | None | E3 | No unattended action required | Recurring-check example |
| E04 | Yes / Events | Yes / Events | Export extension, local CSV | E4 | Expected schedule must be supplied | Sensor CSV template |
| E05 | Yes / Events | Yes / Events | None | E5 | None for single-device traceability | Lot traceability example |
| E06 | Yes / Events | Yes / Events | None | E6 | None for stated check | Bill-of-materials template |
| E07 | Yes / Events | Yes / Events | None, single local device | E7 | Shared/concurrent production needs authority; fixed kit fixture only | Assembly ledger example; shared transaction test if required |
| E08 | Yes / Events | Unknown / ? | Supabase signed-in worker and supervisor (everyday) | E8 | Actual roles, held batch consistency and confirmed release untried | Adapt Request and Decide; test worker/supervisor and stale/refused saves |
| E09 | Yes / Events | Yes / Events | None | E9 | DST and overlapping stops not asserted | Date-range overlap example |
| E10 | Yes / Events | Yes / Events | None | E10 | None for table selection; chart mark interaction not shown | Variance summary/detail template |

**Counts:** prototype Yes 10, Partial 0, No 0, Unknown 0. Everyday Yes 8, Partial 0, No 0, Unknown 2. Agriculture: 5/5 prototype and 4/5 everyday Yes. Manufacturing: 5/5 prototype and 4/5 everyday Yes. All Yes routes use Events, no custom app code or external service required (E01 prototype uses Maps with synthetic location/photo; live map tiles need network). Everyday Yes means the local single-user runtime check, not industrial deployment certification.

## Evidence (baseline)

Source inspection and new runtime tests: parse each temporary Event Text fixture with `readEventText`, no parse errors; instantiate `Runtime` and start, click, tick, assert displayed source rows or text; reopen with same Map-backed store (structuredClone on reads/writes). This verifies the persistence contract, not physical browser storage. No app source changes. Existing tests run: `cd app-builder && node --test tests/computed.test.js tests/list-functions.test.js tests/utility-export.test.js tests/dates-remove.test.js tests/tables.test.js tests/templates.test.js tests/supabase.test.js tests/media-store.test.js tests/media.test.js`: 143 pass, 0 fail. Extra run: node --test tests/outside-world.test.js tests/ai-chat.test.js tests/supabase-rules.test.js: 15 passed, six skipped (PSQL unset). Total 158 passed, zero failed, six skipped. Existing baseline GitHub App Builder tests push run [53227127439](https://github.com/edu-matthew-pham/waypoints-tools/actions/runs/53227127439) succeeded; hand checks run 53227127306 cancelled. Not new CI runs. Browser attempted with Python Playwright executable_path="/usr/bin/chromium"; failed before page opened (/usr/lib/chromium/chromium not found). Actual localStore import in Node failed due missing qrcode-generator. All fixtures use Map-backed store; no real-device or database trial. Exact runnable fixtures in appendix.

### E1 · E01 Map field observations. A photo stays linked to its coordinates after reopening.

- Source: `src/templates/fieldwork-log.js` saves lat/lon in remembered finds; `src/templates/case-timeline.js` stores photo picture on remembered row; `src/core/runtime.js` userChange, itemClick; `src/media-store.js` loads refs from remembered values; `src/core/geo.js` maps coordinates to pixels. Existing browser test read: `tests/browser/outside-world.test.mjs` pin/tap and `tests/browser/records-work.test.mjs` photo/reload; separate journeys.
- Runtime trial: remembered finds(name, lat, lon, pic picture). Map tap synthetic -35.1,149.1, PhotoBox chosen synthetic media:000000ab, Save adds same row. Reopen and click mapped row; map source contains exact coordinates/ref, preview image property matches reference. Passed; actual image bytes not tested here. B08 browser trial showed ordinary same-browser reopen preserved distinct red/blue photos, but fresh-context backup lost bytes at baseline. E01 asks ordinary reopen, not backup. Combined map/photo-byte trial remains decisive (compare G02 combined geometry check). No genuine location or tile service used. Map imagery, physical camera, GPS and offline tiles not implied by acceptance check.

### E2 · E02 Record harvest weights. Convert grams and kilograms before totalling each plot.

- `src/core/runtime.js`, `../event-core/computed.js` computedIn, `src/templates/linked-tables.js`; existing computed/list-function tests passed. Rows A 500 g, A 2 kg, B 750 g, computed kg = if(unit == "g", amount / 1000, amount); summary plots table computed totalKg = sum(filter(harvest,"plot",name),"kg"). Initial A 2.5, B 0.75; add A 250 g, reopen -> A 2.75, B 0.75. Passed. Use restricted g/kg dropdown and positive amount guard; no new capability. Compare A01 recipe units.

### E3 · E03 Plan recurring irrigation checks. Record a skipped check without losing the next date.

- `../event-core/expr.js` addDays, `src/core/calendar.js`, `src/templates/hire-desk.js`; existing dates and utility tests passed. Remembered checks row due 2027-01-03 Due. Click date row only if Due, set Skipped and add due+7 days, Due; repeated click on same row does not duplicate. Reopen -> Jan 3 Skipped and Jan 10 Due; click Jan 10 and reopen -> Jan 10 Skipped, Jan 17 Due. Direct row click is a test shortcut; use a visible Skip confirmation. Passed. Use stable occurrence keys and generate next from due date not today's date. Like B02/G08, no background scheduler required for this check; missed runs while app closed not claimed.

### E4 · E04 Import sensor readings. Flag missing intervals separately from zero readings.

- `src/ui/open-file.js` openCsv; `src/core/runtime.js` importCsv/readAnswer/putAnswer; `src/core/catalog.js` Import CSV match option; `src/templates/fieldwork-log.js` Open CSV; `src/templates/cool-room.js` sensor logging. Expected rows 08:00,09:00,10:00; import CSV `slot,value\n08:00,0\n10:00,5\n` via actual import event then putAnswer. State computed using count(filter(readings,"slot",slot)) == 0 -> Missing, else blank value -> Blank, else Recorded. Reopen -> Recorded, Missing, Recorded; 0 remains numeric. Passed. Compare G05 blank-vs-zero and A03 missed-vs-out-of-range checks. Must define expected grid, timezone and unique timestamp/sensor key; no real sensor or streaming asserted, file picker not yet tested.

### E5 · E05 Track produce deliveries. A lot number finds every recipient of that lot.

- `src/core/runtime.js` viewItems and filter actions, `src/templates/linked-tables.js` filters linked rows, existing table and utility-export tests passed. Remembered deliveries L1 Cafe A, L2 Cafe B, L1 Cafe C; add L1 Cafe D, reopen, enter L1 and filter -> exactly A,C,D; enter L2 -> B. Passed. Use immutable lot and recipient IDs, include delivery IDs for returns/repeats. No automated recall notification assumed. Compare A09 detail filters.

### E6 · E06 Plan a production run. Changing batch size recalculates all component quantities.

- Source inspection: `../event-core/computed.js` computedIn and `src/core/runtime.js` setVar/tableOf/viewItems; `src/templates/materials-estimator.js` spreadsheet embed is an alternative, not needed. Existing test run `tests/computed.test.js`, “they work in a running app, on cards too”, changes a variable and all cards recalculate.
- Runtime trial: remembered batch=10; Bolt perUnit=4, Plate perUnit=2; computed required=perUnit*batch. Table shows [40,20]; set batch to 25, reopen -> [100,50]. Passed. BOM tables per product, stable component IDs, unit conversion and rounding for whole packages are authoring choices. Compare A01 and A02; no new calculation engine needed.

### E7 · E07 Assemble kits. An insufficient component prevents all stock deductions.

- Source inspection: `src/core/catalog.js` conditions/tableAdd, `src/core/runtime.js` tableChange, `../event-core/computed.js` aggregates. Café Stocktake, Linked Tables and Hire Desk provide parts of the workflow, not complete kit assembly.
- Runtime trial: available bolts 10, plates 3; one remembered assemblies row per accepted operation with both quantities, balances = initial stock minus sum of respective column. Request four of each -> rejects before adding anything, [10,3], despite sufficient bolts. Valid 4 bolts, 2 plates succeeds; repeat now rejected; reopen -> one ledger row, [6,1]. Passed. Store actual component quantities in ledger, not lookup into a mutable recipe that rewrites history. Fixed kit with two components; variable BOM snapshot not trialled.
- Existing test run `tests/supabase.test.js`, “a change Supabase refuses is undone, and the others are kept”: passed. `src/own-rows.js` OwnRows.pass/attempt and `src/supabase-client.js` Account.change show separate remote writes can individually succeed/refuse. Do not recommend independent deductions in a loop for shared stock. A single ledger row keeps local derived balances consistent, but the remote insertion itself does not enforce the available-stock invariant against stale parallel operations.
- Compare A07: branch transfer implies sharing and is Unknown everyday even with a tested local one-row ledger. E07 does not imply multiple devices; score Yes for one operator, fixed BOM, same one-row principle. Compare A08/B06 guards. Shared variant joins A07 queue for atomic conditional ledger inserts, idempotency, refusal and retry. Don't count E07 baseline as blocked by concurrency. Browser storage quota, interrupted writes, stock receipts, arbitrary BOMs and real production use untried.

### E8 · E08 Log quality samples. A failed check holds the batch until a supervisor releases it.

- Runtime simulation: remembered B1 Ready; Fail logs sample Fail and sets Held; Pass logs subsequent Pass without clearing hold; ordinary release does nothing; reopen Held; simulate supervisor then release -> Released persists. Passed. No security or physical interlock claimed.
- Source/template inspection: `src/templates/request-and-decide.js` uses User.organiser, lock metadata, sender/organiser forms. `src/core/supabase.js` lockBody, onlyCheck, organiserRules generate server trigger. Plausible configuration: batch owner worker; status open Draft, sent Held, only ['releaseReason','releasedBy','releasedOn'], back:false, all:false, remove:false, organiser=supervisor. Worker can send Held but cannot set Released or edit/delete held row; organiser can set Released on another owner's row. Worker cannot literally set Ready status under these settings, so use Draft as underlying initial state. Hold evidence on same versioned row (or lock linked sample rows and verify consistency). A refused Hold must not leave failed samples with misleading Ready state. Supervisor cannot approve own row; organiser's access is broad across project.
- Existing tests run: `tests/templates.test.js` “request-and-decide: sent, sent back with a reason, changed, accepted, and only what each person can do shows”; `tests/supabase.test.js` “locking: the text is made from the settings, and only sound ones are used”, “a locked table: a stale change isn’t saved, and a refusal says why”, linked tests; passed. `tests/supabase-rules.test.js` “rows lock once they’re sent, in a real database” checks worker can't set Approved, supervisor can; skipped locally. No E08 signed-in role or refused-write recovery trial.
- Everyday Unknown, not Missing: plausible native organiser lock, not proven with both people, sample/hold writes and reopening. G04 Partial differs: native roles don't provide mutual blind release, whereas E08 needs one authorised supervisor. Compare A05/B01 optimistic confirmation. Trial worker submits fail, cannot release via app or direct API; later pass does not clear hold; supervisor releases after persisted failure; stale/offline/refused writes don't display safe state; reopen both views. If several operators need read access while restricted from release, private-with-organiser may need another read role; not established by this brief.

### E9 · E09 Track machine downtime. Split an overnight stop across daily totals.

- Source inspection: `../event-core/expr.js` minutesBetween/addDays; `src/core/calendar.js`; `src/templates/logbook.js` timestamps. Existing `tests/utility-export.test.js`, “date/time helpers: minutesBetween, daysAgo, weekday” checks 23:50→00:10 = 20; passed. Calendar ranges alone don't total downtime.
- Runtime trial: Jan 2 23:40→Jan 3 00:30 (50 min), Jan 3 11:00→11:05 (5 min). For each daily date build dayStart and next midnight dayEnd; loop over stops, add intersection duration = max(0,min(minutesBetween(dayStart,dayEnd),minutesBetween(dayStart,stop.end))−max(0,minutesBetween(dayStart,stop.start))). Recalculate from zero. Reopened Jan 1–4 totals [0,20,35,0], sum 55. Passed, not hard-coded split. Use valid intervals and one row per machine/stop; overlapping stops for one machine would require union, DST/timezone/open-ended stops need rules/tests. No background scheduler needed. Compare B09 date differences.

### E10 · E10 Compare planned and actual costs. Drill from the largest variance to its source entries.

- Source inspection: `src/core/runtime.js` itemClick/viewItems; `src/core/catalog.js` Sort/Filter; `src/templates/linked-tables.js`, `src/templates/budget.js`. Existing `tests/templates.test.js` “linked-tables runtime: filters Tracks by clicked Playlist and adds linked rows” and `tests/utility-export.test.js` range filters passed.
- Runtime trial: A planned/actual 50/80 and 20/40; B 50/55. Computed line variance=actual−planned; group total=sum(filter(costs,"job",job),"variance"). Initially B,A summary, Sort by variance down -> A 50, B 5. Click top A -> only source actuals 80,40. Passed. Largest interpreted as largest signed cost overrun; for absolute magnitude sort absolute variance. Use immutable job IDs; data remembered, totals derived. Actual UI/chart mark selection untried. Compare A09 table drill-through.

## Coordinator handover

- No new feature shown essential for an additional everyday Yes: 8/10 local Yes, two Unknowns are tests to resolve, not known missing primitives. Recipe/BOM and ledger template examples serve A01/A02/E02/E06/E07 and potentially H04. Keep examples simple before designing a universal stock engine.
- E01: adapt Fieldwork Log with Photo and picture column; choose two distinct synthetic photos at two map locations, reload, click both pins, verify exact coordinates and correct actual image bytes. Use local tile stand-ins. Test GPS/camera/offline if required separately. B08 demonstrated ordinary photo reopen; backup recovery distinct. New main 2.107.0 adds backup media bytes, not scored here.
- E08: local Supabase test with separate worker/supervisor, lock above, direct API refusal and app confirmed release; check failure/hold coherence, optimistic UI, stale updates, retries and reopen. No live project without Matthew's approval. Compare G04/D04 role constraints.
- E07 if scope expands to more devices, join A07 for atomically guarded ledger and retry. Local single-device already passed. Don't count E07 as an additional blocked brief.
- Newer main inspected separately at df569bea (2.107.0): 2.106.0 history, 2.107.0 photo backups (`src/backup-files.js`) and rental-condition template, Request and Decide changes. Potential later E01/E08 retest, no baseline scores changed.
- Local clone/fetch succeeded with supplied proxy CA; push failed with missing GitHub credentials. Used connector with current report blob SHA for checkpoints, only E.md. No feature, workflow, shared coordination or AGENTS edit, merge or publish. Retarget if plan merges.

## Reproducible fixture appendix

On detached baseline, save below as app-builder/.coverage-e-fixture.mjs (scratch only); run cd app-builder && node .coverage-e-fixture.mjs with Node 24. Observed E01 through E10 PASS. Map store is structuredClone, not actual browser storage; E01 reference synthetic, E08 role simulated. Harness is not custom app code. Remove fixture afterwards.

```js
import assert from 'node:assert/strict';
import {readEventText} from './src/core/event-text-read.js';
import {Runtime} from './src/core/runtime.js';
const table=(name,fields,rows=[],computed=[])=>'- table '+name+': '+fields+' (remembered)\n'+computed.map(x=>'  - computed '+x+'\n').join('')+(rows.length?'\n  | '+fields.split(', ').filter(f=>!f.includes('(computed)')).map(f=>f.split(' ')[0]).join(' | ')+' |\n  |'+rows[0].map(()=> '---').join('|')+'|\n'+rows.map(r=>'  | '+r.join(' | ')+' |').join('\n')+'\n':'')+'\n';
const app=(defs,screen)=>'# App Audit E\n\n- event text: 3\n'+defs+'\n# Screen Home\n\n'+screen;
function run(label, text, check) {
 const {project,errors}=readEventText(text);
 assert.deepEqual(errors.map(e=>e.message),[],label);
 const values=new Map(), store={load:n=>structuredClone(values.get(n)),save:(n,v)=>{values.set(n,structuredClone(v));return true}};
 const open=()=>{const rt=new Runtime(project,{store,clock:()=>new Date(2027,0,3,12)});rt.start();return rt};
 const click=(rt,n)=>{rt.click(rt.instancesOf(n)[0].id);rt.tick();assert.deepEqual(rt.errors,[])};
 const items=(rt,n)=>rt.viewItems(rt.instancesOf(n)[0]);
 const shown=(rt,n)=>rt.instancesOf(n)[0].props.text;
 check({open,click,items,shown});
 console.log(label,'PASS');
}
const cases=[];
cases.push(['E01',app('- extension maps\n'+table('finds','name, lat (number), lon (number), pic (picture)'),`- MapView: map; shows: finds; titleField: "name"
- PhotoBox: photo
- Preview: image
- Save: button "Save"
- Result: text ""
## Save clicked
- Add row to finds: name = "Field A", lat = MapView.clickedLat, lon = MapView.clickedLon, pic = PhotoBox.picture
## MapView.item clicked
- Result.text = MapView.clickedItem.name
- Preview.picture = MapView.clickedItem.pic
`),({open,click,items,shown})=>{
 let r=open();r.userChange(r.instancesOf('MapView')[0].id,{at:{lat:-35.1,lon:149.1}});
 r.userChange(r.instancesOf('PhotoBox')[0].id,{chosen:'media:000000ab'});
 click(r,'Save');r=open();assert.deepEqual(items(r,'MapView').map(x=>[x.name,x.lat,x.lon,x.pic]),[['Field A',-35.1,149.1,'media:000000ab']]);
 r.itemClick(r.instancesOf('MapView')[0].id,0);assert.equal(shown(r,'Result'),'Field A');assert.equal(r.instancesOf('Preview')[0].props.image,'media:000000ab');
}]);
cases.push(['E02',app(table('harvest','plot, amount (number), unit, kg (computed)',[['A',500,'g'],['A',2,'kg'],['B',750,'g']],['kg = if(unit == "g", amount / 1000, amount)'])+table('plots','name, totalKg (computed)',[['A'],['B']],['totalKg = sum(filter(harvest, "plot", name), "kg")']),`- Results: table; shows: plots
- AddButton: button "Add"
## AddButton clicked
- Add row to harvest: plot = "A", amount = 250, unit = "g"
`),({open,click,items})=>{let r=open();assert.deepEqual(items(r,'Results').map(x=>x.totalKg),[2.5,0.75]);click(r,'AddButton');r=open();assert.deepEqual(items(r,'Results').map(x=>x.totalKg),[2.75,0.75]);}]);
cases.push(['E03',app(table('checks','due, state',[['2027-01-03','Due']]),`- ListView: table; shows: checks
## ListView.item clicked
### ListView.clickedItem.state == "Due"
- checks[ListView.clickedIndex].state = "Skipped"
- Add row to checks: due = addDays(ListView.clickedItem.due, 7), state = "Due"
`),({open,items})=>{let r=open();let choose=(n)=>r.itemClick(r.instancesOf('ListView')[0].id,n);choose(0);choose(0);r=open();assert.deepEqual(items(r,'ListView').map(x=>[x.due,x.state]),[['2027-01-03','Skipped'],['2027-01-10','Due']]);choose(1);assert.deepEqual(items(open(),'ListView').map(x=>[x.due,x.state]),[['2027-01-03','Skipped'],['2027-01-10','Skipped'],['2027-01-17','Due']]);}]);
cases.push(['E04',app('- extension export\n'+table('readings','slot, value (number)')+table('expected','slot, state (computed)',[['08:00'],['09:00'],['10:00']],['state = if(count(filter(readings, "slot", slot)) == 0, "Missing", if(find(readings, "slot", slot).value == "", "Blank", "Recorded"))']),`- StatusView: table; shows: expected
- DataView: table; shows: readings
- ImportButton: button "Import"
## ImportButton clicked
- Import CSV to readings: match = "slot"
`),({open,click,items})=>{let r=open();click(r,'ImportButton');const got=r.putAnswer('slot,value\n08:00,0\n10:00,5\n');assert.deepEqual(got.problems,[]);r=open();assert.deepEqual(items(r,'StatusView').map(x=>x.state),['Recorded','Missing','Recorded']);assert.equal(items(r,'DataView')[0].value,0); }]);
cases.push(['E05',app(table('deliveries','lot, recipient',[['L1','Cafe A'],['L2','Cafe B'],['L1','Cafe C']]),`- DeliveriesView: table; shows: deliveries
- LotInput: text input "L1"
- LotButton: button "Find"
- AddButton: button "Add"
## LotButton clicked
- Filter DeliveriesView: "lot" == LotInput.text
## AddButton clicked
- Add row to deliveries: lot = "L1", recipient = "Cafe D"
`),({open,click,items})=>{let r=open();click(r,'AddButton');r=open();click(r,'LotButton');assert.deepEqual(items(r,'DeliveriesView').map(x=>x.recipient),['Cafe A','Cafe C','Cafe D']);r.userChange(r.instancesOf('LotInput')[0].id,'L2');click(r,'LotButton');assert.deepEqual(items(r,'DeliveriesView').map(x=>x.recipient),['Cafe B']);}]);
cases.push(['E06',app('- variable batch = 10 (remembered)\n'+table('parts','component, perUnit (number), required (computed)',[['Bolt',4],['Plate',2]],['required = perUnit * batch']),`- PartsView: table; shows: parts
- ChangeButton: button "25"
## ChangeButton clicked
- batch = 25
`),({open,click,items})=>{let r=open();assert.deepEqual(items(r,'PartsView').map(x=>x.required),[40,20]);click(r,'ChangeButton');assert.deepEqual(items(open(),'PartsView').map(x=>x.required),[100,50]);}]);
cases.push(['E07',app(table('assemblies','bolts (number), plates (number)')+'- computed boltsLeft = 10 - sum(assemblies, "bolts")\n- computed platesLeft = 3 - sum(assemblies, "plates")\n',`- Result: text ""
- Assemble: button "Assemble"
- TooMany: button "Too many"
## Assemble clicked
### boltsLeft >= 4 and platesLeft >= 2
- Add row to assemblies: bolts = 4, plates = 2
- Result.text = "Built"
### Else
- Result.text = "Insufficient"
## TooMany clicked
### boltsLeft >= 4 and platesLeft >= 4
- Add row to assemblies: bolts = 4, plates = 4
### Else
- Result.text = "Insufficient"
`),({open,click,shown})=>{let r=open();click(r,'TooMany');assert.equal(shown(r,'Result'),'Insufficient');assert.deepEqual([r.getVar('boltsLeft'),r.getVar('platesLeft')],[10,3]);click(r,'Assemble');click(r,'Assemble');assert.equal(shown(r,'Result'),'Insufficient');r=open();assert.deepEqual([r.getVar('boltsLeft'),r.getVar('platesLeft')],[6,1]);assert.equal(r.tableOf('assemblies').length,1); }]);
cases.push(['E08',app('- variable supervisor = false\n'+table('batches','name, state',[['B1','Ready']])+table('samples','batch, result'),`- BatchesView: table; shows: batches
- FailButton: button "Fail"
- PassButton: button "Pass"
- ReleaseButton: button "Release"
- SupervisorButton: button "Simulate supervisor"
## FailButton clicked
- Add row to samples: batch = "B1", result = "Fail"
- batches[0].state = "Held"
## PassButton clicked
- Add row to samples: batch = "B1", result = "Pass"
## SupervisorButton clicked
- supervisor = true
## ReleaseButton clicked
### supervisor == true and batches[0].state == "Held"
- batches[0].state = "Released"
`),({open,click,items})=>{let r=open();click(r,'FailButton');click(r,'PassButton');click(r,'ReleaseButton');r=open();assert.equal(items(r,'BatchesView')[0].state,'Held');click(r,'SupervisorButton');click(r,'ReleaseButton');assert.equal(items(open(),'BatchesView')[0].state,'Released');}]);
cases.push(['E09',app('- variable dayStart = ""\n- variable dayEnd = ""\n- variable dayIndex = 0\n- variable dailyMins = 0\n'+table('stops','start, end',[['2027-01-02 23:40','2027-01-03 00:30'],['2027-01-03 11:00','2027-01-03 11:05']])+table('daily','date, mins (number)',[['2027-01-01',0],['2027-01-02',0],['2027-01-03',0],['2027-01-04',0]]),`- DailyView: table; shows: daily
- Calculate: button "Calculate"
## Calculate clicked
### For each row in daily
- dayIndex = index
- dayStart = "{row.date} 00:00"
- dayEnd = "{addDays(row.date, 1)} 00:00"
- dailyMins = 0
- daily[dayIndex].mins = 0
#### For each row in stops
- dailyMins = dailyMins + max(0, min(minutesBetween(dayStart, dayEnd), minutesBetween(dayStart, row.end)) - max(0, minutesBetween(dayStart, row.start)))
- daily[dayIndex].mins = dailyMins
`),({open,click,items})=>{let r=open();click(r,'Calculate');assert.deepEqual(items(open(),'DailyView').map(x=>x.mins),[0,20,35,0]);}]);
cases.push(['E10',app(table('costs','job, planned (number), actual (number), variance (computed)',[['A',50,80],['B',50,55],['A',20,40]],['variance = actual - planned'])+table('jobs','job, variance (computed)',[['B'],['A']],['variance = sum(filter(costs, "job", job), "variance")']),`- Summary: table; shows: jobs
- Details: table; shows: costs
## Screen starts
- Sort jobs by variance: order = "down"
## Summary.item clicked
- Filter Details: "job" == Summary.clickedItem.job
`),({open,items})=>{let r=open();assert.deepEqual(items(r,'Summary').map(x=>x.variance),[50,5]);r.itemClick(r.instancesOf('Summary')[0].id,0);assert.deepEqual(items(r,'Details').map(x=>x.actual),[80,40]);}]);
for(const [label,text,check] of cases)try{run(label,text,check)}catch(e){console.error(label,e);process.exitCode=1}

```
