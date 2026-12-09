// Boots real CircuitPython in the page and checks: serial output, the LED, the speed line, a re-run, and USB MIDI
// from lesson 6's program (keypad, lever, stick). Set CHROMIUM=/path/to/chrome if Playwright's own isn't installed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const LESSON6 = process.env.LESSON6;   // path to a code.py using the keypad and adafruit_midi (optional)

test('runs code.py, re-runs, and sends MIDI', { timeout: 120000 }, async () => {
  const srv = await serve();
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  try {
  const page = await browser.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(srv.url + '?parts=keypad');
  const t0 = Date.now();
  await page.click('#run');
  await page.waitForFunction(() => document.querySelector('#serial').textContent.includes('Hello from the pretend Pico'), null, { timeout: 30000 });
  console.log(`first output after ${Date.now() - t0} ms`);
  await page.waitForFunction(() => document.querySelector('#led').classList.contains('on'), null, { timeout: 10000 });
  await page.waitForFunction(() => /Running at/.test(document.querySelector('#speed').textContent), null, { timeout: 10000 });
  console.log(await page.textContent('#speed'));

  await page.fill('#code', 'x = 6 * 7\nprint("second run", x)\n');
  const t1 = Date.now();
  await page.click('#run');
  await page.waitForFunction(() => document.querySelector('#serial').textContent.includes('second run 42'), null, { timeout: 15000 });
  console.log(`re-run output after ${Date.now() - t1} ms`);

  if (LESSON6) {
    const { readFileSync } = await import('node:fs');
    await page.fill('#code', readFileSync(LESSON6, 'utf8'));
    await page.click('#run');
    await page.waitForTimeout(3000);
    const act = (m) => page.evaluate((m) => window.picoSim.send({ type: 'input', ...m }), m);
    const notes = () => page.evaluate(() => window.picoSim.midiLog.map((e) => e.bytes.join(' ')));
    await act({ key: [0, 0, 0], down: true }); await page.waitForTimeout(800); await act({ key: [0, 0, 0], down: false });
    await act({ key: [0, 3, 3], down: true }); await page.waitForTimeout(800); await act({ key: [0, 3, 3], down: false });
    await act({ adc: [0, 4095] }); await page.waitForTimeout(800); await act({ adc: [0, 2048] }); await page.waitForTimeout(800);
    const log = await notes();
    console.log(log.join(' | '));
    assert.ok(log.some((s) => s.startsWith('144 60')), 'note on 60 from key 0');
    assert.ok(log.some((s) => s.startsWith('224')), 'pitch bend from the stick');
  }
  await page.screenshot({ path: process.env.SHOT || '/tmp/pico-sim.png' });
  assert.deepEqual(errors, []);
  } finally { await browser.close(); srv.close(); }
});
