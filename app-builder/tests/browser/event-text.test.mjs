// The Events tab's Blocks / Text switch (event text, read-only for now): shown at Level 4 or when a lesson turns it
// on, follows the open sheet, prints the whole app when ticked, and Copy copies the plain text.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';

after(close);

const app = (features) => ({ version: 1, name: 'Tracker app', device: 'phone', features, variables: [{ name: 'Minutes', value: 0 }], screens: [{ id: 'main', name: 'Tracker', objects: [
  { name: 'SaveButton', kind: 'button', instanceVars: [], instances: [{ id: 'b', x: 20, y: 20, w: 200, h: 40, text: 'Save', visible: true, vars: {} }] },
  { name: 'Msg', kind: 'text', instanceVars: [], instances: [{ id: 'm', x: 20, y: 80, w: 300, h: 32, text: '', visible: true, vars: {} }] }],
  events: [{ id: 'e1', else: false, conds: [{ type: 'onClicked', target: 'SaveButton' }], actions: [{ type: 'addTo', var: 'Minutes', value: '10' }, { type: 'setText', target: 'Msg', value: '"{Minutes} minutes"' }], children: [] }] }] });

test('Blocks / Text: hidden below Level 4 unless a lesson turns it on', async () => {
  const p = await page(); await openApp(p);
  await loadProject(p, app({ level: 2 }));
  await p.click("[data-ab='tab:events']");
  assert.equal(await p.isVisible("[data-ab='view:text']"), false);
  await loadProject(p, app({ level: 2, ui: { text: true } }));
  await p.click("[data-ab='tab:events']");
  assert.equal(await p.isVisible("[data-ab='view:text']"), true);
  assert.deepEqual(p.errors, []);
});

test('Text shows the open sheet, the whole app when ticked, and Copy copies it', async () => {
  const p = await page(); await openApp(p);
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await loadProject(p, app({ level: 4 }));
  await p.click("[data-ab='tab:events']");
  await p.click("[data-ab='view:text']");
  assert.equal(await p.isVisible('event-sheet'), false);
  const shown = await p.textContent("[data-ab='event-text']");
  assert.match(shown, /# Screen Tracker/);
  assert.match(shown, /## SaveButton clicked/);
  assert.match(shown, /- Minutes \+= 10/); // the short form (the display has no newlines between lines)
  assert.doesNotMatch(shown, /# App/);
  // coloured: the event heading is a condition, its lines are actions, quoted text and {values} stand out
  assert.equal(await p.locator('.et-cond').count(), 1);
  assert.equal(await p.locator('.et-act').count(), 2);
  assert.equal(await p.locator('.et-str .et-val').first().textContent(), '{Minutes}');
  await p.screenshot({ path: '/tmp/event-text-sheet.png' });

  await p.check("[data-ab='text-whole']");
  const whole = await p.textContent("[data-ab='event-text']");
  assert.match(whole, /# App Tracker app/);
  assert.match(whole, /- SaveButton: button "Save"/);
  await p.click("[data-ab='text-copy']");
  const copied = await p.evaluate(() => navigator.clipboard.readText());
  assert.match(copied, /^# App Tracker app\n/);
  assert.match(copied, /\n## SaveButton clicked\n- Minutes \+= 10\n/); // plain Markdown, no display indents
  await p.screenshot({ path: '/tmp/event-text-whole.png' });

  // back to Blocks: the sheet is there to edit again
  await p.click("[data-ab='view:blocks']");
  assert.equal(await p.isVisible('event-sheet'), true);
  assert.equal(await p.isVisible("[data-ab='event-text']"), false);
  assert.deepEqual(p.errors, []);
});
