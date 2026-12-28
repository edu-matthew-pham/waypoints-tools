// The micro:bit and Phone sensors objects: a button to connect, what the sensors say now, and a pretend one to try an app
// with. A micro:bit talks over its USB cable (Web Serial). The connection belongs to the page, not to the object, so
// it stays while the app moves between screens, and closeSensors() ends it when the app stops.
import { h } from './dom.js';
import { heard, lineReader, loudness, READINGS, SENSORS, shakes, toLights } from '../core/sensors.js';

const PROGRAM = 'microbit/1/app-builder-microbit.hex';
export const programUrl = () => new URL(PROGRAM, location.pathname.startsWith('/app-builder/') && location.protocol !== 'file:' ? new URL('/app-builder/', location.href) : 'https://tools.learningwaypoints.com/app-builder/').href;
const programLink = (words) => h('a', { href: programUrl(), download: 'app-builder-microbit.hex', class: 'sns-link', onclick: (e) => e.stopPropagation() }, words);

// kind → { on: 'real' | 'pretend', now: the last readings, stop, tell }. One of each at most: an app has one micro:bit
const links = new Map();
const views = { microbit: new Set(), phonesensors: new Set() };
const tell = (kind, what) => { const l = links.get(kind); if (what.set && l) Object.assign(l.now, what.set); for (const v of views[kind]) v._hear(what); };
function end(kind, words = '') {
  const l = links.get(kind);
  if (!l) return;
  links.delete(kind);
  l.stop?.();
  for (const v of views[kind]) { v._say(words); v._draw(); }
  tell(kind, { ready: false });
}
export function closeSensors() { for (const kind of [...links.keys()]) end(kind); }

async function connectMicrobit(say, again) {
  if (!navigator.serial) { say('This browser can’t reach a USB micro:bit. Use Chrome, Edge or Firefox on a computer.'); return; }
  let port = again;
  try { port ||= await navigator.serial.requestPort({ filters: [{ usbVendorId: 0x0d28 }] }); } catch (e) {
    say(e?.name === 'NotFoundError' ? 'No micro:bit was chosen. Plug it in with a USB cable, then try again.' : 'The browser doesn’t allow USB on this page. A school’s settings can block it.');
    return;
  }
  say('Connecting…');
  try { await port.open({ baudRate: 115200 }); } catch {
    say('The micro:bit couldn’t be opened. Close anything else that is using it, such as MakeCode, then try again.');
    return;
  }
  links.get('microbit')?.stop?.();
  const lines = lineReader(), words = new TextDecoder(), bytes = new TextEncoder(), writer = port.writable.getWriter();
  let reader = null, open = true, got = false, set = {}, due = 0;
  const flush = () => { clearTimeout(due); due = 0; const s = set; set = {}; if (Object.keys(s).length) { tell('microbit', { set: s }); if (!link.ready) ready(); } };
  // ready once something has come from it, so an app never takes the 0 it starts at for a reading
  const ready = () => { link.ready = true; tell('microbit', { ready: true }); };
  const send = (line) => writer.write(bytes.encode(line + '\n')).catch(() => {});
  const waiting = setTimeout(() => { if (open && !got) for (const v of views.microbit) v._say(['Connected, but nothing is coming from it. ', programLink('Get App Builder’s program'), ' and drag it onto the MICROBIT drive.']); }, 3000);
  const close = async () => {
    if (!open) return;
    open = false; clearTimeout(waiting); clearTimeout(due);
    await reader?.cancel().catch(() => {});
    try { writer.releaseLock(); } catch { /* it has gone */ }
    await port.close().catch(() => {});
  };
  const link = { on: 'real', now: {}, stop: close, send, ready: false };
  links.set('microbit', link);
  say('');
  for (const v of views.microbit) { v._draw(); v._sent = ''; v._lights?.(); }
  send('hello:1');
  try {
    while (open && port.readable) {
      reader = port.readable.getReader();
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          for (const line of lines(words.decode(value, { stream: true }))) {
            const what = heard(line);
            if (!what) continue;
            if (!got) { got = true; clearTimeout(waiting); for (const v of views.microbit) v._say(''); }
            if (what.set) { Object.assign(set, what.set); due ||= setTimeout(flush, 60); } else if (!what.hello) { flush(); tell('microbit', what); } // the readings so far, then what happened
            if (!link.ready && !what.hello && !what.set) ready();
          }
        }
      } catch (e) { if (e?.name === 'NetworkError') break; } finally { reader.releaseLock(); } // anything else, such as a garbled byte, is passed over
    }
  } catch { /* unplugged */ }
  const lost = open && links.get('microbit') === link;
  await close();
  if (!lost) return;
  end('microbit', 'The micro:bit was unplugged. Plug it back in and it carries on.');
  const back = (e) => { if ((e.target === port || e.port === port) && !links.has('microbit')) { stopWaiting(); connectMicrobit((words) => { for (const v of views.microbit) v._say(words); }, port); } }; // the object that connected it may have gone, with its screen
  const stopWaiting = () => { navigator.serial.removeEventListener('connect', back); stopWait = null; };
  stopWait?.(); stopWait = stopWaiting;
  navigator.serial.addEventListener('connect', back);
}
let stopWait = null;

async function connectPhone(say, media) {
  const D = globalThis.DeviceOrientationEvent, M = globalThis.DeviceMotionEvent;
  say('Starting…');
  // an iPhone or iPad asks the person, and only from a tap. Chrome can answer "prompt" and still send readings, so only a no is a no
  for (const E of [D, M]) {
    if (!E?.requestPermission) continue;
    if ((await E.requestPermission().catch(() => 'unsure')) === 'denied') { say('Motion wasn’t allowed. Allow it in the browser’s settings for this page, then try again.'); return; }
  }
  links.get('phonesensors')?.stop?.();
  let set = {}, got = false, sound = null;
  const hit = shakes(), round = Math.round;
  const turned = (e) => {
    if (e.beta === null && e.gamma === null) return;
    got = true;
    Object.assign(set, { tiltX: round(e.gamma || 0), tiltY: round(Math.max(-90, Math.min(90, e.beta || 0))) });
    const north = e.webkitCompassHeading ?? (e.absolute && e.alpha !== null ? 360 - e.alpha : null);
    if (north !== null) set.heading = round(north) % 360;
  };
  const moved = (e) => { const a = e.accelerationIncludingGravity; if (a && a.x !== null && hit(a, performance.now())) tell('phonesensors', { shake: true }); };
  const absolute = 'ondeviceorientationabsolute' in window; // Android gives a true compass here, and tilt too
  const names = absolute ? ['deviceorientationabsolute', 'deviceorientation'] : ['deviceorientation'];
  for (const n of names) addEventListener(n, turned);
  addEventListener('devicemotion', moved);
  if (media.mic() && navigator.mediaDevices?.getUserMedia) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const audio = new AudioContext(), ear = audio.createAnalyser(), samples = new Float32Array(ear.fftSize = 2048);
      audio.createMediaStreamSource(stream).connect(ear);
      sound = { read: () => { ear.getFloatTimeDomainData(samples); return loudness(samples); }, stop: () => { stream.getTracks().forEach((t) => t.stop()); audio.close(); } };
    } catch { /* tilt still works */ }
  }
  const every = setInterval(() => { if (sound) set.sound = sound.read(); const s = set; set = {}; if (Object.keys(s).length) tell('phonesensors', { set: s }); }, 200);
  const stop = () => { clearInterval(every); for (const n of names) removeEventListener(n, turned); removeEventListener('devicemotion', moved); sound?.stop(); };
  await new Promise((ok) => setTimeout(ok, 700));
  if (![...views.phonesensors].some((v) => v.isConnected)) { stop(); return; } // the app stopped while it was asking
  if (!got && !sound) { stop(); say('This device has no motion sensors, as most laptops don’t. Try it on a phone or tablet.'); return; }
  links.set('phonesensors', { on: 'real', now: {}, stop });
  say(got ? '' : 'There are no motion sensors here, so only sound works.');
  setTimeout(() => { if (links.get('phonesensors')?.stop === stop) tell('phonesensors', { ready: true }); }, 250); // after its first readings
  for (const v of views.phonesensors) v._draw();
}

export const sensorUi = (kind, { report, media }) => ({
  make: (design) => {
    const { reads, buttons } = SENSORS[kind], what = kind === 'microbit' ? 'micro:bit' : 'phone';
    const off = design ? true : null, msg = h('p', { class: 'sns-msg', role: 'status' });
    const connect = h('button', { type: 'button', class: 'sns-go', disabled: off, onclick: () => (kind === 'microbit' ? connectMicrobit(say) : connectPhone(say, media)) }, kind === 'microbit' ? 'Connect micro:bit' : 'Start sensors');
    const pretend = h('button', { type: 'button', class: 'sns-small', disabled: off, onclick: () => { stopWait?.(); links.get(kind)?.stop?.(); links.set(kind, { on: 'pretend', now: Object.fromEntries(reads.map((r) => [r, READINGS[r].start])) }); say(''); el._draw(); tell(kind, { set: links.get(kind).now }); tell(kind, { ready: true }); } }, `Pretend ${what}`);
    const stop = h('button', { type: 'button', class: 'sns-small', onclick: () => end(kind) }, 'Stop');
    const state = h('b', { class: 'sns-state' }), top = h('div', { class: 'sns-top' }, state, connect, pretend, stop), body = h('div', { class: 'sns-body' }), lights = h('span', { class: 'sns-lights' });
    const el = h('div', { class: 'sns', role: 'group', 'aria-label': kind === 'microbit' ? 'micro:bit' : 'Phone sensors' }, top, msg, body);
    const say = (words) => msg.replaceChildren(...[words].flat().filter(Boolean));
    el._say = say; el._shown = {};
    el._hear = (heardNow) => { if (heardNow.set) paint(heardNow.set); if (el.isConnected) report(el, heardNow); };
    const paint = (now) => { for (const [k, v] of Object.entries(now)) { const o = el._shown[k]; if (o) o.textContent = `${v}${READINGS[k].unit}`; } };
    el._draw = () => {
      const l = links.get(kind), on = l?.on;
      state.textContent = on === 'pretend' ? `Pretend ${what}` : on ? (kind === 'microbit' ? 'micro:bit connected' : 'Sensors on') : '';
      state.hidden = !on; connect.hidden = !!on; pretend.hidden = !!on || el._pretend === false; stop.hidden = !on;
      el.classList.toggle('on', !!on);
      el._shown = {};
      const row = (r) => {
        const { label, low, high, start } = READINGS[r], out = h('output', { class: 'sns-val' }, on ? `${l.now[r] ?? '–'}${l.now[r] === undefined ? '' : READINGS[r].unit}` : '–');
        el._shown[r] = out;
        // moving a pretend sensor isn't a change to the app itself: it's told as a reading
        const slide = on === 'pretend' ? h('input', { type: 'range', min: low, max: high, value: l.now[r] ?? start, 'aria-label': label, oninput: (e) => { e.stopPropagation(); tell(kind, { set: { [r]: Number(e.target.value) } }); } }) : null;
        return h('div', { class: 'sns-row' }, h('span', {}, label), slide, out);
      };
      const press = (words, told) => h('button', { type: 'button', class: 'sns-small', onclick: () => tell(kind, told) }, words);
      body.replaceChildren(...reads.filter((r) => r !== 'sound' || kind === 'microbit' || design || on !== 'real' || media.mic()).map(row),
        ...(on === 'pretend' ? [h('div', { class: 'sns-press' }, buttons.map((b) => press(b === 'logo' ? 'Logo' : b, { press: b })), press('Shake', { shake: true }), kind === 'microbit' ? lights : null)] : []));
    };
    el._lights = () => {
      const l = links.get(kind), { icon, text } = el._wants || {}, line = toLights({ icon, text });
      lights.textContent = icon || text ? `Lights: ${icon || text}` : '';
      if (el._sent === line || (!l?.send) || (!el._sent && line === 'text:')) return;
      el._sent = line; l.send(line);
    };
    el._draw();
    if (!design) {
      views[kind].add(el);
      queueMicrotask(() => { const l = links.get(kind); if (l && el.isConnected) { report(el, { set: { ...l.now } }); if (l.ready !== false) report(el, { ready: true }); } }); // already connected, on another screen
    }
    return el;
  },
  write: (el, p) => {
    if (el._pretend !== p.pretend) { el._pretend = p.pretend; el._draw(); }
    if (kind === 'microbit') { el._wants = { icon: p.icon, text: p.text }; el._lights(); }
  },
  read: (t) => (t.classList?.contains('sns') ? t._value : undefined),
  destroy: (el) => { views[kind].delete(el); },
});
