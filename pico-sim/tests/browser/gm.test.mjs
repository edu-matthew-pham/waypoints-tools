// General MIDI sound: the piano and drums load on wake, a program change loads its instrument, notes switch from the
// simple synth to SpessaSynth once loaded, and the emulator's speed with sound on vs off is printed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const CODE = `import time, usb_midi, adafruit_midi
from adafruit_midi.note_on import NoteOn
from adafruit_midi.note_off import NoteOff
from adafruit_midi.program_change import ProgramChange
keys = adafruit_midi.MIDI(midi_out=usb_midi.ports[1], out_channel=0)
drums = adafruit_midi.MIDI(midi_out=usb_midi.ports[1], out_channel=9)
keys.send(ProgramChange(48))
print("ready")
while True:
    for n in (60, 64, 67, 72):
        keys.send(NoteOn(n, 100))
        drums.send(NoteOn(36 if n == 60 else 42, 100))
        time.sleep(0.1)
        keys.send(NoteOff(n, 0))
`;

async function speed(page, secs) {
  const vals = [];
  for (let i = 0; i < secs; i++) { await page.waitForTimeout(1000); const t = await page.textContent('#speed'); vals.push(/Keeping up/.test(t) ? 1 : parseFloat(t.match(/([\d.]+)×/)?.[1])); }
  return (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2);
}

test('General MIDI instruments load and play', { timeout: 180000 }, async () => {
  const srv = await serve();
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    const out = {};
    for (const sound of ['off', 'on']) {
      const page = await browser.newPage();
      const errors = []; page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'warning' || m.type() === 'error') console.log('console:', m.text().slice(0, 200)); });
      await page.goto(srv.url + '?sound=' + sound);
      await page.fill('#code', CODE);
      await page.click('#run');
      await page.waitForFunction(() => document.querySelector('#serial').textContent.includes('ready'), null, { timeout: 30000 });
      out[sound] = await speed(page, 8);
      if (sound === 'on') {
        const st = await page.evaluate(() => window.picoSim.synth.status);
        const loads = await page.evaluate(() => window.picoSim.synth.loads);
        console.log('midi', JSON.stringify(await page.evaluate(() => window.picoSim.midiLog.slice(0, 4).map((e) => e.bytes))));
        console.log('status', JSON.stringify(st)); console.log('loads', JSON.stringify(loads));
        assert.equal(st.synth, true);
        assert.equal(st.sounds['48'], 'ready', 'strings (program 48) loaded');
        assert.equal(st.sounds.drums, 'ready');
      }
      assert.deepEqual(errors, []);
      await page.close();
    }
    console.log(`emulator speed: sound off ${out.off}×, General MIDI on ${out.on}×`);
  } finally { await browser.close(); srv.close(); }
});
