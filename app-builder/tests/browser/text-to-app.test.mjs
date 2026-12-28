// Apps made from text: what a Dropdown shows is what events get, and Edit this app (2.52.1)
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, clickTop, loadProject } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';
import { checkProject } from '../../src/core/project.js';

after(close);

test('a dropdown shows the choice its events get, and “Choose one” when that is none', async () => {
  const r = readEventText(['# App T', '- event text: 3', '- list later = []', '# Screen Home', '- A: dropdown; options: "Red, Blue"; x: 20; y: 20', '- B: dropdown; options: "Red, Blue"; value: ""; x: 20; y: 80', '- C: dropdown; shows: later; x: 20; y: 140', '- Out: text ""; x: 20; y: 200; width: 400', '- Go: button "Go"; x: 20; y: 260', '- Set: button "Set"; x: 180; y: 260',
    '## Screen starts', '- Add "Zed" to later', '## Go clicked', '- Out.text = "{A.value},{B.value},{C.value}"', '## Set clicked', '- A.value = "Blue"', '- B.value = "Red"'].join('\n'));
  assert.deepEqual(r.errors, []);
  const p = await page(); await openApp(p); await loadProject(p, checkProject(r.project));
  await p.evaluate(() => window.__app.setTab('run'));
  const at = (n) => p.locator(`.stage:not(.design) [data-ab="widget:${n}"]`), shown = (n) => at(n).locator('select').evaluate((el) => el.selectedOptions[0].textContent);
  const go = async (want) => { await at('Go').click(); await at('Out').getByText(want, { exact: true }).waitFor({ timeout: 5000 }); }; // the app draws a moment later
  assert.deepEqual([await shown('A'), await shown('B'), await shown('C')], ['Red', 'Choose one', 'Zed']);
  await go('Red,,Zed');
  await at('Set').click();
  await go('Blue,Red,Zed');
  assert.deepEqual([await shown('A'), await shown('B')], ['Blue', 'Red']);
  await at('A').locator('select').selectOption('Red');
  await go('Red,Red,Zed');
  assert.deepEqual(p.errors, []);
});

test('Edit this app switches the window over, with no error', async () => {
  const p = await page({ view: [1400, 860] });
  await openApp(p);
  await clickTop(p, 'ai-create');
  await p.click("[data-ab='ai-more'] > summary");
  await p.click("[data-ab='ai-ext:charts']");
  await p.click("[data-ab='ai-mode-edit']");
  assert.equal(await p.isChecked("[data-ab='ai-ext:charts']"), false, 'one the app doesn’t use stays as it was');
  assert.match(await p.getAttribute("[data-ab='ai-goal']", 'placeholder'), /Add a Reset button/);
  assert.deepEqual(p.errors, []);
});
