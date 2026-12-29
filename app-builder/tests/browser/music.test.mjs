// The Music extension in a real browser: found in the Add action menu, its optional settings, and who gets asked for MIDI.
import test from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, loadProject, close, touchHere } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';

test.after(close);
const made = (...lines) => { const r = readEventText(['# App A', '- extension music', '# Screen Home', '- Go: button "Go"', ...lines].join('\n')); assert.deepEqual(r.errors, []); return r.project; };
const open = async (project) => {
  const p = await page();
  await p.addInitScript(() => { window.__asked = 0; navigator.requestMIDIAccess = () => { window.__asked++; return Promise.reject(new Error('no')); }; });
  await openApp(p); await loadProject(p, project); return p;
};
// Run shows the app at full size for one frame, then shrinks it to fit. A key measured before that is somewhere else a moment later
const settled = (p) => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
const done = async (p) => { assert.deepEqual(p.errors, []); await p.context().close(); };

test('Play note is under Music in the Add action menu, and takes an instrument', async () => {
  const p = await open(made('## Go clicked', '- Toast "Hi"'));
  await p.click("[data-ab='tab:events']"); await p.click("[data-ab='add-action'] >> nth=0");
  await p.click("dialog[open] .op-tile:has-text('Music')");
  await p.click("dialog[open] .es-entry:has-text('Play note')");
  assert.equal(await p.isEnabled("dialog[open] [data-ab='done']"), true, 'the instrument can be left empty');
  const box = p.locator("dialog[open] [data-ab='value:instrument']");
  assert.ok((await p.evaluate(() => [...document.querySelectorAll('#pick-instrument option')].map((o) => o.value))).includes('"Piano"'));
  await box.fill('"Piano"');
  await p.click("dialog[open] [data-ab='done']");
  const act = await p.evaluate(() => window.__app.S.project.screens[0].events[0].actions.at(-1));
  assert.deepEqual([act.type, act.options], ['playNote', { instrument: '"Piano"' }]);
  assert.match(await p.textContent('.view-events, .main'), /with instrument = "Piano"/);
  await done(p);
});

test('only an app that listens to a MIDI keyboard asks the browser for MIDI', async () => {
  for (const [lines, asked] of [[['## Go clicked', '- Play note 60 for 0.1: instrument = "Piano"'], 0], [['## MIDI.note pressed', '- Play note MIDI.note for 0.1'], 1]]) {
    const p = await open(made(...lines));
    await p.click("[data-ab='tab:run']"); await p.click(".view-run [data-ab='widget:Go']"); await p.waitForTimeout(100);
    assert.equal(await p.evaluate(() => window.__asked), asked, lines[0]);
    await done(p);
  }
});

test('an app saved with the three old extensions opens with Music on, and the card says what it was', async () => {
  const old = made('## Go clicked', '- Toast "Hi"');
  old.extensions = ['synth', 'midi', 'instruments'];
  old.screens[0].events[0].actions = [{ type: 'playInstrument', instrument: '"Harp"', note: '64', seconds: '0.5' }];
  const p = await open(old);
  assert.deepEqual(await p.evaluate(() => [window.__app.S.project.extensions, window.__app.S.project.screens[0].events[0].actions[0].type]), [['music'], 'playNote']);
  await p.click("[data-ab='options']"); await p.click("[data-ab='extensions']");
  assert.equal(await p.isChecked("[data-ab='ext:music'] input"), true);
  assert.match(await p.textContent("[data-ab='ext:music']"), /Used to be .*Synth & Drums/);
  await done(p);
});

test('Piano: added from Add object, it plays by mouse, by sliding, by touch and by keyboard, and shows highlights', async () => {
  const start = made('## Go clicked', '- Toast "Hi"');
  const p = await open(start);
  await p.click("[data-ab='tab:design']"); await p.click("[data-ab='add-object']"); await p.click("dialog[open] [data-ab='kind:piano']");
  await p.selectOption("[data-ab='prop:instrument']", 'Organ');
  assert.equal(await p.evaluate(() => window.__app.S.project.screens[0].objects.at(-1).instances[0].instrument), 'Organ');
  await p.context().close();

  const app = made('- Piano: piano; x: 20; y: 100; width: 700; height: 200; instrument: "Organ"', '- Heard: text ""; x: 20; y: 320; width: 700; height: 40', '## Piano played', '- Heard.text = "{Heard.text}{Piano.noteName} "', '- Clear Piano', '- Highlight Piano: note = Piano.note', '## Key ArrowRight pressed', '- Heard.text = "arrow"');
  const q = await open(app); await q.click("[data-ab='tab:run']"); await settled(q);
  const key = (n) => q.locator(`.view-run .pk[data-note='${n}']`), heard = async () => (await q.textContent(".view-run [data-ab='widget:Heard']")).trim();
  const low = async (n) => { const b = await key(n).boundingBox(); return [b.x + b.width / 2, b.y + b.height - 8]; };
  const says = (w) => q.waitForFunction((x) => document.querySelector(".view-run [data-ab='widget:Heard']").textContent.trim() === x, w, { timeout: 3000 });
  await q.mouse.move(...await low(60)); await q.mouse.down(); await says('C'); await q.waitForSelector(".view-run .pk.dn[data-note='60']");
  await q.mouse.move(...await low(62)); await says('C D'); await q.mouse.up();
  await q.waitForFunction(() => !document.querySelector('.view-run .pk.dn'));
  assert.equal(await key(62).getAttribute('aria-label'), 'D4, highlighted'); assert.equal(await q.locator('.view-run .pk.hi').count(), 1);
  await key(61).click(); await says('C D C#'); // a black key, which sits over two white ones
  await q.keyboard.press('ArrowRight'); await q.keyboard.press('ArrowRight'); await q.keyboard.press('Enter'); await says('C D C# D#');
  await q.keyboard.press(' '); await says('C D C# D# D#');
  assert.equal(await heard(), 'C D C# D# D#', 'the arrows belong to the piano while it has the focus');
  await done(q);
});

test('Piano: two fingers play two notes', touchHere, async () => {
  const p = await page({ touch: true }); await openApp(p);
  await loadProject(p, made('- Piano: piano; x: 20; y: 100; width: 700; height: 200; instrument: "Organ"')); await p.click("[data-ab='tab:run']"); await settled(p);
  const cdp = await p.context().newCDPSession(p);
  const at = async (n, id) => { const b = await p.locator(`.view-run .pk[data-note='${n}']`).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height - 8, id }; };
  const a = await at(60, 1), b = await at(64, 2), down = () => p.evaluate(() => [...document.querySelectorAll('.view-run .pk.dn')].map((k) => k.dataset.note));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a, b] });
  await p.waitForFunction(() => document.querySelectorAll('.view-run .pk.dn').length === 2); assert.deepEqual(await down(), ['60', '64']);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await p.waitForFunction(() => !document.querySelector('.view-run .pk.dn')); await done(p);
});
