// Pico simulator page: an editor for code.py, Run/Stop, the serial console, the onboard LED and the speed line.
// The pretend Pico runs in a Web Worker (worker.js, inlined by the build as WORKER_SRC); the firmware is a separate file.
import { makeFat12 } from './fat12.js';
import { mountParts } from './parts.js';
import { makeSynth } from './synth.js';

/* global WORKER_SRC, LIB_FILES, FIRMWARE */
const FIRMWARE_URL = 'firmware/' + FIRMWARE.file;
const STORE = 'wp-picosim:code';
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

// ---- Sound: the built-in synth, on unless ?sound=off (a lesson page whose board plays the sound turns it off) ----
const synth = makeSynth();
let soundOn = new URLSearchParams(location.search).get('sound') !== 'off';
function showSound() { ui.sound.textContent = soundOn ? '🔊 Sound on' : '🔇 Sound off'; ui.sound.setAttribute('aria-pressed', String(soundOn)); }
ui.sound.addEventListener('click', () => { soundOn = !soundOn; if (soundOn) synth.wake(); else synth.allOff(); showSound(); });
showSound();
window.picoSim.synth = synth;

// ---- Editor ----
ui.code.value = load() ?? STARTER;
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

function drive(code) {
  const files = { 'code.py': code };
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
    for (let i = 0; i + 3 < m.bytes.length; i += 4) {
      const msg = m.bytes.slice(i + 1, i + 4);
      if (!(m.bytes[i] & 0x0f)) continue;           // empty packet
      midiLog.push({ t: m.t, bytes: msg });
      showMidi(m.t, msg);
      if (soundOn) synth.message(msg);
      window.parent !== window && window.parent.postMessage({ wp: 'midi', bytes: msg, t: m.t }, '*');
    }
  }
}

const MAX_SERIAL = 20000;
function serial(text) {
  const atEnd = ui.serial.scrollTop + ui.serial.clientHeight >= ui.serial.scrollHeight - 4;
  let s = ui.serial.textContent + text.replace(/\x1b\][^\x1b\x07]*(\x1b\\|\x07)/g, '').replace(/\x1b\[[0-9;]*[A-Za-z]/g, '').replace(/\r/g, '');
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
  ui.speed.textContent = `Running at ${avg.toFixed(2)}× a real Pico's speed` + (avg < 0.9 ? ': time.sleep and timed loops run slower here.' : '.');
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
