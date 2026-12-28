// Text input: labels and what people type, set in Properties and used in a running app (2.38.0)
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';
import { checkProject } from '../../src/core/project.js';

after(close);
const app = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return checkProject(r.project); };
const box = (p, name) => p.locator(`.stage [data-ab="widget:${name}"]`);

test('Properties sets a label, a kind and its limits, and the box makes room for the label', async () => {
  const p = await page();
  await openApp(p);
  await loadProject(p, app('# App A\n\n# Screen Home\n\n- Box: text input; x: 24; y: 24\n'));
  await p.evaluate(() => { const S = window.__app.S; S.selId = S.project.screens[0].objects[0].instances[0].id; window.__app.setTab('events'); window.__app.setTab('design'); });
  const prop = (k) => p.locator(`.props [data-ab="prop:${k}"]`);
  await prop('label').fill('Year level'); await prop('label').press('Tab');
  await prop('takes').selectOption('number');
  await prop('from').fill('7'); await prop('from').press('Tab');
  await prop('to').fill('12'); await prop('to').press('Tab');
  const inst = await p.evaluate(() => { const { label, takes, from, to, h } = window.__app.S.project.screens[0].objects[0].instances[0]; return { label, takes, from, to, h }; });
  assert.deepEqual(inst, { label: 'Year level', takes: 'number', from: 7, to: 12, h: 66 });
  assert.equal(Math.round(await box(p, 'Box').locator('input').evaluate((el) => el.offsetHeight)), 42);
  await prop('takes').selectOption('long');
  assert.equal(await box(p, 'Box').locator('textarea').count(), 1);
  assert.deepEqual(p.errors, []);
});

test('in a running app each kind types, reads and submits as it should', async () => {
  const p = await page();
  await openApp(p);
  await loadProject(p, app(`# App B

# Screen Home

- YearInput: text input; label: "Year level"; takes: "number"; from: 7; to: 12; x: 24; y: 24
- StartInput: text input; label: "Start"; takes: "date"; x: 24; y: 100
- WhyInput: text input; label: "Why?"; takes: "long"; x: 24; y: 176
- PlainInput: text input; x: 300; y: 24
- Note: text ""; x: 24; y: 340; width: 500
- Sent: text "no"; x: 24; y: 380

## WhyInput.text changed
- Note.text = "{YearInput.value + 1} | {StartInput.text} | {WhyInput.text}"

## WhyInput submitted
- Sent.text = "yes"
`));
  await p.evaluate(() => window.__app.setTab('run'));
  const run = p.locator('.stage:not(.design)'), inRun = (name) => run.locator(`[data-ab="widget:${name}"]`);
  const year = run.getByLabel('Year level');
  await year.click(); await p.keyboard.type('-1.5');
  assert.equal(await year.inputValue(), '-1.5', 'half a number is left alone while it is typed');
  await year.fill('9');
  await run.getByLabel('Start').fill('2027-02-13');
  await run.getByLabel('Why?').click(); await p.keyboard.type('Fun'); await p.keyboard.press('Enter'); await p.keyboard.type('Friends');
  await p.waitForFunction(() => document.querySelector('.stage:not(.design) [data-ab="widget:Note"]').textContent.endsWith('Friends')); // drawn on the next frame
  assert.equal(await inRun('Note').textContent(), '10 | 2027-02-13 | Fun\nFriends');
  assert.equal(await inRun('Sent').textContent(), 'no', 'Enter starts a new line in a long answer');
  assert.equal(await inRun('PlainInput').locator('input').getAttribute('aria-label'), 'Plain Input');
  assert.equal(await year.getAttribute('max'), '12');
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
  assert.deepEqual(p.errors, []);
});
