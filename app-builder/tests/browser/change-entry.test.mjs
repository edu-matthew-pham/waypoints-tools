// Another action… / Another condition… (8 Dec 2026, Matthew: Construct lets you go back and change what an action
// applies to; here it was delete and add again). The values that still fit are kept.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject, lessonFiles, region } from './helpers.mjs';

after(close);

test('change a Set text action to another object, keeping its text', async () => {
  const files = lessonFiles('practice-tracker');
  const p = await page();
  await openApp(p);
  await loadProject(p, region(files, 'done'));
  await p.click("[data-ab='tab:events']");
  await p.waitForTimeout(300);
  const before = await p.evaluate(() => window.__app.S.project.screens[0].events.flatMap((e) => e.actions).find((a) => a.type === 'setText'));
  assert.equal(before.target, 'TotalText');
  await p.click(".view-events [data-ab='item:setText'][data-ab-target='TotalText']");
  await p.click("dialog[open] [data-ab='change-entry']");
  await p.click("dialog[open] [data-ab='group:object:Title']");
  await p.click("dialog[open] [data-ab='entry:setText']");
  assert.equal(await p.inputValue("dialog[open] [data-ab='param:value']"), before.value, 'the text is kept');
  await p.click("dialog[open] [data-ab='done']");
  await p.waitForTimeout(300);
  const acts = await p.evaluate(() => window.__app.S.project.screens[0].events.flatMap((e) => e.actions).filter((a) => a.type === 'setText'));
  assert.ok(acts.some((a) => a.target === 'Title' && a.value === before.value), 'now Title, same text');
  assert.ok(!acts.some((a) => a.target === 'TotalText' && a.value === before.value), 'replaced, not added');
  // Cancel in the chooser changes nothing
  await p.click(".view-events [data-ab='item:setText'][data-ab-target='Title']");
  await p.click("dialog[open] [data-ab='change-entry']");
  await p.keyboard.press('Escape');
  await p.waitForTimeout(200);
  assert.ok((await p.evaluate(() => window.__app.S.project.screens[0].events.flatMap((e) => e.actions))).some((a) => a.target === 'Title'));
  assert.deepEqual(p.errors, []);
});
