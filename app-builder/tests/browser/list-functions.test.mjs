// max, min, average and round in a real app (tests/fixtures/rainfall.events.md), and Show the steps in Find expressions.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { page, openApp, loadProject, close } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';

after(close);
const read = readEventText(readFileSync(new URL('../fixtures/rainfall.events.md', import.meta.url), 'utf8'));

test('the rainfall app: its results change as days are added and removed', async () => {
  assert.deepEqual([read.errors, read.notes], [[], []]);
  const p = await page();
  await openApp(p);
  await loadProject(p, read.project);
  await p.click("[data-ab='tab:run']");
  const thing = (name) => p.locator(`.view-run .stage [data-ab='widget:${name}']`);
  const results = async () => { await p.waitForTimeout(80); return Promise.all(['Wettest', 'Driest', 'Average'].map((n) => thing(n).textContent())); };
  assert.deepEqual(await results(), ['Most rain: 12 mm', 'Least rain: 0 mm', 'Average: 5.5 mm']);
  await thing('DayInput').locator('input').fill('Friday');
  await thing('RainInput').locator('input').fill('20');
  await thing('AddBtn').click();
  assert.deepEqual(await results(), ['Most rain: 20 mm', 'Least rain: 0 mm', 'Average: 9.1 mm']);
  await thing('DayInput').locator('input').fill('Saturday'); // nobody measured it: a blank changes nothing
  await thing('AddBtn').click();
  assert.deepEqual(await results(), ['Most rain: 20 mm', 'Least rain: 0 mm', 'Average: 9.1 mm']);
  assert.equal(await thing('RainTable').locator('tbody tr').last().innerText().then((t) => t.trim()), 'Saturday');
  await thing('RainTable').locator('tbody tr').last().click();
  for (let i = 0; i < 5; i++) { await thing('RainTable').locator('tbody tr').first().click(); await p.waitForTimeout(60); }
  assert.equal((await results())[0], 'Add a day to start.'); // no rows: no error, as the app looks at count first
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('Find expressions: put one in, and Show the steps opens it up with the app’s own list', async () => {
  const p = await page();
  await openApp(p);
  await loadProject(p, readEventText('# App A\n- list Chores = ["Sweep", "Wash"]\n- list Temps = [21, 18, 25]\n\n# Screen Home\n- Show: text ""\n\n## Screen starts\n- Show.text = 1\n').project);
  await p.click("[data-ab='tab:events']");
  await p.click(".view-events [data-ab='item:setText'][data-ab-target='Show']");
  await p.click("[data-ab='find-expressions']");
  await p.fill("dialog[open] [data-ab='search']", 'average');
  assert.doesNotMatch(await p.locator('dialog[open] .xb').innerText(), /null|undefined/);
  await p.click("[data-ab='show-steps:average()']");
  const steps = await p.locator("[data-ab='function-steps']").innerText();
  assert.match(steps, /For each item in Temps/);
  assert.match(steps, /Return total \/ count\(Temps\)/);
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
  await p.keyboard.press('Escape'); // back to Find expressions, still open
  await p.click("[data-ab='expr:average()']");
  assert.match(await p.locator("dialog[open] [data-ab='param:value']").inputValue(), /average\(\)/);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});
