// The Music extension in a real browser: found in the Add action menu, its optional settings, and who gets asked for MIDI.
import test from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, loadProject, close } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';

test.after(close);
const made = (...lines) => { const r = readEventText(['# App A', '- extension music', '# Screen Home', '- Go: button "Go"', ...lines].join('\n')); assert.deepEqual(r.errors, []); return r.project; };
const open = async (project) => {
  const p = await page();
  await p.addInitScript(() => { window.__asked = 0; navigator.requestMIDIAccess = () => { window.__asked++; return Promise.reject(new Error('no')); }; });
  await openApp(p); await loadProject(p, project); return p;
};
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
