import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { heard, ICONS, lineReader, loudness, shakes, toLights } from '../src/core/sensors.js';
import { Runtime } from '../src/core/runtime.js';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { buildTemplate } from '../src/templates.js';

const one = (rt, n) => rt.instancesOf(n)[0];
test('what a micro:bit’s lines mean, from App Builder’s program or one of your own', () => {
  assert.deepEqual(['temperature:23', 'tiltX: -4', 'press:A+B', 'press:C', 'shake:1', 'ready:1', 'moisture:512', 'door open', 'light:bright', '  '].map(heard), [
    { set: { temperature: 23 } }, { set: { tiltX: -4 } }, { press: 'A+B' }, { sent: { name: 'press', value: 'C' } }, { shake: true }, { hello: true },
    { sent: { name: 'moisture', value: 512 } }, { sent: { name: '', value: 'door open' } }, { sent: { name: 'light', value: 'bright' } }, null]);
  const lines = lineReader();
  assert.deepEqual([lines('temp'), lines('erature:2'), lines('3\r\nlight:4\npre')], [[], [], ['temperature:23', 'light:4']]);
  assert.deepEqual([toLights({ icon: 'heart', text: 'x' }), toLights({ text: 'two\nlines ' }), toLights({})], ['icon:heart', 'text:two lines', 'text:']);
});
test('a shake is three hard moves within a second, and counts once', () => {
  const hit = shakes(), hard = { x: 30, y: 0, z: 0 }, still = { x: 0, y: 0, z: 9.8 };
  assert.deepEqual([[still, 0], [hard, 100], [hard, 110], [hard, 250], [hard, 400], [hard, 550], [hard, 5000], [still, 5100]].map(([a, t]) => hit(a, t)), [false, false, false, false, true, false, false, false]);
  assert.deepEqual([loudness([0, 0]), loudness([1, -1]), loudness([])], [0, 100, 0]);
  assert.ok(loudness([0.01, -0.01]) > 20 && loudness([0.01, -0.01]) < 60);
});
test('readings, buttons, shaking, a value of your own, and the lights', () => {
  const { project, errors } = readEventText(`# App Bits

- event text: 3
- extension sensors
- variable log = ""

---

# Screen Home

- Bit: micro:bit; x: 0; y: 0; width: 300; height: 200; pretend: no
- Tilt: phone sensors; x: 0; y: 220; width: 300; height: 200

## Bit pressed
- log = "{log} {Bit.button}"
- Bit.text = "Hi"

## Bit shaken
- log = "{log} shaken"
- Bit.icon = "heart"

## Bit sent
- log = "{log} {Bit.sentName}={Bit.sentValue + 1}"

## Tilt shaken
- log = "{log} {Tilt.tiltX}"
`);
  assert.deepEqual(errors, []);
  assert.equal(project.screens[0].objects[0].instances[0].pretend, false);
  assert.deepEqual(readEventText(eventText(project)).errors, []); assert.match(eventText(project), /Bit: micro:bit;.*pretend: no/);
  const rt = new Runtime(project); rt.start(); const bit = one(rt, 'Bit'), tilt = one(rt, 'Tilt');
  rt.press(bit.id); assert.equal(rt.globals.get('log'), '', 'a tap on it isn’t its button');
  rt.userChange(bit.id, { ready: true }); rt.userChange(bit.id, { set: { temperature: 21, light: 'x', made: 3 } });
  assert.deepEqual([bit.props.ready, bit.props.temperature, bit.props.light, bit.props.made], [true, 21, 0, undefined]);
  rt.userChange(bit.id, { press: 'A' }); assert.equal(bit.props.text, 'Hi');
  rt.userChange(bit.id, { shake: true }); assert.deepEqual([bit.props.icon, bit.props.text], ['heart', '']);
  rt.userChange(bit.id, { sent: { name: 'moisture', value: 512 } });
  rt.userChange(tilt.id, { set: { tiltX: -30 } }); rt.userChange(tilt.id, { shake: true });
  assert.equal(rt.globals.get('log'), ' A shaken moisture=513 -30');
  assert.throws(() => rt.showIcon(bit, 'banana'), /no icon called "banana"/);
});
test('the micro:bit program that’s offered is the one in src, and knows every icon', () => {
  const py = readFileSync(new URL('../src/microbit-program.py', import.meta.url), 'utf8'), hex = readFileSync(new URL('../microbit/1/app-builder-microbit.hex', import.meta.url), 'utf8');
  for (const name of ICONS) assert.ok(py.includes(`'${name}': Image.`), name);
  // the hex keeps the program as it was written, a few bytes a line
  const bytes = hex.split('\n').filter((l) => l.startsWith(':') && l.slice(7, 9) === '00').map((l) => l.trim().slice(9, -2)).join('');
  const words = Buffer.from(bytes, 'hex').toString('latin1');
  for (const part of ["display.scroll(value, wait=False", "send('ready', 1)", 'while True:']) assert.ok(py.includes(part) && words.includes(part), part);
});
test('Cool Room Log: writes readings down, says when it’s too warm, and stops when it’s unplugged', () => {
  const rt = new Runtime(buildTemplate('cool-room')); rt.start(); rt.tick();
  const bit = () => one(rt, 'RoomBit'), rows = () => rt.globals.get('readings'), wait = (s) => { for (let n = 0; n < s; n++) { rt.advance(1000); rt.tick(); } };
  wait(61); assert.equal(rows().length, 0); assert.match(one(rt, 'StateText').props.text, /^Connect/);
  rt.userChange(bit().id, { ready: true }); rt.userChange(bit().id, { set: { temperature: 4 } }); wait(1);
  assert.deepEqual([one(rt, 'NowText').props.text, bit().props.icon], ['# 4°C', 'yes']);
  rt.userChange(bit().id, { set: { temperature: 9 } }); wait(1); assert.match(one(rt, 'StateText').props.text, /Too warm/); assert.equal(bit().props.icon, 'no');
  wait(60); assert.deepEqual([rows().length, rows()[0].degrees, rows()[0].note], [1, 9, 'Too warm']);
  rt.userChange(bit().id, { press: 'A' }); assert.equal(rows()[1].note, 'Checked by someone');
  rt.userChange(bit().id, { ready: false }); wait(120); assert.equal(rows().length, 2);
  assert.deepEqual(rt.problems ?? [], []);
});
