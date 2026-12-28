// Add an object › Ready-made: add one, change its settings, use it in events, share it by link, export it.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { page, openApp, close, loadProject, BASE } from './helpers.mjs';
import { newProject } from '../../src/core/project.js';
import { addPicked, partOf } from '../../src/core/ready-made.js';
import { encodePlay } from '../../src/core/share-link.js';
import { buildStandaloneHtml } from '../../src/standalone-export.js';
after(close);

const ab = (s) => `[data-ab='${s}']`;
// an app with one component, a text that shows a value it sends, and a button that sends it one
function app(id, value, action, sent) {
  const p = newProject('Ready'), { obj, page: made } = addPicked(p, p.screens[0], 'ready:' + id);
  const put = (name, kind, y, text) => p.screens[0].objects.push({ name, kind, instanceVars: [], instances: [{ id: name, x: 8, y, w: 140, h: 40, text, visible: true, vars: {} }] });
  put('Out', 'text', 500, ''); put('Go', 'button', 550, 'Go');
  const ev = (eid, cond, act) => ({ id: eid, else: false, conds: [cond], actions: [act], children: [] });
  p.screens[0].events = [ev('a', { type: 'onEmbedSends', target: obj.name, message: value }, { type: 'setText', target: 'Out', value: `"now {${obj.name}.${value}}"` }),
    ev('b', { type: 'onClicked', target: 'Go' }, { type: 'sendToEmbed', target: obj.name, message: action, value: sent })];
  return { p, name: obj.name, made };
}
async function use(p, name, start, then, scope = '') {
  const out = p.locator(scope + ab('widget:Out'));
  await p.frameLocator(`${scope}${ab('widget:' + name)} iframe`).locator('main > *').first().waitFor();
  await out.getByText('now ' + start, { exact: true }).waitFor(); // it says its starting value
  await p.locator(scope + ab('widget:Go')).click();
  await out.getByText('now ' + then, { exact: true }).waitFor();
  assert.deepEqual(p.errors, []);
}
const CASES = [['number-line', 'value', 'set_value', '-3', 1, -3], ['timeline', 'event_index', 'set_index', '2', 0, 2], ['probability-trials', 'trials', 'run', '10', 0, 10],
  ['linear-graph', 'slope', 'set_slope', '2', 1, 2], ['sheet-grid', 'answer', 'set_cell', '"B2 = 6"', 98, 170], ['compare-image', 'position', 'set_position', '100', 50, 100], ['viewer-3d', 'view', 'set_view', '"top"', 'start', 'top']];

test('added from the picker, its settings change, and mistakes are put back', async () => {
  const p = await page(); await openApp(p); await loadProject(p, newProject('New'));
  await p.click(ab('add-object')); await p.fill(ab('search'), 'number line');
  assert.equal(await p.locator('.op-tile').count(), 1);
  await p.press(ab('search'), 'Tab'); await p.keyboard.press('Enter');
  const set = (n) => p.locator(ab('set:' + n));
  await set('max').fill('20'); await set('max').press('Tab');
  await set('min').fill('30'); await set('min').press('Tab');
  await p.getByText(/Largest number must be more than Smallest number/).waitFor();
  assert.equal(await set('min').inputValue(), '-6'); assert.equal(await set('max').inputValue(), '20');
  await set('points:add').click();
  assert.equal(await p.evaluate(() => document.activeElement.dataset.ab), 'set:points:2:label');
  await set('points:2:label').fill('C'); await set('points:2:value').fill('12'); await set('points:2:value').press('Tab');
  await set('points:0:delete').click();
  await p.locator(ab('set:events')).getByText('Line1 sends param value', { exact: true }).waitFor();
  await p.click(ab('tab:run'));
  const line = p.frameLocator('.view-run iframe').locator('wp-number-line');
  await line.getByText('C: 12').waitFor();
  assert.equal(await line.evaluate((e) => e.max), 20); assert.equal(await line.getByText(/^A: /).count(), 0);
  await p.click(ab('tab:design')); await p.keyboard.press('Escape');
  assert.deepEqual(p.errors, []);
});
test('lists: order, limits and different names', async () => {
  const p = await page(); await openApp(p); await loadProject(p, newProject('New'));
  await p.click(ab('add-object')); await p.click(ab('kind:ready:timeline'));
  await p.click(ab('set:events:2:up'));
  assert.equal(await p.inputValue(ab('set:events:1:heading')), 'Bridge opened');
  await p.click(ab('set:events:2:delete'));
  assert.equal(await p.isDisabled(ab('set:events:0:delete')), true, 'a timeline needs two');
  await p.click(ab('add-object')); await p.click(ab('kind:ready:probability-trials'));
  await p.click(ab('set:outcomes:add')); await p.click(ab('set:outcomes:add'));
  assert.equal(await p.inputValue(ab('set:outcomes:7:label')), 'New 2');
  await p.click(ab('set:outcomes:0:counts')); await p.click(ab('set:locked'));
  assert.equal(await p.isChecked(ab('set:outcomes:0:counts')), true);
  await p.click(ab('duplicate')); await p.click(ab('set:separate'));
  assert.equal(await p.locator(ab('set:shared')).count(), 0);
  assert.deepEqual(p.errors, []);
});
for (const [id, value, action, sent, start, then] of CASES) {
  test(`${id}: works from a shared link, with nothing from another site`, async () => {
    const { p: project, name } = app(id, value, action, sent), p = await page(), other = [];
    p.on('request', (r) => { if (/^https?:/.test(r.url()) && !r.url().startsWith(BASE)) other.push(r.url()); });
    await p.goto(BASE + 'index.html#play=' + await encodePlay(project));
    await use(p, name, start, then);
    assert.deepEqual(other, []);
  });
  test(`${id}: an exported app runs from disk, offline`, async () => {
    const { p: project, name } = app(id, value, action, sent), p = await page(), dir = mkdtempSync(join(tmpdir(), 'ab-ready-'));
    try {
      // the big ones, read from disk here, as Share fetches them
      for (const pg of project.pages) { const part = partOf(pg); if (part.file) part.html = readFileSync(new URL('../../' + part.file, import.meta.url), 'utf8'); }
      const file = join(dir, 'app.html');
      writeFileSync(file, buildStandaloneHtml(project, readFileSync(new URL('../../player-shell.html', import.meta.url), 'utf8')));
      await p.context().setOffline(true); await p.goto(pathToFileURL(file).href);
      await use(p, name, start, then);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
}
test('Share offers a link', async () => {
  const p = await page(); await openApp(p); await loadProject(p, app(...CASES[0]).p);
  await p.getByRole('button', { name: 'Share', exact: true }).click();
  assert.match(await p.inputValue(ab('share-link')), /#play=z\./);
});

test('a picture of the app’s own, a choice and a colour', async () => {
  const p = await page(); await openApp(p); await loadProject(p, newProject('New'));
  await p.click(ab('add-object')); await p.click(ab('kind:ready:identify-hotspots'));
  const upload = async (button, file) => { const [c] = await Promise.all([p.waitForEvent('filechooser'), p.click(ab(button))]); await c.setFiles(file); };
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  await upload('set:picture:upload', { name: 'My map.png', mimeType: 'image/png', buffer: png });
  await p.waitForFunction((s) => document.querySelector(s)?.value === 'my_map', ab('set:picture'));
  await p.click(ab('tab:run'));
  const image = p.frameLocator('.view-run iframe').locator('#stage img'); await image.waitFor();
  assert.equal(await image.evaluate((i) => i.decode().then(() => i.naturalWidth)), 1);
  await p.click(ab('tab:design')); await p.keyboard.press('Escape');
  await p.click(ab('add-object')); await p.click(ab('kind:ready:viewer-3d'));
  await p.selectOption(ab('set:parts:0:shape'), 'ball');
  await p.locator(ab('set:parts:0:colour')).fill('#16a34a');
  await upload('set:model:upload', { name: 'x.glb', mimeType: '', buffer: Buffer.from('not one') });
  await p.getByText(/Use a \.glb file/).waitFor();
  assert.equal(await p.inputValue(ab('set:parts:0:shape')), 'ball');
  await upload('set:model:upload', { name: 'Chair.glb', mimeType: '', buffer: Buffer.from('glTF but broken') });
  await p.waitForFunction((s) => document.querySelector(s)?.value === 'chair', ab('set:model'));
  await p.click(ab('tab:run'));
  await p.frameLocator('.view-run iframe >> nth=1').getByText(/3D file can’t be opened/).waitFor();
  assert.deepEqual(p.errors, []);
});
test('one that can’t be fetched says so', async () => {
  const p = await page();
  await p.route('**/components/**', (r) => r.abort());
  await p.goto(BASE + 'index.html#play=' + await encodePlay(app('viewer-3d', 'view', 'set_view', '"top"').p));
  await p.getByText(/3D viewer couldn’t load/).waitFor();
});
