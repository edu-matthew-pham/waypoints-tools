/* Jam Pad (prototype): a loop grid, a keyboard you play over it (laptop keys, mouse or MIDI), sounds and a recorder.
   Uses the lessons' words: wave, attack, release, volume, key, note numbers, beats, tempo.
   Some starter loops come with a melody that lights up on the piano (the guide). Each MIDI instrument is its own
   player, with a card, colour and sound, and can take over the loop's bass or all its notes.
   The grid comes from the sequencer board widget; MIDI in is web-helpers/midi.js unchanged; the .mid writer is the
   midi board widget's. Everything stays in this browser (localStorage); nothing is sent anywhere. */
(function () {
  'use strict';

  // ---------- Music basics ----------
  var SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], pentatonic: [0, 2, 4, 7, 9] };
  var NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  var DRUMS = [{ id: 'hat', label: 'Hi-hat', gm: 42 }, { id: 'snare', label: 'Snare', gm: 38 }, { id: 'kick', label: 'Kick drum', gm: 36 }];
  var ROWS = 10;
  var noteName = function (n) { return NAMES[n % 12] + (Math.floor(n / 12) - 1); };
  var freq = function (n) { return 440 * Math.pow(2, (n - 69) / 12); };
  var isBlack = function (n) { return NAMES[n % 12].length > 1; };

  var PRESETS = {
    'Soft bells': { wave: 'sine', attack: 0.01, release: 1.2, volume: 0.55 },
    'Pluck': { wave: 'triangle', attack: 0.005, release: 0.35, volume: 0.6 },
    'Organ': { wave: 'square', attack: 0.03, release: 0.15, volume: 0.22 },
    'Pad': { wave: 'sawtooth', attack: 0.6, release: 1.6, volume: 0.18 },
    'Chip': { wave: 'square', attack: 0.005, release: 0.08, volume: 0.25 },
  };
  // General MIDI instruments (SpessaSynth + GeneralUser GS 2.0.3 in ../pico-sim/sound/).
  // Each lists a fallback synth preset played until its .sf3 has loaded (or if AudioWorklet is unavailable).
  var GM_INSTRUMENTS = [
    { id: 'gm:0', program: 0, name: 'Piano', fallback: 'Soft bells' },
    { id: 'gm:4', program: 4, name: 'Electric piano', fallback: 'Soft bells' },
    { id: 'gm:12', program: 12, name: 'Marimba', fallback: 'Pluck' },
    { id: 'gm:16', program: 16, name: 'Organ', fallback: 'Organ' },
    { id: 'gm:24', program: 24, name: 'Acoustic guitar', fallback: 'Pluck' },
    { id: 'gm:27', program: 27, name: 'Electric guitar', fallback: 'Pluck' },
    { id: 'gm:32', program: 32, name: 'Acoustic bass', fallback: 'Pluck' },
    { id: 'gm:33', program: 33, name: 'Electric bass', fallback: 'Pluck' },
    { id: 'gm:40', program: 40, name: 'Violin', fallback: 'Pad' },
    { id: 'gm:41', program: 41, name: 'Viola', fallback: 'Pad' },
    { id: 'gm:42', program: 42, name: 'Cello', fallback: 'Pad' },
    { id: 'gm:43', program: 43, name: 'Double bass', fallback: 'Pluck' },
    { id: 'gm:46', program: 46, name: 'Harp', fallback: 'Pluck' },
    { id: 'gm:48', program: 48, name: 'Strings', fallback: 'Pad' },
    { id: 'gm:73', program: 73, name: 'Flute', fallback: 'Soft bells' },
    { id: 'gm:80', program: 80, name: 'Synth lead', fallback: 'Chip' },
    { id: 'gm:88', program: 88, name: 'Synth pad', fallback: 'Pad' },
  ];
  var GM_MAP = {};
  GM_INSTRUMENTS.forEach(function (g) { GM_MAP[g.id] = g; });
  var SYNTH_TO_GM = { 'Soft bells': 11, 'Pluck': 24, 'Organ': 16, 'Pad': 88, 'Chip': 80 };
  var DRUM_KIND_GM = { kick: 36, snare: 38, hat: 42, ohat: 46, clap: 39, tom: 45, conga: 64, crash: 49, ride: 51, rim: 37, cowbell: 56, shaker: 70, tamb: 54 };
  function gmById(id) { return GM_MAP[id] || null; }
  function isGm(id) { return !!GM_MAP[id]; }
  function gmProgramForSound(id) {
    if (GM_MAP[id]) return GM_MAP[id].program;
    if (SYNTH_TO_GM[id] !== undefined) return SYNTH_TO_GM[id];
    return 80;
  }

  // Starter loops: cells are "beat:row" (row 0 the bottom note), drums are "beat:kick|snare|hat".
  function cells(list) { var o = {}; list.forEach(function (k) { o[k] = true; }); return o; }
  function every(n, from, step, kind) { var a = []; for (var b = from; b < n; b += step) a.push(b + ':' + kind); return a; }
  var STARTERS = {
    'Pentatonic groove': {
      beats: 16, tempo: 112, scale: 'pentatonic', root: 0, gridSound: 'Pluck',
      cells: cells(['0:0', '0:7', '1:5', '2:6', '3:7', '4:4', '4:8', '5:7', '6:6', '7:5', '8:3', '8:4', '9:5', '10:6',
        '11:4', '12:0', '12:5', '14:5']),
      drums: cells(['0:kick', '4:kick', '8:kick', '10:kick', '12:kick', '2:snare', '6:snare', '10:snare', '14:snare'].concat(every(16, 0, 1, 'hat'))),
      guide: [[0, 2, 2], [2, 3, 1], [3, 4, 1], [4, 3, 2], [6, 2, 2], [8, 1, 2], [10, 2, 1], [11, 3, 1], [12, 0, 4]],
    },
    'Minor mood': {
      beats: 8, tempo: 90, scale: 'minor', root: 9, gridSound: 'Soft bells',
      cells: cells(['0:0', '0:2', '0:4', '1:7', '3:4', '4:3', '4:5', '4:7', '5:9', '6:4', '6:6', '6:8', '7:8']),
      drums: cells(['0:kick', '4:kick', '2:snare', '6:snare', '1:hat', '3:hat', '5:hat', '7:hat']),
      guide: [[0, 4, 2], [2, 2, 1], [3, 1, 1], [4, 3, 2], [6, 5, 1], [7, 4, 1]],
    },
    'Rock beat': {
      beats: 16, tempo: 120, scale: 'major', root: 7, gridSound: 'Organ',
      cells: cells(['0:0', '2:0', '4:3', '6:3', '8:4', '10:4', '12:3', '14:3']),
      drums: cells(['0:kick', '3:kick', '8:kick', '11:kick', '4:snare', '12:snare'].concat(every(16, 0, 1, 'hat'))),
    },
    'Funky': {
      beats: 16, tempo: 104, scale: 'minor', root: 2, gridSound: 'Chip',
      cells: cells(['0:0', '3:0', '6:2', '7:3', '10:0', '11:4', '14:3', '15:2']),
      drums: cells(['0:kick', '6:kick', '10:kick', '4:snare', '12:snare', '15:snare'].concat(every(16, 0, 2, 'hat'))),
    },
    'Slow and dreamy': {
      beats: 8, tempo: 70, scale: 'major', root: 5, gridSound: 'Pad',
      cells: cells(['0:0', '0:2', '0:4', '4:3', '4:5', '4:7']),
      drums: cells(['0:kick', '4:snare']),
    },
    'Drums only': {
      beats: 16, tempo: 96, scale: 'pentatonic', root: 0, gridSound: 'Pluck', cells: {},
      drums: cells(['0:kick', '7:kick', '10:kick', '4:snare', '12:snare'].concat(every(16, 0, 1, 'hat'))),
    },
    'Pop chords': {
      beats: 16, tempo: 100, scale: 'major', root: 0, gridSound: 'Soft bells',
      cells: cells(['0:0', '0:2', '0:4', '4:4', '4:6', '4:8', '8:5', '8:7', '8:9', '12:3', '12:5', '12:7']),
      drums: cells(['0:kick', '4:kick', '8:kick', '12:kick', '2:snare', '6:snare', '10:snare', '14:snare'].concat(every(16, 0, 1, 'hat'))),
      guide: [[0, 2, 2], [2, 4, 2], [4, 1, 3], [7, 2, 1], [8, 0, 2], [10, 2, 2], [12, 3, 2], [14, 5, 2]],
    },
    'Hip-hop': {
      beats: 16, tempo: 88, scale: 'minor', root: 9, gridSound: 'Pluck',
      cells: cells(['0:0', '3:0', '8:5', '11:4']),
      drums: cells(['0:kick', '3:kick', '8:kick', '11:kick', '4:snare', '12:snare'].concat(every(16, 0, 1, 'hat'))),
    },
    'Reggae': {
      beats: 16, tempo: 76, scale: 'major', root: 2, gridSound: 'Organ',
      cells: cells(['1:0', '1:2', '1:4', '3:0', '3:2', '3:4', '5:0', '5:2', '5:4', '7:0', '7:2', '7:4',
        '9:3', '9:5', '9:7', '11:3', '11:5', '11:7', '13:3', '13:5', '13:7', '15:3', '15:5', '15:7']),
      drums: cells(['2:kick', '6:kick', '10:kick', '14:kick', '2:snare', '6:snare', '10:snare', '14:snare'].concat(every(16, 0, 1, 'hat'))),
    },
    'Video game': {
      beats: 16, tempo: 150, scale: 'major', root: 0, gridSound: 'Chip',
      cells: cells(['0:0', '1:2', '2:4', '3:7', '4:2', '5:4', '6:7', '7:9', '8:3', '9:5', '10:7', '11:9', '12:4', '13:6', '14:8', '15:9']),
      drums: cells(['0:kick', '4:kick', '8:kick', '12:kick', '4:snare', '12:snare']),
    },
    'Disco': {
      beats: 16, tempo: 118, scale: 'minor', root: 4, gridSound: 'Pluck',
      cells: cells(['0:0', '1:7', '2:0', '3:7', '4:0', '5:7', '6:0', '7:7', '8:3', '10:3', '12:4', '14:4']),
      drums: cells(every(16, 0, 2, 'kick').concat(['2:snare', '6:snare', '10:snare', '14:snare'], every(16, 0, 1, 'hat'))),
    },
    'Blues': {
      beats: 16, tempo: 92, scale: 'pentatonic', root: 9, gridSound: 'Organ',
      cells: cells(['0:0', '2:1', '4:2', '6:1', '8:3', '10:2', '12:0', '14:4']),
      drums: cells(['0:kick', '8:kick', '4:snare', '12:snare'].concat(every(16, 0, 1, 'hat'))),
      guide: [[0, 5, 2], [2, 4, 1], [3, 3, 1], [4, 2, 2], [6, 3, 2], [8, 5, 2], [10, 6, 1], [11, 5, 1], [12, 3, 4]],
    },
    'Empty grid': { beats: 16, tempo: 100, scale: 'pentatonic', root: 0, gridSound: 'Pluck', cells: {}, drums: {} },
  };

  // ---------- Saving in this browser ----------
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked: work without it */ } },
  };
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  var myLoops = store.get('jam-loops', {});
  var mySounds = store.get('jam-sounds', {});
  var st = store.get('jam-current', null) || clone(STARTERS['Pentatonic groove']);
  var savedKeySound = store.get('jam-sound', null);
  var keySound = savedKeySound || clone(PRESETS['Soft bells']);
  var keySoundId = store.get('jam-sound-id', null);
  if (keySoundId === null) keySoundId = savedKeySound ? '' : 'gm:0';
  var drumKit = store.get('jam-drum-kit', 'acoustic');
  if (drumKit !== 'acoustic' && drumKit !== 'electronic') drumKit = 'acoustic';
  var view = { keyMode: 'scale', oct: 0, guide: store.get('jam-guide', true), keysTo: null, loops: store.get('jam-loops-on', false), pianoHidden: store.get('jam-piano-hidden', false), pianoRange: store.get('jam-piano-range', 2) === 4 ? 4 : 2 };
  function saveCurrent() { store.set('jam-current', st); }
  function allSounds() { return Object.assign({}, PRESETS, mySounds); }
  function validSound(id) { return isGm(id) || !!allSounds()[id]; }

  var $ = function (s) { return document.querySelector(s); };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }

  // ---------- Sound ----------
  var A = null;
  function makeImpulse(ctx, dur, decay) {
    var len = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }
  function audio() {
    if (A) { if (A.ctx.state === 'suspended') A.ctx.resume(); return A; }
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    var ctx = new C();
    var bus = ctx.createGain(); bus.gain.value = 0.7;
    var comp = ctx.createDynamicsCompressor();
    bus.connect(comp); comp.connect(ctx.destination);
    var tap = null;
    try { tap = ctx.createMediaStreamDestination(); comp.connect(tap); } catch (e) { tap = null; }
    // Warmer synth bus: gentle low-pass filter + subtle stereo reverb, keeping wave/attack/release clear.
    var synthBus = ctx.createGain();
    var synthFilter = ctx.createBiquadFilter(); synthFilter.type = 'lowpass'; synthFilter.frequency.value = 4200; synthFilter.Q.value = 0.7;
    synthBus.connect(synthFilter);
    synthFilter.connect(bus);
    try {
      var rev = ctx.createConvolver(); rev.buffer = makeImpulse(ctx, 0.9, 2.8);
      var revGain = ctx.createGain(); revGain.gain.value = 0.16;
      synthFilter.connect(rev); rev.connect(revGain); revGain.connect(bus);
    } catch (e) { /* dry synth only */ }
    var len = Math.floor(ctx.sampleRate * 0.5), noise = ctx.createBuffer(1, len, ctx.sampleRate), d = noise.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // Shared subtle vibrato LFO for Synth CC 1 (Modulation).
    var vibOsc = ctx.createOscillator(), vibGain = ctx.createGain();
    vibOsc.frequency.value = 5.5; vibGain.gain.value = 0;
    vibOsc.connect(vibGain); vibOsc.start();
    A = { ctx: ctx, bus: bus, synthBus: synthBus, synthFilter: synthFilter, vibGain: vibGain, comp: comp, tap: tap, noise: noise };
    return A;
  }

  // General MIDI synth (SpessaSynth AudioWorklet + GeneralUser GS 2.0.3 in ../pico-sim/sound/).
  // Lazy-loaded on first GM instrument or Acoustic drum use; falls back silently to Synth / Electronic drums.
  var GM_BASE = '../pico-sim/sound/';
  var gm = (function () {
    var synth = null, ready = null, index = null;
    var program = new Array(16).fill(0);
    var state = {};   // 'drums' | '<program>' -> 'loading' | 'ready' | 'failed'
    var loads = [];
    var timers = { song: [], loop: [] };

    function ensure() {
      if (ready) return ready;
      var a = audio();
      var WS = window.SpessaSynth && window.SpessaSynth.WorkletSynthesizer;
      if (!a || !WS || !a.ctx.audioWorklet) {
        ready = Promise.resolve(false);
        return ready;
      }
      ready = (async function () {
        await a.ctx.audioWorklet.addModule(GM_BASE + 'spessasynth_processor.min.js');
        synth = new WS(a.ctx);
        await synth.isReady;
        synth.connect(a.bus);
        var res = await fetch(GM_BASE + 'generaluser/index.json');
        if (!res.ok) throw new Error('index.json ' + res.status);
        index = await res.json();
        return true;
      })().catch(function (e) {
        console.warn('General MIDI sound unavailable, using Synth / Electronic fallback:', e);
        synth = null;
        return false;
      });
      return ready;
    }

    function need(key) {
      if (state[key]) return;
      state[key] = 'loading';
      ensure().then(async function (ok) {
        if (!ok || !synth || !index) throw new Error('no synth');
        var file = key === 'drums' ? 'drums.sf3' : (index.programs[key] && index.programs[key].file);
        if (!file) throw new Error('no file for ' + key);
        var t0 = performance.now();
        var res = await fetch(GM_BASE + 'generaluser/' + file);
        if (!res.ok) throw new Error(file + ' ' + res.status);
        var buf = await res.arrayBuffer();
        var bytes = buf.byteLength;
        await synth.soundBankManager.addSoundBank(buf, key);
        loads.push({ file: file, bytes: bytes, ms: Math.round(performance.now() - t0) });
        for (var ch = 0; ch < 16; ch++) if (ch !== 9 && String(program[ch]) === key) synth.programChange(ch, program[ch]);
        state[key] = 'ready';
      }).catch(function (e) {
        console.warn('Could not load GM sound', key, e);
        state[key] = 'failed';
      });
    }

    function setProgram(ch, prog) {
      program[ch] = prog;
      need(String(prog));
      if (synth) synth.sendMessage([0xc0 | ch, prog]);
    }
    function noteOn(ch, n, vel, prog) {
      if (program[ch] !== prog) {
        program[ch] = prog;
        if (synth) synth.sendMessage([0xc0 | ch, prog]);
      }
      var key = String(prog);
      need(key);
      if (synth && state[key] === 'ready') {
        synth.sendMessage([0x90 | ch, n, Math.max(1, Math.min(127, vel || 100))]);
        return true;
      }
      return false;
    }
    function noteOff(ch, n) {
      if (synth) synth.sendMessage([0x80 | ch, n, 0]);
    }
    function bend(ch, b) {
      if (!synth) return;
      var v = Math.max(0, Math.min(16383, Math.round((b + 1) * 8192)));
      synth.sendMessage([0xe0 | ch, v & 0x7f, (v >> 7) & 0x7f]);
    }
    function cc(ch, num, val) {
      if (synth) synth.sendMessage([0xb0 | ch, num, Math.max(0, Math.min(127, val || 0))]);
    }
    function drum(n, vel) {
      need('drums');
      if (synth && state.drums === 'ready') {
        synth.sendMessage([0x99, n, Math.max(1, Math.min(127, vel || 100))]);
        return true;
      }
      return false;
    }
    function allOff(ch) {
      if (!synth) return;
      if (ch != null) synth.sendMessage([0xb0 | ch, 123, 0]);
      else for (var c = 0; c < 16; c++) synth.sendMessage([0xb0 | c, 123, 0]);
    }
    function after(t, fn, tag) {
      var ms = A ? Math.max(0, (t - A.ctx.currentTime) * 1000) : 0;
      if (ms <= 4) { fn(); return; }
      var id = setTimeout(function () {
        if (tag && timers[tag]) { var idx = timers[tag].indexOf(id); if (idx >= 0) timers[tag].splice(idx, 1); }
        fn();
      }, ms);
      if (tag && timers[tag]) timers[tag].push(id);
    }
    function cancel(tag) {
      if (!timers[tag]) return;
      timers[tag].forEach(clearTimeout);
      timers[tag] = [];
    }
    return {
      ensure: ensure, need: need, setProgram: setProgram, noteOn: noteOn, noteOff: noteOff,
      bend: bend, cc: cc, drum: drum, allOff: allOff, after: after, cancel: cancel,
      status: function () { return { ready: !!synth, sounds: Object.assign({}, state), loads: loads.slice() }; },
    };
  })();

  // A note with a known length (the grid, or "Hear it"): attack up to its volume, hold, then release down to silence.
  function synthNoteAt(n, s, t, len, out) {
    var ctx = A.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = s.wave; o.frequency.value = freq(n);
    var a = Math.min(s.attack, len), peak = s.volume;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    if (len > a) g.gain.setValueAtTime(peak, t + len);
    g.gain.linearRampToValueAtTime(0, t + len + s.release);
    o.connect(g); g.connect(out || A.synthBus);
    o.start(t); o.stop(t + len + s.release + 0.05);
  }
  function noteAt(n, s, t, len, out, opts) {
    if (opts && isGm(opts.soundId)) {
      var g = gmById(opts.soundId), ch = opts.ch != null ? opts.ch : 1, tag = opts.tag || 'loop';
      var fb = PRESETS[g.fallback] || PRESETS.Pluck;
      gm.need(String(g.program));
      gm.after(t, function () {
        if (gm.noteOn(ch, n, opts.vel || 95, g.program)) {
          gm.after(A.ctx.currentTime + len, function () { gm.noteOff(ch, n); }, tag);
        } else {
          synthNoteAt(n, fb, A.ctx.currentTime, len, out);
        }
      }, tag);
      return;
    }
    synthNoteAt(n, s, t, len, out);
  }

  // Electronic drums (808-style), also used as the instant fallback when Acoustic GM drums are loading or unavailable.
  var HAT_FREQS = [205.3, 304.4, 369.6, 522.7, 540.0, 800.0];
  var ohatVoice = null;   // active 808 open hi-hat, choked when closed/pedal hat hits
  function chokeOhat(t) {
    if (!ohatVoice) return;
    var ov = ohatVoice; ohatVoice = null;
    try {
      var gg = ov.g.gain;
      if (gg.cancelAndHoldAtTime) gg.cancelAndHoldAtTime(t); else { gg.cancelScheduledValues(t); gg.setValueAtTime(Math.max(0.001, gg.value), t); }
      gg.exponentialRampToValueAtTime(0.001, t + 0.015);
      ov.oscs.forEach(function (o) { try { o.stop(t + 0.02); } catch (e) { /* already stopped */ } });
    } catch (e) { /* fine */ }
  }
  function electronicDrumAt(kind, t, out, f, vol) {
    var ctx = A.ctx, v = ctx.createGain(); v.gain.value = vol == null ? 1 : vol; v.connect(out || A.bus);
    function envNode(peak, dur, attack) {
      var g = ctx.createGain(); g.connect(v);
      if (attack) { g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack); }
      else g.gain.setValueAtTime(peak, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      return g;
    }
    function sine(f0, f1, dur, peak, sweepDur) {
      var g = envNode(peak, dur), o = ctx.createOscillator();
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + (sweepDur || dur * 0.6));
      o.connect(g); o.start(t); o.stop(t + dur + 0.02);
    }
    function noise(type, freqHz, dur, peak, attack, q) {
      var g = envNode(peak, dur, attack), src = ctx.createBufferSource(); src.buffer = A.noise;
      var fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = freqHz; if (q) fl.Q.value = q;
      src.connect(fl); fl.connect(g); src.start(t); src.stop(t + dur + 0.02);
    }
    function squares(freqs, dur, peak, filterType, filterHz) {
      var g = envNode(peak, dur), dest = g;
      if (filterType) {
        var fl = ctx.createBiquadFilter(); fl.type = filterType; fl.frequency.value = filterHz;
        fl.connect(g); dest = fl;
      }
      freqs.forEach(function (fq) { var o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = fq; o.connect(dest); o.start(t); o.stop(t + dur + 0.02); });
    }
    if (kind === 'kick') {
      // 808 kick: punchy click transient + deep pitch-swept sine
      sine(150, 42, 0.34, 0.95, 0.11);
      noise('bandpass', 1800, 0.015, 0.35, 0, 1.2);
      return;
    }
    if (kind === 'snare') {
      // 808 snare: pitched triangle body + snappy filtered noise
      var tg = envNode(0.45, 0.13), to = ctx.createOscillator();
      to.type = 'triangle'; to.frequency.setValueAtTime(185, t); to.frequency.exponentialRampToValueAtTime(115, t + 0.07);
      to.connect(tg); to.start(t); to.stop(t + 0.15);
      noise('highpass', 1400, 0.18, 0.55, 0, 0.7);
      return;
    }
    if (kind === 'hat' || kind === 'ohat') {
      // 808 hats: six detuned square waves through bandpass + highpass; closed hat chokes open hat
      chokeOhat(t);
      var dur = kind === 'ohat' ? 0.32 : 0.055;
      var g = envNode(kind === 'ohat' ? 0.22 : 0.26, dur);
      var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 8500; bp.Q.value = 1.2;
      var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7000;
      bp.connect(hp); hp.connect(g);
      var oscs = HAT_FREQS.map(function (fq) {
        var o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = fq;
        o.connect(bp); o.start(t); o.stop(t + dur + 0.02);
        return o;
      });
      if (kind === 'ohat') ohatVoice = { g: g, oscs: oscs };
      return;
    }
    if (kind === 'clap') {
      // 808 clap: staggered noise bursts + exponential tail
      var cg = ctx.createGain(); cg.connect(v);
      cg.gain.setValueAtTime(0.001, t);
      [0, 0.011, 0.022, 0.033].forEach(function (off, i) {
        cg.gain.setValueAtTime(0.55, t + off);
        if (i < 3) cg.gain.exponentialRampToValueAtTime(0.08, t + off + 0.009);
      });
      cg.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      var src = ctx.createBufferSource(); src.buffer = A.noise;
      var fl = ctx.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = 1200; fl.Q.value = 1.4;
      src.connect(fl); fl.connect(cg); src.start(t); src.stop(t + 0.22);
      return;
    }
    if (kind === 'tom') return sine(f || 140, (f || 140) * 0.58, 0.3, 0.75);
    if (kind === 'conga') return sine(f || 250, (f || 250) * 0.85, 0.18, 0.65);
    if (kind === 'crash') return squares(HAT_FREQS, 0.95, 0.24, 'highpass', 4500);
    if (kind === 'ride') return squares(HAT_FREQS, 0.5, 0.16, 'bandpass', 6500);
    if (kind === 'shaker') return noise('highpass', 5500, 0.09, 0.25, 0.02);
    if (kind === 'tamb') return noise('highpass', 8000, 0.2, 0.25);
    if (kind === 'rim') return squares([1700], 0.03, 0.25, 'bandpass', 1700);
    if (kind === 'cowbell') return squares([560, 845], 0.22, 0.18, 'bandpass', 720);
    noise('bandpass', 1800, 0.15, 0.5);
  }
  function drumAt(kind, t, out, f, vol, gmNote, tag) {
    var gn = gmNote || DRUM_KIND_GM[kind] || 38;
    var vel = Math.round(Math.min(1, vol == null ? 1 : vol) * 100);
    if (drumKit === 'acoustic') {
      gm.need('drums');
      if (t <= A.ctx.currentTime + 0.004) {
        if (gm.drum(gn, vel)) return;
      } else {
        gm.after(t, function () {
          if (!gm.drum(gn, vel)) electronicDrumAt(kind, A.ctx.currentTime, out, f, vol);
        }, tag || 'loop');
        return;
      }
    }
    electronicDrumAt(kind, t, out, f, vol);
  }


  // Drums: notes on MIDI channel 10 are drums (General MIDI numbers), hit rather than held.
  var GM_DRUMS = {
    35: ['kick', 'Kick'], 36: ['kick', 'Kick'], 37: ['rim', 'Rim'], 38: ['snare', 'Snare'], 39: ['clap', 'Clap'], 40: ['snare', 'Snare'],
    41: ['tom:85', 'Floor tom'], 42: ['hat', 'Closed hat'], 43: ['tom:110', 'Floor tom'], 44: ['hat', 'Pedal hat'], 45: ['tom:130', 'Low tom'],
    46: ['ohat', 'Open hat'], 47: ['tom:160', 'Mid tom'], 48: ['tom:180', 'Mid tom'], 49: ['crash', 'Crash'], 50: ['tom:210', 'High tom'],
    51: ['ride', 'Ride'], 54: ['tamb', 'Tamb'], 56: ['cowbell', 'Cowbell'], 57: ['crash', 'Crash'], 59: ['ride', 'Ride'],
    62: ['conga:320', 'Hi conga'], 63: ['conga:290', 'Hi conga'], 64: ['conga:200', 'Low conga'], 69: ['shaker', 'Cabasa'], 70: ['shaker', 'Shaker'],
  };
  function drumName(n) { return GM_DRUMS[n] ? GM_DRUMS[n][1] : 'Drum ' + n; }
  function drumFamily(n) {
    var k = GM_DRUMS[n] ? GM_DRUMS[n][0].split(':')[0] : '';
    if (k === 'kick' || k === 'snare' || k === 'clap' || k === 'rim') return 'df-groove';
    if (k === 'hat' || k === 'ohat' || k === 'crash' || k === 'ride') return 'df-hat';
    return 'df-tom';
  }
  var flashes = {};   // drum hits light their pad briefly
  function drumHit(n, vel, who) {
    var a = audio(); if (!a) return;
    var k = (GM_DRUMS[n] ? GM_DRUMS[n][0] : 'rim').split(':');
    drumAt(k[0], a.ctx.currentTime, null, k[1] ? Number(k[1]) : 0, Math.min(1, (vel || 100) / 100), n);
    recPush([0x99, n, Math.min(127, vel || 100)]);
    looperCapture({ type: 'drum', n: n, vel: vel || 100 });
    var id = who + ':' + n; flashes[id] = (flashes[id] || 0) + 1;
    paintKeys(); paintCard(who, n);
    setTimeout(function () { if (!--flashes[id]) delete flashes[id]; paintKeys(); paintCard(who); }, 160);
  }

  // Notes being held: the note sounds until you let go, then releases. Each note belongs to someone ("who"):
  // 'k' is the Keys panel (laptop keys, mouse, pretend keyboard); a player's id is one Pico or MIDI keyboard.
  var held = {}, bends = {}, sustains = {}, mods = {}, filters = {};
  function soundIdFor(who) { var p = who === 'k' ? null : playerById(who); return p ? p.sound : keySoundId; }
  function soundFor(who) {
    var id = soundIdFor(who);
    if (isGm(id)) return PRESETS[gmById(id).fallback] || PRESETS.Pluck;
    var p = who === 'k' ? null : playerById(who);
    return (p && allSounds()[p.sound]) || keySound;
  }
  function chanFor(who) { var p = who === 'k' ? null : playerById(who); return p ? 2 + p.ci : 0; }   // keys ch 1, players ch 3 to 8
  function stopHeldVoice(v) {
    if (v.gm) {
      gm.noteOff(v.ch, v.n);
    } else {
      var t = A.ctx.currentTime, gg = v.g.gain;
      if (gg.cancelAndHoldAtTime) gg.cancelAndHoldAtTime(t); else { gg.cancelScheduledValues(t); gg.setValueAtTime(gg.value, t); }
      gg.linearRampToValueAtTime(0, t + v.s.release);
      v.o.stop(t + v.s.release + 0.05);
    }
  }
  function keyOn(n, vel, who) {
    who = who || 'k';
    var a = audio(); if (!a) return;
    if (held[who + ':' + n]) { stopHeldVoice(held[who + ':' + n]); delete held[who + ':' + n]; }
    vel = vel || 100;
    var ch = chanFor(who), sid = soundIdFor(who);
    if (isGm(sid) && gm.noteOn(ch, n, vel, gmById(sid).program)) {
      held[who + ':' + n] = { gm: true, ch: ch, n: n, who: who };
    } else {
      var s = Object.assign({}, soundFor(who)), t = a.ctx.currentTime;
      var o = a.ctx.createOscillator(), g = a.ctx.createGain();
      o.type = s.wave; o.frequency.value = freq(n); o.detune.value = (bends[who] || 0) * 200;
      if (a.vibGain) a.vibGain.connect(o.detune);
      var peak = s.volume * Math.min(1, vel / 100);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + s.attack);
      o.connect(g); g.connect(a.synthBus); o.start(t);
      held[who + ':' + n] = { o: o, g: g, s: s, n: n, who: who };
    }
    recPush([0x90 | ch, n, Math.min(127, vel)]);
    looperCapture({ type: 'on', n: n, vel: vel, soundId: sid, synth: isGm(sid) ? null : clone(soundFor(who)) });
    if (who !== 'k' && view.pianoRange === 2 && (n < pianoLo || n > pianoHi) && n >= 36 && n <= 84) {
      view.pianoRange = 4; $('#pianoRange').value = '4'; drawPiano();
    }
    if (!padHeard(n)) songHeard(n);
    paintKeys(); if (who !== 'k') paintCard(who, n);
  }
  function keyOff(n, who) {
    who = who || 'k';
    var id = who + ':' + n, v = held[id]; if (!v) return;
    recPush([0x80 | chanFor(who), n, 0]);
    looperCapture({ type: 'off', n: n, soundId: soundIdFor(who) });
    if (sustains[who] && !v.gm) {
      v.sustained = true;
      paintKeys(); if (who !== 'k') paintCard(who);
      return;
    }
    delete held[id];
    stopHeldVoice(v);
    paintKeys(); if (who !== 'k') paintCard(who);
  }
  function setSustain(val, who) {
    who = who || 'k';
    var on = val >= 64, ch = chanFor(who);
    sustains[who] = on;
    gm.cc(ch, 64, val);
    recPush([0xb0 | ch, 64, val]);
    if (!on) {
      Object.keys(held).forEach(function (id) {
        var v = held[id];
        if (v.who === who && v.sustained) { delete held[id]; stopHeldVoice(v); }
      });
      paintKeys(); if (who !== 'k') paintCard(who);
    }
    var p = who === 'k' ? null : playerById(who);
    if (p) paintInfo(p);
  }
  function allOff(who) {
    who = who || 'k';
    if (sustains[who]) { sustains[who] = false; gm.cc(chanFor(who), 64, 0); }
    if (mods[who]) { mods[who] = 0; gm.cc(chanFor(who), 1, 0); if (A && A.vibGain) A.vibGain.gain.setTargetAtTime(0, A.ctx.currentTime, 0.02); }
    if (filters[who] != null) { delete filters[who]; gm.cc(chanFor(who), 74, 64); if (A && A.synthFilter) A.synthFilter.frequency.setTargetAtTime(4200, A.ctx.currentTime, 0.02); }
    Object.keys(held).forEach(function (id) {
      var v = held[id];
      if (v.who === who) { delete held[id]; stopHeldVoice(v); recPush([0x80 | chanFor(who), v.n, 0]); }
    });
    paintKeys(); if (who !== 'k') { paintCard(who); var p = playerById(who); if (p) paintInfo(p); }
  }
  function setBend(b, who) {
    who = who || 'k'; bends[who] = b;
    if (!A) return;
    if (isGm(soundIdFor(who))) gm.bend(chanFor(who), b);
    Object.keys(held).forEach(function (id) { if (held[id].who === who && !held[id].gm) held[id].o.detune.setTargetAtTime(b * 200, A.ctx.currentTime, 0.01); });
  }
  function setMod(val, who) {
    who = who || 'k';
    var ch = chanFor(who);
    mods[who] = val;
    gm.cc(ch, 1, val);
    recPush([0xb0 | ch, 1, val]);
    if (A && A.vibGain) A.vibGain.gain.setTargetAtTime((val / 127) * 35, A.ctx.currentTime, 0.02);
    var p = who === 'k' ? null : playerById(who);
    if (p) paintInfo(p);
  }
  function setFilter(val, who) {
    who = who || 'k';
    var ch = chanFor(who);
    filters[who] = val;
    gm.cc(ch, 74, val);
    recPush([0xb0 | ch, 74, val]);
    if (A && A.synthFilter) {
      // Logarithmic sweep: 0 -> ~500 Hz, 64 -> ~2600 Hz, 127 -> ~12000 Hz
      var hz = 500 * Math.pow(24, val / 127);
      A.synthFilter.frequency.setTargetAtTime(hz, A.ctx.currentTime, 0.02);
    }
    var p = who === 'k' ? null : playerById(who);
    if (p) paintInfo(p);
  }

  // ---------- The loop: a look-ahead timer schedules each beat on the audio clock ----------
  function rowNote(r) {
    var steps = SCALES[st.scale], k = steps.length;
    return 48 + st.root + 12 * Math.floor(r / k) + steps[r % k];
  }
  var playing = false, timer = null, nextT = 0, nextBeat = 0, queue = [], gridLit = [], guideLit = [], guideNext = [];
  // A player can take over part of the loop: 'bass' (the lowest note on each beat) or 'notes' (all its notes; drums
  // keep going). The loop then leaves that part out, while that player is plugged in.
  function lowestRow(b) { for (var r = 0; r < ROWS; r++) if (st.cells[b + ':' + r]) return r; return -1; }
  function takenBy(b, r) {
    var tk = taken();
    return tk.notes || (tk.bass && r === lowestRow(b) ? tk.bass : null);
  }
  function loopPlays(b, r) { return !!st.cells[b + ':' + r] && !takenBy(b, r); }
  function playBeat(b, t) {
    var len = Math.min(0.6, 60 / st.tempo * 0.85), s = allSounds()[st.gridSound] || PRESETS.Pluck;
    for (var r = 0; r < ROWS; r++) {
      if (!loopPlays(b, r)) continue;
      var n = rowNote(r);
      noteAt(n, s, t, len, null, { soundId: st.gridSound, ch: 1, tag: 'loop', vel: 90 });
      recPush([0x91, n, 90], t); recPush([0x81, n, 0], t + len);
    }
    DRUMS.forEach(function (d) {
      if (!st.drums[b + ':' + d.id]) return;
      drumAt(d.id, t, null, 0, 1, d.gm, 'loop');
      recPush([0x99, d.gm, 100], t); recPush([0x89, d.gm, 0], t + 0.1);
    });
  }
  function tick() {
    if (!playing) return;
    while (nextT < A.ctx.currentTime + 0.12) {
      playBeat(nextBeat, nextT);
      queue.push({ b: nextBeat, t: nextT });
      nextT += 60 / st.tempo;
      nextBeat = (nextBeat + 1) % st.beats;
    }
  }
  function play() {
    var a = audio(); if (!a) { alert('This browser cannot play sound.'); return; }
    playing = true; nextBeat = 0; queue = []; nextT = a.ctx.currentTime + 0.06;
    timer = setInterval(tick, 25); tick(); paintPlay();
  }
  function stop() {
    playing = false; clearInterval(timer); timer = null; queue = [];
    gm.cancel('loop'); gm.allOff(1);
    showBeat(-1); paintPlay();
  }
  function frame() {
    if (playing && A) {
      var now = A.ctx.currentTime, cur = null;
      while (queue.length && queue[0].t <= now) cur = queue.shift();
      if (cur) showBeat(cur.b);
    }
    if (rec.on && A) $('#recClock').textContent = clock(A.ctx.currentTime - rec.t0);
    if (song.run && A) songFrame();
    looperFrame();
    requestAnimationFrame(frame);
  }

  // ---------- Grid ----------
  var ui = { cols: [], heads: [] };
  function drawGrid() {
    var grid = $('#grid'); grid.replaceChildren();
    grid.style.gridTemplateColumns = 'max-content repeat(' + st.beats + ', minmax(28px, 1fr))';
    ui.cols = []; ui.heads = []; ui.cells = [];
    for (var b = 0; b < st.beats; b++) ui.cols.push([]);
    grid.appendChild(el('div'));
    for (b = 0; b < st.beats; b++) {
      var h = el('div', 'head' + (b % 4 === 0 ? ' bar' : ''), String(b + 1));
      if (b % 4 === 0 && b > 0) h.style.marginLeft = '4px';
      ui.heads.push(h); grid.appendChild(h);
    }
    for (var r = ROWS - 1; r >= 0; r--) {
      var n = rowNote(r), lab = el('div', 'lab');
      lab.appendChild(el('b', '', noteName(n))); lab.appendChild(document.createTextNode(String(n)));
      grid.appendChild(lab);
      for (b = 0; b < st.beats; b++) grid.appendChild(cell(b + ':' + r, noteName(n) + ' (note ' + n + ')', false, b));
    }
    grid.appendChild(el('div', 'gap'));
    DRUMS.forEach(function (d) {
      var l = el('div', 'lab'); l.appendChild(el('b', '', d.label)); grid.appendChild(l);
      for (var b2 = 0; b2 < st.beats; b2++) grid.appendChild(cell(b2 + ':' + d.id, d.label, true, b2));
    });
    paintTaken();
  }
  // Squares a player has taken over get a dashed outline in that player's colour: the loop leaves them out.
  function paintTaken() {
    document.querySelectorAll('#grid .cell:not(.drum)').forEach(function (c) {
      var p = c.dataset.k.split(':'), who = st.cells[c.dataset.k] ? takenBy(Number(p[0]), Number(p[1])) : null;
      c.classList.toggle('taken', !!who);
      if (who) c.style.setProperty('--pc', COLOURS[who.ci]); else c.style.removeProperty('--pc');
    });
  }
  var paint = null;   // while dragging across squares: true puts notes on, false takes them off
  function cell(key, label, drum, b) {
    var c = el('button', 'cell' + (drum ? ' drum' : '') + (b % 4 === 0 && b > 0 ? ' bar' : '') + (Math.floor(b / 4) % 2 ? ' alt' : ''));
    c.type = 'button'; c.dataset.k = key;
    c.setAttribute('aria-label', label + ', beat ' + (b + 1));
    var map = drum ? st.drums : st.cells;
    c.setAttribute('aria-pressed', String(!!map[key]));
    function set(on) {
      var m = drum ? st.drums : st.cells;
      if (!!m[key] === on) return;
      if (on) m[key] = true; else delete m[key];
      c.setAttribute('aria-pressed', String(on));
      if (on && !playing) preview(key, drum);
      saveCurrent(); if (!drum) paintTaken();
    }
    c.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      e.preventDefault();
      paint = !(drum ? st.drums : st.cells)[key];
      set(paint);
      try { c.releasePointerCapture(e.pointerId); } catch (x) { /* touch: let pointerenter reach other squares */ }
    });
    c.addEventListener('pointerenter', function () { if (paint !== null) set(paint); });
    c.addEventListener('click', function (e) { if (e.detail === 0) set(!(drum ? st.drums : st.cells)[key]); });   // keyboard
    ui.cols[b].push(c);
    return c;
  }
  document.addEventListener('pointerup', function () { paint = null; });
  document.addEventListener('pointercancel', function () { paint = null; });
  function preview(key, drum) {
    var a = audio(); if (!a) return;
    var p = key.split(':');
    if (drum) drumAt(p[1], a.ctx.currentTime);
    else {
      var n = rowNote(Number(p[1]));
      noteAt(n, allSounds()[st.gridSound] || PRESETS.Pluck, a.ctx.currentTime, 0.25);
      gridLit = [n]; paintKeys();
      setTimeout(function () { if (!playing) { gridLit = []; paintKeys(); } }, 250);
    }
  }
  var shown = -1;
  function showBeat(b) {
    if (shown >= 0 && ui.cols[shown]) { ui.cols[shown].forEach(function (c) { c.classList.remove('now'); }); ui.heads[shown].classList.remove('now'); }
    shown = b;
    gridLit = [];
    if (b >= 0 && ui.cols[b]) {
      ui.cols[b].forEach(function (c) { c.classList.add('now'); });
      ui.heads[b].classList.add('now');
      for (var r = 0; r < ROWS; r++) if (loopPlays(b, r)) gridLit.push(rowNote(r));
    }
    lightGuide(b);
    paintKeys();
  }

  // ---------- Light-up guide: a melody that comes with some starter loops ----------
  // st.guide is a list of [beat, row, length]; row 0 is the first note of the scale on the keys (laptop key A), so
  // the lit key is the one to press. The note to play now is gold; the next one is outlined a beat before it starts.
  function guideNote(r) { var steps = SCALES[st.scale], k = steps.length; return keyBase() + 12 * Math.floor(r / k) + steps[r % k]; }
  function hasGuide() { return !!(st.guide && st.guide.length); }
  function lightGuide(b) {
    if (curSong()) { songLights(); return; }
    guideLit = []; guideNext = [];
    if (!view.guide || !hasGuide()) return;
    if (b < 0) { guideNext = [guideNote(st.guide[0][1])]; return; }   // stopped: show where the melody starts
    var nb = (b + 1) % st.beats;
    st.guide.forEach(function (g) {
      if (b >= g[0] && b < g[0] + g[2]) guideLit.push(guideNote(g[1]));
      else if (g[0] === nb) guideNext.push(guideNote(g[1]));
    });
  }
  function paintGuide() {
    $('#guideWrap').hidden = !hasGuide() || !!curSong() || !view.loops;
    $('#guideOn').checked = view.guide;
    $('#guideHint').hidden = !(hasGuide() && view.guide) || !!curSong() || !view.loops;
    lightGuide(playing ? shown : -1); paintKeys();
  }
  $('#guideOn').addEventListener('change', function (e) { view.guide = e.target.checked; store.set('jam-guide', view.guide); paintGuide(); e.target.blur(); });

  // ---------- Keyboard: laptop keys, the piano on screen, MIDI ----------
  var LOW = ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';'], HIGH = ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'];
  var CHROM = { a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9, u: 10, j: 11, k: 12, o: 13, l: 14, p: 15, ';': 16, "'": 17 };
  var keyMap = {};
  // The keys play C major (the songs are all in C), or the loop's scale when loops are on and no song is picked.
  function keysKey() { return curSong() || !view.loops ? { root: 0, scale: 'major' } : { root: st.root, scale: st.scale }; }
  function keyBase() { var r = keysKey().root; return 60 + r - (r > 6 ? 12 : 0) + 12 * view.oct; }
  function buildKeyMap() {
    keyMap = {};
    if (view.keyMode === 'scale') {
      var kk = keysKey(), steps = SCALES[kk.scale], k = steps.length, base = keyBase();
      var deg = function (i) { return base + 12 * Math.floor(i / k) + steps[i % k]; };
      LOW.forEach(function (c, i) { keyMap[c] = deg(i); });
      HIGH.forEach(function (c, i) { keyMap[c] = deg(i) + 12; });
      $('#keyHint').textContent = 'Middle row (A to ;) plays the ' + NAMES[kk.root] + ' ' + kk.scale + ' scale going up; the top row (Q to P) plays the same notes an octave higher. Z and X change the octave.' + (curSong() && view.loops ? ' (C major because a song is picked.)' : kk.scale === 'pentatonic' ? ' Pentatonic has no wrong notes: try it.' : '');
    } else {
      var b0 = 60 + 12 * view.oct;
      Object.keys(CHROM).forEach(function (c) { keyMap[c] = b0 + CHROM[c]; });
      $('#keyHint').textContent = 'Like a piano: the middle row is the white keys from C, the top row (W E T Y U O P) the black keys. Z and X change the octave.';
    }
    lightGuide(playing ? shown : -1);
    drawPiano();
  }
  var pianoKeys = {}, pianoLo = 60, pianoHi = 84;
  function drawPiano() {
    var notes = Object.keys(keyMap).map(function (c) { return keyMap[c]; });
    var lo = view.pianoRange === 4 ? 36 : Math.min.apply(null, notes);
    var hi = view.pianoRange === 4 ? 84 : Math.max.apply(null, notes);
    if (isBlack(lo)) lo--;
    if (isBlack(hi)) hi++;
    pianoLo = lo; pianoHi = hi;
    var letters = {};
    Object.keys(keyMap).forEach(function (c) { var n = keyMap[c]; if (!letters[n]) letters[n] = c.toUpperCase(); });
    var kk = keysKey(), inScale = {}, steps = SCALES[kk.scale];
    for (var n = lo; n <= hi; n++) if (steps.indexOf(((n - kk.root) % 12 + 12) % 12) >= 0) inScale[n] = true;
    var piano = $('#piano'); piano.replaceChildren(); pianoKeys = {};
    piano.classList.toggle('wide', view.pianoRange === 4);
    $('#pianoRange').value = String(view.pianoRange);
    piano.setAttribute('aria-label', 'Piano keys ' + noteName(lo) + ' to ' + noteName(hi) + '; keys in the scale are marked');
    var whites = [], blacks = [];
    for (n = lo; n <= hi; n++) (isBlack(n) ? blacks : whites).push(n);
    var w = 100 / whites.length;
    function key(n, black) {
      var k = el('button', (black ? 'b' : 'w') + (inScale[n] ? ' in' : ''));
      k.type = 'button';
      k.setAttribute('aria-label', noteName(n) + ', note ' + n + (letters[n] ? ', laptop key ' + letters[n] : ''));
      if (letters[n]) k.appendChild(el('span', 'let', letters[n]));
      if (!black) k.appendChild(el('span', '', n % 12 === 0 ? noteName(n) : String(n)));
      k.addEventListener('pointerdown', function (e) { e.preventDefault(); try { k.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } var w = kw(); k.dataset.who = w; keyOn(n, 100, w); });
      var up = function () { keyOff(n, k.dataset.who || 'k'); };
      k.addEventListener('pointerup', up); k.addEventListener('pointercancel', up); k.addEventListener('lostpointercapture', up);
      k.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); e.stopPropagation(); var w = kw(); k.dataset.who = w; keyOn(n, 100, w); } });
      k.addEventListener('keyup', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); up(); } });
      pianoKeys[n] = k; return k;
    }
    whites.forEach(function (n) { piano.appendChild(key(n, false)); });
    blacks.forEach(function (n) {
      var before = whites.filter(function (x) { return x < n; }).length;
      var k = key(n, true);
      k.style.left = 'calc(' + (before * w) + '% - ' + (w * 0.3) + '%)'; k.style.width = (w * 0.6) + '%';
      piano.appendChild(k);
    });
    $('#octOut').textContent = (view.oct > 0 ? '+' : '') + view.oct;
    paintKeys();
  }
  // Light the piano keys and the pads the same way: held (yours, or a player's colour), the loop's notes, the guide.
  function paintKeys() {
    var by = {};
    Object.keys(held).forEach(function (id) { by[held[id].n] = held[id].who; });
    function paint(n, k) {
      var who = by[n], p = who && who !== 'k' ? playerById(who) : null;
      k.classList.toggle('held', who === 'k');
      k.classList.toggle('pheld', !!p);
      if (p) k.style.setProperty('--pc', COLOURS[p.ci]); else k.style.removeProperty('--pc');
      k.classList.toggle('grid-lit', gridLit.indexOf(n) >= 0);
      k.classList.toggle('guide', guideLit.indexOf(n) >= 0);
      k.classList.toggle('guide-next', guideNext.indexOf(n) >= 0);
    }
    Object.keys(pianoKeys).forEach(function (n) { paint(Number(n), pianoKeys[n]); });
    (dlgEls || []).forEach(function (x) {   // setting up: show presses only, not the song's lights
      if (x[0] == null) return;
      paint(x[0], x[1]); ['guide', 'guide-next', 'grid-lit'].forEach(function (c) { x[1].classList.remove(c); });
    });
    // a player's card shows only that player's own presses (in their colour), plus the song guide
    if (typeof cards === 'object') Object.keys(cards).forEach(function (id) {
      var mine = {};
      Object.keys(held).forEach(function (k) { if (held[k].who === id) mine[held[k].n] = true; });
      Object.keys(flashes).forEach(function (k) { var i = k.lastIndexOf(':'); if (k.slice(0, i) === id) mine[Number(k.slice(i + 1))] = true; });
      var pl = playerById(id), drums = pl && pl.layoutMode === 2, split = pl && pl.layoutMode === 3 && pl.pad && pl.pad.cols === 8;
      (cards[id].cells || []).forEach(function (x, i) {
        var n = x[0], k = x[1]; if (n == null) return;
        var isDrumCell = drums || (split && (i % 8) < 4);
        k.classList.toggle('pheld', !!mine[n]);
        k.classList.toggle('guide', !isDrumCell && guideLit.indexOf(n) >= 0);
        k.classList.toggle('guide-next', !isDrumCell && guideNext.indexOf(n) >= 0);
        k.classList.toggle('grid-lit', !isDrumCell && gridLit.indexOf(n) >= 0);
      });
    });
  }


  var down = {};
  function typing(t) { return t && (t.tagName === 'SELECT' || t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && t.type === 'text')); }
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
    var c = e.key.toLowerCase();
    if (e.key === ' ' && e.target.tagName !== 'BUTTON' && view.loops) { e.preventDefault(); if (!e.repeat) (playing ? stop : play)(); return; }
    var pp = view.keysTo && playerById(view.keysTo);
    if (pp && pp.pad && PAD_KEYS.indexOf(c) >= 0) {   // a pretend player: the keys are its pad, row by row
      e.preventDefault();
      var pn = pp.pad.notes[PAD_KEYS.indexOf(c)];
      if (pn == null || e.repeat || down[c] !== undefined) return;
      if (pp.layoutMode === 2) { drumHit(pn, 100, pp.id); return; }
      down[c] = { n: pn, who: pp.id }; keyOn(pn, 100, pp.id); return;
    }
    if (c === 'z' || c === 'x') { if (!e.repeat) octave(c === 'z' ? -1 : 1); return; }
    var n = keyMap[c];
    if (n === undefined) return;
    e.preventDefault();
    if (e.repeat || down[c] !== undefined) return;
    down[c] = { n: n, who: kw() }; keyOn(n, 100, down[c].who);
  });
  document.addEventListener('keyup', function (e) {
    var c = e.key.toLowerCase(), d = down[c];
    if (d === undefined) return;
    delete down[c]; keyOff(d.n, d.who);
  });
  // A pretend player's pad on the laptop keys: four rows, as the Pico simulator's keypad does.
  var PAD_KEYS = '1234qwerasdfzxcv';
  function keysOff() { allOff('k'); if (view.keysTo) allOff(view.keysTo); }
  window.addEventListener('blur', function () { down = {}; keysOff(); });
  function octave(d) { view.oct = Math.max(-2, Math.min(2, view.oct + d)); keysOff(); down = {}; buildKeyMap(); }


  // ---------- Learn a song: well-known tunes (all old enough to be free to use), learnt by following the lights ----------
  // All on the white keys in C, so a Pico that plays C scales fits. Written as note names, "/2" for a note two counts
  // long (no "/" is one count). bpm is counts a minute at full speed; bar is counts in a bar; pulse is how many counts
  // each click covers (Row Row is counted in quavers, clicked in threes); start is the count in the bar the tune starts on
  // (0 is the first; Happy Birthday starts on count 3).
  function tune(text) {
    var at = 0;
    return text.trim().split(/\s+/).map(function (tok) {
      var m = /^([A-G])(#?)(\d)(?:\/([\d.]+))?$/.exec(tok);
      var n = 12 * (Number(m[3]) + 1) + NAMES.indexOf(m[1] + m[2]), len = m[4] ? Number(m[4]) : 1;
      var x = { n: n, len: len, at: at }; at += len; return x;
    });
  }
  var SONGS = {
    'Twinkle Twinkle': { bpm: 100, bar: 4, pulse: 1, notes: tune('C4 C4 G4 G4 A4 A4 G4/2 F4 F4 E4 E4 D4 D4 C4/2 G4 G4 F4 F4 E4 E4 D4/2 G4 G4 F4 F4 E4 E4 D4/2 C4 C4 G4 G4 A4 A4 G4/2 F4 F4 E4 E4 D4 D4 C4/2') },
    'Ode to Joy': { bpm: 100, bar: 4, pulse: 1, notes: tune('E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4/1.5 D4/0.5 D4/2 E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4/1.5 C4/0.5 C4/2') },
    'Frère Jacques': { bpm: 100, bar: 4, pulse: 1, notes: tune('C5 D5 E5 C5 C5 D5 E5 C5 E5 F5 G5/2 E5 F5 G5/2 G5/0.5 A5/0.5 G5/0.5 F5/0.5 E5 C5 G5/0.5 A5/0.5 G5/0.5 F5/0.5 E5 C5 C5 G4 C5/2 C5 G4 C5/2') },
    'Row Row Row Your Boat': { bpm: 180, bar: 6, pulse: 3, notes: tune('C4/3 C4/3 C4/2 D4/1 E4/3 E4/2 D4/1 E4/2 F4/1 G4/6 C5 C5 C5 G4 G4 G4 E4 E4 E4 C4 C4 C4 G4/2 F4/1 E4/2 D4/1 C4/6') },
    'Happy Birthday': { bpm: 100, bar: 3, pulse: 1, start: 2, notes: tune('G4/0.75 G4/0.25 A4 G4 C5 B4/2 G4/0.75 G4/0.25 A4 G4 D5 C5/2 G4/0.75 G4/0.25 G5 E5 C5 B4 A4/2 F5/0.75 F5/0.25 E5 C5 D5 C5/2') },
  };
  var MODES = {
    wait: 'Play the gold key; the outlined key comes next. The lights wait for you.',
    own: 'No lights this time: play the tune. If you play a wrong note, the right one lights up.',
    time: 'Press Start. After a bar of clicks the lights move in time: play each note as it lights up.',
  };
  var song = { name: store.get('jam-song', ''), mode: store.get('jam-song-mode', 'wait'), speed: store.get('jam-song-speed', 0.7), backing: store.get('jam-song-backing', 'click'), counts: {}, streak: 0, best: 0, i: 0, hint: false, hints: 0, run: null };
  var roll = [];
  function curSong() { return SONGS[song.name] || null; }
  function songSay(text) { $('#songMsg').textContent = text; }

  // Lights on the piano: wait and own modes follow song.i; a timed run (in time, or Hear it) follows the clock.
  function songLights() {
    guideLit = []; guideNext = [];
    var sg = curSong(); if (!sg) return;
    if (song.run) {
      var beat = runBeat();
      sg.notes.forEach(function (x) {
        if (beat >= x.at && beat < x.at + x.len * 0.85) guideLit.push(x.n);   // off briefly between repeated notes
        else if (song.run.kind === 'time' && beat >= x.at - sg.pulse && beat < x.at) guideNext.push(x.n);
      });
      return;
    }
    var x = sg.notes[song.i]; if (!x) return;
    if (song.mode === 'wait' || song.hint) guideLit.push(x.n);
    if (song.mode === 'wait' && sg.notes[song.i + 1]) guideNext.push(sg.notes[song.i + 1].n);
  }
  function runBeat() { return (A.ctx.currentTime - song.run.t0) / song.run.spb; }

  // A note was played (laptop keys, piano, pretend player or Pico). Only the lit note counts: same note, same octave.
  // Feedback is a word for each note and a streak, like a dance game, but generous: the ear is the real judge.
  //   In time: Perfect, Great or OK by how close to the beat (in seconds; wider at slower speeds, since USB and
  //   speakers add a little lag), Miss if a note goes by unplayed. Wait for me / On my own: "Nice!" for a right note.
  var GRADES = [['Perfect', 0.1], ['Great', 0.2], ['OK', 0.3]];
  function windowScale() { return 1 + (1 - song.speed) * 0.5; }
  function songHeard(n) {
    var sg = curSong(); if (!sg) return;
    if (song.run) {
      if (song.run.kind !== 'time') return;
      var now = A.ctx.currentTime, best = null, bestD = 9;
      sg.notes.forEach(function (x) {
        var d = Math.abs(now - (song.run.t0 + x.at * song.run.spb));
        if (!x.grade && x.n === n && d < bestD) { best = x; bestD = d; }
      });
      if (!best) return;
      var k = windowScale(), g = GRADES.filter(function (gr) { return bestD <= gr[1] * k; })[0];
      if (!g) return;   // too early or late to count: the note can still be played in time
      best.grade = g[0]; tally(g[0]);
      return;
    }
    var x = sg.notes[song.i]; if (!x) return;
    if (n === x.n) {
      tally('Nice');
      song.i++; song.hint = false;
      if (song.i >= sg.notes.length) songSay(song.mode === 'own'
        ? 'You played it on your own' + (song.hints ? ' (with ' + song.hints + (song.hints === 1 ? ' hint)' : ' hints)') : '!') + streakNote() + ' Start over, or try In time.'
        : 'You played the whole tune!' + streakNote() + ' Play it again, or try On my own.');
      else songSay(MODES[song.mode] + ' Note ' + (song.i + 1) + ' of ' + sg.notes.length + '.');
    } else {
      song.streak = 0; paintStreak();
      if (song.mode === 'own' && !song.hint) { song.hint = true; song.hints++; }
    }
    songLights(); paintKeys(); paintRoll();
  }
  // Count a result, show its word over the piano, keep the streak.
  function tally(word) {
    song.counts[word] = (song.counts[word] || 0) + 1;
    if (word === 'Miss') song.streak = 0; else { song.streak++; song.best = Math.max(song.best, song.streak); }
    var j = $('#judge');
    j.textContent = word === 'Nice' ? 'Nice!' : word === 'Miss' ? 'Miss' : word + '!';
    j.className = 'judge show j-' + word.toLowerCase();
    void j.offsetWidth; j.classList.add('pop');   // restart the pop each time
    paintStreak();
  }
  function streakNote() { return song.best >= 3 ? ' Best streak: ' + song.best + '.' : ''; }
  function paintStreak() { $('#streak').textContent = song.streak >= 3 ? song.streak + ' in a row' : ''; }
  function resetTally() { song.counts = {}; song.streak = 0; song.best = 0; $('#judge').className = 'judge'; paintStreak(); }
  // "Perfect 18 · Great 12 · OK 6 · Miss 4 · best streak 15"
  function summary() {
    var c = song.counts, parts = ['Perfect', 'Great', 'OK', 'Miss'].filter(function (w) { return c[w]; }).map(function (w) { return w + ' ' + c[w]; });
    if (song.best >= 3) parts.push('best streak ' + song.best);
    return parts.join(' \u00b7 ');
  }

  // Hear it (the tune plays itself) or In time (clicks, then the lights move; you play).
  function runSong(kind) {
    var a = audio(), sg = curSong(); if (!a || !sg) return;
    stopSong(true);
    var spb = 60 / (sg.bpm * song.speed), now = a.ctx.currentTime + 0.1;
    var off = sg.start || 0, count = kind === 'time' ? sg.bar + off : 0, t0 = now + count * spb;
    var last = sg.notes[sg.notes.length - 1], total = last.at + last.len;
    if (!a.songBus) { a.songBus = a.ctx.createGain(); a.songBus.connect(a.bus); }
    if (!a.songSynthBus) { a.songSynthBus = a.ctx.createGain(); a.songSynthBus.connect(a.synthBus); }
    if (kind === 'time') resetTally();
    sg.notes.forEach(function (x) {
      if (kind === 'time') x.grade = null;
      if (kind === 'hear') noteAt(x.n, keySound, t0 + x.at * spb, x.len * spb * 0.9, a.songSynthBus, { soundId: keySoundId, ch: 0, tag: 'song', vel: 95 });
    });
    for (var u = -count; u < total; u += sg.pulse) click(t0 + u * spb, (u + off) % sg.bar === 0);   // count-in: always clicks
    backing(sg, t0, spb, total, off);
    song.run = { kind: kind, t0: t0, spb: spb, end: t0 + total * spb, hits: 0 };
    songSay(kind === 'hear' ? 'Listen, and watch the keys.' : 'Count in: ' + Math.round(count / sg.pulse) + ' clicks, then play.');
    paintSongButtons();
  }
  // The song's backing, in its own metre: a click on each count, or a simple drum beat (a band's "boom-chick").
  //   4 counts a bar: kick on 1 and 3, snare on 2 and 4, hi-hat on every half count.
  //   3 counts (a waltz): kick on 1, hi-hat on 1, 2 and 3.   6 quavers in twos of three: kick on 1, snare on 4, hi-hat on each.
  function backing(sg, t0, spb, total, off) {
    if (song.backing === 'none') return;
    for (var u = 0; u < total; u += sg.pulse) {
      var pos = (u + off) % sg.bar;
      if (song.backing === 'click') { click(t0 + u * spb, pos === 0); continue; }
      var t = t0 + u * spb;
      if (sg.pulse === 3) { drumAt(pos === 0 ? 'kick' : 'snare', t, A.songBus, 0, 1, null, 'song'); for (var q = 0; q < 3; q++) drumAt('hat', t + q * spb, A.songBus, 0, 1, null, 'song'); }
      else if (sg.bar === 3) { if (pos === 0) drumAt('kick', t, A.songBus, 0, 1, null, 'song'); drumAt('hat', t, A.songBus, 0, 1, null, 'song'); }
      else { drumAt(pos % 2 === 0 ? 'kick' : 'snare', t, A.songBus, 0, 1, null, 'song'); drumAt('hat', t, A.songBus, 0, 1, null, 'song'); drumAt('hat', t + spb / 2, A.songBus, 0, 1, null, 'song'); }
    }
  }
  function click(t, strong) {
    var c = A.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.value = strong ? 1500 : 1000;
    g.gain.setValueAtTime(strong ? 0.25 : 0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    o.connect(g); g.connect(A.songBus); o.start(t); o.stop(t + 0.05);
  }
  function stopSong(quiet) {
    gm.cancel('song'); gm.allOff(0);
    if (A && A.songBus) { A.songBus.disconnect(); A.songBus = A.ctx.createGain(); A.songBus.connect(A.bus); }
    if (A && A.songSynthBus) { A.songSynthBus.disconnect(); A.songSynthBus = A.ctx.createGain(); A.songSynthBus.connect(A.synthBus); }
    song.run = null;
    if (!quiet) { songLights(); paintKeys(); paintRoll(); paintSongButtons(); }
  }
  function songFrame() {
    var sg = curSong(), r = song.run;
    if (!sg) { song.run = null; return; }
    if (r.kind === 'time' && !r.going && A.ctx.currentTime >= r.t0) { r.going = true; songSay('Play each note as it lights up.'); }
    if (r.kind === 'time') {   // notes that went by unplayed are a Miss
      var late = A.ctx.currentTime - GRADES[2][1] * windowScale();
      sg.notes.forEach(function (x) { if (!x.grade && r.t0 + x.at * r.spb < late) { x.grade = 'Miss'; tally('Miss'); } });
    }
    if (A.ctx.currentTime > r.end + 0.4) {
      var kind = r.kind;
      stopSong();
      songSay(kind === 'time' ? summary() + '. Play it again, or try a faster speed.'
        : 'That’s the tune. Now play it: the lights will wait for you.');
      if (kind === 'hear' && song.mode !== 'wait') songSay('That’s the tune. ' + MODES[song.mode]);
      return;
    }
    songLights(); paintKeys(); paintRoll();
  }

  // The tune strip: one bar per note, its length how long the note lasts and its height how high it is, so you see
  // the tune's shape and rhythm before you play it.
  function drawRoll() {
    var sg = curSong(), box = $('#roll'); box.replaceChildren(); roll = [];
    box.hidden = !sg; if (!sg) return;
    var ns = sg.notes.map(function (x) { return x.n; }), lo = Math.min.apply(null, ns), hi = Math.max.apply(null, ns);
    var W = 26 / sg.pulse, H = 5, last = sg.notes[sg.notes.length - 1];
    var inner = el('div', 'rollin'); inner.style.width = ((last.at + last.len) * W + 8) + 'px'; inner.style.height = ((hi - lo) * H + 14) + 'px';
    for (var u = (sg.bar - (sg.start || 0)) % sg.bar; u <= last.at + last.len; u += sg.bar) { var bl = el('div', 'rbar'); bl.style.left = (u * W) + 'px'; inner.appendChild(bl); }
    sg.notes.forEach(function (x) {
      var d = el('div', 'rn'); d.style.left = (x.at * W + 4) + 'px'; d.style.width = Math.max(5, x.len * W - 3) + 'px'; d.style.bottom = ((x.n - lo) * H + 3) + 'px';
      roll.push(d); inner.appendChild(d);
    });
    box.appendChild(inner); paintRoll();
  }
  var rollCur = -1;
  function paintRoll() {
    var sg = curSong(); if (!sg) return;
    var beat = song.run ? runBeat() : null, cur = -1;
    sg.notes.forEach(function (x, i) {
      var now = song.run ? beat >= x.at && beat < x.at + x.len : i === song.i;
      var done = song.run ? beat >= x.at + x.len : i < song.i;
      if (now) cur = i;
      roll[i].classList.toggle('cur', now); roll[i].classList.toggle('done', done);
      ['perfect', 'great', 'ok', 'miss'].forEach(function (w) { roll[i].classList.toggle('g-' + w, (x.grade || '').toLowerCase() === w); });
    });
    if (cur !== rollCur && cur >= 0) { var box = $('#roll'); box.scrollLeft = Math.max(0, roll[cur].offsetLeft - box.clientWidth / 3); }
    rollCur = cur;
  }
  function paintSongButtons() {
    var sg = curSong(), timed = song.mode === 'time';
    ['#songMode', '#songSpeed', '#songBacking', '#songHear', '#songStart'].forEach(function (q) { $(q).disabled = !sg; });
    $('#songHear').textContent = song.run && song.run.kind === 'hear' ? '■ Stop' : '▶ Hear it';
    $('#songStart').textContent = song.run && song.run.kind === 'time' ? '■ Stop' : timed ? 'Start' : 'Start over';
  }
  function resetSong() {
    stopSong(true); song.i = 0; song.hint = false; song.hints = 0; rollCur = -1; resetTally();
    var sg = curSong();
    if (sg) { sg.notes.forEach(function (x) { x.grade = null; }); if (view.oct !== 0) { keysOff(); down = {}; view.oct = 0; } }   // the songs sit on the keys' home octave
    songSay(sg ? MODES[song.mode] + (song.mode === 'time' ? '' : ' Note 1 of ' + sg.notes.length + '.') : 'Pick a song to learn its tune. The lights show you which keys to play.');
    buildKeyMap(); drawRoll(); paintGuide(); paintSongButtons(); paintMissing();
  }
  function fillSongs() {
    var sel = $('#song'), o0 = el('option', '', 'Pick a song…'); o0.value = ''; sel.appendChild(o0);
    Object.keys(SONGS).forEach(function (k) { var o = el('option', '', k); o.value = k; sel.appendChild(o); });
    sel.value = curSong() ? song.name : ''; $('#songMode').value = song.mode; $('#songSpeed').value = String(song.speed); $('#songBacking').value = song.backing;
  }
  $('#song').addEventListener('change', function (e) { song.name = e.target.value; store.set('jam-song', song.name); resetSong(); e.target.blur(); });
  $('#songMode').addEventListener('change', function (e) { song.mode = e.target.value; store.set('jam-song-mode', song.mode); resetSong(); e.target.blur(); });
  $('#songSpeed').addEventListener('change', function (e) { song.speed = Number(e.target.value); store.set('jam-song-speed', song.speed); if (song.run) runSong(song.run.kind); e.target.blur(); });
  $('#songBacking').addEventListener('change', function (e) { song.backing = e.target.value; store.set('jam-song-backing', song.backing); if (song.run) runSong(song.run.kind); e.target.blur(); });
  // Loops are the advanced part: hidden until switched on.
  function paintLoops() {
    $('#loopsOn').checked = view.loops; $('#loopPanel').hidden = !view.loops;
    if (!view.loops && playing) stop();
    $('#partNote').hidden = !view.loops;
    buildKeyMap(); paintGuide(); drawPlayers(); paintTaken();
  }
  $('#loopsOn').addEventListener('change', function (e) { view.loops = e.target.checked; store.set('jam-loops-on', view.loops); paintLoops(); e.target.blur(); });
  $('#songHear').addEventListener('click', function () { if (song.run && song.run.kind === 'hear') stopSong(); else runSong('hear'); });
  $('#songStart').addEventListener('click', function () {
    if (song.run && song.run.kind === 'time') {
      stopSong();
      var done = curSong().notes.filter(function (x) { return x.grade; }).length;
      songSay(done ? 'Stopped after ' + done + ' notes: ' + summary() + '.' : 'Stopped.');
      return;
    }
    if (song.mode === 'time') runSong('time'); else resetSong();
  });

  // ---------- Pads: each player's buttons, laid out as they are on the Pico ----------
  // A layout is a shape (columns × rows) and the note each key sends, numbered row by row from the top left, as
  // CircuitPython's keypad.KeyMatrix (and the course's grid.py, for the Pimoroni keypad) numbers them. Presets match
  // the course code and the Pico simulator's parts. Each player card has its own layout; so does the Keys panel (for
  // the laptop and mouse player). Set up opens a window for one of them.
  var C_MAJOR = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24, 26];
  var OCT_ROW = [0, 2, 4, 5, 7, 9, 11, 12];
  var PIANO_8X4 = [
    null, 13, 15, null, 18, 20, 22, null,
    12, 14, 16, 17, 19, 21, 23, 24,
    null, 1, 3, null, 6, 8, 10, null,
    0, 2, 4, 5, 7, 9, 11, null,
  ];
  var PAD_PRESETS = {
    '4×4 grid, C major scale (Keys to notes, Any grid)': { cols: 4, rows: 4, notes: C_MAJOR.map(function (x) { return 60 + x; }) },
    '4×4 grid, every note (Sixteen keys)': { cols: 4, rows: 4, notes: C_MAJOR.map(function (x, i) { return 60 + i; }) },
    '8×4 grid, 1 octave per row (2 pads)': { cols: 8, rows: 4, notes: Array.from({ length: 32 }, function (_, i) { return i === 31 ? null : Math.min(127, 48 + Math.floor(i / 8) * 12 + OCT_ROW[i % 8]); }) },
    '8×4 grid, 2-octave piano (2 pads)': { cols: 8, rows: 4, notes: PIANO_8X4.map(function (x) { return x == null ? null : 60 + x; }) },
    '8 buttons, C major (GP2 to GP9)': { cols: 8, rows: 1, notes: [60, 62, 64, 65, 67, 69, 71, 72] },
    'Empty 4×4': { cols: 4, rows: 4, notes: C_MAJOR.map(function () { return null; }) },
  };
  var myPads = store.get('jam-pads', {});
  function okPad(p) { return p && p.cols > 0 && p.rows > 0 && Array.isArray(p.notes) && p.notes.length === p.cols * p.rows; }
  function copyPad(name, p) { return { name: name, cols: p.cols, rows: p.rows, notes: p.notes.slice(), key: p.key || 60, changed: false }; }
  function defaultPad() { var f = Object.keys(PAD_PRESETS)[0]; return copyPad(f, PAD_PRESETS[f]); }
  var pick = -1, setupWho = null, dlgEls = [];

  // Draw a pad into box. opts.who: whose notes a click plays ('kw' = whoever the laptop keys play);
  // opts.letters: show laptop letters; opts.pick: clicking chooses a pad to change instead of playing.
  function renderPad(box, pd, opts) {
    box.replaceChildren(); var els = [];
    box.style.gridTemplateColumns = 'repeat(' + pd.cols + ', minmax(0, 1fr))';
    var letters = {};
    if (opts.letters) Object.keys(keyMap).forEach(function (c) { if (!letters[keyMap[c]]) letters[keyMap[c]] = c.toUpperCase(); });
    pd.notes.forEach(function (n, i) {
      var isSplitDrum = opts.split && (i % pd.cols) < 4;
      var fam = (n != null && (opts.drumFamily || isSplitDrum)) ? ' ' + drumFamily(n) : '';
      var c = el('button', 'pk' + (n == null ? ' none' : '') + fam + (opts.pick && i === pick ? ' pick' : '')); c.type = 'button';
      var labelFn = isSplitDrum ? drumName : (opts.names || noteName);
      c.setAttribute('aria-label', 'Key ' + i + (n == null ? ', no note yet' : ', ' + labelFn(n) + ', note ' + n));
      c.appendChild(el('b', '', n == null ? '–' : labelFn(n)));
      c.appendChild(el('span', 'pkn', 'key ' + i + (n != null && letters[n] ? ' · ' + letters[n] : '')));
      c.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        if (opts.pick) { pick = pick === i ? -1 : i; paintSetup(); return; }
        if (n == null) return;
        try { c.setPointerCapture(e.pointerId); } catch (x) { /* fine */ }
        if (isSplitDrum) { drumHit(n, 100, opts.who); return; }
        if (String(opts.who).indexOf('drum:') === 0) { drumHit(n, 100, opts.who.slice(5)); return; }
        var w = opts.who === 'kw' ? kw() : opts.who; c.dataset.who = w; keyOn(n, 100, w);
      });
      var up = function () { if (n != null && c.dataset.who) { keyOff(n, c.dataset.who); delete c.dataset.who; } };
      c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('lostpointercapture', up);
      els.push([n, c]); box.appendChild(c);
    });
    return els;
  }
  // A small piano for a player card, covering the notes of that player's layout.
  function renderMiniPiano(box, pd, who) {
    box.replaceChildren(); var els = [];
    var ns = pd.notes.filter(function (n) { return n != null; });
    var lo = ns.length ? Math.min.apply(null, ns) : 60, hi = ns.length ? Math.max.apply(null, ns) : 84;
    if (isBlack(lo)) lo--; if (isBlack(hi)) hi++;
    var whites = []; for (var n = lo; n <= hi; n++) if (!isBlack(n)) whites.push(n);
    var w = 100 / whites.length;
    function key(n, black) {
      var k = el('button', black ? 'b' : 'w'); k.type = 'button'; k.setAttribute('aria-label', noteName(n));
      if (!black && n % 12 === 0) k.appendChild(el('span', '', noteName(n)));
      k.addEventListener('pointerdown', function (e) { e.preventDefault(); try { k.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } keyOn(n, 100, who); });
      var up = function () { keyOff(n, who); };
      k.addEventListener('pointerup', up); k.addEventListener('pointercancel', up);
      els.push([n, k]); return k;
    }
    whites.forEach(function (n) { box.appendChild(key(n, false)); });
    for (n = lo; n <= hi; n++) if (isBlack(n)) {
      var before = whites.filter(function (x) { return x < n; }).length, k = key(n, true);
      k.style.left = 'calc(' + (before * w) + '% - ' + (w * 0.3) + '%)'; k.style.width = (w * 0.6) + '%'; box.appendChild(k);
    }
    return els;
  }
  // Song notes a layout can't play.
  function missingFor(pd) {
    var sg = curSong(), miss = [];
    if (sg) sg.notes.forEach(function (x) { if (pd.notes.indexOf(x.n) < 0 && miss.indexOf(x.n) < 0) miss.push(x.n); });
    return miss.map(noteName);
  }
  function paintMissing() {
    if (typeof cards === 'object') players.forEach(function (p) { if (cards[p.id]) paintCardMissing(p); });
  }
  function paintPianoToggle() {
    var hide = !!view.pianoHidden;
    $('#pianoWrap').hidden = hide;
    $('#pianoToggle').textContent = hide ? 'Show piano' : 'Hide piano';
    $('#pianoToggle').setAttribute('aria-pressed', String(hide));
    var p = view.keysTo && playerById(view.keysTo);
    $('#keyHint').hidden = hide || !!p;
    if (hide) $('#guideHint').hidden = true; else paintGuide();
  }
  $('#pianoToggle').addEventListener('click', function () {
    view.pianoHidden = !view.pianoHidden;
    store.set('jam-piano-hidden', view.pianoHidden);
    paintPianoToggle();
  });
  $('#pianoRange').addEventListener('change', function (e) {
    view.pianoRange = Number(e.target.value) === 4 ? 4 : 2;
    store.set('jam-piano-range', view.pianoRange);
    drawPiano();
    e.target.blur();
  });

  // ---------- Set up a pad (a window for one player's pad) ----------
  function setupPad() { var p = playerById(setupWho); return p && p.pad; }
  function saveSetup() { savePlayers(); drawPlayers(); }
  function openSetup(who) {
    setupWho = who; pick = 0;
    var p = playerById(who); if (!p) return;
    $('#padDlgTitle').textContent = 'Set up ' + (p.name || 'this player') + '’s pad';
    $('#padDlg').style.setProperty('--pc', COLOURS[p.ci]);
    paintSetup();
    try { $('#padDlg').showModal(); } catch (x) { $('#padDlg').setAttribute('open', ''); }
  }
  function fillLayouts(sel, pd) {
    sel.replaceChildren();
    function add(group, name, val) { var o = el('option', '', name); o.value = val; group.appendChild(o); }
    var g1 = el('optgroup'); g1.label = 'Starting layouts'; Object.keys(PAD_PRESETS).forEach(function (k) { add(g1, k, 'p:' + k); }); sel.appendChild(g1);
    if (Object.keys(myPads).length) { var g2 = el('optgroup'); g2.label = 'Yours'; Object.keys(myPads).forEach(function (k) { add(g2, k, 'm:' + k); }); sel.appendChild(g2); }
    var known = !pd.changed && (PAD_PRESETS[pd.name] || myPads[pd.name]);
    if (!known) add(sel, pd.name + (pd.changed ? ' (changed)' : ''), '');   // changed, or sent by the Pico
    sel.value = known ? (myPads[pd.name] ? 'm:' : 'p:') + pd.name : '';
  }
  function layoutFrom(v) { var name = v.slice(2), src = v[0] === 'p' ? PAD_PRESETS[name] : myPads[name]; return src ? copyPad(name, src) : null; }
  function paintSetup() {
    var pd = setupPad(); if (!pd) return;
    dlgEls = renderPad($('#dlgPad'), pd, { pick: true });
    $('#dlgPad').style.maxWidth = (pd.cols * 80) + 'px';
    fillLayouts($('#padLayout'), pd);
    $('#padSize').value = pd.cols + 'x' + pd.rows;
    $('#padDelete').hidden = !myPads[pd.name] || pd.changed;
    $('#padPickMsg').textContent = pick < 0 ? 'Tap a pad to change it.' : 'Key ' + pick + ': press the key on your Pico that should be here (or a laptop key, or type a note below).';
    var py = pd.notes.map(function (n) { return n == null ? 'None' : String(n); });
    var lines = []; for (var r = 0; r < pd.rows; r++) lines.push('    ' + py.slice(r * pd.cols, (r + 1) * pd.cols).join(', ') + ',');
    $('#padCode').textContent = '# key 0 is top left, then row by row\nNOTES = [\n' + lines.join('\n') + '\n]';
    paintKeys();
  }
  // While setting up, the next note played (any Pico, laptop key, or typed) goes on the chosen pad, then the next pad
  // is chosen, so pressing your keys in order fills the layout.
  function padHeard(n) {
    if (pick < 0 || !$('#padDlg').open) return false;
    var pd = setupPad(); if (!pd) return false;
    pd.notes[pick] = n; pd.changed = true;
    pick = pick + 1 < pd.notes.length ? pick + 1 : -1;
    saveSetup(); paintSetup();
    return true;
  }
  function setSetupPad(pd) {
    var p = playerById(setupWho); if (p) p.pad = pd;
    pick = 0; saveSetup(); paintSetup();
  }
  $('#padLayout').addEventListener('change', function (e) { var pd = layoutFrom(e.target.value); if (pd) setSetupPad(pd); e.target.blur(); });
  $('#padSize').addEventListener('change', function (e) {
    // keys keep their numbers (the Pico numbers them row by row), so key 5 keeps its note in any shape
    var pd = setupPad(), cr = e.target.value.split('x').map(Number), notes = [];
    for (var i = 0; i < cr[0] * cr[1]; i++) notes.push(i < pd.notes.length ? pd.notes[i] : null);
    pd.cols = cr[0]; pd.rows = cr[1]; pd.notes = notes; pd.changed = true; pick = 0;
    saveSetup(); paintSetup(); e.target.blur();
  });
  $('#padSave').addEventListener('click', function () {
    var pd = setupPad(), name = $('#padName').value.trim() || (pd.changed ? '' : pd.name);
    if (!name) { $('#padName').focus(); return; }
    if (PAD_PRESETS[name]) name += ' (mine)';
    myPads[name] = { cols: pd.cols, rows: pd.rows, notes: pd.notes.slice(), key: pd.key || 60 };
    store.set('jam-pads', myPads); $('#padName').value = '';
    setSetupPad(copyPad(name, myPads[name]));
  });
  $('#padDelete').addEventListener('click', function () {
    delete myPads[setupPad().name]; store.set('jam-pads', myPads); setSetupPad(defaultPad());
  });
  $('#padNote').addEventListener('keydown', function (e) {
    e.stopPropagation();
    if (e.key !== 'Enter') return;
    var t = e.target.value.trim(), m = /^([A-Ga-g])(#?)(-?\d)$/.exec(t), n = /^\d+$/.test(t) ? Number(t) : m ? 12 * (Number(m[3]) + 1) + NAMES.indexOf(m[1].toUpperCase() + m[2]) : -1;
    if (n >= 0 && n <= 127) { e.target.value = ''; padHeard(n); }
  });
  $('#padCopy').addEventListener('click', function () {
    try { navigator.clipboard.writeText($('#padCode').textContent); $('#padCopy').textContent = 'Copied'; setTimeout(function () { $('#padCopy').textContent = 'Copy'; }, 1200); } catch (x) { /* select it by hand */ }
  });
  $('#padDone').addEventListener('click', function () { $('#padDlg').close(); });
  $('#padDlg').addEventListener('close', function () { pick = -1; setupWho = null; dlgEls = []; paintKeys(); });

  // ---------- Players: each MIDI instrument (a Pico running usb_midi, or a USB MIDI keyboard) is its own player ----------
  // midi.js merges every instrument into one, so Jam Pad listens to each input itself to know who played. midi.js is
  // still used, unchanged, for its pretend keyboard where Web MIDI is missing; that plays the Keys sound.
  var COLOURS = ['#ff6b6b', '#4dabf7', '#94d82d', '#f783ac', '#ff922b', '#20c997'];
  var FIRST_SOUNDS = ['gm:0', 'gm:4', 'gm:24', 'gm:33', 'gm:12', 'gm:48'];
  var PARTS = [['', 'Jams over the loop'], ['bass', 'Takes over the bass'], ['notes', "Takes over the loop's notes"]];   // bass: the lowest note on each beat; drums keep going
  var players = store.get('jam-players', []).filter(function (p) { return p && p.id && COLOURS[p.ci]; });
  players.forEach(function (p) { p.input = null; if (!okPad(p.pad)) p.pad = null; if (p.show !== 'piano') p.show = 'pad'; });   // cards are remembered; instruments join them when plugged in
  var midiAccess = null, cards = {}, PRETEND = 'pretend';
  // Who the laptop keys, the piano on screen and the pretend keyboard play: the Keys panel ('k'), or a pretend player.
  function kw() { return view.keysTo && playerById(view.keysTo) ? view.keysTo : 'k'; }
  function keysTo(id) {
    keysOff(); down = {}; view.keysTo = id;
    drawPlayers(); paintKeysTo();
  }
  function paintKeysTo() {
    var p = view.keysTo && playerById(view.keysTo);
    $('#keysToNote').hidden = !p;
    $('#keyHint').hidden = !!p || !!view.pianoHidden;   // the laptop keys are the pretend player's pad, not the scale
    $('#keysLaptopCtl').classList.toggle('dimmed', !!p);
    $('#keysOctCtl').classList.toggle('dimmed', !!p);
    ['#keyMode', '#octDown', '#octUp'].forEach(function (q) { $(q).disabled = !!p; });
    if (p) { $('#keysToName').textContent = p.name || 'a pretend player'; $('#keysToNote').style.setProperty('--pc', COLOURS[p.ci]); }
  }
  // A pretend player stands in for a Pico, for testing or a demo: a card like any other, played from the laptop keys.
  function addPretend() {
    audio();
    var p = newPlayer();
    if (!p) { $('#midiStatus').textContent = COLOURS.length + ' players at most.'; return; }
    p.input = PRETEND; p.name = 'Pretend ' + (p.ci + 1);
    pretendLayout(p, 0, 60); keysTo(p.id); paintTaken();
  }
  function playerById(id) { return players.filter(function (p) { return p.id === id; })[0]; }
  function savePlayers() { store.set('jam-players', players.map(function (p) { return { id: p.id, name: p.name, ci: p.ci, sound: p.sound, part: p.part, pad: p.pad, show: p.show }; })); }
  function taken() { var t = {}; if (!view.loops) return t; players.forEach(function (p) { if (p.input && p.part) t[p.part] = t[p.part] || p; }); return t; }
  function newPlayer() {
    var used = players.map(function (p) { return p.ci; }), ci = 0;
    while (used.indexOf(ci) >= 0) ci++;
    if (ci >= COLOURS.length) return null;
    var p = { id: 'p' + ci + '-' + Date.now().toString(36), name: 'Player ' + (ci + 1), ci: ci, sound: FIRST_SOUNDS[ci], part: '', input: null, pad: defaultPad(), show: 'pad' };
    players.push(p); players.sort(function (a, b) { return a.ci - b.ci; });
    return p;
  }
  // Match plugged-in instruments to cards: one that leaves frees its card; a new one takes the first empty card.
  function syncInputs() {
    var live = {}, full = false;
    midiAccess.inputs.forEach(function (inp) { if (inp.state !== 'disconnected') live[inp.id] = inp; });
    players.forEach(function (p) { if (p.input && p.input !== PRETEND && !live[p.input]) { allOff(p.id); p.input = null; p.key = null; p.mode = null; p.layoutMode = null; p.stickMode = null; } });
    Object.keys(live).forEach(function (id) {
      var inp = live[id], p = players.filter(function (x) { return x.input === id; })[0];
      if (!p) p = players.filter(function (x) { return !x.input; })[0] || newPlayer();
      if (!p) { full = true; inp.onmidimessage = null; return; }
      p.input = id;
      inp.onmidimessage = function (e) { fromInput(id, e.data); };
    });
    var n = Object.keys(live).length;
    $('#midiStatus').textContent = (n ? n + ' plugged in. ' : 'Nothing plugged in yet. ') + (full ? COLOURS.length + ' players at most.' : 'Plug more in any time.');
    savePlayers(); drawPlayers(); paintTaken();
  }
  function fromInput(id, d) {
    var p = players.filter(function (x) { return x.input === id; })[0];
    if (!p) return;
    var type = d[0] & 0xf0, ch = d[0] & 0x0f, a = d[1], b = d[2];
    if (ch === 9 && (type === 0x90 || type === 0x80)) { if (type === 0x90 && b > 0) drumHit(a, b, p.id); return; }
    if (type === 0x90 && b > 0) keyOn(a, b, p.id);
    else if (type === 0x80 || (type === 0x90 && b === 0)) keyOff(a, p.id);
    else if (type === 0xe0) setBend(Math.max(-1, Math.min(1, ((b << 7 | a) - 8192) / 8192)), p.id);
    else if (type === 0xb0 && a === 1) setMod(b, p.id);
    else if (type === 0xb0 && a === 64) setSustain(b, p.id);
    else if (type === 0xb0 && a === 74) setFilter(b, p.id);
    else if (type === 0xb0 && a === 24) looperPedal(b >= 64);
    else if (type === 0xb0 && a === 25) { p.stickMode = b; paintInfo(p); }
    else if (type === 0xb0 && a === CC_KEY) setPlayerKey(p, b);
    else if (type === 0xb0 && a === CC_SHIFT) { p.mode = b; paintInfo(p); }
    else if (type === 0xb0 && a === CC_LAYOUT) {
      p.layoutMode = b;
      if (p.pad && p.pad.cols === 8 && b <= 2) { p.pad.cols = 4; p.pad.rows = 4; p.pad.notes = p.pad.notes.slice(0, 16); }
      laterDraw();
    }
    else if (type === 0xb0 && a >= CC_PAD0 && a < CC_PAD0 + 32) setPadNote(p, a - CC_PAD0, b);
  }
  // A Pico can tell Jam Pad what it is doing, so its card works as the Pico's display (it has no screen of its own).
  // These are MIDI control changes, a second kind of message besides notes; all are optional:
  //   ControlChange(20, KEY)        my key is now KEY: the card shows it and its pad shifts to match
  //   ControlChange(21, 1 or 0)     Shift is held (1) or let go (0): the card goes dashed while held
  //   ControlChange(22, n)          my layout: 0 scale, 1 every note, 2 drums (drums are notes on channel 10)
  //   ControlChange(32 + k, note)   pad k (0 to 15) plays this note (0 = no note): sent when the layout changes, so
  //                                 the card's pad redraws itself in any layout, nothing to guess
  var CC_KEY = 20, CC_SHIFT = 21, CC_LAYOUT = 22, CC_PAD0 = 32;
  // A pretend player has no code, so its card makes the same three layouts a Pico's code would: the major scale from
  // the key, every note from the key, or an MPC-style drum kit (cymbals top, toms middle, kick/snare/hat bottom).
  var DRUM_KIT = [49, 51, 56, 70, 50, 47, 45, 54, 37, 39, 46, 64, 36, 38, 42, 44];
  function pretendLayout(p, layout, key) {
    allOff(p.id);
    p.layoutMode = layout; p.key = key;
    var cols = 4, notes;
    if (layout === 3) {
      cols = 8;
      notes = Array.from({ length: 32 }, function (_, i) {
        var r = Math.floor(i / 8), col = i % 8;
        if (col < 4) return DRUM_KIT[r * 4 + col];
        return i === 31 ? null : Math.min(127, key + C_MAJOR[r * 4 + (col - 4)]);
      });
    } else if (layout === 4) {
      cols = 8;
      notes = PIANO_8X4.map(function (x) { return x == null ? null : Math.min(127, key + x); });
    } else {
      notes = C_MAJOR.map(function (x, i) { return layout === 2 ? DRUM_KIT[i] : layout === 1 ? key + i : key + x; });
    }
    p.pad = { name: 'Pretend: ' + LAYOUT_NAMES[layout], cols: cols, rows: 4, notes: notes, key: key, changed: false };
    savePlayers(); drawPlayers();
  }
  var LAYOUT_NAMES = ['Scale', 'Every note', 'Drums', 'Split (8×4)', 'Piano (8×4)'];
  var drawSoon = null;
  function laterDraw() { clearTimeout(drawSoon); drawSoon = setTimeout(function () { savePlayers(); drawPlayers(); }, 40); }   // layouts arrive as a burst of 16 or 32
  function setPadNote(p, k, note) {
    if (!p.pad) p.pad = defaultPad();
    if (k >= p.pad.notes.length) {   // grow to 4x4 or 8x4, keeping key numbers
      var want = k >= 16 ? 32 : 16, cols = k >= 16 ? 8 : 4;
      var notes = []; for (var i = 0; i < want; i++) notes.push(i < p.pad.notes.length ? p.pad.notes[i] : null);
      p.pad.cols = cols; p.pad.rows = 4; p.pad.notes = notes;
    }
    p.pad.notes[k] = note === 0 ? null : note;   // 0 means "no note here" (a Shift pad or piano gap)
    p.pad.name = 'Sent by the Pico'; p.pad.changed = false;
    laterDraw();
  }
  function setPlayerKey(p, key) {
    if (!p.pad) p.pad = defaultPad();
    var shift = key - (p.pad.key || 60);
    if (shift) {
      allOff(p.id);
      p.pad.notes = p.pad.notes.map(function (n) { return n == null ? null : Math.max(0, Math.min(127, n + shift)); });
    }
    p.pad.key = key; p.key = key;
    savePlayers(); drawPlayers();
  }
  var STICK_MODES = ['Stick: Bend+Mod', 'Stick: Bend+Filter', 'Stick: ♭/♯ ±8ve'];
  function paintInfo(p) {
    var c = cards[p.id]; if (!c) return;
    var bits = [];
    if (p.layoutMode != null) bits.push(LAYOUT_NAMES[p.layoutMode] || 'Layout ' + p.layoutMode);
    if (p.key != null && p.layoutMode !== 2) bits.push('Key ' + noteName(p.key));
    if (p.stickMode != null && STICK_MODES[p.stickMode]) bits.push(STICK_MODES[p.stickMode]);
    if (p.mode) bits.push('Shift held');
    if (sustains[p.id]) bits.push('Sustain');
    if (mods[p.id] > 8) bits.push('Mod');
    if (filters[p.id] != null && Math.abs(filters[p.id] - 64) > 8) bits.push('Filter');
    c.info.textContent = bits.join(' \u00b7 ');
    c.card.classList.toggle('moded', !!p.mode);
  }
  function drawPlayers() {
    var box = $('#players'); box.replaceChildren(); cards = {};
    $('#playersEmpty').hidden = players.length > 0;
    players.forEach(function (p) {
      var card = el('div', 'pcard' + (p.input ? '' : ' empty')); card.style.setProperty('--pc', COLOURS[p.ci]);
      var top = el('div', 'ptop'), name = el('input');
      name.type = 'text'; name.value = p.name; name.maxLength = 20; name.setAttribute('aria-label', 'Player name');
      name.addEventListener('input', function () { p.name = name.value; savePlayers(); if (view.keysTo === p.id) paintKeysTo(); });
      top.append(el('span', 'pdot'), name);
      if (!p.input || p.input === PRETEND) {
        var x = el('button', 'premove', '×'); x.type = 'button'; x.title = 'Remove this card'; x.setAttribute('aria-label', 'Remove ' + p.name);
        x.addEventListener('click', function () {
          allOff(p.id); players.splice(players.indexOf(p), 1); savePlayers();
          if (view.keysTo === p.id) keysTo(null); else drawPlayers();
          paintTaken();
        });
        top.append(x);
      }
      var pretend = p.input === PRETEND;
      var info = el('div', 'pinfo');
      var stat = el('div', 'pstat', pretend ? 'Pretend player' : p.input ? 'Plugged in: play!' : 'Waiting for a Pico');
      var snd = el('select'); snd.setAttribute('aria-label', p.name + ' sound');
      fillSoundSelect(snd, validSound(p.sound) ? p.sound : 'gm:0', false);
      snd.addEventListener('change', function () {
        p.sound = snd.value; savePlayers();
        if (isGm(p.sound) && A) gm.setProgram(chanFor(p.id), gmById(p.sound).program);
        if (rec.on) recPush([0xc0 | chanFor(p.id), gmProgramForSound(p.sound)]);
        snd.blur();
      });
      var dkit = el('select'); dkit.setAttribute('aria-label', p.name + ' drum kit');
      [['acoustic', 'Acoustic'], ['electronic', 'Electronic (808)']].forEach(function (dk) { var o = el('option', '', dk[1]); o.value = dk[0]; dkit.appendChild(o); });
      dkit.value = drumKit;
      dkit.addEventListener('change', function () { setDrumKit(dkit.value); dkit.blur(); });
      var part = el('select'); part.setAttribute('aria-label', p.name + ' part');
      PARTS.forEach(function (pp) { var o = el('option', '', pp[1]); o.value = pp[0]; part.appendChild(o); });
      part.value = p.part || '';
      part.addEventListener('change', function () { p.part = part.value; savePlayers(); paintTaken(); if (playing) showBeat(shown); part.blur(); });
      var l1 = el('label', '', 'Sound'); l1.appendChild(snd);
      var l1d = el('label', '', 'Drum kit'); l1d.appendChild(dkit);
      var l2 = el('label', '', 'Part'); l2.appendChild(part);
      if (!p.pad) p.pad = defaultPad();
      if (p.pad.cols >= 8) card.classList.add('widecard');
      // the player's own pad (or a small piano), lit with their presses and the song guide
      var tabs = el('div', 'ptabs');
      [['pad', 'Pad'], ['piano', 'Piano']].forEach(function (t) {
        var b = el('button', 'quiet', t[1]); b.type = 'button'; b.setAttribute('aria-pressed', String(p.show === t[0]));
        b.addEventListener('click', function () { p.show = t[0]; savePlayers(); drawPlayers(); });
        tabs.appendChild(b);
      });
      var setup = el('button', 'quiet', 'Set up'); setup.type = 'button'; setup.title = 'Change which note each key plays';
      setup.addEventListener('click', function () { openSetup(p.id); });
      tabs.appendChild(setup);
      var drums = p.layoutMode === 2, split = p.layoutMode === 3 && p.pad.cols === 8;
      var asPiano = p.show === 'piano' && !drums && !split;   // drums & split always show as a pad
      var vbox = el('div', asPiano ? 'piano mini' : 'pad cardpad' + (drums || split ? ' drums' : ''));
      var cells = asPiano ? renderMiniPiano(vbox, p.pad, p.id) : renderPad(vbox, p.pad, { who: drums ? 'drum:' + p.id : p.id, names: drums ? drumName : null, drumFamily: drums, split: split });
      if (!asPiano) vbox.style.maxWidth = (p.pad.cols * 56) + 'px';
      var miss = el('div', 'pmiss');
      var lay = el('select'); lay.setAttribute('aria-label', p.name + ' pad layout'); fillLayouts(lay, p.pad);
      lay.addEventListener('change', function () { var pd = layoutFrom(lay.value); if (pd) { p.pad = pd; savePlayers(); drawPlayers(); } });
      var l3 = el('label', '', 'Pad layout'); l3.appendChild(lay);
      card.append(top, info, stat, tabs, vbox, miss);
      if (split) card.append(l1, l1d); else card.append(drums ? l1d : l1);
      if (!pretend) card.append(l3);   // a pretend player has its own layout controls
      if (view.loops) card.append(l2);   // taking over a part only matters with loops on
      if (pretend) {
        var ctl = el('div', 'pctl');
        var lsel = el('select'); lsel.setAttribute('aria-label', p.name + ' layout');
        LAYOUT_NAMES.forEach(function (nm, i) { var o = el('option', '', nm); o.value = String(i); lsel.appendChild(o); });
        lsel.value = String(p.layoutMode || 0);
        lsel.addEventListener('change', function () { pretendLayout(p, Number(lsel.value), p.key || 60); });
        var ll = el('label', '', 'Layout'); ll.appendChild(lsel); ctl.appendChild(ll);
        if (p.layoutMode !== 2) {
          var kb = el('div', 'pkey'); kb.appendChild(el('span', '', 'Key'));
          [['−8', -12, 'Octave down'], ['\u2212', -1, 'Key down a semitone'], ['C', 0, 'Key back to C'], ['+', 1, 'Key up a semitone'], ['+8', 12, 'Octave up']].forEach(function (b) {
            var btn = el('button', 'quiet', b[0]); btn.type = 'button'; btn.title = b[2];
            btn.addEventListener('click', function () { var k = p.key || 60; pretendLayout(p, p.layoutMode || 0, b[1] === 0 ? 60 : Math.max(24, Math.min(84, k + b[1]))); });
            kb.appendChild(btn);
          });
          ctl.appendChild(kb);
        }
        card.append(ctl);
        var use = el('button', 'quiet puse', view.keysTo === p.id ? 'Playing from the laptop keys' : 'Play it from the laptop keys');
        use.type = 'button'; use.setAttribute('aria-pressed', String(view.keysTo === p.id));
        use.addEventListener('click', function () { keysTo(view.keysTo === p.id ? null : p.id); });
        card.append(use);
      }
      cards[p.id] = { card: card, stat: stat, cells: cells, miss: miss, info: info };
      box.appendChild(card);
      paintCardMissing(p); paintInfo(p);
    });
    paintKeys();
  }
  function paintCardMissing(p) {
    var c = cards[p.id], m = p.layoutMode === 2 ? [] : missingFor(p.pad);
    c.miss.textContent = m.length ? 'This song also needs ' + m.join(', ') + '.' : '';
  }
  // A card lights up in its colour while that player holds a note.
  function paintCard(id, n) {
    var c = cards[id]; if (!c) return;
    var on = Object.keys(held).some(function (k) { return held[k].who === id; }) ||
      Object.keys(flashes).some(function (k) { return k.slice(0, k.lastIndexOf(':')) === id; });
    c.card.classList.toggle('on', on);
    var p = playerById(id);
    if (n !== undefined) c.stat.textContent = p && p.layoutMode === 2 ? 'Playing ' + drumName(n) : 'Playing ' + noteName(n) + ' (note ' + n + ')';
  }
  var pk = {};   // midi.js's pretend keyboard plays like the laptop keys (the Keys sound, or a pretend player)
  midi.onNote(function (n, v) { pk[n] = kw(); keyOn(n, v, pk[n]); });
  midi.onNoteOff(function (n) { keyOff(n, pk[n] || 'k'); delete pk[n]; });
  midi.onBend(function (b) { setBend(b, kw()); });
  $('#pretendBtn').addEventListener('click', addPretend);
  $('#keysBack').addEventListener('click', function () { keysTo(null); });
  $('#midiBtn').addEventListener('click', function () {
    audio();
    if (midiAccess) { syncInputs(); return; }
    if (!navigator.requestMIDIAccess) { midi.pretend(); $('#midiStatus').textContent = 'This browser has no MIDI (use Chrome or Edge), so a pretend keyboard opened.'; return; }
    $('#midiStatus').textContent = 'Asking the browser…';
    navigator.requestMIDIAccess({ sysex: false }).then(function (access) {
      midiAccess = access; access.onstatechange = syncInputs; syncInputs();
    }, function () { midi.pretend(); $('#midiStatus').textContent = 'The browser said no to MIDI, so a pretend keyboard opened.'; });
  });

  // ---------- Sound panel ----------
  function fillSoundSelect(sel, value, allowCustom) {
    sel.replaceChildren();
    if (allowCustom) { var o0 = el('option', '', '(my synth changes)'); o0.value = ''; sel.appendChild(o0); }
    var g0 = el('optgroup'); g0.label = 'Instruments';
    GM_INSTRUMENTS.forEach(function (g) { var o = el('option', '', g.name); o.value = g.id; g0.appendChild(o); });
    sel.appendChild(g0);
    var g1 = el('optgroup'); g1.label = 'Synth';
    Object.keys(PRESETS).forEach(function (k) { var o = el('option', '', k); o.value = k; g1.appendChild(o); });
    sel.appendChild(g1);
    if (Object.keys(mySounds).length) {
      var g2 = el('optgroup'); g2.label = 'My sounds';
      Object.keys(mySounds).forEach(function (k) { var o = el('option', '', k); o.value = k; g2.appendChild(o); });
      sel.appendChild(g2);
    }
    sel.value = validSound(value) ? value : (allowCustom ? '' : 'Pluck');
  }
  function setDrumKit(val) {
    drumKit = val === 'electronic' ? 'electronic' : 'acoustic';
    store.set('jam-drum-kit', drumKit);
    $('#drumKit').value = drumKit;
    if (drumKit === 'acoustic' && A) gm.need('drums');
    if (typeof drawPlayers === 'function' && $('#players')) drawPlayers();
  }
  function fillSoundMenus() {
    fillSoundSelect($('#preset'), keySoundChoice(), true);
    fillSoundSelect($('#keysSound'), keySoundChoice(), true);
    fillSoundSelect($('#gridSound'), st.gridSound, false);
    $('#drumKit').value = drumKit;
    if (typeof drawPlayers === 'function' && $('#players')) drawPlayers();
  }
  function keySoundName() {
    var all = allSounds();
    return Object.keys(all).filter(function (k) { var s = all[k]; return s.wave === keySound.wave && s.attack === keySound.attack && s.release === keySound.release && s.volume === keySound.volume; })[0] || '';
  }
  function keySoundChoice() {
    return isGm(keySoundId) ? keySoundId : keySoundName();
  }
  function paintSound() {
    var gmOn = isGm(keySoundId), choice = keySoundChoice();
    $('#wave').value = keySound.wave;
    ['attack', 'release', 'volume'].forEach(function (k) {
      $('#' + k).value = keySound[k];
      $('#' + k + 'Out').textContent = k === 'volume' ? Math.round(keySound[k] * 100) + '%' : keySound[k].toFixed(2) + ' s';
    });
    $('#preset').value = choice;
    $('#keysSound').value = choice;
    $('#drumKit').value = drumKit;
    $('#synthControls').classList.toggle('dimmed', gmOn);
    $('#synthSave').classList.toggle('dimmed', gmOn);
    ['#wave', '#attack', '#release', '#volume', '#soundName', '#soundSave', '#soundDelete'].forEach(function (q) { $(q).disabled = gmOn; });
    $('#soundNote').textContent = gmOn
      ? 'Using a General MIDI instrument. Pick a Synth sound to edit wave, attack and release.'
      : 'This is the sound of the keys. Your saved sounds can be the grid’s sound too.';
  }
  function selectKeySound(v) {
    if (isGm(v)) {
      keySoundId = v; store.set('jam-sound-id', keySoundId);
      if (A) gm.setProgram(0, gmById(v).program);
      if (rec.on) recPush([0xc0, gmById(v).program]);
      paintSound();
    } else {
      var s = allSounds()[v];
      if (s) {
        keySoundId = ''; store.set('jam-sound-id', '');
        keySound = clone(s); $('#soundName').value = mySounds[v] ? v : ''; store.set('jam-sound', keySound);
        if (rec.on) recPush([0xc0, gmProgramForSound(v)]);
        paintSound();
      }
    }
  }
  $('#preset').addEventListener('change', function (e) { selectKeySound(e.target.value); e.target.blur(); });
  $('#keysSound').addEventListener('change', function (e) { selectKeySound(e.target.value); e.target.blur(); });
  $('#drumKit').addEventListener('change', function (e) { setDrumKit(e.target.value); e.target.blur(); });
  $('#wave').addEventListener('change', function (e) { keySoundId = ''; store.set('jam-sound-id', ''); keySound.wave = e.target.value; store.set('jam-sound', keySound); paintSound(); e.target.blur(); });
  ['attack', 'release', 'volume'].forEach(function (k) {
    $('#' + k).addEventListener('input', function (e) { keySoundId = ''; store.set('jam-sound-id', ''); keySound[k] = Number(e.target.value); store.set('jam-sound', keySound); paintSound(); });
  });
  $('#soundSave').addEventListener('click', function () {
    var name = $('#soundName').value.trim();
    if (!name) { $('#soundName').focus(); return; }
    if (PRESETS[name] || isGm(name)) { alert('"' + name + '" is a built-in sound. Give yours another name.'); return; }
    mySounds[name] = clone(keySound); store.set('jam-sounds', mySounds);
    fillSoundMenus(); paintSound();
  });
  $('#soundDelete').addEventListener('click', function () {
    var name = $('#preset').value;
    if (!mySounds[name]) { alert('Pick one of your own sounds in Keys to delete it.'); return; }
    delete mySounds[name]; store.set('jam-sounds', mySounds);
    if (st.gridSound === name) { st.gridSound = 'Pluck'; saveCurrent(); }
    fillSoundMenus(); paintSound();
  });
  $('#gridSound').addEventListener('change', function (e) {
    st.gridSound = e.target.value; saveCurrent();
    if (isGm(st.gridSound) && A) gm.setProgram(1, gmById(st.gridSound).program);
    if (rec.on) recPush([0xc1, gmProgramForSound(st.gridSound)]);
    e.target.blur();
  });

  // ---------- Top bar: tempo, scale, key, beats, loops ----------
  function paintTop() {
    $('#tempo').value = st.tempo; $('#tempoOut').textContent = st.tempo;
    $('#scale').value = st.scale; $('#key').value = String(st.root); $('#beats').value = String(st.beats);
  }
  function paintPlay() { var b = $('#play'); b.textContent = playing ? '■ Stop' : '▶ Play'; b.classList.toggle('on', playing); }
  NAMES.forEach(function (nm, i) { var o = el('option', '', nm); o.value = String(i); $('#key').appendChild(o); });
  $('#play').addEventListener('click', function () { (playing ? stop : play)(); });
  $('#tempo').addEventListener('input', function (e) { st.tempo = Number(e.target.value); $('#tempoOut').textContent = st.tempo; saveCurrent(); });
  $('#scale').addEventListener('change', function (e) { st.scale = e.target.value; saveCurrent(); drawGrid(); buildKeyMap(); e.target.blur(); });
  $('#key').addEventListener('change', function (e) { st.root = Number(e.target.value); saveCurrent(); drawGrid(); buildKeyMap(); e.target.blur(); });
  $('#beats').addEventListener('change', function (e) {
    st.beats = Number(e.target.value);
    [st.cells, st.drums].forEach(function (m) { Object.keys(m).forEach(function (k) { if (Number(k.split(':')[0]) >= st.beats) delete m[k]; }); });
    if (st.guide) st.guide = st.guide.filter(function (g) { return g[0] < st.beats; });
    nextBeat = nextBeat % st.beats; shown = -1;
    saveCurrent(); drawGrid(); paintGuide(); e.target.blur();
  });
  $('#keyMode').addEventListener('change', function (e) { view.keyMode = e.target.value; keysOff(); buildKeyMap(); e.target.blur(); });
  $('#octDown').addEventListener('click', function () { octave(-1); });
  $('#octUp').addEventListener('click', function () { octave(1); });
  $('#clear').addEventListener('click', function () { st.cells = {}; st.drums = {}; delete st.guide; saveCurrent(); drawGrid(); paintGuide(); });

  function fillLoops(select) {
    var sel = $('#loopList'); sel.replaceChildren();
    var g1 = el('optgroup'); g1.label = 'Starters';
    Object.keys(STARTERS).forEach(function (k) { var o = el('option', '', k + (STARTERS[k].guide ? ' ♪ melody' : '')); o.value = 's:' + k; g1.appendChild(o); });
    sel.appendChild(g1);
    if (Object.keys(myLoops).length) {
      var g2 = el('optgroup'); g2.label = 'My loops';
      Object.keys(myLoops).forEach(function (k) { var o = el('option', '', k); o.value = 'm:' + k; g2.appendChild(o); });
      sel.appendChild(g2);
    }
    if (select) sel.value = select;
  }
  function openLoop(data, name) {
    st = clone(data); saveCurrent();
    $('#loopName').value = name || '';
    paintTop(); drawGrid(); buildKeyMap(); fillSoundMenus(); paintGuide();
    if (playing) { nextBeat = nextBeat % st.beats; }
  }
  $('#loopOpen').addEventListener('click', function () {
    var v = $('#loopList').value, kind = v.slice(0, 2), name = v.slice(2);
    if (kind === 's:') openLoop(STARTERS[name], '');
    else if (myLoops[name]) openLoop(myLoops[name], name);
  });
  $('#loopList').addEventListener('change', function (e) { e.target.blur(); });
  $('#loopSave').addEventListener('click', function () {
    var name = $('#loopName').value.trim();
    if (!name) { $('#loopName').focus(); return; }
    myLoops[name] = clone(st); store.set('jam-loops', myLoops);
    fillLoops('m:' + name);
  });
  $('#loopDelete').addEventListener('click', function () {
    var v = $('#loopList').value;
    if (v.slice(0, 2) !== 'm:') { alert('Pick one of your own loops in the Loop menu to delete it.'); return; }
    delete myLoops[v.slice(2)]; store.set('jam-loops', myLoops); fillLoops();
  });

  // ---------- Record: the loop and what you play, as MIDI and as sound ----------
  var rec = { on: false, t0: 0, ev: [], mr: null, chunks: [], midi: null, audio: null };
  function recPush(data, t) {
    if (!rec.on || !A) return;
    rec.ev.push({ t: (t === undefined ? A.ctx.currentTime : t) - rec.t0, d: data });
  }
  function clock(s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function startRec() {
    var a = audio(); if (!a) return;
    rec.on = true; rec.t0 = a.ctx.currentTime; rec.ev = []; rec.chunks = []; rec.midi = null; rec.audio = null;
    // Write initial program changes at t = 0 so .mid opens with the chosen instruments.
    recPush([0xc0, gmProgramForSound(keySoundChoice())], rec.t0);
    recPush([0xc1, gmProgramForSound(st.gridSound)], rec.t0);
    players.forEach(function (p) { recPush([0xc0 | chanFor(p.id), gmProgramForSound(p.sound)], rec.t0); });
    if (a.tap && window.MediaRecorder) {
      try {
        rec.mr = new MediaRecorder(a.tap.stream);
        rec.mr.ondataavailable = function (e) { if (e.data.size) rec.chunks.push(e.data); };
        rec.mr.onstop = function () { rec.audio = new Blob(rec.chunks, { type: rec.mr.mimeType || 'audio/webm' }); paintRec(); };
        rec.mr.start();
      } catch (e) { rec.mr = null; }
    }
    paintRec();
  }
  function stopRec() {
    var end = A.ctx.currentTime - rec.t0;
    rec.on = false;
    allOffRecorded(end);
    rec.midi = midiFile(rec.ev.filter(function (e) { return e.t <= end + 0.01; }), st.tempo);
    if (rec.mr && rec.mr.state !== 'inactive') rec.mr.stop();
    paintRec();
  }
  // Keys still held when recording stops get a note off, so the MIDI file has no stuck notes.
  function allOffRecorded(end) {
    var open = {};
    rec.ev.forEach(function (e) {
      var kind = e.d[0] & 0xf0, ch = e.d[0] & 0x0f;
      if (kind !== 0x90 && kind !== 0x80) return;
      var k = ch + ':' + e.d[1];
      if (kind === 0x90 && e.d[2] > 0) open[k] = ch; else delete open[k];
    });
    Object.keys(open).forEach(function (k) { rec.ev.push({ t: end, d: [0x80 | open[k], Number(k.split(':')[1]), 0] }); });
  }
  // A one-track MIDI file (format 0): keys on channel 1, the grid on channel 2, players on 3–8, drums on channel 10.
  function midiFile(ev, bpm) {
    var tpq = 480, us = Math.round(60000000 / bpm);
    var vlq = function (n) { var b = [n & 0x7f]; while ((n >>= 7)) b.unshift((n & 0x7f) | 0x80); return b; };
    var bytes = [0x00, 0xff, 0x51, 0x03, (us >> 16) & 255, (us >> 8) & 255, us & 255], last = 0;
    var order = function (stByte) { var k = stByte & 0xf0; return k === 0xc0 ? 0 : k === 0x80 ? 1 : 2; };
    ev.slice().sort(function (a, b) { return a.t - b.t || (order(a.d[0]) - order(b.d[0])); }).forEach(function (e) {
      var tk = Math.max(0, Math.round(e.t * tpq * bpm / 60));
      bytes.push.apply(bytes, vlq(Math.max(0, tk - last)).concat(e.d)); last = Math.max(last, tk);
    });
    bytes.push(0x00, 0xff, 0x2f, 0x00);
    var len = bytes.length;
    var head = [0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, (tpq >> 8) & 255, tpq & 255,
      0x4d, 0x54, 0x72, 0x6b, (len >>> 24) & 255, (len >> 16) & 255, (len >> 8) & 255, len & 255];
    return new Blob([new Uint8Array(head.concat(bytes))], { type: 'audio/midi' });
  }
  function paintRec() {
    $('#rec').classList.toggle('on', rec.on);
    $('#recLabel').textContent = rec.on ? 'Stop recording' : 'Record';
    $('#dlMidi').disabled = !rec.midi;
    $('#dlAudio').disabled = !rec.audio;
    if (!rec.on && !rec.midi) $('#recClock').textContent = '0:00';
  }
  function download(blob, name) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }
  $('#rec').addEventListener('click', function () { (rec.on ? stopRec : startRec)(); });
  $('#dlMidi').addEventListener('click', function () { if (rec.midi) download(rec.midi, 'my-jam.mid'); });
  $('#dlAudio').addEventListener('click', function () {
    if (!rec.audio) return;
    download(rec.audio, 'my-jam.' + (/ogg/.test(rec.audio.type) ? 'ogg' : /mp4/.test(rec.audio.type) ? 'm4a' : 'webm'));
  });

  // ---------- DIY MIDI + Audio Looper (Pedal 2 CC 24, or on-screen buttons) ----------
  // Boss RC-1 style single-pedal workflow: tap = Record -> Play -> Overdub -> Play; double-tap = Stop; hold (2 s) = Clear.
  // MIDI layers keep their original GM/Synth instrument on channels 11..15; optional Audio in records gapless PCM AudioBuffers
  // from a microphone, mixer, or USB audio interface synced to the same loop clock.
  var looper = { state: 'empty', dur: 0, layers: [], cur: [], t0: 0, lastPos: 0, timer: null, holdTimer: null, clearedOnHold: false, lastTap: 0 };
  var lpHeld = {}, lpChanMap = {}, lpNextCh = 11, lpAudioSrcs = [];
  var mic = { on: false, stream: null, src: null, proc: null, mon: null, recChunks: [], overBuf: null, overWrote: false };

  function micStopAudioSources() {
    lpAudioSrcs.forEach(function (s) { try { s.stop(); s.disconnect(); } catch (e) { /* stopped */ } });
    lpAudioSrcs = [];
  }
  function micStartLayer(buf, offset) {
    if (!A || !buf) return;
    var s = A.ctx.createBufferSource();
    s.buffer = buf; s.loop = true;
    s.connect(A.bus);
    s.start(0, offset % buf.duration);
    lpAudioSrcs.push(s);
  }
  function micStartAll(offset) {
    micStopAudioSources();
    looper.layers.forEach(function (layer) {
      if (layer.audioBuf) micStartLayer(layer.audioBuf, offset || 0);
    });
  }
  function makeDeclickedBuffer(samples) {
    if (!A || !samples || !samples.length) return null;
    var buf = A.ctx.createBuffer(1, samples.length, A.ctx.sampleRate);
    var out = buf.getChannelData(0);
    out.set(samples);
    var fade = Math.min(Math.floor(A.ctx.sampleRate * 0.005), Math.floor(samples.length / 4));
    for (var i = 0; i < fade; i++) {
      var k = i / fade;
      out[i] *= k;
      out[samples.length - 1 - i] *= k;
    }
    return buf;
  }
  function finishMicRec(dur) {
    if (!mic.on || !A || !mic.recChunks.length) { mic.recChunks = []; return null; }
    var target = Math.max(1, Math.round(dur * A.ctx.sampleRate));
    var out = new Float32Array(target), pos = 0;
    for (var i = 0; i < mic.recChunks.length && pos < target; i++) {
      var c = mic.recChunks[i], n = Math.min(c.length, target - pos);
      out.set(c.subarray(0, n), pos); pos += n;
    }
    mic.recChunks = [];
    return makeDeclickedBuffer(out);
  }
  function finishMicOverdub() {
    if (!mic.on || !A || !mic.overBuf || !mic.overWrote) { mic.overBuf = null; mic.overWrote = false; return null; }
    var buf = makeDeclickedBuffer(mic.overBuf);
    mic.overBuf = null; mic.overWrote = false;
    return buf;
  }
  async function toggleMic() {
    if (mic.on) {
      mic.on = false;
      if (mic.proc) { mic.proc.disconnect(); mic.proc = null; }
      if (mic.mon) { mic.mon.disconnect(); mic.mon = null; }
      if (mic.src) { mic.src.disconnect(); mic.src = null; }
      if (mic.stream) { mic.stream.getTracks().forEach(function (t) { t.stop(); }); mic.stream = null; }
      mic.recChunks = []; mic.overBuf = null; mic.overWrote = false;
      $('#loopMicBtn').setAttribute('aria-pressed', 'false');
      $('#loopMicBtn').textContent = '🎙 Audio in';
      $('#loopMonWrap').hidden = true;
      return;
    }
    var a = audio();
    if (!a || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      alert('Audio input is not available in this browser.');
      return;
    }
    try {
      // Turn off browser call processing so instruments/mixers aren't gated or mangled.
      var stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      mic.stream = stream;
      mic.src = a.ctx.createMediaStreamSource(stream);
      mic.mon = a.ctx.createGain(); mic.mon.gain.value = $('#loopMon').checked ? 1 : 0;
      mic.src.connect(mic.mon); mic.mon.connect(a.bus);
      mic.proc = a.ctx.createScriptProcessor(2048, 1, 1);
      var mute = a.ctx.createGain(); mute.gain.value = 0;
      mic.src.connect(mic.proc); mic.proc.connect(mute); mute.connect(a.ctx.destination);
      mic.proc.onaudioprocess = function (e) {
        if (!mic.on) return;
        var inp = e.inputBuffer.getChannelData(0);
        if (looper.state === 'rec') {
          mic.recChunks.push(new Float32Array(inp));
        } else if (looper.state === 'overdub' && mic.overBuf && looper.dur > 0) {
          var len = mic.overBuf.length;
          var startIdx = Math.floor(((a.ctx.currentTime - looper.t0) % looper.dur) * a.ctx.sampleRate) % len;
          for (var i = 0; i < inp.length; i++) mic.overBuf[(startIdx + i) % len] += inp[i];
          mic.overWrote = true;
        }
      };
      mic.on = true;
      $('#loopMicBtn').setAttribute('aria-pressed', 'true');
      $('#loopMicBtn').textContent = '🎙 Audio in: ON';
      $('#loopMonWrap').hidden = false;
    } catch (err) {
      console.warn('Audio in unavailable:', err);
      alert('Could not open audio input (check browser mic permission).');
    }
  }
  $('#loopMicBtn').addEventListener('click', toggleMic);
  $('#loopMon').addEventListener('change', function (e) { if (mic.mon) mic.mon.gain.value = e.target.checked ? 1 : 0; });

  function lpChanFor(sid) {
    if (lpChanMap[sid] != null) return lpChanMap[sid];
    var ch = lpNextCh;
    lpNextCh = lpNextCh >= 15 ? 11 : lpNextCh + 1;
    lpChanMap[sid] = ch;
    return ch;
  }
  function lpAllOff() {
    Object.keys(lpHeld).forEach(function (k) { stopHeldVoice(lpHeld[k]); delete lpHeld[k]; });
    for (var ch = 11; ch <= 15; ch++) gm.allOff(ch);
    micStopAudioSources();
  }
  function lpPlayEvent(ev) {
    if (!A) return;
    if (ev.type === 'drum') {
      var k = (GM_DRUMS[ev.n] ? GM_DRUMS[ev.n][0] : 'rim').split(':');
      drumAt(k[0], A.ctx.currentTime, null, k[1] ? Number(k[1]) : 0, Math.min(1, (ev.vel || 100) / 100), ev.n);
      recPush([0x99, ev.n, Math.min(127, ev.vel || 100)]);
      return;
    }
    var key = (ev.soundId || '') + ':' + ev.n;
    if (ev.type === 'on') {
      if (lpHeld[key]) { stopHeldVoice(lpHeld[key]); delete lpHeld[key]; }
      var ch = lpChanFor(ev.soundId || 'synth');
      if (isGm(ev.soundId) && gm.noteOn(ch, ev.n, ev.vel || 100, gmById(ev.soundId).program)) {
        lpHeld[key] = { gm: true, ch: ch, n: ev.n };
      } else {
        var s = ev.synth || (isGm(ev.soundId) ? PRESETS[gmById(ev.soundId).fallback] : PRESETS.Pluck) || PRESETS.Pluck;
        var t = A.ctx.currentTime, o = A.ctx.createOscillator(), g = A.ctx.createGain();
        o.type = s.wave; o.frequency.value = freq(ev.n);
        var peak = s.volume * Math.min(1, (ev.vel || 100) / 100);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + s.attack);
        o.connect(g); g.connect(A.synthBus); o.start(t);
        lpHeld[key] = { o: o, g: g, s: s, n: ev.n };
      }
      recPush([0x90 | ch, ev.n, Math.min(127, ev.vel || 100)]);
    } else if (ev.type === 'off') {
      var v = lpHeld[key]; if (!v) return;
      delete lpHeld[key];
      stopHeldVoice(v);
      recPush([0x80 | lpChanFor(ev.soundId || 'synth'), ev.n, 0]);
    }
  }
  function looperCapture(ev) {
    if (!A || (looper.state !== 'rec' && looper.state !== 'overdub')) return;
    var t = looper.state === 'rec' ? (A.ctx.currentTime - looper.t0) : ((A.ctx.currentTime - looper.t0) % looper.dur);
    looper.cur.push(Object.assign({ t: Math.max(0, t) }, ev));
  }
  function closeOpenLayer(evs, endT) {
    var open = {};
    evs.forEach(function (e) {
      if (e.type === 'on') open[(e.soundId || '') + ':' + e.n] = e;
      else if (e.type === 'off') delete open[(e.soundId || '') + ':' + e.n];
    });
    Object.keys(open).forEach(function (k) {
      evs.push({ t: Math.max(0, endT - 0.01), type: 'off', n: open[k].n, soundId: open[k].soundId });
    });
    evs.sort(function (a, b) { return a.t - b.t; });
    return evs;
  }
  function looperTick() {
    if (!A || (looper.state !== 'play' && looper.state !== 'overdub') || looper.dur <= 0) return;
    var pos = (A.ctx.currentTime - looper.t0) % looper.dur;
    var prev = looper.lastPos;
    looper.lastPos = pos;
    looper.layers.forEach(function (layer) {
      (layer.midi || []).forEach(function (ev) {
        var hit = prev <= pos ? (ev.t >= prev && ev.t < pos) : (ev.t >= prev || ev.t < pos);
        if (hit) lpPlayEvent(ev);
      });
    });
  }
  function looperStartPlay() {
    looper.t0 = A.ctx.currentTime;
    looper.lastPos = 0;
    clearInterval(looper.timer);
    looper.timer = setInterval(looperTick, 18);
    micStartAll(0);
  }
  function looperTap() {
    var a = audio(); if (!a) return;
    if (looper.state === 'empty') {
      looper.state = 'rec'; looper.cur = []; looper.t0 = a.ctx.currentTime; looper.dur = 0;
      mic.recChunks = [];
    } else if (looper.state === 'rec') {
      looper.dur = Math.max(0.25, a.ctx.currentTime - looper.t0);
      var ab = finishMicRec(looper.dur);
      looper.layers = [{ midi: closeOpenLayer(looper.cur, looper.dur), audioBuf: ab }];
      looper.cur = []; looper.state = 'play';
      looperStartPlay();
    } else if (looper.state === 'play') {
      looper.cur = []; looper.state = 'overdub';
      if (mic.on && looper.dur > 0) { mic.overBuf = new Float32Array(Math.max(1, Math.round(looper.dur * a.ctx.sampleRate))); mic.overWrote = false; }
    } else if (looper.state === 'overdub') {
      var oab = finishMicOverdub();
      if (looper.cur.length || oab) {
        looper.layers.push({ midi: closeOpenLayer(looper.cur, looper.dur), audioBuf: oab });
        if (oab) micStartLayer(oab, (a.ctx.currentTime - looper.t0) % looper.dur);
      }
      looper.cur = []; looper.state = 'play';
    } else if (looper.state === 'stopped') {
      looper.state = 'play';
      looperStartPlay();
    }
    paintLooper();
  }
  function looperStop() {
    if (looper.state === 'empty' || looper.state === 'stopped') return;
    if (looper.state === 'rec') { looperClear(); return; }
    if (looper.state === 'overdub') {
      var oab = finishMicOverdub();
      if (looper.cur.length || oab) looper.layers.push({ midi: closeOpenLayer(looper.cur, looper.dur), audioBuf: oab });
    }
    looper.cur = [];
    clearInterval(looper.timer); looper.timer = null;
    lpAllOff();
    looper.state = looper.layers.length ? 'stopped' : 'empty';
    paintLooper();
  }
  function looperUndo() {
    if (looper.state === 'overdub') { looper.cur = []; mic.overBuf = null; mic.overWrote = false; looper.state = 'play'; paintLooper(); return; }
    if (!looper.layers.length) return;
    looper.layers.pop();
    lpAllOff();
    if (!looper.layers.length) { looperClear(); return; }
    if (looper.state === 'play') micStartAll((A.ctx.currentTime - looper.t0) % looper.dur);
    paintLooper();
  }
  function audioBufferToWav(buf) {
    var sr = buf.sampleRate, ch = buf.getChannelData(0), n = ch.length;
    var ab = new ArrayBuffer(44 + n * 2), v = new DataView(ab);
    function str(off, s) { for (var i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i)); }
    str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVE');
    str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    str(36, 'data'); v.setUint32(40, n * 2, true);
    for (var i = 0; i < n; i++) {
      var s = Math.max(-1, Math.min(1, ch[i]));
      v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }
    return new Blob([ab], { type: 'audio/wav' });
  }
  function looperExport() {
    if (!looper.layers.length) return;
    var midiEvs = [], progs = {}, audioIdx = 0;
    looper.layers.forEach(function (layer) {
      (layer.midi || []).forEach(function (ev) {
        if (ev.type === 'drum') {
          midiEvs.push({ t: ev.t, d: [0x99, ev.n, Math.min(127, ev.vel || 100)] });
          midiEvs.push({ t: Math.min(looper.dur, ev.t + 0.08), d: [0x89, ev.n, 0] });
        } else if (ev.type === 'on' || ev.type === 'off') {
          var sid = ev.soundId || 'synth', ch = lpChanFor(sid);
          if (progs[ch] === undefined) progs[ch] = gmProgramForSound(sid);
          midiEvs.push({ t: ev.t, d: [(ev.type === 'on' ? 0x90 : 0x80) | ch, ev.n, ev.type === 'on' ? Math.min(127, ev.vel || 100) : 0] });
        }
      });
      if (layer.audioBuf) {
        audioIdx++;
        download(audioBufferToWav(layer.audioBuf), 'jam-loop-audio-' + audioIdx + '.wav');
      }
    });
    if (midiEvs.length) {
      Object.keys(progs).forEach(function (ch) { midiEvs.push({ t: 0, d: [0xc0 | Number(ch), progs[ch]] }); });
      download(midiFile(midiEvs, 120), 'jam-loop.mid');
    }
  }
  function looperClear() {
    clearInterval(looper.timer); looper.timer = null;
    lpAllOff();
    mic.recChunks = []; mic.overBuf = null; mic.overWrote = false;
    looper.state = 'empty'; looper.dur = 0; looper.layers = []; looper.cur = []; looper.lastPos = 0;
    paintLooper();
  }
  function looperPedal(down) {
    if (down) {
      looper.clearedOnHold = false;
      clearTimeout(looper.holdTimer);
      looper.holdTimer = setTimeout(function () {
        looper.clearedOnHold = true;
        looperClear();
      }, 2000);
      var now = performance.now();
      if ((looper.state === 'play' || looper.state === 'overdub') && (now - looper.lastTap) < 340) {
        looper.lastTap = 0;
        looperStop();
      } else {
        looper.lastTap = now;
        looperTap();
      }
    } else {
      clearTimeout(looper.holdTimer); looper.holdTimer = null;
      looper.clearedOnHold = false;
    }
  }
  function paintLooper() {
    var st = looper.state, n = looper.layers.length;
    var btn = $('#loopRecBtn');
    btn.className = 'quiet loopbtn' + (st === 'rec' ? ' rec' : st === 'overdub' ? ' overdub' : st === 'play' ? ' play' : '');
    btn.textContent = st === 'rec' ? '▶ Close loop' : st === 'play' ? '● Overdub' : st === 'overdub' ? '✓ End overdub' : st === 'stopped' ? '▶ Play loop' : '● Record';
    $('#loopStopBtn').disabled = st === 'empty' || st === 'stopped';
    $('#loopUndoBtn').disabled = st === 'empty' || st === 'rec';
    $('#loopClearBtn').disabled = st === 'empty';
    $('#loopExportBtn').disabled = !n;
    $('#looperBar').hidden = st === 'empty';
    $('#looperFill').className = 'loopfill ' + (st === 'rec' || st === 'overdub' || st === 'play' ? st : '');
    var msg = st === 'empty' ? 'Ready — tap Pedal 2 or Record to start a loop.'
      : st === 'rec' ? 'Recording first layer… tap again to loop.'
      : st === 'overdub' ? 'Overdubbing layer ' + (n + 1) + ' (' + looper.dur.toFixed(1) + ' s)… tap to finish.'
      : st === 'play' ? 'Playing ' + n + (n === 1 ? ' layer' : ' layers') + ' (' + looper.dur.toFixed(1) + ' s). Tap to overdub, double-tap to stop, hold 2 s to clear.'
      : 'Stopped (' + n + (n === 1 ? ' layer' : ' layers') + ', ' + looper.dur.toFixed(1) + ' s). Tap to play or hold 2 s to clear.';
    $('#looperStatus').textContent = msg;
    if (st === 'stopped' || st === 'empty') $('#looperFill').style.width = '0%';
  }
  function looperFrame() {
    if (!A) return;
    if (looper.state === 'rec') {
      var s = A.ctx.currentTime - looper.t0;
      $('#looperFill').style.width = (((s % 4) / 4) * 100).toFixed(1) + '%';
    } else if ((looper.state === 'play' || looper.state === 'overdub') && looper.dur > 0) {
      var pct = (((A.ctx.currentTime - looper.t0) % looper.dur) / looper.dur) * 100;
      $('#looperFill').style.width = pct.toFixed(1) + '%';
    }
  }
  $('#loopRecBtn').addEventListener('click', looperTap);
  $('#loopStopBtn').addEventListener('click', looperStop);
  $('#loopUndoBtn').addEventListener('click', looperUndo);
  $('#loopClearBtn').addEventListener('click', looperClear);
  $('#loopExportBtn').addEventListener('click', looperExport);

  // ---------- Start ----------
  if (!SCALES[st.scale] || !(st.beats === 8 || st.beats === 16)) st = clone(STARTERS['Pentatonic groove']);
  if (['wait', 'own', 'time'].indexOf(song.mode) < 0) song.mode = 'wait';
  if ([0.5, 0.7, 1].indexOf(song.speed) < 0) song.speed = 0.7;
  if (['click', 'drums', 'none'].indexOf(song.backing) < 0) song.backing = 'click';
  fillSongs();
  paintTop(); paintPlay(); fillSoundMenus(); paintSound(); fillLoops(); drawGrid(); buildKeyMap(); paintRec(); drawPlayers(); paintGuide(); paintKeysTo(); resetSong(); paintLoops(); paintPianoToggle(); paintLooper();
  requestAnimationFrame(frame);
  window.jam = { state: function () { return st; }, players: function () { return players; }, play: play, stop: stop, keyOn: keyOn, keyOff: keyOff, songs: SONGS, song: song, now: function () { return A ? A.ctx.currentTime : 0; }, gm: function () { return gm.status(); }, drumKit: function () { return drumKit; }, startRec: startRec, stopRec: stopRec, recMidi: function () { return rec.midi; }, looper: function () { return { state: looper.state, dur: looper.dur, layers: looper.layers.length }; } };   // for testing
})();
