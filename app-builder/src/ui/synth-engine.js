// Browser Web Audio engine for the Music extension.
// Oscillator synth with a gentle low-pass filter, electronic drums and optional sampled instruments.
import { INSTRUMENT_PRESETS } from '../core/instruments.js';
import { createInstrumentEngine } from './instrument-engine.js';

const ELECTRONIC_DRUMS = {
  35: 'kick', 36: 'kick', 38: 'snare', 39: 'clap', 40: 'snare', 42: 'hat', 44: 'hat', 46: 'open hat',
};
const PERCUSSION_TONES = {
  37: [1700, 0.045, 'square'], 41: [85, 0.3], 43: [110, 0.3], 45: [130, 0.3],
  47: [160, 0.3], 48: [180, 0.3], 50: [210, 0.3], 56: [560, 0.2, 'square'],
  62: [320, 0.18], 63: [290, 0.18], 64: [200, 0.18],
};
const PERCUSSION_NOISE = {
  49: [4500, 0.6], 51: [6500, 0.45], 54: [8000, 0.2],
  57: [4500, 0.6], 59: [6500, 0.45], 69: [5500, 0.09], 70: [5500, 0.09],
};

export function createSynthEngine() {
  let ctx = null, bus = null, noiseBuf = null;
  let wave = 'triangle';
  const held = new Map(); // midiNote -> { osc, gain }
  const instrumentNotes = new Set();
  const heldInstruments = new Map(); // midiNote -> stop(), for one played without samples
  let instruments;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 4200;
    bus = ctx.createGain(); bus.gain.value = 0.35;
    bus.connect(filter); filter.connect(ctx.destination);
    const len = Math.floor(ctx.sampleRate * 0.4);
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }

  const freq = (n) => 440 * Math.pow(2, (n - 69) / 12);

  function stopNote(note) {
    if (!ctx) return;
    const all = note == null || note === '' || note === 0;
    stopInstrument(all ? null : Number(note));
    const t = ctx.currentTime;
    const stopOne = (k) => {
      const v = held.get(k);
      if (!v) return;
      held.delete(k);
      try {
        v.gain.gain.cancelScheduledValues(t);
        v.gain.gain.setValueAtTime(Math.max(0.0001, v.gain.gain.value), t);
        v.gain.gain.linearRampToValueAtTime(0, t + 0.08);
        v.osc.stop(t + 0.1);
      } catch { /* already stopped */ }
    };
    if (all) { for (const k of [...held.keys()]) stopOne(k); }
    else stopOne(Number(note));
  }

  // Letting go of a note. The first tap on a phone starts the sound only as the finger lifts, so that note rings briefly
  function letGo(note) {
    if (ctx?.state === 'suspended') ctx.resume().then(() => setTimeout(() => stopNote(note), 300)).catch(() => {});
    else stopNote(note);
  }

  function stopInstrument(note) {
    instruments?.stopNote(note);
    for (const [n, stop] of [...heldInstruments]) if (note === null || n === note) { heldInstruments.delete(n); stop(); }
  }

  function playNote(note, durSec = 0.4) {
    const c = ensure();
    if (!c) return;
    const n = Math.max(21, Math.min(108, Math.round(Number(note) || 60)));
    stopNote(n);
    const t = c.currentTime;
    const osc = c.createOscillator(), gain = c.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq(n), t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.8, t + 0.01);
    osc.connect(gain); gain.connect(bus);
    osc.start(t);
    if (durSec > 0) {
      const d = Math.min(8, Number(durSec) || 0.4);
      gain.gain.setValueAtTime(0.8, t + d);
      gain.gain.linearRampToValueAtTime(0.0001, t + d + 0.12);
      osc.stop(t + d + 0.15);
    } else {
      held.set(n, { osc, gain });
    }
  }

  function playDrum(kind, level = 1) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const k = String(kind || 'kick').toLowerCase();
    if (k === 'kick') {
      const o = c.createOscillator(), g = c.createGain();
      o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
      g.gain.setValueAtTime(0.95 * level, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.35);
    } else if (k === 'snare') {
      const src = c.createBufferSource(); src.buffer = noiseBuf;
      const fl = c.createBiquadFilter(); fl.type = 'highpass'; fl.frequency.value = 1400;
      const g = c.createGain(); g.gain.setValueAtTime(0.6 * level, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      src.connect(fl); fl.connect(g); g.connect(bus); src.start(t); src.stop(t + 0.2);
    } else if (k === 'clap') {
      const src = c.createBufferSource(); src.buffer = noiseBuf;
      const fl = c.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = 1200;
      const g = c.createGain();
      g.gain.setValueAtTime(0.001, t);
      [0, 0.012, 0.024].forEach((off) => g.gain.setValueAtTime(0.65 * level, t + off));
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      src.connect(fl); fl.connect(g); g.connect(bus); src.start(t); src.stop(t + 0.2);
    } else { // hat
      const src = c.createBufferSource(); src.buffer = noiseBuf;
      const fl = c.createBiquadFilter(); fl.type = 'highpass'; fl.frequency.value = 7000;
      const length = k === 'open hat' ? 0.28 : 0.06;
      const g = c.createGain(); g.gain.setValueAtTime(0.35 * level, t); g.gain.exponentialRampToValueAtTime(0.001, t + length);
      src.connect(fl); fl.connect(g); g.connect(bus); src.start(t); src.stop(t + length + 0.02);
    }
  }

  function playMidiDrum(hit) {
    const c = ensure();
    if (!c) return;
    if (hit.kit === 'acoustic') {
      instruments ??= createInstrumentEngine();
      if (instruments.drum(c, bus, hit)) return;
    }
    const level = hit.velocity / 127;
    const kind = ELECTRONIC_DRUMS[hit.note];
    if (kind) { playDrum(kind, level); return; }
    const t = c.currentTime;
    const gain = c.createGain();
    const noise = PERCUSSION_NOISE[hit.note];
    let voice;
    let duration;
    if (noise) {
      const filter = c.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = noise[0];
      duration = noise[1];
      voice = c.createBufferSource(); voice.buffer = noiseBuf;
      voice.connect(filter); filter.connect(gain);
    } else {
      const [frequency, length, wave = 'sine'] = PERCUSSION_TONES[hit.note] || PERCUSSION_TONES[37];
      duration = length;
      voice = c.createOscillator(); voice.type = wave;
      voice.frequency.setValueAtTime(frequency, t);
      if (wave === 'sine') voice.frequency.exponentialRampToValueAtTime(frequency * 0.65, t + duration);
      voice.connect(gain);
    }
    gain.gain.setValueAtTime(Math.max(0.001, (noise ? 0.35 : 0.55) * level), t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    gain.connect(bus); voice.start(t); voice.stop(t + duration);
  }

  function playInstrument(voice) {
    const c = ensure();
    if (!c) return;
    const hold = !(voice.dur > 0);
    if (hold) stopInstrument(voice.note); // the same note again starts afresh
    if (voice.program !== undefined) {
      instruments ??= createInstrumentEngine();
      if (instruments.play(c, bus, voice)) return;
    }
    const preset = INSTRUMENT_PRESETS[voice.preset];
    const t = c.currentTime;
    const end = t + (hold ? preset.attack : voice.dur);
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = preset.wave;
    osc.frequency.value = freq(voice.note);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(preset.volume, Math.min(t + preset.attack, end));
    const fade = (from) => { gain.gain.linearRampToValueAtTime(0, from + preset.release); osc.stop(from + preset.release); };
    osc.connect(gain); gain.connect(bus);
    instrumentNotes.add(osc);
    osc.onended = () => { instrumentNotes.delete(osc); osc.disconnect(); gain.disconnect(); };
    osc.start(t);
    if (!hold) { gain.gain.setValueAtTime(preset.volume, end); fade(end); return; }
    heldInstruments.set(voice.note, () => {
      const now = c.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.min(1, (now - t) / preset.attack) * preset.volume, now);
      fade(now);
    });
  }

  return {
    handle(cmd, data) {
      if (cmd === 'playNote') playNote(data.note, data.dur);
      else if (cmd === 'playInstrument') playInstrument(data);
      else if (cmd === 'playMidiDrum') playMidiDrum(data);
      else if (cmd === 'stopNote') letGo(data.note);
      else if (cmd === 'playDrum') playDrum(data.drum);
      else if (cmd === 'setWave' && ['sine', 'triangle', 'square', 'sawtooth'].includes(data.wave)) wave = data.wave;
    },
    stopAll() {
      stopNote(null);
      instruments?.stopAll();
      for (const osc of instrumentNotes) osc.stop();
    },
  };
}
