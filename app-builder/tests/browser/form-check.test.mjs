// Forms, step 2: a button with Checks form, in Design and in a running app (2.40.0)
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';
import { checkProject } from '../../src/core/project.js';

after(close);
const app = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return checkProject(r.project); };
const FORM = (theme = 'light') => `# App Sign up
- theme: ${theme}

# Screen Home

- Title: text "Join a club"; x: 24; y: 16; width: 300
- NameInput: text input; label: "Your name"; x: 24; y: 60; width: 300
  - behaviour MustBeFilledIn
- YearInput: text input; label: "Year level"; takes: "number"; from: 7; to: 12; x: 24; y: 154; width: 300
  - behaviour MustBeFilledIn
- NoteInput: text input; label: "Anything else"; x: 24; y: 248; width: 300
- ClubPicker: dropdown; options: "Chess, Art"; x: 24; y: 340; width: 300
  - behaviour MustBeFilledIn
- Agree: toggle "I’ve asked at home"; look: "tick"; x: 24; y: 412; width: 300
  - behaviour MustBeFilledIn
- SendButton: button "Send"; x: 24; y: 476
  - behaviour ChecksForm; within: screen
- Column: container; x: 380; y: 60; width: 300; height: 330
- FirstInput: text input; label: "In a column"; in: Column
  - behaviour MustBeFilledIn; message: "A longer message that has to go onto a second line to fit in here."
- SecondInput: text input; label: "Under it"; in: Column
  - behaviour MustBeFilledIn
- Said: text ""; x: 200; y: 476; width: 300

## SendButton clicked
### SendButton.ChecksForm.passed == true
- Said.text = "Thanks, {NameInput.text}"
### Else
- Said.text = "Not yet"
`;

test('pressing it shows what to fix, goes to the first box, and lets a good form through', async () => {
  const p = await page();
  await openApp(p);
  await loadProject(p, app(FORM()));
  assert.equal(await p.locator('.stage.design [data-ab="widget:NoteInput"] label').textContent(), 'Anything else (optional)');
  await p.evaluate(() => window.__app.setTab('run'));
  const run = p.locator('.stage:not(.design)'), at = (name) => run.locator(`[data-ab="widget:${name}"]`);
  assert.equal(await run.locator('.problem').count(), 0);
  assert.equal(await at('ClubPicker').locator('select').evaluate((el) => el.selectedOptions[0].textContent), 'Choose one');
  await run.getByLabel('Year level').fill('99');
  await run.getByRole('button', { name: 'Send' }).click();
  await run.locator('.problem').first().waitFor();
  const said = () => run.locator('.problem').evaluateAll((els) => els.map((e) => `${e.closest('.w').dataset.ab.slice(7)}: ${e.lastChild.textContent}`));
  assert.deepEqual((await said()).slice(0, 4), ['NameInput: Fill this in.', 'YearInput: Use a number from 7 to 12.', 'ClubPicker: Choose one.', 'Agree: Tick this to go on.']);
  const name = run.getByLabel('Your name');
  assert.equal(await name.evaluate((el) => el === document.activeElement), true, 'the first box to fix has the keyboard');
  assert.equal(await name.evaluate((el) => document.getElementById(el.getAttribute('aria-describedby')).textContent), '!Fill this in.');
  assert.equal(await name.getAttribute('aria-invalid'), 'true');
  const [low, next] = [await at('FirstInput').locator('.problem').boundingBox(), await at('SecondInput').boundingBox()];
  assert.ok(low.y + low.height <= next.y + 1, 'in a column, the next thing moves down to make room');
  for (const theme of process.env.SHOT ? ['light', 'dark', 'warm', 'contrast'] : []) {
    await run.last().evaluate((el, t) => { el.dataset.theme = t; }, theme);
    await run.last().screenshot({ path: `${process.env.SHOT}-${theme}.png` });
  }
  await p.keyboard.type('Ava'); // straight into the first box
  await p.waitForFunction(() => !document.querySelector('.stage:not(.design) [data-ab="widget:NameInput"] .problem'));
  assert.equal(await name.getAttribute('aria-invalid'), null);
  await run.getByLabel('Year level').fill('8');
  await at('ClubPicker').locator('select').selectOption('Art');
  await run.getByText('I’ve asked at home').click();
  await run.getByLabel('In a column').fill('x'); await run.getByLabel('Under it').fill('y');
  await run.getByRole('button', { name: 'Send' }).click();
  await at('Said').getByText('Thanks, Ava').waitFor();
  assert.equal(await run.locator('.problem').count(), 0);
  assert.deepEqual(p.errors, []);
});

test('Properties: both are added and set from the panel, and only containers can be checked', async () => {
  const p = await page();
  await openApp(p);
  await loadProject(p, app('# App B\n# Screen Home\n- A: text input; x: 24; y: 24\n- Box: container; x: 24; y: 100\n- Go: button "Go"; x: 24; y: 320\n'));
  const select = (n) => p.evaluate((i) => { const S = window.__app.S; S.selId = S.project.screens[0].objects[i].instances[0].id; window.__app.setTab('events'); window.__app.setTab('design'); }, n);
  const add = async (id) => { await p.locator('[data-ab="add-behaviour"]').click(); await p.locator(`[data-ab="behaviour:${id}"]`).click(); };
  await select(0); await add('mustBeFilledIn');
  const words = p.locator('[data-ab="behaviour-mustBeFilledIn:message"]');
  await words.fill('Your name, please.'); await words.press('Tab');
  await select(2); await add('checksForm');
  const within = p.locator('[data-ab="behaviour-checksForm:within"]');
  assert.deepEqual(await within.locator('option').allTextContents(), ['The whole screen', 'Box']);
  await within.selectOption('Box');
  assert.deepEqual(await p.evaluate(() => window.__app.S.project.screens[0].objects.map((o) => o.behaviours || null)), [[{ id: 'mustBeFilledIn', message: 'Your name, please.' }], null, [{ id: 'checksForm', within: 'Box' }]]);
  assert.deepEqual(p.errors, []);
});
