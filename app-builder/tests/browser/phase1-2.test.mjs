// Browser test for Phase 1 & 2: Dropdown, Themes, Tabs, Cards, Editable Event Text, and Extensions + Chart.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject, clickTop } from './helpers.mjs';

after(close);

const demoApp = () => ({
  version: 2,
  name: 'Phase 1 & 2 demo',
  device: 'web',
  theme: 'dark',
  extensions: ['charts', 'synth'],
  features: { level: 4 },
  variables: [
    { name: 'Sales', table: { fields: [{ name: 'day', type: 'text' }, { name: 'total', type: 'number' }] }, value: [{ day: 'Mon', total: 12 }, { day: 'Tue', total: 19 }] },
  ],
  screens: [{
    id: 'main',
    name: 'Home',
    objects: [
      { name: 'Mood', kind: 'dropdown', instanceVars: [], instances: [{ id: 'd1', x: 20, y: 20, w: 200, h: 42, text: '', visible: true, vars: {}, options: 'Calm, Happy, Excited', value: 'Calm', source: '' }] },
      { name: 'Pages', kind: 'tabs', instanceVars: [], instances: [{ id: 't1', x: 240, y: 20, w: 320, h: 44, text: '', visible: true, vars: {}, tabs: 'Overview, Details', value: 'Overview', index: 0 }] },
      { name: 'Msg', kind: 'text', instanceVars: [], instances: [{ id: 'm1', x: 20, y: 80, w: 400, h: 32, text: 'Start', visible: true, vars: {} }] },
      { name: 'Deck', kind: 'repeater', instanceVars: [], instances: [{ id: 'r1', x: 20, y: 130, w: 340, h: 200, text: '', visible: true, vars: {}, source: 'Sales', titleField: 'day', bodyField: 'total', pictureField: '', layout: 'grid', cols: 2 }] },
      { name: 'Graph', kind: 'chart', instanceVars: [], instances: [{ id: 'c1', x: 380, y: 130, w: 380, h: 220, text: '', visible: true, vars: {}, source: 'Sales', chartType: 'bar', xField: 'day', yField: 'total' }] },
    ],
    events: [
      { id: 'e1', else: false, conds: [{ type: 'onChosen', target: 'Mood' }], actions: [{ type: 'setText', target: 'Msg', value: '"Mood: {Mood.value}"' }], children: [] },
      { id: 'e2', else: false, conds: [{ type: 'onTabChanged', target: 'Pages' }], actions: [{ type: 'setText', target: 'Msg', value: '"Tab: {Pages.value}"' }], children: [] },
      { id: 'e3', else: false, conds: [{ type: 'onItemClicked', target: 'Deck' }], actions: [{ type: 'setText', target: 'Msg', value: '"Card: {Deck.clickedItem.day}"' }], children: [] },
    ],
  }],
});

test('Themes, Dropdown, Tabs, Cards and Chart render and interact in Run', async () => {
  const p = await page(); await openApp(p);
  await loadProject(p, demoApp());
  await p.click("[data-ab='tab:run']");
  assert.equal(await p.getAttribute('.view-run .stage', 'data-theme'), 'dark');
  assert.equal(await p.locator('.view-run .w-chart svg rect').count(), 2);

  await p.selectOption(".view-run [data-ab='widget:Mood'] select", 'Happy');
  await p.waitForFunction(() => document.querySelector(".view-run [data-ab='widget:Msg']")?.textContent === 'Mood: Happy');

  await p.click(".view-run [data-ab='widget:Pages'] button[data-tab='Details']");
  await p.waitForFunction(() => document.querySelector(".view-run [data-ab='widget:Msg']")?.textContent === 'Tab: Details');

  await p.click(".view-run [data-ab='widget:Deck'] .card-item >> nth=1");
  await p.waitForFunction(() => document.querySelector(".view-run [data-ab='widget:Msg']")?.textContent === 'Card: Tue');

  // Unchanged live table starts collapsed as a read-only LIVE monitor strip, and expands on click
  assert.equal(await p.getAttribute("[data-ab='live-table:Sales']", 'open'), null);
  await p.click("[data-ab='live-table:Sales'] summary");
  assert.notEqual(await p.getAttribute("[data-ab='live-table:Sales']", 'open'), null);

  // Full screen toggle in Run mode
  await p.click("[data-ab='run-fullscreen']");
  assert.equal(await p.evaluate(() => document.documentElement.classList.contains('ab-run-full')), true);
  await p.click("[data-ab='run-fullscreen']");
  assert.equal(await p.evaluate(() => document.documentElement.classList.contains('ab-run-full')), false);
  assert.deepEqual(p.errors, []);
});

test('Extensions dialog toggles packs and Editable Event Text updates blocks live', async () => {
  const p = await page(); await openApp(p);
  await loadProject(p, demoApp());
  await clickTop(p, 'extensions');
  assert.equal(await p.isVisible("[data-ab='ext:charts']"), true);
  assert.equal(await p.isVisible("[data-ab='ext:midi']"), true);
  await p.click("[data-ab='ext:midi'] input");
  await p.click("[data-ab='ext-done']");
  assert.match(await p.textContent("[data-ab='extensions']"), /\(3\)/);

  // Edit event text directly in CodeMirror and verify it syncs back to Blocks
  await p.click("[data-ab='tab:events']");
  await p.click("[data-ab='view:text']");
  await p.waitForSelector('.cm-content');
  await p.click('.cm-content');
  await p.keyboard.press('Control+A');
  await p.keyboard.type('# Screen Home\n\n## Mood changed\n- Msg.text = "Edited: {Mood.value}"\n');
  await p.waitForSelector("[data-ab='text-status'].ok");
  await p.click("[data-ab='view:blocks']");
  assert.match(await p.textContent('event-sheet'), /Edited: \{Mood\.value\}/);
  assert.deepEqual(p.errors, []);
});

test('Phase 3: Embed in-editor CodeMirror code box and headless Show on screen toggle', async () => {
  const p = await page(); await openApp(p);
  const app = {
    version: 2, name: 'Embed Lab', device: 'web', features: { level: 4 }, variables: [],
    screens: [{
      id: 'main', name: 'Home',
      objects: [{ name: 'MySynth', kind: 'embed', instanceVars: [], instances: [{ id: 'em1', x: 20, y: 20, w: 300, h: 180, text: '', visible: true, vars: {}, page: '', sends: '', listens: 'playNote, wave', showBox: true }] }],
      events: [],
    }],
  };
  await loadProject(p, app);
  await p.click(".view-design [data-ab='widget:MySynth']");
  await p.click("[data-ab='embed-edit']");
  await p.waitForSelector("[data-ab='embed-code-editor'] .cm-content");
  await p.click("[data-ab='embed-starter:synth']");
  assert.match(await p.textContent("[data-ab='embed-code-editor'] .cm-content"), /AudioContext/);
  await p.click("[data-ab='embed-code-save']");

  // Re-opening Edit code loads the saved HTML back
  await p.click("[data-ab='embed-edit']");
  await p.waitForSelector("[data-ab='embed-code-editor'] .cm-content");
  assert.match(await p.textContent("[data-ab='embed-code-editor'] .cm-content"), /Mini Web Audio Synth/);
  await p.click("[data-ab='close']");

  // Untick Show on screen -> headless (.nobox) in Run, iframe still mounted
  await p.uncheck("[data-ab='prop:showBox']");
  await p.click("[data-ab='tab:run']");
  await p.waitForSelector(".view-run [data-ab='widget:MySynth'].nobox iframe", { state: 'attached' });
  const box = await p.locator(".view-run [data-ab='widget:MySynth']").boundingBox();
  assert.equal(box.width, 0);
  assert.equal(box.height, 0);
  assert.deepEqual(p.errors, []);
});

test('Object Groups: create in sidebar, pick members, trigger in Run mode', async () => {
  const p = await page(); await openApp(p);
  const app = {
    version: 2, name: 'Groups UI', device: 'web', features: { level: 4 }, variables: [],
    screens: [{
      id: 'main', name: 'Home',
      objects: [
        { name: 'Kick', kind: 'button', instanceVars: [], instances: [{ id: 'b1', x: 20, y: 20, w: 100, h: 44, text: 'Kick', visible: true, vars: {} }] },
        { name: 'Snare', kind: 'button', instanceVars: [], instances: [{ id: 'b2', x: 140, y: 20, w: 100, h: 44, text: 'Snare', visible: true, vars: {} }] },
        { name: 'Status', kind: 'text', instanceVars: [], instances: [{ id: 't1', x: 20, y: 90, w: 200, h: 32, text: 'Ready', visible: true, vars: {} }] },
      ],
      events: [],
    }],
  };
  await loadProject(p, app);

  // Create group "Drums" in the sidebar and tick Kick + Snare
  await p.fill("[data-ab='new-group-name']", 'Drums');
  await p.click("[data-ab='new-group-add']");
  await p.waitForSelector("[data-ab='group-check:Kick']");
  await p.check("[data-ab='group-check:Kick']");
  await p.check("[data-ab='group-check:Snare']");
  await p.click("[data-ab='group-save']");
  assert.equal(await p.textContent("[data-ab='group-members:Drums']"), '2 objects');

  // Switch to Events → Text, write a shared trigger for Drums, and run it
  await p.click("[data-ab='tab:events']");
  await p.click("[data-ab='view:text']");
  await p.waitForSelector('.cm-content');
  await p.click('.cm-content');
  await p.keyboard.press('Control+A');
  await p.keyboard.type('# Screen Home\n\n## Drums clicked\n- Status.text = Drums.text\n');
  await p.waitForTimeout(450);
  await p.waitForSelector("[data-ab='text-status'].ok");
  await p.click("[data-ab='view:blocks']");
  assert.match(await p.textContent('event-sheet'), /Drums/);

  await p.click("[data-ab='tab:run']");
  await p.click(".view-run [data-ab='widget:Snare'] button");
  await p.waitForFunction(() => document.querySelector(".view-run [data-ab='widget:Status']")?.textContent === 'Snare');
  await p.click(".view-run [data-ab='widget:Kick'] button");
  await p.waitForFunction(() => document.querySelector(".view-run [data-ab='widget:Status']")?.textContent === 'Kick');
  assert.deepEqual(p.errors, []);
});

test('Faceted Filter view: filters Cards live by diet AND cuisine list, click picks filtered row', async () => {
  const p = await page(); await openApp(p);
  const app = {
    version: 2, name: 'Recipe Cards', device: 'web', features: { level: 4 },
    variables: [
      { name: 'Recipes', table: { fields: [{ name: 'title', type: 'text' }, { name: 'diet', type: 'text' }, { name: 'cuisine', type: 'text' }] },
        value: [
          { title: 'Bibimbap', diet: 'GF', cuisine: 'Korean' },
          { title: 'Ramen', diet: 'Regular', cuisine: 'Japanese' },
          { title: 'Miso Soup', diet: 'GF', cuisine: 'Japanese' },
          { title: 'Pasta', diet: 'Regular', cuisine: 'Italian' },
        ] },
      { name: 'Cuisines', value: ['Korean', 'Japanese'] },
    ],
    screens: [{
      id: 'main', name: 'Home',
      objects: [
        { name: 'BtnGF', kind: 'button', instanceVars: [], instances: [{ id: 'b1', x: 20, y: 10, w: 90, h: 36, text: 'GF', visible: true, vars: {} }] },
        { name: 'BtnKJ', kind: 'button', instanceVars: [], instances: [{ id: 'b2', x: 120, y: 10, w: 90, h: 36, text: 'K or J', visible: true, vars: {} }] },
        { name: 'BtnSoup', kind: 'button', instanceVars: [], instances: [{ id: 'b3', x: 220, y: 10, w: 90, h: 36, text: 'Soup', visible: true, vars: {} }] },
        { name: 'Picked', kind: 'text', instanceVars: [], instances: [{ id: 't1', x: 20, y: 55, w: 260, h: 28, text: '', visible: true, vars: {} }] },
        { name: 'Deck', kind: 'repeater', instanceVars: [], instances: [{ id: 'r1', x: 20, y: 95, w: 360, h: 240, text: '', visible: true, vars: {}, source: 'Recipes', titleField: 'title', bodyField: 'cuisine', pictureField: '', layout: 'grid' }] },
      ],
      events: [
        { id: 'e1', else: false, conds: [{ type: 'onClicked', target: 'BtnGF' }], actions: [{ type: 'filterView', target: 'Deck', field: '"diet"', op: '=', value: '"GF"' }], children: [] },
        { id: 'e2', else: false, conds: [{ type: 'onClicked', target: 'BtnKJ' }], actions: [{ type: 'filterView', target: 'Deck', field: '"cuisine"', op: '=', value: 'Cuisines' }], children: [] },
        { id: 'e3', else: false, conds: [{ type: 'onClicked', target: 'BtnSoup' }], actions: [{ type: 'filterView', target: 'Deck', field: '"any"', op: 'contains', value: '"soup"' }], children: [] },
        { id: 'e4', else: false, conds: [{ type: 'onItemClicked', target: 'Deck' }], actions: [{ type: 'setText', target: 'Picked', value: 'Deck.clickedItem.title' }], children: [] },
      ],
    }],
  };
  await loadProject(p, app);
  await p.click("[data-ab='tab:run']");
  assert.equal(await p.locator(".view-run [data-ab='widget:Deck'] .card-item").count(), 4);

  await p.click(".view-run [data-ab='widget:BtnGF'] button");
  await p.waitForFunction(() => document.querySelectorAll(".view-run [data-ab='widget:Deck'] .card-item").length === 2);

  await p.click(".view-run [data-ab='widget:BtnKJ'] button");
  await p.click(".view-run [data-ab='widget:BtnSoup'] button");
  await p.waitForFunction(() => document.querySelectorAll(".view-run [data-ab='widget:Deck'] .card-item").length === 1);

  await p.click(".view-run [data-ab='widget:Deck'] .card-item >> nth=0");
  await p.waitForFunction(() => document.querySelector(".view-run [data-ab='widget:Picked']")?.textContent === 'Miso Soup');
  assert.deepEqual(p.errors, []);
});

test('2D List grid editor in sidebar and Pattern Trainer model extension toggle', async () => {
  const p = await page(); await openApp(p);
  const app = {
    version: 2, name: 'Grid & Model', device: 'web', features: { level: 4 },
    variables: [{ name: 'Grid', value: [] }],
    screens: [{ id: 'main', name: 'Home', objects: [], events: [] }],
  };
  await loadProject(p, app);

  // Convert empty list Grid to a 2D grid in sidebar and edit a cell
  await p.click("[data-ab='make-grid:Grid']");
  await p.waitForSelector("[data-ab='grid:Grid:0:0']");
  await p.fill("[data-ab='grid:Grid:0:1']", '7');
  await p.press("[data-ab='grid:Grid:0:1']", 'Tab');

  // Enable Pattern Trainer (model) extension and verify sidebar upload button appears
  await clickTop(p, 'extensions');
  await p.click("[data-ab='ext:model'] input");
  await p.click("[data-ab='ext-done']");
  await p.waitForSelector("[data-ab='upload-model']");
  assert.deepEqual(p.errors, []);
});

test('Grid component renders 2D list cells and updates on click in Run mode', async () => {
  const p = await page(); await openApp(p);
  const app = {
    version: 2, name: 'Grid UI', device: 'web', theme: 'dark', features: { level: 4 },
    variables: [{ name: 'Beats', value: [[1, 0], [0, 1]] }],
    screens: [{
      id: 'main', name: 'Home',
      objects: [{ name: 'Seq', kind: 'grid', instanceVars: [], instances: [{ id: 'g1', x: 20, y: 20, w: 200, h: 120, text: '', visible: true, vars: {}, source: 'Beats', gridStyle: 'toggle', color: '#8b6cff' }] }],
      events: [{ id: 'e1', else: false, conds: [{ type: 'onItemClicked', target: 'Seq' }], actions: [{ type: 'listSet2D', list: 'Beats', row: 'Seq.clickedRow', col: 'Seq.clickedCol', value: 'if(Seq.clickedItem == 1, 0, 1)' }], children: [] }],
    }],
  };
  await loadProject(p, app);
  await p.click("[data-ab='tab:run']");
  assert.equal(await p.locator(".view-run [data-ab='widget:Seq'] .grd-cell").count(), 4);
  assert.equal(await p.locator(".view-run [data-ab='widget:Seq'] .grd-cell.on").count(), 2);
  await p.click(".view-run [data-ab='widget:Seq'] .grd-cell[data-row='0'][data-col='1']");
  await p.waitForFunction(() => document.querySelectorAll(".view-run [data-ab='widget:Seq'] .grd-cell.on").length === 3);
  assert.deepEqual(p.errors, []);
});
