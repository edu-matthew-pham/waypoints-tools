// Words that fit in a Container (2.93.0), in Design and in the running app
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';

after(close);
const LONG = 'Three jobs are open this week and two are waiting for parts, so the total still to pay is $1,450.00';
const APP = (more = '', set = '') => `# App Jobs

- event text: 3
- size: phone
- level: 4
${set}
# Screen Home

- Panel: container; x: 24; y: 40; width: 342; height: 150
- Title: text "Your jobs"; style: heading; width: 300; height: 32; in: Panel
- Summary: text "Short"; width: 300; height: 32; in: Panel
- More: button "More"; width: 200; height: 44; in: Panel
${more}
## More clicked
- Summary.text = "${LONG}"
`;
const open = async (text, view) => { const p = await page(view ? { view } : {}); await openApp(p); const r = readEventText(text); assert.deepEqual(r.errors, []); await loadProject(p, r.project); return p; };
const run = (p) => p.click("[data-ab='tab:run']");
const at = (p, name) => p.evaluate((n) => { const el = document.querySelector(`.stage:not(.design) [data-ab="widget:${n}"]`), t = el.querySelector('.t'), r = el.getBoundingClientRect(); return { y: Math.round(r.top), h: Math.round(r.height), bottom: Math.round(r.bottom), cut: t ? t.scrollHeight > t.clientHeight + 1 : false }; }, name);

test('long words push what’s under them down, and nothing is cut off', async () => {
  const p = await open(APP()); await run(p);
  const box = await at(p, 'Panel'), more = await at(p, 'More');
  assert.ok(Math.abs(box.h - 150) < 5, 'as it was designed'); // the stage may be shown a little smaller
  await p.click('.stage:not(.design) [data-ab="widget:More"] button');
  await p.waitForTimeout(80);
  const now = await at(p, 'Panel'), words = await at(p, 'Summary'), below = await at(p, 'More');
  assert.equal(words.cut, false); assert.ok(words.h > 50); assert.ok(below.y > more.y + 20); assert.ok(below.bottom <= now.bottom);
  assert.equal(await p.locator('.stage:not(.design) [role="heading"]').textContent(), 'Your jobs');
  assert.deepEqual(p.errors, []);
});

test('with something right below, the Container scrolls and the button can be reached', async () => {
  const p = await open(APP('- Foot: button "Foot"; x: 24; y: 200; width: 200; height: 44\n')); await run(p);
  await p.click('.stage:not(.design) [data-ab="widget:More"] button');
  await p.waitForTimeout(80);
  assert.ok((await at(p, 'Panel')).bottom <= (await at(p, 'Foot')).y);
  assert.equal(await p.locator('.stage:not(.design) .cnt-over').count(), 1);
  await p.click('.stage:not(.design) [data-ab="widget:More"] button'); // Playwright scrolls to it, as a person would
  assert.ok(await p.evaluate(() => document.querySelector('.stage:not(.design) .cnt-over').scrollTop) > 0, 'and it stays where it was scrolled to');
});

test('in a Container on a card, and with Rearrange on phones', async () => {
  const card = APP(`- Cards: cards; x: 24; y: 240; width: 342; height: 400; shows: jobs; layout: "stack"
- Inner: container; x: 0; y: 0; width: 300; height: 60; in: Cards
- Words: text "{row.name}"; width: 280; height: 32; in: Inner
`, `- rearrange on phones: on\n- table jobs: name\n  | name |\n  |---|\n  | ${LONG} |\n`);
  const p = await open(card); await run(p);
  const words = await at(p, 'Words'); assert.equal(words.cut, false); assert.ok((await at(p, 'Inner')).bottom >= words.bottom);
  const q = await open(card, [390, 800]); await run(q); await q.waitForTimeout(80);
  assert.equal((await at(q, 'Words')).cut, false);
  assert.deepEqual([...p.errors, ...q.errors], []);
});

test('Style is chosen in Properties, and Design shows it', async () => {
  const p = await open(APP());
  await p.click('.stage.design [data-ab="widget:Summary"]');
  await p.selectOption("[data-ab='prop:style']", 'caption');
  assert.equal(await p.evaluate(() => window.__app.S.project.screens[0].objects.find((o) => o.name === 'Summary').instances[0].style), 'caption');
  assert.equal(await p.locator('.stage.design [data-ab="widget:Summary"] .t').evaluate((e) => getComputedStyle(e).fontSize), '14px');
  await p.selectOption("[data-ab='prop:style']", '');
  assert.equal(await p.locator('.stage.design [data-ab="widget:Summary"] .t').evaluate((e) => getComputedStyle(e).fontSize), '17px');
});
