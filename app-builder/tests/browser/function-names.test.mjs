// Name a value inside a function: its look, renaming it, adding one, and comparisons that say the sign and the words.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, loadProject, close } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';

after(close);
const APP = `# App Late hires

- variable score = 0

# Function LateDays(dueBack, returnedOn)
- until = returnedOn
## returnedOn == ""
- until = today()
## score > 3
- score = 0
## Always
- days = daysBetween(dueBack, until)
- Return max(0, days)

# Screen Home

- Show: text ""
## score < 3
- Show.text = "{LateDays("2027-05-03", "2027-05-06")}"
`;
const ab = (p, name) => p.locator(`[data-ab='${name}']`);
const project = (p) => p.evaluate(() => JSON.parse(JSON.stringify(window.__app.S.project)));
for (const view of [[1300, 860], [390, 800]]) test(`a function names values at ${view[0]} wide`, async () => {
  const read = readEventText(APP), shots = process.env.SHOTS;
  assert.deepEqual(read.errors, []);
  const p = await page({ view }), shot = (n) => shots && p.screenshot({ path: `${shots}/fn-${view[0]}-${n}.png` }); p.setDefaultTimeout(6000);
  await openApp(p);
  await loadProject(p, read.project);
  await p.evaluate(() => { const { S, setTab } = window.__app; S.guided = false; S.sheet = 'fn:' + S.project.functions[0].id; setTab('events'); });
  const own = p.locator('.es .item.own');
  assert.equal(await own.count(), 3);
  assert.equal(await p.locator('.es .own-note').count(), 2, 'said once for each name');
  assert.match(await own.first().innerText(), /Just for these steps/);
  await shot('sheet');
  await own.first().locator('.step-name').fill('lastDay');
  await own.first().locator('.step-name').press('Tab');
  const fn = async () => JSON.stringify((await project(p)).functions[0].events);
  assert.match(await fn(), /daysBetween\(dueBack, lastDay\)/);
  assert.doesNotMatch(await fn(), /until/);
  // a sign that stands apart from its words
  const pick = p.locator('.es .op-pick').last();
  assert.match(await pick.locator('.op-face').innerText(), /^>\s*is greater than$/);
  await pick.locator('select').selectOption('≤');
  assert.match(await p.locator('.es .op-pick .op-face').last().innerText(), /^≤\s*is at most$/);
  // another one, from + Action, in guided edit: it goes in above the Return
  await p.evaluate(() => { const { S, setTab } = window.__app; S.guided = true; setTab('design'); setTab('events'); });
  await p.locator('.es > .ev').last().locator('[data-ab="add-action"]').first().click();
  await ab(p, 'group:Functions').click();
  await ab(p, 'entry:nameValue').click();
  assert.equal(await ab(p, 'done').isDisabled(), true);
  await p.locator('dialog [data-ab="param:name"]').fill('score');
  assert.match(await p.locator('dialog .es-errs').innerText(), /already a variable of the app/);
  await p.locator('dialog [data-ab="param:name"]').fill('spare');
  await p.locator('dialog [data-ab="param:value"]').fill('days + 1');
  await shot('dialog');
  await ab(p, 'done').click();
  assert.deepEqual((await project(p)).functions[0].events.at(-1).actions.map((a) => a.name ?? a.type), ['days', 'spare', 'setReturn']);
  assert.match(await p.locator('.es').first().innerText(), /spare is named here, but nothing in LateDays uses it/);
  await shot('after');
  await p.evaluate(() => { const { S, setTab } = window.__app; S.sheet = 'screen'; setTab('design'); setTab('events'); });
  await shot('screen');
  assert.deepEqual(p.problems ?? [], []);
});
