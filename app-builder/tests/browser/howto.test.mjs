// Create › How-to: a script that's tried as it's typed, plays in the app, and can come from using the app once.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject, clickTop, ROOT } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';

after(close);
const APP = readEventText(`# App Stock count

- event text: 3
- size: phone
- fit: 14
- table stock: item, count (number)
  | item | count |
  | Coffee beans | 12 |
  | Oat milk | 6 |

# Screen Home

- ItemMenu: dropdown; x: 24; y: 92; width: 214; height: 44; options: "Coffee beans, Oat milk"; value: "Coffee beans"
- CountInput: text input ""; x: 250; y: 66; width: 116; height: 70; label: "How many?"
- AddButton: button "Add to stock"; x: 24; y: 150; width: 342; height: 48
- Message: text ""; x: 24; y: 206; width: 342; height: 30
- StockTable: table; x: 24; y: 246; width: 342; height: 160; shows: stock
- DoneTicks: tick list; x: 24; y: 420; width: 200; label: "Checked"; options: "Boxes, Dates"

## AddButton clicked
### For each row in stock
#### row.item == ItemMenu.value
- stock[index].count += int(CountInput.text)
### Always
- Message.text = "{CountInput.text} added to {ItemMenu.value}"
`).project;
const SCRIPT = 'Video: Record a delivery\n\nSay: First, choose what came in.\n- Choose "Oat milk" in ItemMenu\n- Type "24" in CountInput\nSay: Click Add to stock.\n- Click AddButton\n- Tick "Boxes" in DoneTicks\n\nExpect:\n- The screen shows "24 added to Oat milk"';
const $ = (n) => `[data-ab='howto-${n}']`;
const write = async (p, text) => { await p.fill($('script'), text); await p.waitForTimeout(600); };
const seen = (p) => p.textContent(`${$('frame')} .stage`);

async function open(opts, app = APP) {
  const p = await page(opts);
  await openApp(p);
  await loadProject(p, app);
  await clickTop(p, 'howto');
  await p.waitForSelector($('script'));
  return p;
}

test('a script is tried as it is typed, plays in the app, and is saved with it', async () => {
  const p = await open();
  assert.match(await p.textContent($('check')), /Nothing to play yet/);
  await write(p, SCRIPT.replace('ItemMenu', 'ItemList'));
  assert.match(await p.textContent($('check')), /Line 4: There's nothing called ItemList/);
  assert.equal(await p.isDisabled($('play')), true);
  await write(p, SCRIPT);
  assert.match(await p.textContent($('check')), /Works in your app/);
  assert.match(await p.textContent($('steps')), /Choose “Oat milk” in the item menu.*Type “24” in “How many\?”/);
  await p.click($('play'));
  await p.waitForFunction((s) => document.querySelector(s).textContent === 'First, choose what came in.', $('caption'));
  await p.waitForFunction(() => [...document.querySelectorAll('.howto-options div')].some((d) => d.textContent === 'Oat milk')); // the list it can't open is drawn
  await p.waitForFunction((s) => document.querySelector(s).textContent.includes('▶'), $('play'), { timeout: 30000 });
  assert.match(await seen(p), /24 added to Oat milk[\s\S]*30/);
  assert.equal(await p.isChecked(`${$('frame')} .stage input[type=checkbox] >> nth=0`), true);
  // the app itself is as it was, and the script is in it
  const saved = await p.evaluate(() => window.__app.S.project);
  assert.equal(saved.howto, SCRIPT);
  assert.equal(saved.variables[0].value[1].count, 6);
  assert.deepEqual(p.errors, []);
});

test('Stop ends it, and leaving the tab does too', async () => {
  const p = await open({}, { ...APP, howto: SCRIPT });
  await p.click($('play'));
  await p.waitForTimeout(600);
  await p.click($('play'));
  assert.match(await p.textContent($('play')), /▶ Play/);
  await p.click($('play'));
  await p.click("[data-ab='tab:design']");
  await p.waitForTimeout(2500);
  assert.equal(await p.isVisible("[data-ab='tab:howto']"), true); // an app with a how-to keeps its tab
  assert.deepEqual(p.errors, []);
});

test('using the app once writes the steps, under a how-to that is already there', async () => {
  const p = await open({}, { ...APP, howto: SCRIPT });
  await p.click($('use'));
  await p.selectOption(`${$('frame')} select`, 'Oat milk');
  await p.fill(`${$('frame')} .w-input input`, '5');
  await p.click(`${$('frame')} button:has-text('Add to stock')`);
  assert.match(await p.textContent($('note')), /Written down: 3 steps/);
  await p.click($('use'));
  const text = await p.inputValue($('script'));
  assert.ok(text.startsWith(SCRIPT));
  assert.match(text, /Video: My how-to 2\n\nSay: Choose “Oat milk” in the item menu\.\n- Choose "Oat milk" in ItemMenu\n.*\n- Type "5" in CountInput\n.*\n- Click AddButton$/);
  assert.match(await p.textContent($('check')), /Works in your app/);
  assert.equal(await p.$eval($('pick'), (s) => s.selectedOptions[0].textContent), 'My how-to 2');
  assert.deepEqual(p.errors, []);
});

test('the AI prompt carries the app, and a pasted reply is tried straight away', async () => {
  const p = await open();
  await p.click($('ask'));
  await p.fill($('goal'), 'adding a delivery');
  assert.match(await p.inputValue($('prompt')), /adding a delivery[\s\S]*AddButton: button "Add to stock"/);
  await p.click('.es-dlg [data-ab="close"]');
  await p.click($('paste'));
  await p.fill($('reply'), 'Here you go!\n```\n' + SCRIPT + '\n```\nEnjoy.');
  await p.click($('reply-use'));
  assert.equal(await p.inputValue($('script')), SCRIPT);
  assert.match(await p.textContent($('check')), /Works in your app/);
  await p.click("[data-ab='undo']");
  assert.equal(await p.evaluate(() => window.__app.S.project.howto), undefined);
  assert.deepEqual(p.errors, []);
});

test('it fits a phone, and a lesson with a set level has no How-to', async () => {
  const p = await open({ view: [390, 800] }, { ...APP, howto: SCRIPT });
  assert.ok(await p.evaluate(() => document.querySelector('.view-howto').scrollWidth <= document.querySelector('.view-howto').clientWidth + 1));
  const q = await page();
  await openApp(q, '?level=2&lock=1');
  await loadProject(q, { ...APP, howto: SCRIPT });
  assert.equal(await q.locator("[data-ab='tab:howto']").count(), 0);
});

test('it follows the app to another screen', async () => {
  const two = readEventText(`# App Two

- event text: 3
- size: phone

# Screen Home

- GoButton: button "Start"; x: 24; y: 92; width: 200; height: 44

## GoButton clicked
- go to Second

# Screen Second

- NameInput: text input ""; x: 24; y: 92; width: 200; height: 44
- BackButton: button "Back"; x: 24; y: 200; width: 200; height: 44

## BackButton clicked
- go to Home
`).project;
  const p = await open({}, { ...two, howto: 'Video: Look round\n\nSay: Press Start.\n- Click GoButton\nSay: Say who you are.\n- Type "Sam" in NameInput\n\nExpect:\n- The screen is Second' });
  assert.match(await p.textContent($('check')), /Works in your app/);
  await p.click($('play'));
  await p.waitForFunction((s) => document.querySelector(s).textContent.includes('▶'), $('play'), { timeout: 30000 });
  assert.equal(await p.inputValue(`${$('frame')} .stage input`), 'Sam');
  assert.equal(await p.textContent($('note')), '');
  assert.deepEqual(p.errors, []);
});
