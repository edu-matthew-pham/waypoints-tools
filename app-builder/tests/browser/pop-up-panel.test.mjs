// A pop-up panel with a form in it: in Design, then used with a mouse, keys, a small screen, and rearranged on a phone (2.81.0)
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';
import { checkProject } from '../../src/core/project.js';

after(close);
const app = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return checkProject(r.project); };
const HIRES = `# App Hires
- size: web
- rearrange on phones: yes
- table people: name

  | name |
  |---|
  | Mary Chen |
  | Sam Reid |

- table hires: tool, person (links to people)

  | tool | person |
  |---|---|
  | Saw | Mary Chen |
  | Drill | Sam Reid |

# Screen Home

- HireTable: table; x: 24; y: 24; width: 700; height: 300; shows: hires; search: yes
  - behaviour OpensForm; screen: HirePanel
- NewButton: button "New hire"; x: 24; y: 340; width: 160; height: 44
  - behaviour OpensForm; screen: HirePanel
- HelpButton: button "Help"; x: 200; y: 340; width: 160; height: 44
- HirePanel: container "Hire"; width: 380; popup: yes
- ToolBox: text input; height: 42; in: HirePanel; savesTo: "hires.tool"
  - behaviour MustBeFilledIn
- PersonPicker: dropdown; height: 42; in: HirePanel; shows: people; field: "name"; search: yes; savesTo: "hires.person"
- SaveButton: button "Save"; height: 44; in: HirePanel
  - behaviour ChecksForm
  - behaviour SavesForm; table: hires
- HelpPanel: container "Help"; width: 300; height: 180; popup: yes
- HelpText: text "Tap a hire to change it. A tool can be out with one person at a time, so give it back before you hire it to somebody else."; height: 60; in: HelpPanel

## HelpButton clicked
- Show HelpPanel
`;
const shot = async (p, name) => { if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}-${name}.png` }); };

test('a form that opens over the screen, and closes again', async () => {
  const p = await page();
  await openApp(p);
  await loadProject(p, app(HIRES));
  const design = p.locator('.stage.design'), chosen = (name) => p.evaluate((n) => { const { S } = window.__app; S.selId = n && S.project.screens[0].objects.find((o) => o.name === n).instances[0].id; window.__app.setTab('events'); window.__app.setTab('design'); }, name);
  await chosen(null);
  assert.equal(await design.locator('.w.panel:visible').count(), 0, 'out of the way in Design');
  await chosen('ToolBox');
  await design.locator('[data-ab="widget:HirePanel"]').waitFor();
  await shot(p, 'panel-design');
  await chosen('HirePanel');
  assert.equal(await p.locator('[data-ab="prop:popup"]').isChecked(), true);
  await p.locator('[data-ab="prop:text"]').fill('Hire details');
  await design.getByText('Hire details').waitFor();

  await chosen('SaveButton');
  assert.equal(await p.locator('[data-ab="behaviour-savesForm:then"] option').first().textContent(), 'Stay on this screen, and close the panel');

  await p.evaluate(() => window.__app.setTab('run'));
  const run = p.locator('.stage:not(.design):has(.w)'), dlg = run.getByRole('dialog', { name: 'Hire details' }), focus = () => p.evaluate(() => document.activeElement.getAttribute('aria-label') || document.activeElement.textContent);
  const frame = () => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  assert.equal(await dlg.count(), 0);
  await run.locator('.tbl-row', { hasText: 'Drill' }).click();
  await dlg.waitFor();
  assert.equal(await focus(), 'Tool Box'); assert.equal(await run.getByLabel('Tool Box').inputValue(), 'Drill'); assert.equal(await run.getByLabel('Person Picker').inputValue(), 'Sam Reid');
  await p.waitForTimeout(200); await shot(p, 'panel-run');
  assert.equal(await run.locator('[data-ab="widget:NewButton"]').evaluate((x) => x.inert), true);
  const [d, s] = [await dlg.boundingBox(), await run.boundingBox()];
  assert.ok(Math.abs(d.x + d.width / 2 - s.x - s.width / 2) < 3, 'in the middle');
  // Escape closes the list first, then the panel; a tap outside doesn't lose the form
  await run.getByLabel('Person Picker').fill('mar'); await run.getByRole('option').first().waitFor();
  await p.keyboard.press('Escape'); await dlg.waitFor(); assert.equal(await run.locator('.pick-list.open').count(), 0);
  await p.mouse.click(s.x + 6, s.y + 6); await frame(); assert.equal(await dlg.count(), 1);
  await run.getByLabel('Person Picker').fill('mar'); await p.keyboard.press('Enter');
  await run.getByRole('button', { name: 'Save' }).click();
  await dlg.waitFor({ state: 'hidden' });
  await run.locator('.tbl-row', { hasText: 'Drill' }).getByText('Mary Chen').waitFor();
  assert.equal(await run.locator('[data-ab="widget:NewButton"]').evaluate((x) => x.inert), false);
  // from a button, with keys: the keyboard goes back to the button
  await run.getByRole('button', { name: 'New hire' }).focus(); await p.keyboard.press('Enter');
  await dlg.waitFor(); await frame(); assert.equal(await run.getByLabel('Tool Box').inputValue(), '');
  await p.keyboard.press('Escape'); await dlg.waitFor({ state: 'hidden' }); assert.equal(await focus(), 'New hire');
  // nothing to lose in this one, so a tap outside closes it, and so does ×
  const help = run.getByRole('dialog', { name: 'Help' });
  await run.getByRole('button', { name: 'Help' }).click(); await help.waitFor(); await p.mouse.click(s.x + 6, s.y + 6); await help.waitFor({ state: 'hidden' });
  await run.getByRole('button', { name: 'Help' }).click(); await help.getByRole('button', { name: 'Close' }).click(); await help.waitFor({ state: 'hidden' });
  assert.deepEqual(p.errors, []);
});

test('on a phone it fits the space, and nothing is left where it would have been', async () => {
  const p = await page({ view: [390, 700], touch: true });
  await openApp(p);
  await loadProject(p, app(HIRES));
  await p.evaluate(() => window.__app.setTab('run'));
  const run = p.locator('.stage.narrow');
  await run.waitFor();
  await run.getByRole('button', { name: 'New hire' }).click();
  const dlg = run.getByRole('dialog', { name: 'Hire' }); await dlg.waitFor(); await p.waitForTimeout(200);
  await shot(p, 'panel-phone');
  const d = await dlg.boundingBox();
  assert.ok(d.x >= 0 && d.x + d.width <= 390 && d.y >= 0 && d.y + d.height <= 700, JSON.stringify(d));
  const save = await run.getByRole('button', { name: 'Save' }).boundingBox();
  assert.ok(save.y + save.height <= d.y + d.height + 1, 'all of it can be reached');
  // long words in a panel get the room they need, the first time it opens too
  await dlg.getByRole('button', { name: 'Close' }).click();
  await run.getByRole('button', { name: 'Help', exact: true }).click();
  const words = run.getByRole('dialog', { name: 'Help' }).locator('.w-text > .t'); await words.waitFor(); await p.waitForTimeout(200);
  const room = await words.evaluate((t) => [t.scrollHeight, t.parentElement.clientHeight]);
  assert.ok(room[0] > 60 && room[1] >= room[0], String(room));
  assert.deepEqual(p.errors, []);
});
