// A small built-in synth so the simulator makes sound on its own: one voice per held note (triangle wave), pitch bend
// (±2 semitones), control 1 vibrato, control 7 volume, and simple drums on channel 10 (General MIDI note numbers:
// 35/36 kick, 38/40 snare, 39 clap, 42/44 closed hi-hat, 46 open hi-hat, toms 41–50, cymbals 49–59).
// The AudioContext is made on the first click (browsers need one).

export function makeSynth() {
  let ctx = null, master = null, noise = null;
  const chans = Array.from({ length: 16 }, () => ({ bend: 0, mod: 0, vol: 1, voices: new Map(), gain: null, lfo: null, depth: null }));

  function wake() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.3; master.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }
  function chan(n) {
    const c = chans[n];
    if (!c.gain) {
      c.gain = ctx.createGain(); c.gain.gain.value = c.vol; c.gain.connect(master);
      c.lfo = ctx.createOscillator(); c.lfo.frequency.value = 5.5; c.depth = ctx.createGain(); c.depth.gain.value = 0;
      c.lfo.connect(c.depth); c.lfo.start();
    }
    return c;
  }

  // ---- Notes ----
  function noteOn(n, note, vel) {
    const c = chan(n), t = ctx.currentTime;
    noteOff(n, note);
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = 'triangle'; osc.frequency.value = 440 * 2 ** ((note - 69) / 12); osc.detune.value = c.bend * 200;
    c.depth.connect(osc.detune);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime((vel / 127) * 0.6, t + 0.005);
    osc.connect(g); g.connect(c.gain); osc.start(t);
    c.voices.set(note, { osc, g });
  }
  function noteOff(n, note) {
    const c = chans[n], v = c.voices.get(note);
    if (!v) return;
    const t = ctx.currentTime;
    v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(v.g.gain.value, t); v.g.gain.linearRampToValueAtTime(0, t + 0.15);
    v.osc.stop(t + 0.2); c.voices.delete(note);
  }

  // ---- Drums (channel 10) ----
  function hit(note, vel) {
    const t = ctx.currentTime, amp = (vel / 127) * chans[9].vol;
    const env = (node, peak, decay) => { const g = ctx.createGain(); g.gain.setValueAtTime(peak * amp, t); g.gain.exponentialRampToValueAtTime(0.001, t + decay); node.connect(g); g.connect(master); return g; };
    const tone = (from, to, decay, peak, type = 'sine') => {
      const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + decay);
      env(o, peak, decay); o.start(t); o.stop(t + decay + 0.05);
    };
    const hiss = (type, freq, decay, peak, at = 0) => {
      const s = ctx.createBufferSource(); s.buffer = noise;
      const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; s.connect(f);
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(peak * amp, t + at + 0.002);
      g.gain.exponentialRampToValueAtTime(0.001, t + at + decay); f.connect(g); g.connect(master);
      s.start(t + at); s.stop(t + at + decay + 0.05);
    };
    if (note === 35 || note === 36) tone(150, 45, 0.3, 1.2);
    else if (note === 38 || note === 40) { hiss('highpass', 1200, 0.18, 0.7); tone(220, 160, 0.1, 0.5, 'triangle'); }
    else if (note === 39) { for (const at of [0, 0.012, 0.024]) hiss('bandpass', 1500, 0.08, 0.8, at); }
    else if (note === 42 || note === 44) hiss('highpass', 7000, 0.05, 0.5);
    else if (note === 46) hiss('highpass', 7000, 0.35, 0.45);
    else if ([41, 43, 45, 47, 48, 50].includes(note)) { const f = 70 + (note - 41) * 18; tone(f * 1.6, f, 0.3, 0.9); }
    else if (note >= 49 && note <= 59) hiss('highpass', 5000, 1.0, 0.35);
    else hiss('bandpass', 2500, 0.04, 0.6);
  }

  // ---- MIDI in ----
  function message([s, a, b]) {
    if (!ctx) return;
    const kind = s >> 4, n = s & 15;
    if (kind === 9 && b > 0) { if (n === 9) hit(a, b); else noteOn(n, a, b); }
    else if (kind === 8 || kind === 9) { if (n !== 9) noteOff(n, a); }
    else if (kind === 14) {
      const c = chan(n); c.bend = ((a | (b << 7)) - 8192) / 8192;
      for (const v of c.voices.values()) v.osc.detune.setTargetAtTime(c.bend * 200, ctx.currentTime, 0.01);
    } else if (kind === 11) {
      const c = chan(n);
      if (a === 1) c.depth.gain.setTargetAtTime((b / 127) * 40, ctx.currentTime, 0.02);
      else if (a === 7) { c.vol = b / 127; c.gain.gain.setTargetAtTime(c.vol, ctx.currentTime, 0.02); }
      else if (a === 120 || a === 123) allOff();
    }
  }
  function allOff() { if (!ctx) return; chans.forEach((c, n) => [...c.voices.keys()].forEach((note) => noteOff(n, note))); }

  return { wake, message, allOff, get running() { return !!ctx && ctx.state === 'running'; } };
}
