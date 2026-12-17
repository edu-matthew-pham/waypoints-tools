import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readEventText } from '../../src/core/event-text-read.js';
import { page, openApp, loadProject, close } from './helpers.mjs';

after(close);

test('Jam Pad Pure visibly flashes the matching grid cell for mouse and MIDI input', async () => {
  const p = await page();
  await p.addInitScript(() => {
    const input = { id: 'pico', name: 'Test Pico' };
    window.picoInput = input;
    Object.defineProperty(navigator, 'requestMIDIAccess', {
      value: async () => ({ inputs: new Map([[input.id, input]]) }),
    });
  });
  const source = readFileSync(new URL('../../jampad-pure.events.md', import.meta.url), 'utf8');
  const { project, errors } = readEventText(source);
  assert.deepEqual(errors, []);
  await openApp(p);
  await loadProject(p, project);
  await p.click('[data-ab="tab:run"]');
  await p.click('.view-run [data-ab="widget:AddPretendBtn"] button');
  const grids = '.view-run [data-ab="widget:PlayerCard"]:not([hidden]) [data-ab="widget:PicoPad"]';

  const firstCell = p.locator(grids + ' [data-row="0"][data-col="0"]:visible').first();
  await firstCell.evaluate(cell => {
    window.normalPadColour = getComputedStyle(cell).backgroundColor;
  });
  await firstCell.click();
  await p.waitForFunction(selector => {
    const cell = document.querySelector(selector + ' .grd-cell.sel');
    return cell && cell.textContent === 'C4' && getComputedStyle(cell).backgroundColor !== window.normalPadColour;
  }, grids, { timeout: 2000 });
  await p.waitForFunction(selector => !document.querySelector(selector + ' .grd-cell.sel'), grids);

  await p.waitForFunction(() => typeof window.picoInput.onmidimessage === 'function');
  await p.evaluate(() => {
    const input = window.picoInput;
    input.onmidimessage({ target: input, data: [0x90, 64, 100] });
  });
  await p.waitForFunction(selector => {
    const cell = document.querySelector(selector + ' .grd-cell.sel');
    return cell && cell.textContent === 'E4' && getComputedStyle(cell).backgroundColor !== window.normalPadColour;
  }, grids, { timeout: 2000 });
  await p.waitForFunction(selector => !document.querySelector(selector + ' .grd-cell.sel'), grids);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});
