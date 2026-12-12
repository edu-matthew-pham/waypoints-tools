// Embedded in a page: MIDI reaches the parent as { wp: 'midi', bytes, t }, drums on channel 10 and notes on channel 1
// play through the built-in synth without errors, and ?sound=off turns the synth off.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const CODE = `import time, usb_midi, adafruit_midi
from adafruit_midi.note_on import NoteOn
from adafruit_midi.note_off import NoteOff
drums = adafruit_midi.MIDI(midi_out=usb_midi.ports[1], out_channel=9)
keys = adafruit_midi.MIDI(midi_out=usb_midi.ports[1], out_channel=0)
for n in (36, 38, 42, 46, 49, 45):
    drums.send(NoteOn(n, 100))
keys.send(NoteOn(64, 90))
time.sleep(0.2)
keys.send(NoteOff(64, 0))
print("sent")
`;

test('MIDI goes to the parent page; drums and notes play', { timeout: 120000 }, async () => {
  const srv = await serve();
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  try {
    for (const sound of ['on', 'off']) {
      const page = await browser.newPage();
      const errors = []; page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(srv.url + 'tests/browser/parent.html?sound=' + sound);
      const f = page.frameLocator('iframe');
      await f.locator('#code').fill(CODE);
      await f.locator('#run').click();
      await page.waitForFunction(() => window.got.length >= 8, null, { timeout: 30000 });
      const got = await page.evaluate(() => window.got.map((m) => m.bytes.join(' ')));
      assert.deepEqual(got.slice(0, 6), ['153 36 100', '153 38 100', '153 42 100', '153 46 100', '153 49 100', '153 45 100']);
      assert.ok(got.includes('144 64 90') && got.includes('128 64 0'));
      const frame = page.frames().find((x) => x !== page.mainFrame());
      const label = await frame.textContent('#sound');
      const running = await frame.evaluate(() => window.picoSim.synth.running);
      console.log(`sound=${sound}: button "${label}", audio running ${running}`);
      assert.equal(label.includes('on'), sound === 'on');
      assert.deepEqual(errors, []);
      await page.close();
    }
  } finally { await browser.close(); srv.close(); }
});

test('a lesson page gives the starter; the student\'s edits are kept per step', { timeout: 60000 }, async () => {
  const srv = await serve();
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  try {
    const page = await browser.newPage();
    await page.goto(srv.url + 'tests/browser/starter.html');
    const f = page.frameLocator('iframe');
    await assert.doesNotReject(f.locator('#code').evaluate((el) => new Promise((ok, no) => {
      const t = setInterval(() => { if (el.value.includes('from the lesson')) { clearInterval(t); ok(); } }, 50); setTimeout(() => no(new Error('no starter')), 5000);
    })));
    await f.locator('#code').fill('print("mine")\n');
    await page.reload();
    await page.waitForTimeout(1000);
    assert.equal(await f.locator('#code').inputValue(), 'print("mine")\n', 'saved edits win over the starter');
    page.on('dialog', (d) => d.accept());
    await f.locator('#reset').click();
    assert.equal(await f.locator('#code').inputValue(), 'print("from the lesson")\n', 'Reset brings the starter back');
    assert.equal(await f.locator('header h1').isVisible(), false, 'embed hides the title');
  } finally { await browser.close(); srv.close(); }
});

test('?starter= loads the program from a file on the same site', { timeout: 60000 }, async () => {
  const srv = await serve();
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  try {
    const page = await browser.newPage();
    await page.goto(srv.url + '?key=file-test&starter=tests/browser/hello.py');
    await page.waitForFunction(() => document.querySelector('#code').value.includes('from a file'), null, { timeout: 5000 });
    await page.goto(srv.url + '?key=file-test-2&starter=../etc/passwd.py');
    await page.waitForTimeout(500);
    assert.ok(!(await page.inputValue('#code')).includes('from a file'));
  } finally { await browser.close(); srv.close(); }
});

test('?with= puts a module beside code.py', { timeout: 90000 }, async () => {
  const srv = await serve();
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  try {
    const page = await browser.newPage();
    await page.goto(srv.url + '?key=with-test&with=tests/browser/greet.py');
    await page.waitForFunction(() => document.querySelector('#also').textContent.includes('greet.py'), null, { timeout: 5000 });
    await page.fill('#code', 'from greet import GREETING\nprint(GREETING)\n');
    await page.click('#run');
    await page.waitForFunction(() => document.querySelector('#serial').textContent.includes('from a module'), null, { timeout: 40000 });
  } finally { await browser.close(); srv.close(); }
});
