// Messages between an app and the web page it's in: the setting, the blocks, and trying them in Run and Tests.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';

after(close);

const TEXT = `# App Chords
- sends to the page: param chordChosen (C, G)
- gets from the page: param showChord (C, G)
# Screen Home
- Label: text; text: "Waiting"
- Pick: button; text: "Pick G"
## Pick is clicked
- Send chordChosen = "G" to WebPage
## WebPage sends showChord
- Set Label text to WebPage.showChord
`;
const { project, errors } = readEventText(TEXT);
assert.deepEqual(errors, []);

test('Properties shows with nothing picked at every level, and offers messages only where Embed is', async () => {
  for (const [level, offered] of [[1, false], [4, true]]) {
    const p = await page(); await openApp(p);
    await loadProject(p, { version: 1, name: 'Plain', device: 'web', features: { level }, variables: [], screens: [{ id: 'main', name: 'Home', objects: [], events: [] }] });
    await p.locator('[data-ab="prop:screen-height"]').waitFor();
    assert.equal(await p.locator('[data-ab="prop:web-page"]').count(), offered ? 1 : 0, 'level ' + level);
    assert.doesNotMatch(await p.locator('.props').first().innerText(), /\bnull\b/);
    assert.deepEqual(p.errors, []);
    await p.context().close();
  }
});

test('the setting lists params and values, and Run tries them both ways', async () => {
  const p = await page(); await openApp(p);
  await loadProject(p, { ...structuredClone(project), webPage: undefined, features: { level: 4 } });
  await p.locator('[data-ab="prop:web-page"]').check();
  await p.locator('[data-ab="web-page:sends:0"]').fill('chordChosen');
  await p.locator('[data-ab="web-page:sends:0"]').press('Tab');
  await p.locator('[data-ab="web-page:choices:chordChosen"]').fill('C, G');
  await p.locator('[data-ab="web-page:choices:chordChosen"]').press('Tab');
  // (Enter, not Tab: it's the last box on the page, and Tab goes nowhere from there in the Firefox that tests use)
  // A name every object already has must not be taken for a list of values
  await p.locator('[data-ab="web-page:listens:0"]').fill('constructor');
  await p.locator('[data-ab="web-page:listens:0"]').press('Enter');
  assert.equal(await p.locator('[data-ab="web-page:choices:constructor"]').inputValue(), '');
  await p.locator('[data-ab="web-page:listens:0"]').fill('showChord');
  await p.locator('[data-ab="web-page:listens:0"]').press('Enter');
  await p.locator('[data-ab="web-page:choices:showChord"]').fill('C, G');
  await p.locator('[data-ab="web-page:choices:showChord"]').press('Tab');

  await p.click("[data-ab='tab:events']");
  const sheet = await p.locator('.view-events').innerText();
  assert.match(sheet.replace(/\s+/g, ' '), /WebPage ⚡ sends param showChord/);
  assert.match(sheet.replace(/\s+/g, ' '), /WebPage Send param chordChosen value/);

  await p.click("[data-ab='tab:run']");
  await p.locator('.view-run [data-ab="widget:Pick"]').click();
  await p.getByText('The app sent param chordChosen, value G').waitFor();
  await p.locator('[data-ab="page-send:showChord:C"]').click();
  await p.locator('.view-run [data-ab="widget:Label"]').getByText('C', { exact: true }).waitFor();
  assert.equal(await p.locator('.view-run [data-ab="widget:WebPage"]').count(), 0, 'the page is never drawn in the app');
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('an app with its own object called WebPage keeps it, and is asked to rename it first', async () => {
  const p = await page(); await openApp(p);
  const own = { version: 1, name: 'Own', device: 'web', features: { level: 4 }, variables: [], screens: [{ id: 'main', name: 'Home', events: [],
    objects: [{ name: 'WebPage', kind: 'text', instanceVars: [], instances: [{ id: 'o1', x: 20, y: 20, w: 200, h: 40, text: 'Mine', visible: true, vars: {} }] }] }] };
  await loadProject(p, own);
  await p.getByText('Rename the object or group WebPage before turning on messages.').waitFor();
  await p.click("[data-ab='tab:run']");
  await p.locator('.view-run [data-ab="widget:WebPage"]').getByText('Mine').waitFor();
  assert.deepEqual(p.errors, []);
  await p.context().close();
});
