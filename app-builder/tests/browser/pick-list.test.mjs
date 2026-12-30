// A Dropdown people type in to find a choice: chosen in Properties, then used with a mouse, keys and a phone-sized screen (2.80.0)
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';
import { checkProject } from '../../src/core/project.js';

after(close);
const app = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return checkProject(r.project); };
const HIRES = `# App Hires
- size: phone
- table customers: name, suburb, phone

  | name | suburb | phone |
  |---|---|---|
  | Mary Chen | Glebe | 0400 000 001 |
  | José Alvarez | Newtown | 0400 000 002 |
  | Rosemary Hall | Balmain | 0400 000 003 |
${Array.from({ length: 70 }, (_, i) => `  | Person ${String(i + 1).padStart(2, '0')} | Ryde | 0400 000 1${String(i).padStart(2, '0')} |`).join('\n')}

# Screen Home

- Box: container; x: 16; y: 20; width: 350; height: 90
- CustomerPicker: dropdown; width: 300; height: 42; shows: customers; field: "name"; in: Box
- BoxOver: text input; x: 16; y: 130; width: 350; height: 42
- WhoText: text "-"; x: 16; y: 190; width: 350; height: 30
- LowPicker: dropdown; x: 16; y: 720; width: 300; height: 42; shows: customers; field: "name"; search: yes

## CustomerPicker changed
- WhoText.text = "[{CustomerPicker.value}] {count(customers)}"
`;
const shot = async (p, name) => { if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}-${name}.png` }); };

test('type a name, and choose it', async () => {
  const p = await page();
  await openApp(p);
  await loadProject(p, app(HIRES));
  const ab = (name) => p.locator(`[data-ab="${name}"]`);
  await p.evaluate(() => { const { S } = window.__app; S.selId = S.project.screens[0].objects.find((o) => o.name === 'CustomerPicker').instances[0].id; window.__app.setTab('events'); window.__app.setTab('design'); });
  assert.equal(await p.locator('.stage.design [data-ab="widget:CustomerPicker"] select.dd').count(), 1, 'as it was until it’s chosen');
  await ab('prop:search').check(); await ab('also:suburb').check();
  await p.locator('.stage.design [data-ab="widget:CustomerPicker"] .pick-text').waitFor();
  await shot(p, 'pick-design');

  await p.evaluate(() => window.__app.setTab('run'));
  const run = p.locator('.stage:not(.design)'), who = run.locator('[data-ab="widget:WhoText"]'), box = run.getByRole('combobox', { name: 'Customer Picker' });
  const rows = () => run.locator('.pick-list.open .pick-name').allTextContents(), on = () => run.locator('.pick-row.on .pick-name').textContent();
  assert.equal(await box.inputValue(), '');
  await box.click();
  assert.equal((await rows()).length, 50);
  await run.getByText('and 23 more. Keep typing').waitFor();
  await p.keyboard.type('mary');
  assert.deepEqual(await rows(), ['Mary Chen', 'Rosemary Hall']);
  await shot(p, 'pick-typing');
  assert.equal(await who.textContent(), '-', 'half a name isn’t a choice');
  await p.keyboard.press('ArrowDown');
  assert.equal(await on(), 'Rosemary Hall');
  assert.equal(await box.evaluate((x) => document.getElementById(x.getAttribute('aria-activedescendant')).dataset.value), 'Rosemary Hall');
  await p.keyboard.press('Enter');
  await who.getByText('[Rosemary Hall] 73').waitFor();
  assert.equal(await box.inputValue(), 'Rosemary Hall');
  assert.equal(await box.getAttribute('aria-expanded'), 'false');

  // by what's beside it, with the mouse, and over the top of what's below
  await p.keyboard.press('ControlOrMeta+a'); await p.keyboard.type('newtown');
  await run.getByRole('option', { name: 'José Alvarez' }).click();
  await who.getByText('[José Alvarez]').waitFor();
  // Escape puts it back, and so does leaving half a name
  await box.fill('per'); await p.keyboard.press('Escape');
  assert.equal(await box.inputValue(), 'José Alvarez');
  await box.fill('per'); await p.keyboard.press('Tab');
  assert.equal(await box.inputValue(), 'José Alvarez');
  assert.equal(await run.locator('.pick-list.open').count(), 0);
  // a whole name typed is that one, and an empty box is nothing chosen
  await box.fill('mary chen'); await p.keyboard.press('Tab');
  await who.getByText('[Mary Chen]').waitFor();
  assert.equal(await box.inputValue(), 'Mary Chen');
  await box.fill(''); await p.keyboard.press('Tab');
  await who.getByText('[] 73').waitFor();
  await box.fill('zzz'); await run.getByText('Nothing matches').first().waitFor(); await p.keyboard.press('Escape');

  // near the bottom, the list opens upwards and stays on the screen
  const low = run.getByRole('combobox', { name: 'Low Picker' });
  await low.click();
  const [l, b, tall] = await Promise.all([run.locator('.pick-list.open').boundingBox(), low.boundingBox(), p.evaluate(() => innerHeight)]);
  assert.ok(l.y >= 0 && l.y + l.height <= tall, 'all of it can be seen');
  assert.ok(l.y + l.height <= b.y + 1 || l.y >= b.y + b.height - 1, 'and the box isn’t covered');
  await p.mouse.wheel(0, 1);
  await shot(p, 'pick-low');
  assert.deepEqual(p.errors, []);
});
