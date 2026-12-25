import test from 'node:test';
import assert from 'node:assert/strict';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { Runtime } from '../src/core/runtime.js';
import { readZip } from '../../shared/zip.js';

const CLOCK = () => new Date(2026, 11, 16, 10, 30, 0); // Wed 2026-12-16 10:30

test('date/time helpers: minutesBetween, daysAgo, weekday', () => {
  const src = `# App Clock Test
- variable d0 = ""
- variable d7 = ""
- variable wd = 0
- variable mon = ""
- variable m1 = 0
- variable m2 = 0

# Screen Main
- Btn: button "Go"

## Btn clicked
- d0 = daysAgo(0)
- d7 = daysAgo(7)
- wd = weekday(today())
- mon = daysAgo(weekday(today()) - 1)
- m1 = minutesBetween("09:15", time())
- m2 = minutesBetween("2026-12-15 23:50", "2026-12-16 00:10")
`;
  const { project, errors } = readEventText(src);
  assert.deepEqual(errors, []);
  const rt = new Runtime(project, { clock: CLOCK });
  rt.start();
  rt.click(rt.instancesOf('Btn')[0].id);

  assert.equal(rt.getVar('d0'), '2026-12-16');
  assert.equal(rt.getVar('d7'), '2026-12-09');
  assert.equal(rt.getVar('wd'), 3); // Wednesday
  assert.equal(rt.getVar('mon'), '2026-12-14'); // Monday of that week
  assert.equal(rt.getVar('m1'), 75);
  assert.equal(rt.getVar('m2'), 20);
});

test('range operators in filterView stack lower and upper bounds on the same field', () => {
  const src = `# App Range Filter
- table Logs: date, initials, mins, colour

  | date | initials | mins | colour |
  |---|---|---|---|
  | 2026-12-10 | AB | 5 | #e5f0ff |
  | 2026-12-14 | CL | 12 | #fff4df |
  | 2026-12-16 | EF | 20 | #fde8e8 |

# Screen Main
- View: table; shows: Logs; colourField: colour
- CardView: cards; shows: Logs; titleField: initials; bodyField: date; colourField: colour
- BtnRange: button "Week"
- BtnMin: button "Over 10"
- BtnClearFrom: button "Clear from"
- BtnNotAB: button "Not AB"

## BtnRange clicked
- Filter View: "date" >= "2026-12-14"
- Filter View: "date" <= "2026-12-15"

## BtnMin clicked
- Filter View: "mins" > 10

## BtnClearFrom clicked
- Filter View: "date" >= ""

## BtnNotAB clicked
- Filter View: "initials" != "AB"
`;
  const { project, errors } = readEventText(src);
  assert.deepEqual(errors, []);
  const printed = eventText(project);
  assert.match(printed, /colourField: "colour"/);
  assert.match(printed, /Filter View by "date" >= "2026-12-14"/);
  assert.match(printed, /Filter View by "date" <= "2026-12-15"/);
  assert.deepEqual(readEventText(printed).errors, []);

  const rt = new Runtime(project, { clock: CLOCK });
  rt.start();
  const tbl = rt.instancesOf('View')[0];
  assert.equal(rt.viewItems(tbl).length, 3);

  // Stacked >= and <= on "date" keeps only 2026-12-14
  rt.click(rt.instancesOf('BtnRange')[0].id);
  assert.deepEqual(rt.viewItems(tbl).map((r) => r.initials), ['CL']);

  // Clearing >= keeps <= 2026-12-15 -> AB and CL
  rt.click(rt.instancesOf('BtnClearFrom')[0].id);
  assert.deepEqual(rt.viewItems(tbl).map((r) => r.initials), ['AB', 'CL']);

  // Adding != AB leaves only CL
  rt.click(rt.instancesOf('BtnNotAB')[0].id);
  assert.deepEqual(rt.viewItems(tbl).map((r) => r.initials), ['CL']);
});

test('Toast, Confirm, and Prompt dialogs fire Confirmed trigger with Dialog.value', () => {
  const src = `# App Dialogs
- variable note = ""
- variable cleared = 0

# Screen Main
- BtnToast: button "Toast"
- BtnConfirm: button "Clear"
- BtnPrompt: button "Other"

## BtnToast clicked
- Toast "Saved!"

## BtnConfirm clicked
- Confirm "clear": "Clear all records?"

## BtnPrompt clicked
- Prompt "other": "Enter reason details"

## Confirmed "clear"
- cleared = 1

## Confirmed "other"
- note = Dialog.value
`;
  const { project, errors } = readEventText(src);
  assert.deepEqual(errors, []);
  const printed = eventText(project);
  assert.deepEqual(readEventText(printed).errors, []);

  const rt = new Runtime(project);
  rt.start();

  rt.click(rt.instancesOf('BtnToast')[0].id);
  assert.equal(rt.lastToast, 'Saved!');

  rt.click(rt.instancesOf('BtnConfirm')[0].id);
  assert.equal(rt.pendingDialog?.tag, 'clear');
  assert.equal(rt.getVar('cleared'), 0);
  rt.confirmDialog('clear');
  assert.equal(rt.getVar('cleared'), 1);

  rt.click(rt.instancesOf('BtnPrompt')[0].id);
  assert.equal(rt.pendingDialog?.kind, 'input');
  rt.confirmDialog('other', 'Nurse visit');
  assert.equal(rt.getVar('note'), 'Nurse visit');
});

test('Export extension: CSV, multi-sheet Excel (.xlsx), JSON backup/restore, and Print', async () => {
  const src = `# App Export Demo
- extension export
- variable restoredCount = 0
- table Movements: date, initials, mins (remembered)

  | date | initials | mins |
  |---|---|---|
  | 2026-12-16 | CL | 6 |

- table Lates: date, initials (remembered)

  | date | initials |
  |---|---|
  | 2026-12-16 | AB |

# Screen Main
- BtnCsv: button "CSV"
- BtnXlsx: button "Excel"
- BtnBackup: button "Backup"
- BtnPrint: button "Print"

## BtnCsv clicked
- Export CSV Movements

## BtnXlsx clicked
- Export Excel "Movements, Lates"

## BtnBackup clicked
- Export backup

## BtnPrint clicked
- Print Movements

## Backup restored
- restoredCount = count(Movements)
`;
  const { project, errors } = readEventText(src);
  assert.deepEqual(errors, []);
  const printed = eventText(project);
  assert.deepEqual(readEventText(printed).errors, []);

  const saved = new Map();
  const store = { load: (k) => saved.get(k), save: (k, v) => saved.set(k, v) };
  const rt = new Runtime(project, { clock: CLOCK, store });
  rt.start();

  // CSV
  rt.click(rt.instancesOf('BtnCsv')[0].id);
  assert.equal(rt.lastExport.filename, 'movements-2026-12-16.csv');
  assert.match(rt.lastExport.content, /^date,initials,mins\r\n2026-12-16,CL,6\r\n$/);

  // Multi-sheet XLSX (verify valid zip + 2 sheets)
  rt.click(rt.instancesOf('BtnXlsx')[0].id);
  assert.equal(rt.lastExport.filename, 'export-demo-2026-12-16.xlsx');
  const zip = await readZip(rt.lastExport.bytes);
  assert.ok(zip.has('xl/workbook.xml'));
  assert.ok(zip.has('xl/worksheets/sheet1.xml'));
  assert.ok(zip.has('xl/worksheets/sheet2.xml'));
  const wbXml = new TextDecoder().decode(zip.get('xl/workbook.xml'));
  assert.match(wbXml, /name="Movements"/);
  assert.match(wbXml, /name="Lates"/);

  // Backup + Restore
  rt.click(rt.instancesOf('BtnBackup')[0].id);
  const backupJson = rt.lastExport.content;
  const parsed = JSON.parse(backupJson);
  assert.equal(parsed.format, 'appbuilder-backup');
  parsed.data.Movements.push({ date: '2026-12-16', initials: 'XY', mins: 4 });

  const res = rt.restoreBackup(JSON.stringify(parsed));
  assert.equal(res.ok, true);
  assert.equal(rt.getVar('restoredCount'), 2);
  assert.equal(saved.get('Movements').length, 2);

  // Print HTML
  rt.click(rt.instancesOf('BtnPrint')[0].id);
  assert.match(rt.lastPrint.html, /<table>/);
  assert.match(rt.lastPrint.html, /<td>CL<\/td>/);
});
