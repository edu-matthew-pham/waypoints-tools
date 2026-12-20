// A button that changes screen takes the keyboard focus away with it; the app must get it back, so keys still reach
// the app (21 Dec 2026: the tutorials' reaction timer: Start, then Space).
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';

after(close);
const { project } = readEventText(`# App Keys after a screen change

- level: 2
- variable Pressed = 0

---

# Screen Start

- StartButton: button "Start"; x: 20; y: 20; width: 200; height: 50

## StartButton clicked
- Go to Play

---

# Screen Play

- Out: text "nothing yet"; x: 20; y: 20; width: 300; height: 40

## Key Space pressed
- Pressed += 1
- Out.text = "pressed {Pressed}"
`);

for (const where of ['run', 'events']) test(`keys reach the app after a button changes screen (${where})`, async () => {
  const p = await page();
  await openApp(p);
  await loadProject(p, project);
  await p.click(`[data-ab='tab:${where}']`); await p.waitForTimeout(300);
  const root = where === 'run' ? '.view-run' : '.view-events .preview-col';
  await p.click(`${root} [data-ab='widget:StartButton']`); await p.waitForTimeout(200);
  await p.keyboard.press('Space'); await p.waitForTimeout(200);
  assert.equal((await p.textContent(`${root} [data-ab='widget:Out']`)).trim(), 'pressed 1');
  assert.deepEqual(p.errors, []);
});
