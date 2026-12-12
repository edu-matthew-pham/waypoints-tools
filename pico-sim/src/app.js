// Pico simulator page: an editor for code.py, Run/Stop, the serial console, the onboard LED and the speed line.
// The pretend Pico runs in a Web Worker (worker.js, inlined by the build as WORKER_SRC); the firmware is a separate file.
import { makeFat12 } from './fat12.js';
import { mountParts } from './parts.js';
import { makeSynth } from './synth.js';
import { makeGmSynth } from './gm.js';

/* global WORKER_SRC, LIB_FILES, FIRMWARE */
const FIRMWARE_URL = 'firmware/' + FIRMWARE.file;
// Embedding (a lesson's board): ?key=<step> keeps the code per step; ?embed=1 trims the header. The page around it
// may send { wp: 'picosim-starter', code } (the step's program): it fills the editor when this step has no saved
// code, and Reset brings it back. On load the simulator posts { wp: 'picosim-hello' } so the page knows to send it.
const Q = new URLSearchParams(location.search);
const KEY = (Q.get('key') || '').replace(/[^\w.:-]/g, '').slice(0, 120);
const STORE = 'wp-picosim:code' + (KEY ? ':' + KEY : '');
if (Q.get('embed') === '1') document.documentElement.classList.add('embed');
const STARTER = `import time
import board
import digitalio

led = digitalio.DigitalInOut(board.LED)
led.direction = digitalio.Direction.OUTPUT

print("Hello from the pretend Pico")
while True:
    led.value = not led.value
    time.sleep(0.5)
`;

const $ = (id) => document.getElementById(id);
const ui = {
  code: $('code'), run: $('run'), stop: $('stop'), status: $('status'), led: $('led'),
  speed: $('speed'), serial: $('serial'), typed: $('typed'), midi: $('midi'), fw: $('fw'), sound: $('sound'),
};
ui.fw.textContent = 'CircuitPython ' + FIRMWARE.version;

let worker = null, booted = false, started = false, firmware = null, preboot = '';
const midiLog = [];          // { t (Pico ms), bytes } for every MIDI packet this run: replayable at the right tempo
window.picoSim = { midiLog, send: (m) => worker && worker.postMessage(m) };
const parts = mountParts($('parts'), (m) => worker && worker.postMessage({ type: 'input', ...m }));
window.picoSim.parts = parts;

// ---- Sound: General MIDI instruments (gm.js, the simple synth until they load), on unless ?sound=off (a lesson page whose board plays the sound turns it off) ----
const synth = makeGmSynth(makeSynth());
let soundOn = new URLSearchParams(location.search).get('sound') !== 'off';
function showSound() { ui.sound.textContent = soundOn ? '🔊 Sound on' : '🔇 Sound off'; ui.sound.setAttribute('aria-pressed', String(soundOn)); }
ui.sound.addEventListener('click', () => { soundOn = !soundOn; if (soundOn) synth.wake(); else synth.allOff(); showSound(); });
showSound();
window.picoSim.synth = synth;

// ---- Editor ----
let starter = STARTER;
ui.code.value = load() ?? STARTER;
const resetB = $('reset');
resetB.addEventListener('click', () => {
  if (ui.code.value !== starter && !confirm('Put the starting program back? Your changes in this editor will be lost.')) return;
  ui.code.value = starter; save(starter);
});
addEventListener('message', (e) => {
  const m = e.data;
  if (!m || m.wp !== 'picosim-starter' || typeof m.code !== 'string' || e.source !== window.parent) return;
  const saved = load();
  if (saved === null || saved === starter) ui.code.value = m.code;
  starter = m.code;
});
if (window.parent !== window) window.parent.postMessage({ wp: 'picosim-hello', key: KEY }, '*');
// ?starter=<path from the site root>.py: the program to start from (same site only), used the same way.
const STARTER_PATH = Q.get('starter') || '';
if (/^[\w./-]+\.py$/.test(STARTER_PATH) && !STARTER_PATH.includes('..')) {
  fetch(new URL('../' + STARTER_PATH, location.href), { cache: 'no-cache' }).then((r) => (r.ok ? r.text() : null)).then((code) => {
    if (code === null) return;
    const saved = load();
    if (saved === null || saved === starter) ui.code.value = code;
    starter = code;
  }).catch(() => {});
}
ui.code.addEventListener('input', () => save(ui.code.value));
ui.code.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); }
  else if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); insert('    '); }
  else if (e.key === 'Enter') {          // keep the indent, and add one after a colon
    const before = ui.code.value.slice(0, ui.code.selectionStart);
    const line = before.slice(before.lastIndexOf('\n') + 1);
    const indent = line.match(/^\s*/)[0] + (/:\s*$/.test(line) ? '    ' : '');
    e.preventDefault(); insert('\n' + indent);
  }
});
function insert(text) { ui.code.setRangeText(text, ui.code.selectionStart, ui.code.selectionEnd, 'end'); save(ui.code.value); }
function load() { try { return localStorage.getItem(STORE); } catch { return null; } }
function save(v) { try { localStorage.setItem(STORE, v); } catch { /* storage off: work stays in the page */ } }

// ---- Run and stop ----
ui.run.addEventListener('click', run);
ui.stop.addEventListener('click', () => { synth.allOff(); if (worker) { worker.postMessage({ type: 'stop' }); setStatus('Stopped. Press Run to start again.'); } });

async function run() {
  await withReady;
  if (soundOn) synth.wake();
  synth.allOff();
  const fat = drive(ui.code.value);
  midiLog.length = 0; ui.midi.textContent = '';
  booted = started = false; preboot = '';
  if (!worker) {
    setStatus('Loading CircuitPython…'); ui.run.disabled = true;
    try { firmware = firmware || await (await fetch(FIRMWARE_URL)).arrayBuffer(); }
    catch { setStatus('Could not load the CircuitPython firmware.'); ui.run.disabled = false; return; }
    worker = new Worker(URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' })));
    worker.onmessage = onMessage;
    worker.onerror = (e) => setStatus('The pretend Pico stopped: ' + (e.message || 'error'));
    const blank = drive('');            // same layout, empty code.py: the real one goes in once serial is connected
    worker.postMessage({ type: 'start', uf2: firmware.slice(0), blank: blank.buffer, fat: fat.buffer, wire: parts.parts() }, [blank.buffer, fat.buffer]);
    setStatus('Starting the pretend Pico…');
  } else {
    if (ui.serial.textContent) serial('\n— Run —\n');
    worker.postMessage({ type: 'run', fat: fat.buffer }, [fat.buffer]);
    setStatus('Running');
  }
  ui.run.disabled = false; ui.stop.disabled = false;
}

// ?with=<path from the site root>.py (repeatable): more files beside code.py on the drive, by their own name (a
// module such as grid.py). Not editable here; shown under the editor.
const WITH = {};
const withPaths = Q.getAll('with').filter((p) => /^[\w./-]+\.py$/.test(p) && !p.includes('..'));
const withReady = Promise.all(withPaths.map((p) => fetch(new URL('../' + p, location.href), { cache: 'no-cache' })
  .then((r) => (r.ok ? r.text() : null)).then((t) => { const name = p.split('/').pop(); if (t !== null && name !== 'code.py') WITH[name] = t; })
  .catch(() => {}))).then(() => {
  const names = Object.keys(WITH);
  if (names.length) $('also').textContent = 'Also on the drive: ' + names.join(', ') + ' (from the lesson).';
});

function drive(code) {
  const files = { 'code.py': code, ...WITH };
  for (const [name, text] of Object.entries(LIB_FILES)) files['lib/' + name] = text;
  return makeFat12(files);
}

// ---- Messages from the pretend Pico ----
function onMessage(e) {
  const m = e.data;
  if (m.type === 'serial') {
    if (booted) return serial(m.text);
    // Hide the empty first boot's chatter: show from the first "code.py output:" after the student's drive went in.
    if (!started) return;
    preboot += m.text;
    const at = preboot.indexOf('code.py output:');
    if (at >= 0) { booted = true; setStatus('Running'); serial(preboot.slice(at + 'code.py output:'.length).replace(/^\s*\n/, '')); preboot = ''; }
  }
  else if (m.type === 'running') started = true;
  else if (m.type === 'led') ui.led.classList.toggle('on', m.on);
  else if (m.type === 'speed') showSpeed(m.ratio);
  else if (m.type === 'midi') {
    for (const msg of midiParse(m.bytes)) {
      midiLog.push({ t: m.t, bytes: msg });
      showMidi(m.t, msg);
      if (soundOn) synth.message(msg);
      window.parent !== window && window.parent.postMessage({ wp: 'midi', bytes: msg, t: m.t }, '*');
    }
  }
}

// USB-MIDI packets carry 1–3 bytes each (the low half of the first byte says what kind). CircuitPython 7 sent a
// program change as two one-byte packets, so the bytes are joined back into whole messages here, with running status.
const CIN_LEN = { 0x2: 2, 0x3: 3, 0x4: 3, 0x5: 1, 0x6: 2, 0x7: 3, 0x8: 3, 0x9: 3, 0xa: 3, 0xb: 3, 0xc: 2, 0xd: 2, 0xe: 3, 0xf: 1 };
const parser = { status: 0, data: [] };
function midiParse(packets) {
  const out = [];
  for (let i = 0; i + 3 < packets.length; i += 4) {
    const n = CIN_LEN[packets[i] & 0x0f] || 0;
    for (const byte of packets.slice(i + 1, i + 1 + n)) {
      if (byte >= 0xf8) continue;                         // real-time bytes (clock, start, stop): not shown
      if (byte & 0x80) { parser.status = byte >= 0xf0 ? 0 : byte; parser.data = []; continue; }
      if (!parser.status) continue;                       // system messages: skipped
      parser.data.push(byte);
      const need = (parser.status & 0xe0) === 0xc0 ? 1 : 2;   // program change and channel pressure: one data byte
      if (parser.data.length === need) { out.push([parser.status, parser.data[0], need === 2 ? parser.data[1] : 0]); parser.data = []; }
    }
  }
  return out;
}

const MAX_SERIAL = 20000;
// Terminal codes (CircuitPython 8+ sets the window title with ESC ] … ESC \) can arrive split across USB packets, so a
// started code is held back until it ends.
let pendingEsc = '';
function serial(text) {
  const atEnd = ui.serial.scrollTop + ui.serial.clientHeight >= ui.serial.scrollHeight - 4;
  text = pendingEsc + text; pendingEsc = '';
  text = text.replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g, '').replace(/\x1b\[[0-9;]*[A-Za-z]/g, '');
  const cut = text.lastIndexOf('\x1b');
  if (cut >= 0 && text.length - cut < 200) { pendingEsc = text.slice(cut); text = text.slice(0, cut); }
  let s = ui.serial.textContent + text.replace(/\x1b/g, '').replace(/\r/g, '');
  if (s.length > MAX_SERIAL) s = s.slice(-MAX_SERIAL);
  ui.serial.textContent = s;
  if (atEnd) ui.serial.scrollTop = ui.serial.scrollHeight;
}
ui.typed.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || !worker) return;
  worker.postMessage({ type: 'serial', text: ui.typed.value + '\r' }); ui.typed.value = '';
});

const ratios = [];
function showSpeed(r) {
  if (!(r > 0)) return;
  ratios.push(r); if (ratios.length > 5) ratios.shift();
  const avg = ratios.reduce((a, b) => a + b, 0) / ratios.length;
  ui.speed.textContent = avg >= 0.95 ? 'Keeping up with a real Pico.'
    : `Running at ${avg.toFixed(2)}× a real Pico's speed: busy code runs slower here.`;
}

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
function showMidi(t, [s, a, b]) {
  const kind = s >> 4, ch = (s & 15) + 1;
  const note = (n) => NAMES[n % 12] + (Math.floor(n / 12) - 1) + ' (' + n + ')';
  const text = kind === 9 && b ? `note on ${note(a)} velocity ${b}` : kind === 8 || kind === 9 ? `note off ${note(a)}`
    : kind === 11 ? `control ${a} = ${b}` : kind === 14 ? `pitch bend ${a | (b << 7)}` : kind === 12 ? `program ${a + 1}` : `${s} ${a} ${b}`;
  const li = document.createElement('li');
  li.textContent = `${(t / 1000).toFixed(2)} s  ch ${ch}  ${text}`;
  ui.midi.prepend(li);
  while (ui.midi.children.length > 30) ui.midi.lastChild.remove();
}

function setStatus(s) { ui.status.textContent = s; }
