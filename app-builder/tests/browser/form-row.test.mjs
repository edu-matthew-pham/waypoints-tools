// One row of a table on a form: put together in Properties, then used in a running app (2.78.0)
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';
import { checkProject } from '../../src/core/project.js';

after(close);
const app = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return checkProject(r.project); };
const PLAIN = `# App Tool hire
- size: phone
- table hires: tool, days (number)

  | tool | days |
  |---|---|
  | Floor sander | 2 |
  | Hedge trimmer | 4 |

# Screen Hires

- HireCards: cards; x: 24; y: 24; width: 342; height: 300; shows: hires; titleField: "tool"
- NewButton: button "New hire"; x: 24; y: 340; width: 342; height: 46

# Screen Hire

- ToolInput: text input; label: "Tool"; x: 24; y: 24; width: 342; height: 66
  - behaviour MustBeFilledIn
- DaysInput: text input; label: "Days"; takes: "number"; x: 24; y: 104; width: 342; height: 66
- SaveButton: button "Save"; x: 24; y: 190; width: 342; height: 46
  - behaviour ChecksForm
- RemoveButton: button "Remove"; x: 24; y: 250; width: 342; height: 46
`;

test('made in Properties, with no events: open, change, add and remove', async () => {
  const p = await page();
  await openApp(p);
  await loadProject(p, app(PLAIN));
  const ab = (name) => p.locator(`[data-ab="${name}"]`), shot = async (name) => { if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}-${name}.png` }); };
  const select = (screen, object) => p.evaluate(([s, o]) => { const { S } = window.__app, sc = S.project.screens[s]; S.screenId = sc.id; S.selId = sc.objects.find((x) => x.name === o).instances[0].id; window.__app.setTab('events'); window.__app.setTab('design'); }, [screen, object]);
  const add = async (id) => { await ab('add-behaviour').click(); await ab(`behaviour:${id}`).click(); };
  await select(1, 'ToolInput');
  await ab('prop:savesTo').selectOption('hires.tool');
  await p.getByText('Give a button the behaviour Saves a form').waitFor();
  await select(1, 'DaysInput'); await ab('prop:savesTo').selectOption('hires.days');
  await select(1, 'SaveButton'); await add('savesForm');
  assert.equal(await ab('behaviour-savesForm:table').inputValue(), 'hires', 'the only table is chosen already');
  assert.deepEqual(await ab('behaviour-savesForm:then').locator('option').allTextContents(), ['Stay here, and keep it open', 'Stay here, ready for a new one', 'Hires', 'Hire']);
  await ab('behaviour-savesForm:then').selectOption('Hires');
  await shot('saves');
  await ab('show-events:savesForm').click();
  assert.match(await ab('behaviour-events').textContent(), /Add row to hires: tool = ToolInput.text, days = DaysInput.value/);
  await p.getByText('The app remembers:').waitFor();
  await shot('events');
  await p.keyboard.press('Escape');
  await select(1, 'RemoveButton'); await add('removesRow'); await ab('behaviour-removesRow:then').selectOption('Hires');
  await select(0, 'HireCards'); await add('opensForm'); await ab('behaviour-opensForm:screen').selectOption('Hire');
  await shot('opens');
  await select(0, 'NewButton'); await add('opensForm'); await ab('behaviour-opensForm:screen').selectOption('Hire');

  await p.evaluate(() => { const { S } = window.__app; S.screenId = S.project.screens[0].id; window.__app.setTab('run'); });
  const run = p.locator('.stage:not(.design)'), button = (name) => run.getByRole('button', { name, exact: true });
  await run.getByText('Hedge trimmer').click();
  await run.getByLabel('Tool').waitFor();
  assert.deepEqual([await run.getByLabel('Tool').inputValue(), await run.getByLabel('Days').inputValue()], ['Hedge trimmer', '4']);
  await shot('open');
  await run.getByLabel('Tool').fill('Hedge cutter'); await button('Save').click();
  await run.getByText('Hedge cutter').waitFor();
  await button('New hire').click();
  await run.getByLabel('Tool').waitFor();
  assert.equal(await run.getByLabel('Tool').inputValue(), '');
  assert.equal(await button('Remove').count(), 0);
  await button('Save').click(); await run.locator('.problem').waitFor();
  await run.getByLabel('Tool').fill('Ladder'); await button('Save').click();
  await run.getByText('Ladder').click(); await button('Remove').click();
  await button('New hire').waitFor();
  assert.equal(await run.getByText('Ladder').count(), 0);
  assert.equal(await run.getByText('Floor sander').count(), 1);
  assert.deepEqual(p.errors, []);
});

test('below Level 4 it isn’t offered', async () => {
  const p = await page();
  await openApp(p);
  await loadProject(p, app(PLAIN.replace('- size: phone', '- size: phone\n- level: 3').replace(/- table hires[^#]*/, '\n').replace('; shows: hires; titleField: "tool"', '')));
  await p.evaluate(() => { const { S } = window.__app; S.selId = S.project.screens[0].objects.find((x) => x.name === 'NewButton').instances[0].id; window.__app.setTab('events'); window.__app.setTab('design'); });
  await p.locator('[data-ab="add-behaviour"]').click();
  assert.equal(await p.locator('[data-ab="behaviour:savesForm"]').count(), 0);
  assert.ok(await p.locator('[data-ab="behaviour:oneChosen"]').count());
});
