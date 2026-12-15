// The pretend Pico: rp2040js runs real CircuitPython in this Web Worker.
// Messages in:  { type: 'start', uf2, fat }   boot from the firmware and drive image (ArrayBuffers)
//               { type: 'run', fat }           Ctrl-C, put the new drive in, Ctrl-D (CircuitPython reloads code.py)
//               { type: 'stop' }               Ctrl-C
//               { type: 'serial', text }       type into the serial console (the REPL)
//               { type: 'input', ... }         parts: { wire: [parts] } (parts.js layouts) | { button: pin, down }
//                                               | { key: [part, row, col], down } | { adc: [channel, 0..4095] }
// Messages out: { type: 'serial', text } | { type: 'led', on } | { type: 'midi', bytes, t } (t: Pico time in ms)
//               { type: 'speed', ratio, t } | { type: 'running' } (the student's code.py is about to start)
import { Simulator, USBCDC } from 'rp2040js';
import { bootromB1 } from './vendor/bootrom.js';

const post = (m) => self.postMessage(m);
const FAT_AT = 0x100000;              // CIRCUITPY lives in the second megabyte of the Pico's flash
const LED = 25, MIDI_ENDPOINT = 5;

let sim = null, mcu = null, cdc = null, connected = false;
let idle = false, repl = false, tail = '', waiting = null;   // serial state, and a drive waiting to go in
const pending = [];                    // bytes typed before USB serial connected
let parts = [];                        // the layout's parts (parts.js); keypads are read from here
let watched = [];                      // every pin a part touches
const buttons = new Set();             // pins held low by a pressed button
const keys = new Set();                // 'part,row,col' of pressed keypad keys

function nowMs() { return sim.clock.nanos / 1e6; }

// Boots from an empty drive first: anything code.py printed before USB serial connected would be lost, so the
// student's drive goes in once it has (the same Ctrl-C, swap, Ctrl-D as a re-run).
function start(uf2, blank, fat, wire) {
  sim = new Simulator(); mcu = sim.rp2040;
  mcu.loadBootrom(bootromB1);
  mcu.logger = { debug() {}, info() {}, warn() {}, error(tag, msg) { console.error(tag, msg); } };
  loadUF2(new Uint8Array(uf2));
  mcu.flash.set(new Uint8Array(blank), FAT_AT);

  cdc = new USBCDC(mcu.usbCtrl);
  waiting = fat;                             // goes in once the empty boot is idle (step() on serial output)
  cdc.onDeviceConnected = () => { connected = true; for (const b of pending.splice(0)) cdc.sendSerialByte(b); };
  const dec = new TextDecoder();
  cdc.onSerialData = (v) => {
    const text = dec.decode(v, { stream: true });
    tail = (tail + text).slice(-80);
    idle = /Use CTRL-D to reload\.\s*$/.test(tail);
    repl = />>> $/.test(tail);
    post({ type: 'serial', text });
    if (waiting) step();
  };
  const write = mcu.usbCtrl.onEndpointWrite;
  mcu.usbCtrl.onEndpointWrite = (ep, buf) => { write(ep, buf); if (ep === MIDI_ENDPOINT) post({ type: 'midi', bytes: Array.from(buf), t: nowMs() }); };

  let led = false;
  mcu.gpio[LED].addListener(() => { const on = mcu.gpio[LED].outputEnable && mcu.gpio[LED].outputValue; if (on !== led) { led = on; post({ type: 'led', on }); } });

  rewire(wire || []);
  setInterval(settle, 5);
  mcu.adc.channelValues[0] = 2048; mcu.adc.channelValues[1] = 2048;   // stick in the middle

  let wall = performance.now(), t = 0;   // speed: Pico time per real time over the last second (at most 1)
  setInterval(() => { const w = performance.now(), s = nowMs(); post({ type: 'speed', ratio: (s - t) / (w - wall), t: s }); wall = w; t = s; }, 1000);

  // CircuitPython 9+ reads the BOOTSEL button at boot by watching the flash chip-select (QSPI SS) pin, which
  // rp2040js leaves reading low, so it waited for ever. Read it high: BOOTSEL not pressed.
  Object.defineProperty(mcu.qspi[1], 'inputValue', { get: () => true });

  mcu.core.PC = 0x10000000;
  wall0 = performance.now();
  runLoop();
}

// Our own run loop (rp2040js's Simulator.execute runs as fast as it can). Newer CircuitPython sleeps the core while
// it waits (time.sleep), and rp2040js then skips straight to the next timer, so time.sleep would take no real time
// and music would rush. Here Pico time may not run ahead of real time: a sleeping core waits for the clock. When the
// emulator falls behind (busy code on a slow computer), sleeps catch up, up to MAX_BEHIND, so timed loops keep
// their tempo when there is spare time.
const CYCLE_NS = 1e9 / 125e6, CHUNK = 200000, MAX_BEHIND = 250e6;   // ns
let wall0 = 0;
const yieldNow = (() => { const ch = new MessageChannel(); ch.port1.onmessage = () => runLoop(); return () => ch.port2.postMessage(0); })();
function runLoop() {
  const { clock } = sim, { core } = mcu;
  const now = performance.now();
  let target = (now - wall0) * 1e6;
  if (clock.nanos < target - MAX_BEHIND) { wall0 = now - (clock.nanos + MAX_BEHIND) / 1e6; target = clock.nanos + MAX_BEHIND; }
  for (let i = 0; i < CHUNK && clock.nanos < target; i++) {
    if (core.waiting) {
      const jump = Math.min(clock.nanosToNextAlarm, target - clock.nanos);
      clock.tick(jump); i += jump / CYCLE_NS;
    } else clock.tick(core.executeInstruction() * CYCLE_NS);
  }
  if (clock.nanos >= target) setTimeout(runLoop, Math.max(1, (clock.nanos - target) / 1e6)); else yieldNow();
}

function loadUF2(uf2) {
  for (let o = 0; o + 512 <= uf2.length; o += 512) {
    const v = new DataView(uf2.buffer, uf2.byteOffset + o, 512);
    if (v.getUint32(0, true) !== 0x0a324655) continue;   // "UF2\n"
    const addr = v.getUint32(12, true), size = v.getUint32(16, true);
    mcu.flash.set(uf2.subarray(o + 32, o + 32 + size), addr - 0x10000000);
  }
}

// Pin glue. A button joins its pin to ground; a keypad key joins its row and column pins, so a pin the program
// drives low pulls the other one low too. Everything else reads its pull-up or pull-down.
const unlisten = [];
function rewire(list) {
  parts = list; buttons.clear(); keys.clear();
  for (const u of unlisten.splice(0)) u();
  const pins = new Set();
  for (const p of parts) {
    if (p.type === 'buttons') p.pins.forEach((x) => pins.add(x));
    if (p.type === 'keypad') [...p.rows, ...p.cols].forEach((x) => pins.add(x));
    if (p.type === 'stick') pins.add(p.press);
    if (p.type === 'pedal') pins.add(p.pin);
  }
  watched = [...pins];
  for (const i of watched) unlisten.push(mcu.gpio[i].addListener(settle));
  settle();
}
function settle() {
  const pin = (i) => mcu.gpio[i];
  const pulled = (i) => !(pin(i).pulldownEnabled && !pin(i).pullupEnabled);
  for (const i of watched) {
    if (pin(i).outputEnable) continue;
    let v = pulled(i);
    if (buttons.has(i)) v = false;
    for (const k of keys) {
      const [n, r, c] = k.split(',').map(Number), p = parts[n];
      if (!p || p.type !== 'keypad') continue;
      const other = i === p.rows[r] ? p.cols[c] : i === p.cols[c] ? p.rows[r] : -1;
      if (other >= 0 && pin(other).outputEnable) v = v && pin(other).outputValue;
    }
    if (pin(i).rawInputValue !== v) pin(i).setInputValue(v);
  }
}

// A new drive goes in at the REPL (">>> "), then Ctrl-D reloads code.py from it. CircuitPython's filesystem keeps one
// sector cached across a reload, so a swap straight away re-ran the old code.py when that sector was the root folder.
// So at the REPL we first list /lib, whose folder sector is the same in every drive (fat12.js lays lib out before
// code.py), and swap after that. Checked in Node with CircuitPython 7.0 (10 Dec 2026).
// The way in: Ctrl-C stops a running code.py, Ctrl-C at "Press any key" opens the REPL.
const EVICT = "import os;os.listdir('/lib')\r";
let evicting = false;
function runDrive(fat) { waiting = fat; evicting = false; step(true); }
function step(first) {
  if (repl && evicting) {
    mcu.flash.set(new Uint8Array(waiting), FAT_AT); waiting = null; evicting = idle = repl = false; tail = '';
    post({ type: 'running' });
    typeBytes([4]);
  } else if (repl) { evicting = true; tail = ''; repl = false; typeBytes(new TextEncoder().encode(EVICT)); }
  else if (idle || first) typeBytes([3]);
}

function typeBytes(bytes) { for (const b of bytes) connected ? cdc.sendSerialByte(b) : pending.push(b); }

self.onmessage = (e) => {
  const m = e.data;
  if (m.type === 'start') start(m.uf2, m.blank, m.fat, m.wire);
  else if (m.type === 'run') runDrive(m.fat);
  else if (m.type === 'stop') typeBytes([3]);
  else if (m.type === 'serial') typeBytes(new TextEncoder().encode(m.text));
  else if (m.type === 'input') {
    if (m.wire) return rewire(m.wire);
    if (m.button !== undefined) { const n = Number(String(m.button).replace(/\D/g, '')); m.down ? buttons.add(n) : buttons.delete(n); }
    if (m.key) { const k = m.key.join(','); m.down ? keys.add(k) : keys.delete(k); }
    if (m.adc) mcu.adc.channelValues[m.adc[0]] = m.adc[1];
    settle();
  }
};
