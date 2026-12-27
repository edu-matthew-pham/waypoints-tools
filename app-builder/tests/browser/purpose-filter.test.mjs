// Purpose chips in the Add menus (issue log 19, 20 Dec 2026): All by default, tiles stay in place (dimmed when
// nothing fits, with a count when some do), search keeps to the chosen purpose, and the menu opens at All every time.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject, lessonFiles, region } from './helpers.mjs';

after(close);

test('purpose chips filter the Add action menu without moving anything', async () => {
  const p = await page();
  await openApp(p);
  const app = region(lessonFiles('practice-tracker'), 'done');
  app.features = { level: 2 };
  await loadProject(p, app);
  await p.click("[data-ab='tab:events']");
  await p.click(".view-events [data-ab='add-action'] >> nth=0");
  const dlg = p.locator('dialog[open]');
  const chips = await dlg.locator('.es-pchip').allTextContents();
  assert.deepEqual(chips, ['All', 'On screen', 'Remember', 'Pictures & sound', 'Screens']);
  assert.equal(await dlg.locator("[data-ab='purpose:all']").getAttribute('aria-pressed'), 'true');
  const tiles = async () => dlg.locator('.op-tile').evaluateAll((els) => els.map((e) => [e.dataset.ab, e.disabled, e.querySelector('.op-count')?.textContent || '']));
  const before = await tiles();
  assert.ok(before.every(([, off, n]) => !off && !n), 'All: nothing dimmed or counted');

  await dlg.locator("[data-ab='purpose:remember']").click();
  const after = await tiles();
  assert.deepEqual(after.map((t) => t[0]), before.map((t) => t[0]), 'same tiles in the same places');
  const vars = after.find(([ab]) => ab === 'group:Variables');
  assert.equal(vars[1], false); assert.ok(Number(vars[2]) > 0, 'Variables lit, with a count');
  assert.ok(after.some(([ab, off]) => ab.startsWith('group:object:') && off), 'objects with nothing to remember are dimmed');
  await dlg.locator("[data-ab='group:Variables']").click();
  const entries = await dlg.locator('.es-entry').evaluateAll((els) => els.map((e) => e.dataset.ab));
  assert.ok(entries.length && entries.every((ab) => /entry:(setVar|addTo|subtractFrom|toggleVar|resetVars)/.test(ab)), entries.join());

  // search keeps to the chosen purpose, and offers a way out
  await dlg.locator("[data-ab='purpose:screen']").click();
  await dlg.locator("[data-ab='search']").fill('variable');
  assert.match(await dlg.locator('.es-list').textContent(), /Nothing in On screen matches/);
  await dlg.locator("[data-ab='purpose-all']").click();
  assert.ok(await dlg.locator("[data-ab='entry:setVar']").count() > 0);
  await p.keyboard.press('Escape');

  // opens at All every time
  await p.click(".view-events [data-ab='add-action'] >> nth=0");
  assert.equal(await p.locator("dialog[open] [data-ab='purpose:all']").getAttribute('aria-pressed'), 'true');
  assert.equal(await p.locator('dialog[open] .op-tile.dim').count(), 0);
  assert.deepEqual(p.errors, []);
});

test('no chips at Level 1', async () => {
  const p = await page();
  await openApp(p);
  const app = region(lessonFiles('practice-tracker'), 'done');
  app.features = { level: 1 };
  await loadProject(p, app);
  await p.click("[data-ab='tab:events']");
  await p.click(".view-events [data-ab='add-action'] >> nth=0");
  assert.equal(await p.locator('dialog[open] .es-purpose').count(), 0);
  assert.deepEqual(p.errors, []);
});
