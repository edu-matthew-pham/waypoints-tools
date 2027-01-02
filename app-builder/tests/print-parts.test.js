// Print a Container: several things in an app on one page (2.105.0)
import test from 'node:test';
import assert from 'node:assert/strict';
import { Runtime } from '../src/core/runtime.js';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { arranged } from '../src/core/print-parts.js';
import { printHint } from '../src/core/sheet-hints.js';
import { calendarPage, mapPage, spans } from '../src/core/print-dates-places.js';
import { leave, onThePage } from '../src/core/printed-page.js';
import { previewPage } from '../src/core/print-preview.js';
import { renameObject, renameVariable } from '../src/core/rename.js';
import { deleteInstance } from '../src/core/project.js';
import { buildSyntaxReference } from '../src/core/ai-prompt.js';

const APP = (inside, { line = 'Print ReportPanel: title = "Claim 7"', more = '', panel = '' } = {}) => `# App Claims

- event text: 3
- extension export
- extension charts
- table items: what, cost (number), paid, photo (picture)

  | what | cost | paid | photo |
  |---|---|---|---|
  | <b>Sink</b> | 1200 | 2027-01-05 | star |
  | Tap | 80.5 | | |
  | Other job | 5 | | |

# Screen Home

- ReportPanel: container; x: 0; y: 0; width: 360; height: 400${panel}
${inside}
- GoButton: button "Go"; x: 0; y: 500

## GoButton clicked
- ${line}
${more}`;
function print(inside, opts = {}) {
  const read = readEventText(APP(inside, opts)); assert.deepEqual(read.errors, []);
  assert.equal(eventText(readEventText(eventText(read.project)).project), eventText(read.project));
  const rt = new Runtime(read.project, { hooks: { pictureUrl: (v) => (v === 'bad' ? 'javascript:alert(1)' : v === 'star' ? 'data:image/png;base64,AA==' : v), qrShape: () => ({ n: 21, path: 'M0 0h1v1h-1z' }) } });
  rt.start(); rt.tick(); opts.before?.(rt);
  rt.click(rt.instancesOf('GoButton')[0].id); rt.tick();
  return { html: rt.lastPrint?.html ?? '', main: rt.lastPrint?.html.match(/<main>([^]*)<\/main>/)?.[1] ?? '', errors: rt.errors, rt, project: read.project };
}
const text = (html) => html.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');

test('a report: a heading, words, a table, a photo and a chart, in the order they’re in', () => {
  const { html, main, errors } = print(`- H: text "The costs"; style: heading; in: ReportPanel
- W: text "{count(items)} things"; in: ReportPanel
- T: table; shows: items; columns: "what, cost, paid"; headings: "what: Item"; money: "cost"; summary: "cost: Total"; in: ReportPanel
- P: image "star"; picture: Pictures.star; in: ReportPanel
- C: chart; shows: items; chartType: bar; xField: "what"; yField: "cost"; in: ReportPanel
- B: button "Not on paper"; in: ReportPanel`);
  assert.deepEqual(errors, []);
  assert.match(html, /<h1>Claim 7<\/h1>/);
  assert.ok(text(main).startsWith('|The costs|3 things|Item|Cost|Paid|&lt;b&gt;Sink&lt;/b&gt;|$1,200.00|5 January 2027|Tap|$80.50|Other job|$5.00|Total| $1,285.50|'), text(main));
  assert.ok(main.indexOf('<figure') < main.indexOf('<svg viewBox="0 0 400 220"'));
  assert.doesNotMatch(main, /Not on paper|<b>Sink/);
});

test('only what’s showing is printed: filtered rows, and nothing hidden, though the Container itself can be', () => {
  const { main, errors } = print(`- T: table; shows: items; columns: "what"; in: ReportPanel
- Secret: text "Staff only"; hidden: yes; in: ReportPanel
- InnerPanel: container; hidden: yes; in: ReportPanel
- Deep: text "Deeper"; in: InnerPanel`, { panel: '; hidden: yes', more: '\n## Screen starts\n- Filter T by "what" == "Tap"\n' });
  assert.deepEqual(errors, []);
  assert.equal(text(main), '|What|Tap|');
});

test('answers: with a label, a date in words, a line to write on, and ticks', () => {
  const { main } = print(`- N: text input "Jo <i>"; label: "Name"; in: ReportPanel
- D: text input "2027-01-05"; label: "When"; takes: "date"; in: ReportPanel
- E: text input; label: "Notes"; in: ReportPanel
- K: dropdown; label: "Kind"; options: "Leak, Crack"; value: "Crack"; in: ReportPanel
- L: tick list; label: "Seen"; options: "Roof, Wall"; in: ReportPanel
- G: toggle "Urgent"; on: yes; in: ReportPanel`, { before: (rt) => { rt.instancesOf('L')[0].props.chosen = ['Wall']; } });
  assert.equal(text(main), '|Name|Jo &lt;i&gt;|When|5 January 2027|Notes|Kind|Crack|Seen|☐|Roof|☑|Wall|☑|Urgent|');
  assert.equal(main.match(/class="blank"/g).length, 1);
});

test('Cards, designed or not, print a card for each row showing', () => {
  const plain = print('- R: cards; shows: items; titleField: "what"; bodyField: "cost"; in: ReportPanel').main;
  assert.equal(plain.match(/class="card"/g).length, 3); assert.match(text(plain), /Tap\|80.5/);
  const own = print(`- R: cards; shows: items; in: ReportPanel
- Name: text "{row.what}: {asMoney(row.cost)}"; x: 10; y: 10; width: 120; height: 30; in: R
- Shot: image; picture: row.photo; x: 10; y: 50; width: 60; height: 60; in: R
- Go2: button "Open"; x: 10; y: 120; in: R`);
  assert.deepEqual(own.errors, []);
  assert.equal(own.main.match(/class="card"/g).length, 3); assert.equal(own.main.match(/<figure/g).length, 1);
  assert.match(text(own.main), /Sink&lt;\/b&gt;: \$1,200\.00\|Tap: \$80\.50\|Other job: \$5\.00/);
});

test('every Tab is printed, under its name', () => {
  const { main } = print(`- Parts: tabs; tabs: "Damage, Photos"; in: ReportPanel
- A: text "Broken"; tab: "Damage"; in: Parts
- B: text "None yet"; tab: "Photos"; in: Parts`);
  assert.equal(text(main), '|Damage|Broken|Photos|None yet|');
});

test('formatted text keeps its marks, and can’t be HTML or a script', () => {
  const { main } = print('- F: formatted text "# Hi\\n**Bold** <script>x</script> [site](https://a.example)\\n\\n- [x] done\\n\\n![p](bad)"; in: ReportPanel');
  assert.match(main, /<h2>Hi<\/h2>.*<strong>Bold<\/strong> &lt;script&gt;x&lt;\/script&gt; site \(https:\/\/a\.example\).*☑/s);
  assert.doesNotMatch(main, /<script|javascript:/);
});

test('things side by side on the screen are side by side on the page', () => {
  const t = (html, x, y, w, h) => ({ html, x, y, w, h });
  assert.equal(arranged([t('B', 110, 0, 100, 30), t('A', 0, 2, 100, 30), t('C', 0, 40, 210, 30)]), '<div class="row"><div style="flex:100 1 0">A</div><div style="flex:100 1 0">B</div></div>C');
  // a tall photo beside three lines: one column for the lines
  assert.equal(arranged([t('P', 0, 0, 100, 120), t('1', 120, 0, 200, 30), t('2', 120, 40, 200, 30), t('3', 120, 80, 200, 30)]), '<div class="row"><div style="flex:100 1 0">P</div><div style="flex:200 1 0">123</div></div>');
  // overlapping both ways: from the top, and nothing is lost
  assert.equal(arranged([t('2', 10, 10, 100, 100), t('1', 0, 0, 100, 100)]), '12');
  const { main } = print('- A: text "Left"; in: ReportPanel\n- B: text "Right"; in: ReportPanel', { panel: '; layout: row' });
  assert.match(main, /^<div class="row">/);
});

test('a slip is said plainly: columns on a Container, or nothing to print', () => {
  const said = (r) => r.errors.map((e) => e.message ?? e).join();
  const T = '- T: table; shows: items; in: ReportPanel';
  assert.match(said(print(T, { line: 'Print ReportPanel: money = "cost"' })), /set money on the Table inside it/);
  const empty = print('- B: button "Go"; in: ReportPanel'); assert.match(said(empty), /nothing showing in it to print/); assert.equal(empty.html, '');
});

test('the event sheet says what won’t be on the page', () => {
  const objects = [{ name: 'P', kind: 'container', instances: [{ id: 'p' }] }, { name: 'In', kind: 'container', instances: [{ id: 'q', parent: 'p' }] }, { name: 'Site', kind: 'pdf', instances: [{ id: 'm', parent: 'q' }] }];
  const ev = { actions: [{ type: 'printShown', target: 'P' }] };
  assert.match(printHint(ev, objects), /^Site \(PDF\) won’t be on the printed page/);
  assert.equal(printHint(ev, objects.slice(0, 2)), ''); assert.equal(printHint({ actions: [] }, objects), '');
  assert.match(buildSyntaxReference({ extensions: ['export'] }), /Print ReportPanel/);
});

test('PrintedPage: the title, date, logo and note are on the Container, and the event only says when', () => {
  const inside = '  - behaviour PrintedPage; title: "Claim {Num.text}"; date: "{asDate(\\"2027-01-05\\")}"; from: "Jo\\nABN 00"; logo: Pictures.star; note: "Thanks"; leaveOut: "Help"\n- Num: text input "7"; label: "Number"; x: 0; y: 0; in: ReportPanel\n- Help: text "Ask at the desk"; x: 0; y: 80; in: ReportPanel';
  const plain = print(inside, { line: 'Print ReportPanel' });
  assert.deepEqual(plain.errors, []);
  assert.match(plain.html, /<h1>Claim 7<\/h1><div>5 January 2027<\/div>/);
  assert.match(plain.html, /class="logo" src="data:image[^]*<h2>Jo<\/h2><div>ABN 00<\/div>[^]*Thanks/);
  assert.ok(plain.main.includes('Number') && !plain.html.includes('Ask at the desk'));
  assert.match(print(inside, { line: 'Print ReportPanel: title = "Other"' }).html, /<h1>Other<\/h1>[^]*Thanks/); // the event's is used instead
  const off = print(inside, { line: 'ReportPanel.PrintedPage.enabled = false\n- Print ReportPanel' });
  assert.ok(off.html.includes('<h1>Claims</h1>') && off.html.includes('Ask at the desk') && !off.html.includes('Thanks'));
});

test('PrintedPage: slips are said, names follow a rename or go with what’s deleted, and Preview needs no event', () => {
  const app = (b, more = '') => readEventText(APP(`  - behaviour PrintedPage; ${b}\n- Num: text input "7"; x: 0; y: 0; in: ReportPanel\n- Box: container; x: 0; y: 80; width: 200; height: 90; in: ReportPanel\n- Deep: text "deep"; x: 0; y: 0; in: Box\n- PrintMe: button "P"; x: 0; y: 200; in: ReportPanel`, { line: 'Print ReportPanel', more }));
  assert.match(app('title: "{Nmu.text}"').errors[0].message, /ReportPanel’s printed page has \{Nmu\.text\} in its title/);
  assert.match(app('leaveOut: "Nmu"').errors[0].message, /no object called "Nmu"[^]*Num/);
  assert.match(app('logo: star').errors[0].message, /Pictures\.logo/);
  const { project, errors } = app('title: "No. {Num.text} of {count(items)}"; leaveOut: "Num, Deep"'), s = project.screens[0], rule = () => s.objects[0].behaviours[0];
  assert.deepEqual(errors, []);
  assert.deepEqual(onThePage(s, s.objects[0]).map((x) => [x.name, x.depth, x.on]), [['Num', 0, false], ['Box', 0, true], ['Deep', 1, false]]);
  assert.equal(leave(s, 'Num, Gone', 'Box', false), 'Num, Box'); assert.equal(leave(s, 'Num, Box', 'Num', true), 'Box');
  renameObject(s, 'Num', 'ClaimNumber', project); renameVariable(project, 'items', 'costs');
  assert.deepEqual([rule().title, rule().leaveOut], ['No. {ClaimNumber.text} of {count(costs)}', 'ClaimNumber, Deep']);
  rule().leaveOut = 'ClaimNumber';
  const page = previewPage(project, s, 'ReportPanel');
  rule().leaveOut = 'ClaimNumber, Deep';
  assert.equal(page.problem, undefined);
  assert.match(page.html, /<h1>No\. 7 of 3<\/h1>/);
  assert.match(previewPage(project, s, 'Nothing').problem, /isn’t on this screen/);
  deleteInstance(s, s.objects.find((o) => o.name === 'Deep').instances[0].id);
  assert.equal(rule().leaveOut, 'ClaimNumber');
  assert.match(previewPage(project, s, 'ReportPanel').problem, /nothing showing in it to print/);
});

test('a Calendar on paper: every entry on a busy day, a thing over several days, and words beside its colour (2.108.0)', () => {
  const p = { source: 'jobs', date: '2027-02-10', view: 'month', endField: 'until', colourField: 'kind' }, fields = ['date', 'time', 'title', 'until', 'kind', 'who'];
  const busy = Array.from({ length: 9 }, (_, i) => ({ date: '2027-02-10', time: `1${i}:00`, title: `Job ${i + 1}`, kind: i ? 'Repair' : '#ff0000' }));
  const rows = [...busy, { date: '2027-02-27', until: '2027-03-02', title: '<b>Trip</b>' }, { date: 'soon', title: 'Lost' }];
  const html = calendarPage(p, fields, rows), cells = html.match(/<td[^]*?<\/td>/g);
  assert.match(html, /February 2027/); assert.equal(cells.length, 28); // Monday 1 to Sunday 28 February
  const day = (n) => cells.find((c) => c.includes(`<i>${n}</i>`));
  for (let i = 1; i < 10; i++) assert.ok(day(10).includes(`Job ${i}`));
  assert.ok(!html.includes('more') && day(10).includes('border-color:#ff0000') && day(10).includes('<small>Repair</small>') && day(10).includes('<b>10:00</b>'));
  assert.ok(['27', '28'].every((n) => day(n).includes('&lt;b&gt;Trip')) && !day(26).includes('Trip'));
  assert.match(html, /1 row has no date/);
  const roster = calendarPage({ ...p, view: 'week', rowField: 'who', rows: 'Ana, Ben' }, fields, [{ date: '2027-02-10', title: 'Shift', who: 'Ben' }]);
  assert.match(roster, /<th>Ana<\/th>(<td><\/td>){7}<\/tr><tr><th>Ben<\/th>(<td><\/td>){2}<td><div class="on">Shift/);
  const list = calendarPage({ ...p, view: 'list' }, fields, rows); assert.equal(list.match(/<tr>/g).length, 2); assert.ok(list.includes('Job 9'));
  assert.match(calendarPage({ ...p, view: 'list', date: '2027-06-01' }, fields, rows), /Nothing this month/);
});

test('a Map on paper: numbered pins, a list of what they are, and pins too close together share one', () => {
  const p = { source: 'finds', w: 400, h: 300, titleField: 'what', lat: -37.56, lon: 143.86, zoom: 14 }, fields = ['what', 'lat', 'lon'];
  const rows = [{ what: 'Leak', lat: -37.56, lon: 143.86 }, { what: 'No place' }, { what: 'Crack <1>', lat: -37.5601, lon: 143.8601 }, { what: 'Tree', lat: -37.562, lon: 143.866 }, { what: 'Perth', lat: -31.95, lon: 115.86 }];
  const asked = [], html = mapPage(p, fields, rows, (z, x, y) => { asked.push([z, x, y]); return `https://tile.test/${z}/${x}/${y}.png`; });
  assert.deepEqual(html.match(/<b [^>]*>([^<]*)</g).map((b) => b.match(/>(.*)</)[1]), ['1, 2', '3']);
  assert.match(html, /<b style="left:50%;top:50%">/);
  assert.match(html, /<ol class="places"><li>Leak<\/li><li>Crack &lt;1&gt;<\/li><li>Tree<\/li><\/ol><p class="caption">1 more place is outside/);
  assert.ok(asked.length >= 4 && asked.length <= 9 && asked.every(([z]) => z === 14) && html.includes('© OpenStreetMap contributors'));
  const plain = mapPage({ ...p, zoom: 0 }, fields, rows, () => ''); // every pin fits, and there are no street pictures
  assert.ok(!plain.includes('<img') && !plain.includes('OpenStreetMap') && !plain.includes('outside') && plain.match(/<li>/g).length === 4);
  assert.match(mapPage(p, fields, [{ what: 'x' }]), /Nothing on the map yet/);
  assert.equal(spans([1, 2, 3, 5, 7, 8]), '1–3, 5, 7, 8');
});
