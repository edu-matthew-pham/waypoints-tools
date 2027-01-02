// Must be filled in, only when something else is so (ui/needed-when.js): set up in Properties, then used in a running app
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';
import { checkProject } from '../../src/core/project.js';

after(close);
const app = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return checkProject(r.project); };
const MARKS = (when = '') => `# App Marks
- size: phone
- table marks: name, mark (number), kind, reason

  | name | mark | kind | reason |
  |---|---|---|---|
  | Ash | 12 | Essay |  |

# Screen Home
- List: cards; x: 20; y: 20; width: 350; height: 200; shows: marks; title: name
  - behaviour OpensForm; screen: Form

# Screen Form
- MarkInput: text input; label: "Mark"; takes: "number"; x: 20; y: 20; width: 350; savesTo: "marks.mark"
- KindPicker: dropdown; label: "Kind"; options: "Essay, Other"; value: "Essay"; x: 20; y: 110; width: 350; height: 66; savesTo: "marks.kind"
- ReasonInput: text input; label: "Why?"; x: 20; y: 200; width: 350; savesTo: "marks.reason"${when}
- Save: button "Save"; x: 20; y: 300; width: 350
  - behaviour ChecksForm; within: screen
  - behaviour SavesForm; table: marks; then: Home; adds: yes
`;
const WHEN = '[data-ab="behaviour-mustBeFilledIn:when';
const at = (p, end) => p.locator(`${WHEN}${end}"]`);
const rule = (p) => p.evaluate(() => window.__app.S.project.screens[1].objects.find((o) => o.name === 'ReasonInput').behaviours[0].when);
const properties = async (when) => {
  const p = await page(); await openApp(p); await loadProject(p, app(MARKS(when)));
  await p.evaluate(() => { const { S } = window.__app, s = S.project.screens[1]; S.screenId = s.id; S.selId = s.objects.find((o) => o.name === 'ReasonInput').instances[0].id; window.__app.setTab('events'); window.__app.setTab('design'); });
  return p;
};

test('Properties: picked from lists, with a second condition, and back to always', async () => {
  const p = await properties();
  await p.locator('[data-ab="add-behaviour"]').click();
  await p.locator('[data-ab="behaviour:mustBeFilledIn"]').click();
  assert.equal(await at(p, '').inputValue(), 'always');
  await at(p, '').selectOption('when');
  assert.equal(await rule(p), 'MarkInput.changed == true', 'it starts with the likeliest one');
  await at(p, '-add').click();
  await at(p, '-1').selectOption('box:KindPicker');
  await at(p, '-1-how').selectOption('=');
  assert.deepEqual(await at(p, '-1-with').locator('option').allTextContents(), ['Essay', 'Other']);
  await at(p, '-1-with').selectOption('Other');
  await at(p, '-join').selectOption('or');
  assert.equal(await rule(p), 'MarkInput.changed == true or KindPicker.value == "Other"');
  await at(p, '-0-remove').click();
  assert.equal(await rule(p), 'KindPicker.value == "Other"');
  await at(p, '-0').selectOption('box:MarkInput'); await at(p, '-0-how').selectOption('>');
  await at(p, '-0-with').fill('15'); await at(p, '-0-with').press('Tab');
  assert.equal(await rule(p), 'MarkInput.value > 15');
  await at(p, '').selectOption('always');
  assert.equal(await rule(p), '');
  assert.deepEqual(p.errors, []);
});

test('Properties: a formula of your own is kept, a mistake in it is said, and it goes back to lists when it can', async () => {
  const p = await properties('\n  - behaviour MustBeFilledIn; when: MarkInput.value > 3 * 5');
  assert.equal(await at(p, '-own').inputValue(), 'MarkInput.value > 3 * 5');
  assert.equal(await at(p, '-lists').count(), 0);
  await at(p, '-own').fill('MrkInput.value > 15'); await at(p, '-own').press('Tab');
  await p.getByRole('alert').getByText('no object called "MrkInput"').waitFor();
  await at(p, '-own').fill('MarkInput.value > 15'); await at(p, '-own').press('Tab');
  await at(p, '-lists').click();
  assert.deepEqual([await at(p, '-0-how').inputValue(), await at(p, '-0-with').inputValue()], ['>', '15']);
  assert.deepEqual(p.errors, []);
});

test('in the app: the label, the message and what a screen reader hears follow the other box', async () => {
  const p = await page(); await openApp(p); await loadProject(p, app(MARKS('\n  - behaviour MustBeFilledIn; when: MarkInput.changed == true')));
  await p.evaluate(() => window.__app.setTab('run'));
  const run = p.locator('.stage:not(.design)'), why = run.locator('[data-ab="widget:ReasonInput"]'), input = why.locator('input'), save = run.getByRole('button', { name: 'Save' });
  await run.getByText('Ash').click();
  await why.getByText('Why? (optional)').waitFor();
  assert.equal(await input.getAttribute('aria-required'), null);
  await run.getByLabel('Mark').fill('14');
  await why.getByText('Why?', { exact: true }).waitFor();
  assert.equal(await input.getAttribute('aria-required'), 'true');
  await save.click();
  await why.getByText('Fill this in.').waitFor();
  assert.equal(await input.evaluate((el) => el === document.activeElement), true);
  await run.getByLabel('Mark').fill('12');
  await why.locator('.problem').waitFor({ state: 'detached' });
  await run.getByLabel('Mark').fill('14'); await input.fill('Added up wrongly'); await save.click();
  await run.getByText('Ash').waitFor();
  assert.deepEqual(p.errors, []);
});

test('a Dropdown that’s only needed sometimes still starts on “Choose one”', async () => {
  const p = await page(); await openApp(p);
  await loadProject(p, app('# App A\n# Screen Home\n- More: toggle "More"; x: 20; y: 20\n- Kind: dropdown; options: "A, B"; x: 20; y: 70\n  - behaviour MustBeFilledIn; when: More.on == true\n- Go: button "Go"; x: 20; y: 140\n  - behaviour ChecksForm; within: screen'));
  await p.evaluate(() => window.__app.setTab('run'));
  const run = p.locator('.stage:not(.design)'), go = run.getByRole('button', { name: 'Go' });
  assert.match(await run.locator('select').evaluate((el) => el.selectedOptions[0].textContent), /Choose one/);
  await go.click(); assert.equal(await run.locator('.problem').count(), 0);
  await run.getByText('More').click(); await go.click();
  await run.getByText('Choose one.', { exact: true }).waitFor();
});

test('changing it again: the old reason leaves the box, comes back if the mark does, and has to be given again', async () => {
  const p = await page(); await openApp(p); await loadProject(p, app(MARKS('\n  - behaviour MustBeFilledIn; when: MarkInput.changed == true').replace('| Essay |  |', '| Essay | Added up wrongly |')));
  await p.evaluate(() => window.__app.setTab('run'));
  const run = p.locator('.stage:not(.design)'), why = run.locator('[data-ab="widget:ReasonInput"]'), input = why.locator('input'), is = (words) => p.waitForFunction((w) => document.querySelector('.stage:not(.design) [data-ab="widget:ReasonInput"] input')?.value === w, words);
  await run.getByText('Ash').click(); await is('Added up wrongly');
  await run.getByLabel('Mark').pressSequentially('3'); await is(''); // 123, a key at a time
  await run.getByLabel('Mark').press('Backspace'); await is('Added up wrongly');
  await run.getByLabel('Mark').fill('15'); await is(''); await run.getByRole('button', { name: 'Save' }).click(); await why.getByText('Fill this in.').waitFor();
  await input.pressSequentially('Late work'); await is('Late work'); await run.getByRole('button', { name: 'Save' }).click(); await run.getByText('Ash').click(); await is('Late work');
  assert.deepEqual(p.errors, []);
});
