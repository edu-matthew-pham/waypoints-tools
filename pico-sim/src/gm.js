// General MIDI sound: SpessaSynth (Apache-2.0) playing GeneralUser GS 2.0.3 (S. Christian Collins), cut into one small
// SoundFont 3 file per program by @dsebastien/music-notation-sounds (sound/generaluser/). Each instrument loads the
// first time a channel needs it (a program change, or a first note); channel 10 loads the drum kit. The piano starts
// loading when sound wakes. Until an instrument has loaded (or if loading fails, or the AudioWorklet
// can't start), the simple synth plays that channel's notes, so there is always sound.
// Same interface as synth.js: wake, message, allOff, running.
import { WorkletSynthesizer } from 'spessasynth_lib';

const BASE = 'sound/';

export function makeGmSynth(simple) {
  let ctx = null, synth = null, ready = null, index = null;
  const program = new Array(16).fill(0);
  const state = new Map();                // 'drums' | '<program>' -> 'loading' | 'ready' | 'failed'
  const viaSimple = new Set();            // 'ch,note' started on the simple synth (their note-offs go there too)
  const loads = [];                       // { file, bytes, ms }, for tests and the report

  function wake() {
    simple.wake();
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return true;
    ctx = new AC();
    ready = (async () => {
      await ctx.audioWorklet.addModule(BASE + 'spessasynth_processor.min.js');
      synth = new WorkletSynthesizer(ctx);
      await synth.isReady;
      synth.connect(ctx.destination);
      index = await (await fetch(BASE + 'generaluser/index.json')).json();
      return true;
    })().catch((e) => { console.warn('General MIDI sound unavailable, using the simple synth:', e); return false; });
    need('0');                            // the piano now; the drums (700 KB) on the first channel 10 note
    return true;
  }

  const keyOf = (ch) => (ch === 9 ? 'drums' : String(program[ch]));
  function need(key) {
    if (state.has(key)) return;
    state.set(key, 'loading');
    (async () => {
      if (!(await ready)) throw new Error('no synth');
      const file = key === 'drums' ? 'drums.sf3' : index.programs[key]?.file;
      if (!file) throw new Error('no file for program ' + key);
      const t0 = performance.now();
      const buf = await (await fetch(BASE + 'generaluser/' + file)).arrayBuffer();
      const bytes = buf.byteLength;       // addSoundBank hands the buffer to the audio thread (it reads 0 after)
      await synth.soundBankManager.addSoundBank(buf, key);
      loads.push({ file, bytes, ms: Math.round(performance.now() - t0) });
      for (let ch = 0; ch < 16; ch++) if (ch !== 9 && keyOf(ch) === key) synth.programChange(ch, program[ch]);   // re-pick now it exists
      state.set(key, 'ready');
    })().catch((e) => { console.warn('Could not load sound', key, e); state.set(key, 'failed'); });
  }

  function message(bytes) {
    const [s, a, b] = bytes, kind = s >> 4, ch = s & 15;
    if (!ctx) return simple.message(bytes);
    if (kind === 12) {                    // program change: load it, tell both synths
      program[ch] = a; need(keyOf(ch));
      if (synth) synth.sendMessage(bytes);
      return simple.message(bytes);
    }
    if (kind === 9 && b > 0) {
      const key = keyOf(ch); need(key);
      if (synth && state.get(key) === 'ready') return synth.sendMessage(bytes);
      viaSimple.add(ch + ',' + a); return simple.message(bytes);
    }
    if (kind === 8 || kind === 9) {
      if (viaSimple.delete(ch + ',' + a)) return simple.message(bytes);
      if (synth) synth.sendMessage(bytes);
      return;
    }
    simple.message(bytes);                // pitch bend and controls: both, so a note on either follows them
    if (synth) synth.sendMessage(bytes);
  }

  function allOff() {
    simple.allOff(); viaSimple.clear();
    if (synth) for (let ch = 0; ch < 16; ch++) synth.sendMessage([0xb0 | ch, 123, 0]);
  }

  return {
    wake, message, allOff, loads,
    get running() { return !!ctx && ctx.state === 'running'; },
    get status() { return { synth: !!synth, sounds: Object.fromEntries(state) }; },
  };
}
