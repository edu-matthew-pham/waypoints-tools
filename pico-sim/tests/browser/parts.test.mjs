// The parts panel drives the pins: computer keys and clicks on the keypad, the stick and its press (lesson 6's code),
// and the 8 buttons. Set CHROMIUM=/path/to/chrome if Playwright's own isn't installed; LESSON6=path/to/code.py.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const BUTTONS = `import board, digitalio
pins = [board.GP2, board.GP3, board.GP4, board.GP5, board.GP6, board.GP7, board.GP8, board.GP9, board.GP16]
ios = []
for p in pins:
    d = digitalio.DigitalInOut(p)
    d.switch_to_input(pull=digitalio.Pull.UP)
    ios.append(d)
last = None
while True:
    now = [i for i, d in enumerate(ios) if not d.value]
    if now != last:
        print("down", now)
        last = now
`;

async function boot(page, url, code) {
  await page.goto(url);
  await page.fill('#code', code);
  await page.click('#run');
  await page.waitForFunction(() => document.querySelector('#status').textContent === 'Running', null, { timeout: 30000 });
  await page.waitForTimeout(1500);
}

test('buttons and keypad from the parts panel', { timeout: 150000 }, async () => {
  const srv = await serve();
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  try {
    const page = await browser.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(e.message));

    // 8 buttons: computer key D is GP4 (index 2), a click on GP9 is index 7, Press is GP16 (index 8).
    await boot(page, srv.url + '?parts=buttons', BUTTONS);
    await page.click('header h1');
    await page.keyboard.down('d');
    await page.waitForFunction(() => document.querySelector('#serial').textContent.includes('down [2]'), null, { timeout: 10000 });
    await page.keyboard.up('d');
    const b = page.locator('.part', { hasText: 'GP9' }).first().boundingBox();
    const box = await b; await page.mouse.move(box.x + 10, box.y + 10); await page.mouse.down();
    await page.waitForFunction(() => document.querySelector('#serial').textContent.includes('down [7]'), null, { timeout: 10000 });
    await page.mouse.up();
    await page.locator('.part.press').dispatchEvent('pointerdown');
    await page.waitForFunction(() => document.querySelector('#serial').textContent.includes('down [8]'), null, { timeout: 10000 });
    await page.locator('.part.press').dispatchEvent('pointerup');

    if (process.env.LESSON6) {
      // Keypad (lesson 6): key 1 is key 0 (note 60); with Press held, note 61; the stick right bends up.
      const page2 = await browser.newPage();
      page2.on('pageerror', (e) => errors.push(e.message));
      await boot(page2, srv.url + '?parts=keypad', readFileSync(process.env.LESSON6, 'utf8'));
      const log = () => page2.evaluate(() => window.picoSim.midiLog.map((e) => e.bytes.join(' ')));
      await page2.click('header h1');
      await page2.keyboard.down('1'); await page2.waitForTimeout(800); await page2.keyboard.up('1'); await page2.waitForTimeout(800);
      await page2.locator('.part.press').dispatchEvent('pointerdown'); await page2.waitForTimeout(500);
      await page2.keyboard.down('v'); await page2.waitForTimeout(800); await page2.keyboard.up('v'); await page2.waitForTimeout(800);
      await page2.locator('.part.press').dispatchEvent('pointerup');
      const s = await page2.locator('.stick').boundingBox();
      await page2.mouse.move(s.x + s.width / 2, s.y + s.height / 2); await page2.mouse.down();
      await page2.mouse.move(s.x + s.width, s.y + s.height / 2, { steps: 4 }); await page2.waitForTimeout(800);
      await page2.mouse.up(); await page2.waitForTimeout(1000);
      const got = await log();
      console.log(got.join(' | '));
      assert.ok(got.includes('144 60 100'), 'key 1 plays note 60');
      assert.ok(got.includes('144 87 100'), 'key V (15) with Press plays 86 + 1');
      assert.ok(got.some((m) => m.startsWith('224') && m !== '224 0 64'), 'the stick bends the pitch');
      assert.ok(got.at(-1) === '224 0 64', 'the stick goes back to the middle');
      await page2.screenshot({ path: process.env.SHOT || '/tmp/pico-parts.png' });
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); srv.close(); }
});
