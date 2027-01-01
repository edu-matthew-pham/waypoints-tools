// Has blanks (ui/blanks-box.js): added in Properties, filled in by keyboard, checked by a form, and changed as words
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';
import { checkProject } from '../../src/core/project.js';

after(close);
const app = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return checkProject(r.project); };
const APP = (set = '', theme = 'light') => `# App Reply
- theme: ${theme}

# Screen Home
- Note: text input "Send [what] by [date]. Thanks for [what]."; label: "Note"; takes: "long"; x: 24; y: 20; width: 340; height: 200${set}
- Said: text "{Note.text}"; x: 24; y: 260; width: 340
- Save: button "Save"; x: 24; y: 320
  - behaviour ChecksForm; within: screen
- Other: button "Other words"; x: 24; y: 380

## Other clicked
- Note.text = "Call [who]."
`;
const YES = '\n  - behaviour HasBlanks; canChange: yes', NO = '\n  - behaviour HasBlanks; canChange: no';
const running = async (text) => {
  const p = await page(); await openApp(p); await loadProject(p, app(text));
  await p.evaluate(() => window.__app.setTab('run'));
  const run = p.locator('.stage:not(.design)'), at = (n) => run.locator(`[data-ab="widget:${n}"]`);
  return { p, run, at, note: at('Note'), says: (words) => at('Said').getByText(words, { exact: true }).waitFor(),  press: (name) => run.getByRole('button', { name, exact: true }).click() };
};

test('added in Properties, it gets room for the words and shows its blanks in Design', async () => {
  const p = await page(); await openApp(p);
  await loadProject(p, app('# App A\n# Screen Home\n- Note: text input "Send [what]"; x: 24; y: 20; width: 300; height: 42'));
  await p.locator('.stage.design [data-ab="widget:Note"]').click();
  await p.locator('[data-ab="add-behaviour"]').click();
  await p.locator('[data-ab="behaviour:hasBlanks"]').click();
  await p.locator('.stage.design .blank').waitFor();
  assert.deepEqual(await p.evaluate(() => { const o = window.__app.S.project.screens[0].objects[0]; return [o.behaviours, o.instances[0].takes, o.instances[0].text]; }), [[{ id: 'hasBlanks', canChange: true }], 'long', 'Send [what]']);
});

test('people fill in the blanks by keyboard, and the same blank twice once', async () => {
  const { p, note, says } = await running(APP(YES));
  const blanks = note.locator('.blank');
  assert.equal(await blanks.count(), 2);
  await note.getByLabel('what').focus();
  await p.keyboard.type('a [new] plan');
  assert.equal(await note.getByLabel('what').evaluate((el) => el === document.activeElement), true, 'the box isn’t drawn again while someone types');
  await p.keyboard.press('Enter');
  await p.keyboard.type('Friday');
  await says('Send a (new) plan by Friday. Thanks for a (new) plan.');
  await note.getByLabel('date').fill('');
  await says('Send a (new) plan by [date]. Thanks for a (new) plan.');
});

test('a form says what’s left, goes to the first empty blank, and a screen reader hears it', async () => {
  const { note, press } = await running(APP(YES));
  await note.getByLabel('what').fill('a plan');
  await press('Save');
  await note.locator('.problem').waitFor();
  assert.equal(await note.locator('.problem span').last().textContent(), 'Fill in the blank: date.');
  assert.equal(await note.getByLabel('date').evaluate((el) => el === document.activeElement), true);
  const group = note.getByRole('group', { name: 'Note' });
  assert.equal(await group.evaluate((el) => document.getElementById(el.getAttribute('aria-describedby')).textContent), '!Fill in the blank: date.');
  await press('Change the words');
  assert.equal(await note.locator('textarea').getAttribute('aria-invalid'), 'true');
  await note.locator('textarea').fill('All done.');
  await note.locator('.problem').waitFor({ state: 'detached' });
  assert.equal(await note.locator('textarea').getAttribute('aria-invalid'), null);
});

test('the words can be changed, with a new blank, and an event can put in others', async () => {
  const { note, says, press } = await running(APP(YES));
  await note.getByLabel('what').fill('a plan');
  await press('Change the words');
  const words = note.locator('textarea');
  assert.equal(await words.inputValue(), 'Send a plan by [date]. Thanks for a plan.', 'what was filled in stays');
  await words.fill('Send it to [who] by [date].');
  assert.equal(await words.isVisible(), true, 'typing a bracket doesn’t swap it while they type');
  await press('Fill in the blanks');
  await note.getByLabel('who').fill('Ash');
  await says('Send it to Ash by [date].');
  await press('Other words');
  await says('Call [who].');
  assert.deepEqual(await note.locator('.blank').evaluateAll((all) => all.map((b) => [b.placeholder, b.value])), [['who', '']]);
});

test('with canChange: no, only the blanks can be changed', async () => {
  const { note, run } = await running(APP(NO));
  assert.equal(await run.getByRole('button', { name: 'Change the words' }).count(), 0);
  assert.equal(await note.locator('textarea').isVisible(), false);
  await note.getByLabel('what').fill('a plan');
  await note.getByLabel('date').fill('Friday');
  assert.equal(await note.locator('.blank').count(), 2, 'a mistake can still be put right');
});

test('a Text input without it still shows its brackets in an ordinary box', async () => {
  const { note } = await running(APP());
  assert.equal(await note.locator('textarea').inputValue(), 'Send [what] by [date]. Thanks for [what].');
  assert.equal(await note.locator('.blanks').count(), 0);
});
