// Can be reordered (2.45.0): dragging a grip, the arrow keys, and a list that still scrolls and is still tapped
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';

after(close);
const APP = `# App Jobs

- event text: 3
- table tasks: title, who

  | title | who |
  |---|---|
  | Ant | Al |
  | Bee | Bo |
  | Cat | Cy |
  | Dog | Di |
- list names = ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"]

# Screen Home

- TaskCards: cards; x: 24; y: 24; width: 220; height: 300; shows: tasks; layout: "stack"
  - behaviour Reorders
- Name: text "{row.title}"; in: TaskCards
- NameList: list; x: 260; y: 24; width: 200; height: 200; shows: names
  - behaviour Reorders
- TaskTable: table; x: 480; y: 24; width: 280; height: 220; shows: tasks
  - behaviour Reorders
- PlainCards: cards; x: 260; y: 250; width: 500; height: 200; shows: tasks
  - behaviour Reorders
- Said: text; x: 24; y: 420; width: 300

## NameList.item clicked
- Said.text = "Chose {NameList.clickedItem}"

## TaskCards reordered
- Said.text = "First is {tasks[0].title}"
`;
test('a grip drags a row, the arrow keys move it, Escape puts it back, and a tap still chooses', async () => {
  const r = readEventText(APP), p = await page();
  assert.deepEqual(r.errors, []);
  await openApp(p); await loadProject(p, r.project);
  await p.evaluate(() => window.__app.setTab('run'));
  p.setDefaultTimeout(5000);
  const run = p.locator('.stage:not(.design)').last(), w = (n) => run.locator(`[data-ab="widget:${n}"]`), order = (n) => w(n).locator('.lst-row').evaluateAll((l) => l.map((x) => x.textContent.replace('⠿', '').slice(0, 3)));
  for (const theme of process.env.SHOT ? ['light', 'dark', 'warm', 'contrast'] : []) { await run.evaluate((e, t) => { e.dataset.theme = t; }, theme); await run.screenshot({ path: `${process.env.SHOT}-${theme}.png` }); }
  const hold = async (n, from, to, end = true) => {
    const a = await w(n).locator('.grip').nth(from).boundingBox(), b = await w(n).locator('.lst-row').nth(to).boundingBox();
    await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await p.mouse.down();
    await p.mouse.move(b.x + b.width - 15, b.y + b.height / 2, { steps: 5 });
    if (end) await p.mouse.up();
  };
  await hold('TaskCards', 0, 2);
  await w('Said').getByText('First is Bee').waitFor();
  assert.deepEqual(await order('TaskCards'), ['Bee', 'Cat', 'Ant', 'Dog']);
  assert.deepEqual(await order('TaskTable'), ['Bee', 'Cat', 'Ant', 'Dog']); // it's the table that changed
  await hold('TaskTable', 3, 0); await p.waitForTimeout(80);
  assert.deepEqual(await order('PlainCards'), ['Dog', 'Bee', 'Cat', 'Ant']);
  await hold('PlainCards', 0, 1); await p.waitForTimeout(80); // side by side
  assert.deepEqual(await order('PlainCards'), ['Bee', 'Dog', 'Cat', 'Ant']);

  await hold('TaskCards', 0, 3, false);
  if (process.env.SHOT) await run.screenshot({ path: `${process.env.SHOT}-hold.png` });
  await p.keyboard.press('Escape'); await p.mouse.up(); await p.waitForTimeout(80);
  assert.deepEqual(await order('TaskCards'), ['Bee', 'Dog', 'Cat', 'Ant']);

  await w('NameList').getByRole('button', { name: 'Move One' }).focus();
  await p.keyboard.press('ArrowDown'); await p.waitForTimeout(60); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(60);
  assert.deepEqual((await order('NameList')).slice(0, 4), ['Two', 'Thr', 'One', 'Fou']);
  assert.equal(await p.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Move One');
  assert.equal(await p.locator('[data-ab="reorder-says"]').last().textContent(), 'One is now 3 of 10');
  await w('NameList').getByText('Two').click();
  await w('Said').getByText('Chose Two').waitFor();

  // held at the bottom, a long list scrolls, so a row can go further than what's showing
  const g = await w('NameList').locator('.grip').first().boundingBox(), l = await w('NameList').boundingBox();
  await p.mouse.move(g.x + 10, g.y + 10); await p.mouse.down(); await p.mouse.move(g.x + 10, l.y + l.height - 5, { steps: 4 });
  await p.waitForFunction(() => { const s = [...document.querySelectorAll('.stage:not(.design) .lst')].at(-1); return s.scrollTop + s.clientHeight >= s.scrollHeight - 2; });
  await p.mouse.up(); await p.waitForTimeout(80);
  assert.equal((await order('NameList')).at(-1), 'Two');
  assert.deepEqual(p.errors, []);
});
