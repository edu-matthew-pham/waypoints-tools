// Renders a run's MIDI log (window.picoSim.midiLog: [{ t: Pico ms, bytes }]) to a WAV file with General MIDI sounds,
// at the Pico's own timing, so a clip plays at the right tempo however slowly the simulator ran.
//   node tools/render-log.mjs log.json out.wav [tail seconds, default 2]
import { readFileSync, writeFileSync } from 'node:fs';
import { SpessaSynthProcessor, SoundBankLoader } from 'spessasynth_core';

const [, , logFile, outFile, tailArg] = process.argv;
if (!logFile || !outFile) { console.error('node tools/render-log.mjs log.json out.wav'); process.exit(1); }
const log = JSON.parse(readFileSync(logFile, 'utf8'));
const dir = new URL('../sound/generaluser/', import.meta.url);
const index = JSON.parse(readFileSync(new URL('index.json', dir), 'utf8'));
const RATE = 44100, BLOCK = 128, TAIL = Number(tailArg ?? 2);

const synth = new SpessaSynthProcessor(RATE, { enableEventSystem: false });
await synth.ready;
// Only the sounds the log uses: drums for channel 10, and every program a channel plays (program 0 by default).
const files = new Set(['p000.sf3']);
for (const { bytes: [s, a] } of log) {
  if ((s & 0x0f) === 9 && s >> 4 === 9) files.add('drums.sf3');
  if (s >> 4 === 12) files.add(index.programs[a].file);
}
for (const f of files) {
  const buf = readFileSync(new URL(f, dir));
  synth.soundBankManager.addSoundBank(SoundBankLoader.fromArrayBuffer(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)), f);
}
await synth.ready;

const t0 = log.length ? log[0].t : 0;
const end = (log.length ? log.at(-1).t - t0 : 0) / 1000 + TAIL;
const total = Math.ceil((end * RATE) / BLOCK) * BLOCK;
const L = new Float32Array(total), R = new Float32Array(total);
let next = 0;
for (let at = 0; at < total; at += BLOCK) {
  const now = (at / RATE) * 1000;
  while (next < log.length && log[next].t - t0 <= now) synth.processMessage(log[next++].bytes);
  synth.process(L, R, at, BLOCK);
}

// 16-bit stereo WAV
const data = Buffer.alloc(total * 4);
for (let i = 0; i < total; i++) {
  data.writeInt16LE(Math.max(-1, Math.min(1, L[i])) * 32767 | 0, i * 4);
  data.writeInt16LE(Math.max(-1, Math.min(1, R[i])) * 32767 | 0, i * 4 + 2);
}
const head = Buffer.alloc(44);
head.write('RIFF', 0); head.writeUInt32LE(36 + data.length, 4); head.write('WAVEfmt ', 8);
head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22); head.writeUInt32LE(RATE, 24);
head.writeUInt32LE(RATE * 4, 28); head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(data.length, 40);
writeFileSync(outFile, Buffer.concat([head, data]));
console.log(`${outFile}: ${end.toFixed(1)} s, ${log.length} messages, sounds ${[...files].join(', ')}`);
