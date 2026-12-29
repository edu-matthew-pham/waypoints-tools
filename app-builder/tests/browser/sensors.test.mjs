// The micro:bit and Phone sensors (2.59.0): a pretend one, a USB one stood in for by a page of its own, and a phone's.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { buildTemplate } from '../../src/templates.js';
import { readEventText } from '../../src/core/event-text-read.js';

after(close);
async function start(project, opts, before) {
  const p = await page(opts); p.setDefaultTimeout(6000);
  if (before) await p.addInitScript(before);
  await openApp(p); await loadProject(p, project);
  await p.evaluate(() => window.__app.setTab('run'));
  const run = p.locator('.stage:not(.design)').last(), w = (n) => run.locator(`[data-ab="widget:${n}"]`);
  return { p, run, w, go: (n) => w('MainMenu').getByText(n, { exact: true }).click(), shot: async (n) => { if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}-${n}.png` }); } };
}
// a port that sends what window.__bit.says is given, and keeps what it's sent
const USB = () => {
  const bit = (window.__bit = { got: '', opened: 0, closed: 0 }), port = new EventTarget();
  Object.assign(port, {
    open: async () => { bit.opened++; port.readable = new ReadableStream({ start: (c) => { bit.c = c; } }); port.writable = new WritableStream({ write: (b) => { bit.got += new TextDecoder().decode(b); } }); },
    close: async () => { bit.closed++; },
  });
  const serial = new EventTarget(); serial.requestPort = async () => port;
  Object.defineProperty(navigator, 'serial', { value: serial, configurable: true });
  bit.says = (t) => bit.c.enqueue(new TextEncoder().encode(t));
  bit.unplug = () => { port.readable = null; bit.c.error(new DOMException('lost', 'NetworkError')); };
  bit.plug = () => { const e = new Event('connect'); Object.defineProperty(e, 'port', { value: port }); serial.dispatchEvent(e); };
};

test('Cool Room Log with a pretend micro:bit: its sliders and buttons work the app, on every screen', async () => {
  const { p, w, go, shot } = await start(buildTemplate('cool-room'));
  await w('StateText').getByText(/^Connect/).waitFor(); await shot('before');
  await w('RoomBit').getByRole('button', { name: 'Pretend micro:bit' }).click();
  await w('NowText').getByText('21°C').waitFor(); await w('RoomBit').getByText('Lights: no').waitFor(); await shot('warm');
  await w('RoomBit').getByRole('slider', { name: 'Temperature' }).fill('3');
  await w('NowText').getByText('3°C', { exact: true }).waitFor(); await w('RoomBit').getByText('Lights: yes').waitFor();
  await w('RoomBit').getByRole('button', { name: 'A', exact: true }).click();
  await go('Records'); await w('ReadingsTable').getByText('Checked by someone').waitFor();
  assert.equal(await w('RoomBit').getByRole('slider', { name: 'Temperature' }).inputValue(), '3', 'still connected'); await shot('records');
  await w('RoomBit').getByRole('button', { name: 'Shake' }).click(); await w('ReadingsTable').getByText('It was moved').waitFor();
  await go('Settings'); await shot('settings');
  await w('RoomBit').getByRole('button', { name: 'Stop' }).click(); await w('RoomBit').getByRole('button', { name: 'Connect micro:bit' }).waitFor();
  await p.close();
});

test('a USB micro:bit: readings in any sized pieces, its lights, unplugged and back, and let go when the app stops', async () => {
  const { p, w, shot, go } = await start(buildTemplate('cool-room'), undefined, USB);
  await w('RoomBit').getByRole('button', { name: 'Connect micro:bit' }).click(); await w('RoomBit').getByText('micro:bit connected').waitFor();
  await w('RoomBit').getByRole('link', { name: /program/ }).waitFor(); await shot('quiet'); // nothing has come from it yet
  assert.match(await w('StateText').innerText(), /^Connect/, 'the 0 it starts at isn’t a reading');
  await p.evaluate(() => { __bit.says('ready:1\r\ntemper'); __bit.says('ature:4\r\nlight:55\r\n'); });
  await w('NowText').getByText('4°C').waitFor(); assert.equal(await w('RoomBit').getByRole('link').count(), 0);
  await p.waitForFunction(() => __bit.got.includes('hello:1\n') && __bit.got.endsWith('icon:yes\n'));
  await p.evaluate(() => __bit.says('press:A\n')); await go('Records'); await w('ReadingsTable').getByText('Checked by someone').waitFor(); await go('Now');
  await p.evaluate(() => __bit.unplug()); await w('RoomBit').getByText(/was unplugged/).waitFor(); await w('StateText').getByText(/^Connect/).waitFor();
  await p.evaluate(() => __bit.plug()); await w('RoomBit').getByText('micro:bit connected').waitFor();
  await p.evaluate(() => __bit.says('temperature:9\n')); await w('NowText').getByText('9°C').waitFor();
  await p.evaluate(() => window.__app.setTab('design')); await p.waitForFunction(() => __bit.closed === 2);
  await p.close();
});

test('no USB in this browser says what to use, and a phone’s sensors: tilt, compass, shaking', async () => {
  const { project, errors } = readEventText(`# App Tilt

- event text: 3
- size: phone
- extension sensors

---

# Screen Home

- Bit: micro:bit; x: 16; y: 16; width: 358; height: 120
- Motion: phone sensors; x: 16; y: 150; width: 358; height: 220
- Out: text ""; x: 16; y: 390; width: 358; height: 40

## Motion shaken
- Out.text = "{Motion.tiltX} {Motion.tiltY} {Motion.heading}"
`);
  assert.deepEqual(errors, []);
  for (const theme of [null, 'dark', 'warm', 'contrast']) {
    const { p, w, shot } = await start({ ...project, ...(theme ? { theme } : {}) }, undefined, () => Object.defineProperty(navigator, 'serial', { value: undefined, configurable: true }));
    await w('Bit').getByRole('button', { name: 'Connect micro:bit' }).click(); await w('Bit').getByText(/Use Chrome, Edge or Firefox/).waitFor();
    if (theme) { await w('Motion').getByRole('button', { name: 'Pretend phone' }).click(); await w('Motion').getByRole('slider').first().waitFor(); await shot(theme); await p.close(); continue; }
    await w('Motion').getByRole('button', { name: 'Start sensors' }).click(); await w('Motion').getByText(/no motion sensors/).waitFor();
    await w('Motion').getByRole('button', { name: 'Start sensors' }).click();
    await p.evaluate(() => { window.__t = setInterval(() => dispatchEvent(Object.assign(new Event('ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation'), { alpha: 90, beta: 41.6, gamma: -12, absolute: true })), 50); });
    await w('Motion').getByText('Sensors on').waitFor(); await w('Motion').getByText('42°').waitFor();
    await p.evaluate(async () => { for (let n = 0; n < 4; n++) { dispatchEvent(Object.assign(new Event('devicemotion'), { accelerationIncludingGravity: { x: 40, y: 0, z: 0 } })); await new Promise((ok) => setTimeout(ok, 120)); } });
    await w('Out').getByText('-12 42 270').waitFor(); await shot('phone');
    await p.close();
  }
});
