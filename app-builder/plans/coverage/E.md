# Batch E · Agriculture and manufacturing

## Where it's up to

3 January 2027 (Sydney), ChatGPT worker, branch `coverage-e`, draft PR #154 against `app-builder-coverage-plan`. Fixed App Builder 2.105.0 baseline `9ebe76ce06775a575f237faa774c516439c24d63`. E01–E05 assessed provisionally; next E06, then finish E01 browser check. No feature work, merge or publish. Separate detached baseline checkout; all data fictional. No live services or paid models.

## Scorecard (checkpoint)

| ID | Prototype / route | Everyday / route | Dependencies | Evidence | Blockers | Smallest useful change |
|---|---|---|---|---|---|---|
| E01 | Yes / Events | Unknown / ? | Maps, local media, optional GPS | E1 | Combined map/photo reopening not yet tried in browser | Combined fieldwork photo example and reload check |
| E02 | Yes / Events | Yes / Events | None | E2 | None for stated check | Unit conversion example |
| E03 | Yes / Events | Yes / Events | None | E3 | No unattended action required | Recurring-check example |
| E04 | Yes / Events | Yes / Events | Export extension, local CSV | E4 | Expected schedule must be supplied | Sensor CSV template |
| E05 | Yes / Events | Yes / Events | None | E5 | None for single-device traceability | Lot traceability example |

## Evidence (baseline)

Source inspection and new runtime tests: parse each temporary Event Text fixture with `readEventText`, no parse errors; instantiate `Runtime` and start, click, tick, assert displayed source rows or text; reopen with same Map-backed store (structuredClone on reads/writes). This verifies the persistence contract, not physical browser storage. No app source changes. Existing tests run: `cd app-builder && node --test tests/computed.test.js tests/list-functions.test.js tests/utility-export.test.js tests/dates-remove.test.js tests/tables.test.js tests/templates.test.js tests/supabase.test.js tests/media-store.test.js tests/media.test.js`: 143 pass, 0 fail.

### E1 · E01 Map field observations. A photo stays linked to its coordinates after reopening.

- Source: `src/templates/fieldwork-log.js` saves lat/lon in remembered finds; `src/templates/case-timeline.js` stores photo picture on remembered row; `src/core/runtime.js` userChange, itemClick; `src/media-store.js` loads refs from remembered values; `src/core/geo.js` maps coordinates to pixels. Existing browser test read: `tests/browser/outside-world.test.mjs` pin/tap and `tests/browser/records-work.test.mjs` photo/reload; separate journeys.
- Runtime trial: remembered finds(name, lat, lon, pic picture). Map tap synthetic -35.1,149.1, PhotoBox chosen synthetic media:000000ab, Save adds same row. Reopen and click mapped row; map source contains exact coordinates/ref, preview image property matches reference. Passed; actual image bytes not tested yet. No genuine location or tile service used. Map imagery, physical camera, GPS and offline tiles not implied by acceptance check.

### E2 · E02 Record harvest weights. Convert grams and kilograms before totalling each plot.

- `src/core/runtime.js`, `../event-core/computed.js` computedIn, `src/templates/linked-tables.js`; existing computed/list-function tests passed. Rows A 500 g, A 2 kg, B 750 g, computed kg = if(unit == "g", amount / 1000, amount); sum(filter(harvest,"plot","A"),"kg"). Text 2.5; add A 250 g, reopen -> 2.75. Passed. Use restricted g/kg dropdown and positive amount guard; no new capability. Compare A01 recipe units.

### E3 · E03 Plan recurring irrigation checks. Record a skipped check without losing the next date.

- `../event-core/expr.js` addDays, `src/core/calendar.js`, `src/templates/hire-desk.js`; existing dates and utility tests passed. Remembered checks row due 2027-01-03 Due. Skip only if due row still Due, set Skipped and add due+7 days, Due; repeat skip does not duplicate. Reopen -> Jan 3 Skipped and Jan 10 Due. Passed. Use stable occurrence keys and generate next from due date not today's date. Like B02/G08, no background scheduler required for this check; missed runs while app closed not claimed.

### E4 · E04 Import sensor readings. Flag missing intervals separately from zero readings.

- `src/ui/open-file.js` openCsv; `src/core/runtime.js` importCsv/readAnswer/putAnswer; `src/core/catalog.js` Import CSV match option; `src/templates/fieldwork-log.js` Open CSV; `src/templates/cool-room.js` sensor logging. Expected rows 08:00,09:00,10:00; import CSV `slot,value\n08:00,0\n10:00,5\n` via actual import event then putAnswer. State computed using count(filter(readings,"slot",slot)) == 0 -> Missing, else blank value -> Blank, else Recorded. Reopen -> Recorded, Missing, Recorded; 0 remains numeric. Passed. Compare G05 blank-vs-zero and A03 missed-vs-out-of-range checks. Must define expected grid, timezone and unique timestamp/sensor key; no real sensor or streaming asserted, file picker not yet tested.

### E5 · E05 Track produce deliveries. A lot number finds every recipient of that lot.

- `src/core/runtime.js` viewItems and filter actions, `src/templates/linked-tables.js` filters linked rows, existing table and utility-export tests passed. Remembered deliveries L1 Cafe A, L2 Cafe B, L1 Cafe C; add L1 Cafe D, reopen, filter on lot L1 -> exactly A,C,D. Passed. Use immutable lot and recipient IDs, include delivery IDs for returns/repeats. No automated recall notification assumed. Compare A09 detail filters.
