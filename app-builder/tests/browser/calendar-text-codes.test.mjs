// Calendar, formatted text, QR codes and the Scanner (2.58.0), in the Hire Desk and a roster. The camera is a picture on a
// canvas, so the real reader reads a real code.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { buildTemplate } from '../../src/templates.js';
import { readEventText } from '../../src/core/event-text-read.js';
import { qrShape } from '../../src/ui/scan-view.js';
import { ean13 } from '../codes.mjs';

after(close);
async function start(project, opts) {
  const p = await page(opts); p.setDefaultTimeout(6000);
  await openApp(p); await loadProject(p, project);
  await p.evaluate(() => window.__app.setTab('run'));
  const run = p.locator('.stage:not(.design)').last(), w = (n) => run.locator(`[data-ab="widget:${n}"]`);
  return { p, w, go: (n) => w('MainMenu').getByText(n, { exact: true }).click(), shot: async (n) => { if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}-${n}.png` }); } };
}

test('Hire Desk: book from the calendar, scan a tool with the camera, and links in the help go to screens', async () => {
  const project = buildTemplate('hire-desk'); project.allowCamera = true;
  const { p, w, go, shot } = await start(project);
  const cal = w('HireCalendar');
  await cal.locator('.cal-strip .cal-item').getByText('Noor').waitFor(); await shot('month'); // a small month: dots, and today's under it
  await cal.getByRole('button', { name: 'List' }).click(); await cal.locator('.cal-group').first().waitFor(); await shot('list');
  await cal.getByRole('button', { name: 'Week' }).click(); await cal.locator('.cal-roster tbody tr').first().waitFor(); await shot('week');
  await cal.locator('.cal-item', { hasText: 'Noor' }).click(); await w('HireText').getByText(/Noor has the Pressure washer/).waitFor(); await w('ReturnButton').waitFor();
  await cal.locator('.cal-roster tbody tr', { hasText: 'Pressure washer' }).locator('.cal-add').nth(0).click();
  await w('SaveButton').waitFor(); assert.equal(await w('ToolInput').locator('select').inputValue(), 'Pressure washer'); assert.match(await w('FromInput').locator('input').inputValue(), /^\d{4}-\d\d-\d\d$/); await shot('book');

  await go('Tools'); await w('CardCode').nth(3).locator('svg').waitFor(); await shot('tools');
  await go('Scan');
  await p.evaluate(({ n, path }) => { // the camera sees this code
    const c = Object.assign(document.createElement('canvas'), { width: 640, height: 480 }), g = c.getContext('2d');
    setInterval(() => { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#ddd'; g.fillRect(0, 0, 640, 480); g.translate(200, 110); g.scale(8, 8); g.fillStyle = '#fff'; g.fillRect(-4, -4, n + 8, n + 8); g.fillStyle = '#000'; g.fill(new Path2D(path)); }, 60);
    navigator.mediaDevices.getUserMedia = async () => { window.__stream = c.captureStream(15); return window.__stream; };
  }, qrShape('TOOL-002'));
  await w('ToolScanner').getByRole('button', { name: 'Scan a code' }).click();
  await w('ToolName').getByText('Post hole digger').waitFor(); await w('ToolGuide').getByRole('heading', { name: 'Stay safe' }).waitFor(); await shot('tool');
  await p.waitForFunction(() => window.__stream.getTracks().every((t) => t.readyState === 'ended')); // leaving turns the camera off

  await go('Scan'); await w('ToolScanner').getByLabel('Type the code').fill('XYZ'); await p.keyboard.press('Enter');
  await w('ScanText').getByText('No tool has the code XYZ.').waitFor(); await shot('scan');
  await go('Help'); await w('HelpText').locator('table').waitFor(); await shot('help');
  await w('HelpText').getByRole('button', { name: 'Calendar' }).click(); await cal.waitFor();
  assert.deepEqual(p.errors, []);
});

const ROSTER = (theme) => readEventText(`# App Roster
- event text: 3
- theme: ${theme}
- extension codes
- table shifts: date, time, name, person, job, until

  | date | time | name | person | job | until |
  |---|---|---|---|---|---|
  | 2027-02-08 | 09:00 | Open up | Sam | Front | |
  | 2027-02-09 | 14:00 | Late | Sam | Kitchen | |
  | 2027-02-10 | 09:30 | A | Ada | Front | |
  | 2027-02-10 | 10:30 | B | Ada | Front | |
  | 2027-02-10 | 11:30 | C | Ada | Kitchen | |
  | 2027-02-10 | 12:30 | D | Noor | Office | |
  | 2027-02-10 | 13:30 | E | Noor | Office | |
  | 2027-02-11 | | Away | Noor | Leave | 2027-02-16 |
  | next week | | Lost | Noor | Leave | |

# Screen Home
- Roster: calendar; x: 10; y: 10; width: 780; height: 480; shows: shifts; endField: "until"; colourField: "job"; rowField: "person"; rows: "Sam, Ada, Noor, Lee"; date: "2027-02-10"
- Out: text ""; x: 10; y: 500; width: 300; height: 30
- Page: formatted text "# Rules\\n- **One**\\n- <img src=x onerror=alert(1)>\\n\\n[bad](javascript:alert(1)) and [good](https://example.com)"; x: 330; y: 500; width: 300; height: 160

## Roster.day clicked
- Out.text = "{Roster.clickedDate} {Roster.clickedRow}"
`);
test('a big calendar: what doesn’t fit, keys, a roster with everyone in it, and every theme', async () => {
  for (const theme of ['light', 'dark', 'warm', 'contrast']) {
    const { project, errors } = ROSTER(theme); if (errors.length) assert.deepEqual(errors, []);
    const { p, w, shot } = await start(project), cal = w('Roster');
    await cal.getByText('+3 more').waitFor(); await cal.getByText('1 row has no date like 2027-02-13', { exact: false }).waitFor(); await shot(`roster-${theme}-month`);
    await cal.getByText('+3 more').click(); await cal.locator('.cal-strip .cal-item').nth(4).waitFor(); assert.equal(await w('Out').innerText(), '');
    await cal.getByRole('button', { name: 'Close' }).click();
    await cal.getByRole('button', { name: /10 February 2027|February 10, 2027/ }).first().focus(); await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter');
    await w('Out').getByText('2027-02-11').waitFor();
    await cal.getByRole('button', { name: 'Week' }).click(); await cal.locator('tbody th').first().waitFor(); assert.deepEqual(await cal.locator('tbody th').allInnerTexts(), ['Sam', 'Ada', 'Noor', 'Lee']);
    await cal.locator('tr', { hasText: 'Lee' }).locator('td').nth(2).click(); await w('Out').getByText('2027-02-10 Lee').waitFor(); await shot(`roster-${theme}-week`);
    await cal.getByRole('button', { name: 'The next week' }).click(); await cal.getByText('15–21', { exact: false }).waitFor(); assert.equal(await cal.locator('tr', { hasText: 'Noor' }).locator('.cal-item').count(), 2);
    assert.equal(await w('Page').locator('img').count(), 0); assert.deepEqual(await w('Page').locator('a').evaluateAll((l) => l.map((a) => [a.href, a.rel])), [['https://example.com/', 'noopener noreferrer']]);
    assert.deepEqual(p.errors, []);
    await p.close();
  }
});

test('a picture of a packet’s barcode is read, and the properties are in Design', async () => {
  const { project } = readEventText('# App A\n- event text: 3\n- extension codes\n\n# Screen Home\n- Scan: scanner; x: 10; y: 10; width: 340; height: 300\n- Out: text ""; x: 10; y: 320; width: 300; height: 30\n\n## Scan scanned\n- Out.text = Scan.code\n');
  const { p, w } = await start(project), pic = ean13('9300675024235');
  const png = await p.evaluate(({ w, h, data }) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data), w, h), 0, 0); return c.toDataURL().split(',')[1]; }, { ...pic, data: [...pic.data] });
  const asks = p.waitForEvent('filechooser'); await w('Scan').getByRole('button', { name: 'Choose a picture of a code' }).click();
  await (await asks).setFiles({ name: 'packet.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
  await w('Out').getByText('9300675024235').waitFor();
  assert.match(await w('Scan').locator('.scn-msg').innerText(), /Read 93/);
  await loadProject(p, ROSTER('light').project);
  await p.evaluate(() => window.__app.setTab('design'));
  await p.locator('.stage.design [data-ab="widget:Roster"]').click({ position: { x: 300, y: 5 } });
  await p.locator('[data-ab="prop:rowField"]').selectOption(''); await p.locator('[data-ab="prop:view"]').selectOption('list');
  await p.locator('.stage.design .cal-list').waitFor(); if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '-design.png' });
  await p.locator('.stage.design [data-ab="widget:Page"]').click({ position: { x: 100, y: 10 } });
  await p.locator('textarea[data-ab="prop:text"]').fill('[x](Nowhere)'); await p.locator('textarea[data-ab="prop:text"]').blur();
  await p.getByText('A link goes to “Nowhere”', { exact: false }).waitFor();
  assert.deepEqual(p.errors, []);
});
