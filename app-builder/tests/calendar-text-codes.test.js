// Calendar, formatted text, QR codes and the Scanner (2.58.0)
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { addDays, calendarFields, calendarItems, itemsOn, monthOf, rosterRows, step, stepMonth, weekOf, whenOf } from '../src/core/calendar.js';
import { blocksOf, linksIn, placeFor } from '../src/core/formatted.js';
import { qrShape } from '../src/ui/scan-view.js';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { Runtime } from '../src/core/runtime.js';
import { renameScreen } from '../src/core/rename.js';
import { buildTemplate } from '../src/templates.js';
import { buildStandaloneHtml } from '../src/standalone-export.js';
import { ean13, raster } from './codes.mjs';

test('days: a month, a week, a step, and what isn’t a date', () => {
  assert.equal(monthOf('2027-02-13').length, 28); assert.equal(monthOf('2027-02-13', 7)[0], '2027-01-31'); assert.equal(monthOf('2027-05-01').length, 42);
  assert.deepEqual([weekOf('2027-02-14')[0], weekOf('2027-02-14', 7)[0], weekOf('2027-02-14', 6)[0]], ['2027-02-08', '2027-02-14', '2027-02-13']);
  assert.deepEqual([stepMonth('2027-01-31', 1), stepMonth('2028-01-31', 1), stepMonth('2027-01-15', -1), step('2027-12-30', 'week', 1), addDays('2027-04-03', 1)], ['2027-02-28', '2028-02-29', '2026-12-15', '2028-01-06', '2027-04-04']);
  assert.deepEqual(whenOf('2027-2-3 9:05'), { day: '2027-02-03', time: '09:05' });
  for (const no of ['', null, '2027-02-31', '13/02/2027', 'Friday', 45000]) assert.equal(whenOf(no), null);
});

test('rows on a calendar: usual columns, several days, time order, a roster', () => {
  const rows = [{ date: '2027-02-10', time: '14:00', name: 'B', who: 'Sam' }, { date: '2027-02-10', time: '9:30', name: 'A', who: '' }, { date: '', name: 'Later' }, { date: 'soon', name: 'Bad' }, { date: '2027-02-08', to: '2027-02-10', name: 'Hire', who: 'Van 10' }, { date: '2027-02-12', to: '2027-02-01', name: 'Backwards', who: 'Van 2' }];
  const cols = calendarFields(['date', 'time', 'name', 'who', 'to'], { endField: 'to', rowField: 'who' });
  assert.deepEqual(cols, { date: 'date', end: 'to', time: 'time', row: 'who', colour: '', title: 'name' });
  const { items, undated } = calendarItems(rows, cols);
  assert.equal(undated, 1); // a blank day is something not booked in yet, so it isn't a slip
  assert.deepEqual(itemsOn(items, '2027-02-10').map((x) => x.title), ['Hire', 'A', 'B']);
  assert.deepEqual(itemsOn(items, '2027-02-12').map((x) => [x.title, x.end]), [['Backwards', '2027-02-12']]);
  assert.deepEqual(rosterRows({ rows: 'Sam, Ada' }, items), ['Sam', 'Ada', 'Van 2', 'Van 10', '']);
});

test('formatted text: marks become a tree, HTML stays words, and links only go to safe places', () => {
  const [h, p, list] = blocksOf('# Hours\nMon **to *Fri***\n<b>x</b>\n\n- a\n  1. b\n- [x] c');
  assert.deepEqual([h.t, h.level, p.words[1], p.words.at(-1)], ['h', 1, { t: 'bold', kids: ['to ', { t: 'italic', kids: ['Fri'] }] }, '<b>x</b>']);
  assert.deepEqual([list.items.length, list.items[0].blocks[0].numbered, list.items[1].done], [2, true, true]);
  assert.deepEqual(blocksOf('| a | b |\n|---|---|\n| 1 | 2 |')[0].rows, [[['1'], ['2']]]);
  assert.deepEqual(blocksOf('2 * 3 * 4 and snake_case_name')[0].words, ['2 * 3 * 4 and snake_case_name']);
  for (const bad of ['javascript:alert(1)', 'JaVaScRiPt:x', 'data:text/html,x', 'file:///etc', '//x.com', 'nowhere']) assert.equal(placeFor(bad, ['Shop']), null, bad);
  assert.deepEqual([placeFor('shop', ['Shop']), placeFor('sam@example.com'), placeFor('https://a.com')], [{ screen: 'Shop' }, { href: 'mailto:sam@example.com' }, { href: 'https://a.com' }]);
  assert.deepEqual(linksIn('- [a](Shop)\n\n> **[b](https://b.com)**'), ['Shop', 'https://b.com']);
  const from = Date.now(); for (const s of ['**a ', '[', '- ', '*a', '> ', '`']) blocksOf(s.repeat(20000)); assert.ok(Date.now() - from < 3000, 'long nonsense doesn’t stop the app');
});

const APP = `# App Test
- event text: 3
- extension codes
- table bookings: date, what

  | date | what |
  |---|---|
  | 2027-02-10 | Cut |

# Screen Home
- Cal: calendar; x: 0; y: 0; width: 600; height: 400; shows: bookings; rowField: "what"; view: "week"
- Page: formatted text; x: 0; y: 420; width: 300; height: 100

  ~~~
  # Hi
  - [Go](Shop)

  ## Not an event
  ~~~
- Scan: scanner; x: 0; y: 530; width: 300; height: 200
- Code: QR code "abc"; x: 310; y: 530; width: 140; height: 140
- Out: text ""; x: 0; y: 740; width: 300; height: 30

## Cal.day clicked
- Out.text = "{Cal.clickedDate} {Cal.clickedRow}"

## Cal.item clicked
- Out.text = Cal.clickedItem.what

## Scan scanned
- Out.text = "Got {Scan.code}"
- Cal.date = "2027-03-09"
- Cal.view = "list"
- Code.text = Scan.code

# Screen Shop
- Title: text "Shop"; x: 0; y: 0; width: 100; height: 30
`;
test('event text: read, written back the same, and run', () => {
  const { project, errors, notes } = readEventText(APP);
  assert.deepEqual([errors, notes], [[], []]);
  assert.deepEqual(readEventText(eventText(project)).project.screens[0].objects.map((o) => [o.name, o.kind, o.instances[0].text]), project.screens[0].objects.map((o) => [o.name, o.kind, o.instances[0].text]));
  assert.match(eventText(project), /formatted text;[^\n]*\n\n {2}~~~\n {2}# Hi\n/);
  const rt = new Runtime(project), said = []; rt.hooks.error = (e) => said.push(e); rt.start();
  const of = (n) => rt.instancesOf(n)[0], out = () => of('Out').props.text;
  rt.userChange(of('Cal').id, { day: '2027-02-11', row: 'Cut' }); assert.equal(out(), '2027-02-11 Cut');
  rt.itemClick(of('Cal').id, 0); assert.equal(out(), 'Cut');
  rt.userChange(of('Scan').id, { code: ' 9300675024235 ' }); assert.equal(out(), 'Got 9300675024235');
  assert.deepEqual([of('Cal').props.date, of('Cal').props.view, of('Code').props.text], ['2027-03-09', 'list', '9300675024235']);
  rt.userChange(of('Page').id, { go: 'Shop' }); assert.equal(rt.screen.name, 'Shop');
  renameScreen(project, project.screens[1], 'Store'); assert.match(project.screens[0].objects[1].instances[0].text, /\[Go\]\(Store\)/);
});

test('the reader reads a QR code and a packet’s barcode, on their side too, and nothing else', () => {
  const got = [], inside = vm.createContext({ WorkerGlobalScope: 1, postMessage: (m) => got.push(m), Uint8ClampedArray, console });
  vm.runInContext(readFileSync(new URL('../scanner/1/reader.js', import.meta.url), 'utf8'), inside);
  const read = (pic) => { inside.onmessage({ data: { id: 1, ...pic } }); return got.at(-1).code; };
  assert.equal(read(raster(qrShape('TOOL-001 é'), 6)), 'TOOL-001 é');
  const bars = ean13('9300675024235'); assert.equal(read(bars), '9300675024235');
  const side = { w: bars.h, h: bars.w, data: new Uint8ClampedArray(bars.data.length) };
  for (let y = 0; y < bars.h; y++) for (let x = 0; x < bars.w; x++) for (let k = 0; k < 4; k++) side.data[(x * bars.h + y) * 4 + k] = bars.data[(y * bars.w + x) * 4 + k];
  assert.equal(read(side), '9300675024235');
  assert.equal(read({ w: 300, h: 200, data: new Uint8ClampedArray(300 * 200 * 4).fill(255) }), '');
  assert.equal(qrShape('x'.repeat(4000)), null);
});

test('Hire Desk: a clash is refused, a free day is booked, and a scan opens the tool', () => {
  const rt = new Runtime(buildTemplate('hire-desk')); rt.start();
  const of = (n) => rt.instancesOf(n)[0], rows = () => rt.globals.get('bookings'), go = (n) => { rt.goTo(rt.project.screens[n].id); rt.tick(); };
  assert.equal(rows().length, 4);
  const day = rows()[2].start; // the Pressure washer, today
  const book = (start, who) => { rt.userChange(of('HireCalendar').id, { day: start, row: 'Pressure washer' }); assert.equal(rt.screen.name, 'Book'); assert.equal(of('ToolInput').props.value, 'Pressure washer'); rt.typeInto(of('CustomerInput').id, who); rt.click(of('SaveButton').id); };
  book(day, 'Lee'); assert.equal(rows().length, 4); assert.match(of('BookText').props.text, /^Noor has it/);
  go(0); book(addDays(day, 3), 'Lee'); assert.equal(rows().length, 5); assert.equal(rt.screen.name, 'Calendar');
  go(1); rt.userChange(of('ToolScanner').id, { code: 'nope' }); assert.match(of('ScanText').props.text, /No tool/);
  rt.userChange(of('ToolScanner').id, { code: 'TOOL-003' }); assert.equal(rt.screen.name, 'Tool'); assert.match(of('ToolGuide').props.text, /6 tables/);
});

test('an exported app without a Scanner doesn’t carry its reader', () => {
  const html = buildStandaloneHtml(readEventText('# App A\n\n# Screen Home\n- Go: button "Go"\n').project, readFileSync(new URL('../player-shell.html', import.meta.url), 'utf8'));
  assert.ok(!html.includes('__AB_SCANNER__="'));
});
