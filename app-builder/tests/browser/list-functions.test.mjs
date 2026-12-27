// max, min, average and round in a real app (tests/fixtures/rainfall.events.md), and Show the steps in Find expressions.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { page, openApp, loadProject, close } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';

after(close);
const read = readEventText(readFileSync(new URL('../fixtures/rainfall.events.md', import.meta.url), 'utf8'));

test('the rainfall app: its results change as days are saved, and it asks before replacing one', async () => {
  assert.deepEqual([read.errors, read.notes], [[], []]);
  const p = await page();
  await openApp(p);
  await loadProject(p, read.project);
  await p.click("[data-ab='tab:run']");
  const thing = (name) => p.locator(`.view-run .stage [data-ab='widget:${name}']`);
  const results = async () => { await p.waitForTimeout(80); return Promise.all(['Wettest', 'Driest', 'Average'].map((n) => thing(n).textContent())); };
  const save = async (day, mm) => { await thing('Day').locator('select').selectOption(day); await thing('RainInput').locator('input').fill(mm); await thing('SaveBtn').click(); await p.waitForTimeout(80); };
  const asks = p.locator('.view-run form.ab-dlg', { hasText: 'Replace it?' });
  assert.deepEqual(await results(), ['Most rain: 12 mm', 'Least rain: 0 mm', 'Average: 5.5 mm, from 3 days']); // the four blank days are left out
  await save('Friday', '20'); // it was blank, so there's nothing to lose
  assert.equal(await asks.count(), 0);
  assert.deepEqual(await results(), ['Most rain: 20 mm', 'Least rain: 0 mm', 'Average: 9.1 mm, from 4 days']);
  await save('Tuesday', '8');
  assert.match(await asks.innerText(), /Tuesday already has 12 mm/);
  await asks.getByRole('button', { name: /cancel/i }).click();
  assert.equal(await thing('RainTable').locator('tbody tr').nth(1).innerText().then((t) => t.replace(/\s+/g, ' ').trim()), 'Tuesday 12');
  await thing('SaveBtn').click();
  await asks.getByRole('button', { name: /ok|yes/i }).click();
  assert.deepEqual(await results(), ['Most rain: 20 mm', 'Least rain: 0 mm', 'Average: 8.1 mm, from 4 days']);
  await save('Thursday', ''); // an empty box makes it blank again, once you say so
  assert.match(await asks.innerText(), /Thursday already has 0 mm/);
  await asks.getByRole('button', { name: /ok|yes/i }).click();
  assert.equal((await results())[1], 'Least rain: 4.5 mm');
  assert.equal(await thing('RainTable').locator('tbody tr').count(), 7); // still one row for each day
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
