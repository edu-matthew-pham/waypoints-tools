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

test('New app from text: errors stop it, Fix these rewrites old lines, Make the app opens it', async () => {
  const p = await page(); await openApp(p);
  await loadProject(p, app({ level: 4 }));
  await p.click("[data-ab='tab:events']");
  await p.click("[data-ab='view:text']");
  await p.click("[data-ab='text-paste']");
  const text = '# App Pasted\n\n- variable Count = 0\n\n# Screen Home\n\n- AddButton: button "Add"\n- Msg: text\n\n## AddButton clicked\n- Count += 1\n- Show AddButon\n';
  await p.fill("[data-ab='paste-text']", text);
  await p.click("[data-ab='paste-read']");
  assert.match(await p.textContent("[data-ab='paste-out']"), /Line 12[\s\S]*Did you mean AddButton\?/);
  assert.equal(await p.isDisabled("[data-ab='paste-make']"), true);
  // another spelling is a guess, so it's offered: one press changes it
  await p.click("[data-ab='paste-maybe']");
  assert.match(await p.inputValue("[data-ab='paste-text']"), /- Show AddButton\n/);
  assert.equal(await p.isDisabled("[data-ab='paste-make']"), false);

  const reply = [
    '**Logic overview**',
    '- The button adds one to the count and updates the display.',
    '```markdown',
    text.replace('## AddButton clicked', '// Update the count and its label.\n## AddButton clicked')
      .replace('Show AddButon', 'Set Msg text to "{Count}"').trimEnd(),
    '```',
  ].join('\n');
  await p.fill("[data-ab='paste-text']", reply);
  await p.click("[data-ab='paste-read']");
  assert.match(await p.textContent("[data-ab='paste-out']"), /Ready: “Pasted”, with 1 screen, 2 objects, 1 event/);
  await p.click("[data-ab='paste-fix']");
  assert.match(await p.inputValue("[data-ab='paste-text']"), /- Msg\.text = "\{Count\}"/);
  assert.match(await p.inputValue("[data-ab='paste-text']"), /^\*\*Logic overview\*\*/);
  assert.equal(await p.isVisible("[data-ab='paste-fix']"), false);
  await p.screenshot({ path: '/tmp/paste-ready.png' });
  await p.click("[data-ab='paste-make']");
  assert.equal(await p.inputValue("[data-ab='project-name']"), 'Pasted');
  await p.click("[data-ab='tab:events']");
  if (!(await p.isVisible("[data-ab='event-text']"))) await p.click("[data-ab='view:text']");
  assert.match(await p.textContent("[data-ab='event-text']"), /## AddButton clicked- Count \+= 1- Msg\.text = "\{Count\}"/);
  assert.deepEqual(p.errors, []);
});

test('New app from text: small slips are put right in the box, shown, and can be put back', async () => {
  const p = await page(); await openApp(p);
  await loadProject(p, app({ level: 4 }));
  await p.click("[data-ab='tab:events']");
  await p.click("[data-ab='view:text']");
  await p.click("[data-ab='text-paste']");
  const text = '# App Pasted\n\n- variable Count = 0\n\n# Screen Home\n\n- AddButton: button "Add"\n- Msg: text\n\n## AddButton clicked\n- If Count > 3\n  - Count = 0\n- Count += 1\n- Msg.text = "Total: " + Count';
  await p.fill("[data-ab='paste-text']", text);
  await p.click("[data-ab='paste-read']");
  assert.match(await p.textContent("[data-ab='paste-out']"), /Ready: “Pasted”[\s\S]*I put right 2 small slips/);
  assert.equal(await p.locator('.paste-list li.mended').count(), 2);
  assert.match(await p.inputValue("[data-ab='paste-text']"), /### Count > 3\n {2}- Count = 0\n### Always\n- Count \+= 1\n- Msg\.text = "Total: " & Count$/);
  await p.click("[data-ab='paste-read']"); // read again: still says what was changed
  assert.equal(await p.locator('.paste-list li.mended').count(), 2);
  await p.setViewportSize({ width: 390, height: 800 });
  assert.equal(await p.evaluate(() => document.querySelector("[data-ab='paste-mended']").scrollWidth <= document.querySelector("[data-ab='paste-mended']").clientWidth), true);
  await p.setViewportSize({ width: 1280, height: 900 });
  await p.screenshot({ path: '/tmp/paste-mended.png' });
  await p.click("[data-ab='paste-put-back']");
  assert.equal(await p.inputValue("[data-ab='paste-text']"), text);
  assert.match(await p.textContent("[data-ab='paste-out']"), /1 line can’t be read yet/);
  await p.fill("[data-ab='paste-text']", text + '\n'); // changed by hand: slips are put right again
  await p.click("[data-ab='paste-read']");
  await p.click("[data-ab='paste-make']");
  await p.click("[data-ab='tab:run']").catch(() => {});
  assert.equal(await p.inputValue("[data-ab='project-name']"), 'Pasted');
  assert.deepEqual(p.errors, []);
});
