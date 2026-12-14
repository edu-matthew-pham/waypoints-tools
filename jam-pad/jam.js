/* Jam Pad (prototype): a loop grid, a keyboard you play over it (laptop keys, mouse or MIDI), sounds and a recorder.
   Uses the lessons' words: wave, attack, release, volume, key, note numbers, beats, tempo.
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

  // Starter loops: cells are "beat:row" (row 0 the bottom note), drums are "beat:kick|snare|hat".
  function cells(list) { var o = {}; list.forEach(function (k) { o[k] = true; }); return o; }
  function every(n, from, step, kind) { var a = []; for (var b = from; b < n; b += step) a.push(b + ':' + kind); return a; }
  var STARTERS = {
    'Pentatonic groove': {
      beats: 16, tempo: 112, scale: 'pentatonic', root: 0, gridSound: 'Pluck',
      cells: cells(['0:0', '0:7', '1:5', '2:6', '3:7', '4:4', '4:8', '5:7', '6:6', '7:5', '8:3', '8:4', '9:5', '10:6',
        '11:4', '12:0', '12:5', '14:5']),
      drums: cells(['0:kick', '4:kick', '8:kick', '10:kick', '12:kick', '2:snare', '6:snare', '10:snare', '14:snare'].concat(every(16, 0, 1, 'hat'))),
    },
    'Minor mood': {
      beats: 8, tempo: 90, scale: 'minor', root: 9, gridSound: 'Soft bells',
      cells: cells(['0:0', '0:2', '0:4', '1:7', '3:4', '4:3', '4:5', '4:7', '5:9', '6:4', '6:6', '6:8', '7:8']),
      drums: cells(['0:kick', '4:kick', '2:snare', '6:snare', '1:hat', '3:hat', '5:hat', '7:hat']),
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
  var keySound = store.get('jam-sound', null) || clone(PRESETS['Soft bells']);
  var view = { keyMode: 'scale', oct: 0 };
  function saveCurrent() { store.set('jam-current', st); }
  function allSounds() { return Object.assign({}, PRESETS, mySounds); }

  var $ = function (s) { return document.querySelector(s); };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }

  // ---------- Sound ----------
  var A = null;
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
    var len = Math.floor(ctx.sampleRate * 0.5), noise = ctx.createBuffer(1, len, ctx.sampleRate), d = noise.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    A = { ctx: ctx, bus: bus, tap: tap, noise: noise };
    return A;
  }

  // A note with a known length (the grid): attack up to its volume, hold, then release down to silence.
  function noteAt(n, s, t, len) {
    var ctx = A.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = s.wave; o.frequency.value = freq(n);
    var a = Math.min(s.attack, len), peak = s.volume;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    if (len > a) g.gain.setValueAtTime(peak, t + len);
    g.gain.linearRampToValueAtTime(0, t + len + s.release);
    o.connect(g); g.connect(A.bus);
    o.start(t); o.stop(t + len + s.release + 0.05);
  }

  function drumAt(kind, t) {
    var ctx = A.ctx, g = ctx.createGain(); g.connect(A.bus);
    if (kind === 'kick') {
      var o = ctx.createOscillator();
      o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.15);
      g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      o.connect(g); o.start(t); o.stop(t + 0.27); return;
    }
    var src = ctx.createBufferSource(); src.buffer = A.noise;
    var f = ctx.createBiquadFilter(); f.type = kind === 'hat' ? 'highpass' : 'bandpass'; f.frequency.value = kind === 'hat' ? 7000 : 1800;
    var dur = kind === 'hat' ? 0.05 : 0.15;
    g.gain.setValueAtTime(kind === 'hat' ? 0.3 : 0.6, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); src.start(t); src.stop(t + dur + 0.02);
  }

  // Keys you hold (laptop, mouse or MIDI): the note sounds until you let go, then releases.
  var held = {}, bend = 0;
  function keyOn(n, vel) {
    var a = audio(); if (!a) return;
    if (held[n]) keyOff(n);
    vel = vel || 100;
    var s = Object.assign({}, keySound), t = a.ctx.currentTime;
    var o = a.ctx.createOscillator(), g = a.ctx.createGain();
    o.type = s.wave; o.frequency.value = freq(n); o.detune.value = bend * 200;
    var peak = s.volume * Math.min(1, vel / 100);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + s.attack);
    o.connect(g); g.connect(a.bus); o.start(t);
    held[n] = { o: o, g: g, s: s };
    recPush([0x90, n, Math.min(127, vel)]);
    paintKeys();
  }
  function keyOff(n) {
    var v = held[n]; if (!v) return;
    delete held[n];
    var t = A.ctx.currentTime, gg = v.g.gain;
    if (gg.cancelAndHoldAtTime) gg.cancelAndHoldAtTime(t); else { gg.cancelScheduledValues(t); gg.setValueAtTime(gg.value, t); }
    gg.linearRampToValueAtTime(0, t + v.s.release);
    v.o.stop(t + v.s.release + 0.05);
    recPush([0x80, n, 0]);
    paintKeys();
  }
  function allOff() { Object.keys(held).forEach(function (n) { keyOff(Number(n)); }); }
  function setBend(b) {
    bend = b;
    if (!A) return;
    Object.keys(held).forEach(function (n) { held[n].o.detune.setTargetAtTime(b * 200, A.ctx.currentTime, 0.01); });
  }

  // ---------- The loop: a look-ahead timer schedules each beat on the audio clock ----------
  function rowNote(r) {
    var steps = SCALES[st.scale], k = steps.length;
    return 48 + st.root + 12 * Math.floor(r / k) + steps[r % k];
  }
  var playing = false, timer = null, nextT = 0, nextBeat = 0, queue = [], gridLit = [];
  function playBeat(b, t) {
    var len = Math.min(0.6, 60 / st.tempo * 0.85), s = allSounds()[st.gridSound] || PRESETS.Pluck;
    for (var r = 0; r < ROWS; r++) {
      if (!st.cells[b + ':' + r]) continue;
      var n = rowNote(r);
      noteAt(n, s, t, len);
      recPush([0x91, n, 90], t); recPush([0x81, n, 0], t + len);
    }
    DRUMS.forEach(function (d) {
      if (!st.drums[b + ':' + d.id]) return;
      drumAt(d.id, t);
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
    showBeat(-1); paintPlay();
  }
  function frame() {
    if (playing && A) {
      var now = A.ctx.currentTime, cur = null;
      while (queue.length && queue[0].t <= now) cur = queue.shift();
      if (cur) showBeat(cur.b);
    }
    if (rec.on && A) $('#recClock').textContent = clock(A.ctx.currentTime - rec.t0);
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
  }
  var paint = null;   // while dragging across squares: true puts notes on, false takes them off
  function cell(key, label, drum, b) {
    var c = el('button', 'cell' + (drum ? ' drum' : '') + (b % 4 === 0 && b > 0 ? ' bar' : '') + (Math.floor(b / 4) % 2 ? ' alt' : ''));
    c.type = 'button';
    c.setAttribute('aria-label', label + ', beat ' + (b + 1));
    var map = drum ? st.drums : st.cells;
    c.setAttribute('aria-pressed', String(!!map[key]));
    function set(on) {
      var m = drum ? st.drums : st.cells;
      if (!!m[key] === on) return;
      if (on) m[key] = true; else delete m[key];
      c.setAttribute('aria-pressed', String(on));
      if (on && !playing) preview(key, drum);
      saveCurrent();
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
      for (var r = 0; r < ROWS; r++) if (st.cells[b + ':' + r]) gridLit.push(rowNote(r));
    }
    paintKeys();
  }

  // ---------- Keyboard: laptop keys, the piano on screen, MIDI ----------
  var LOW = ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';'], HIGH = ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'];
  var CHROM = { a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9, u: 10, j: 11, k: 12, o: 13, l: 14, p: 15, ';': 16, "'": 17 };
  var keyMap = {};
  function buildKeyMap() {
    keyMap = {};
    if (view.keyMode === 'scale') {
      var steps = SCALES[st.scale], k = steps.length, base = 60 + st.root - (st.root > 6 ? 12 : 0) + 12 * view.oct;
      var deg = function (i) { return base + 12 * Math.floor(i / k) + steps[i % k]; };
      LOW.forEach(function (c, i) { keyMap[c] = deg(i); });
      HIGH.forEach(function (c, i) { keyMap[c] = deg(i) + 12; });
      $('#keyHint').textContent = 'Middle row (A to ;) plays the ' + NAMES[st.root] + ' ' + st.scale + ' scale going up; the top row (Q to P) plays the same notes an octave higher. Z and X change the octave.' + (st.scale === 'pentatonic' ? ' Pentatonic has no wrong notes: try it.' : '');
    } else {
      var b0 = 60 + 12 * view.oct;
      Object.keys(CHROM).forEach(function (c) { keyMap[c] = b0 + CHROM[c]; });
      $('#keyHint').textContent = 'Like a piano: the middle row is the white keys from C, the top row (W E T Y U O P) the black keys. Z and X change the octave.';
    }
    drawPiano();
  }
  var pianoKeys = {};
  function drawPiano() {
    var notes = Object.keys(keyMap).map(function (c) { return keyMap[c]; });
    var lo = Math.min.apply(null, notes), hi = Math.max.apply(null, notes);
    if (isBlack(lo)) lo--;
    if (isBlack(hi)) hi++;
    var letters = {};
    Object.keys(keyMap).forEach(function (c) { var n = keyMap[c]; if (!letters[n]) letters[n] = c.toUpperCase(); });
    var inScale = {}, steps = SCALES[st.scale];
    for (var n = lo; n <= hi; n++) if (steps.indexOf(((n - st.root) % 12 + 12) % 12) >= 0) inScale[n] = true;
    var piano = $('#piano'); piano.replaceChildren(); pianoKeys = {};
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
      k.addEventListener('pointerdown', function (e) { e.preventDefault(); try { k.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } keyOn(n, 100); });
      var up = function () { keyOff(n); };
      k.addEventListener('pointerup', up); k.addEventListener('pointercancel', up); k.addEventListener('lostpointercapture', up);
      k.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); e.stopPropagation(); keyOn(n, 100); } });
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
  function paintKeys() {
    Object.keys(pianoKeys).forEach(function (n) {
      var k = pianoKeys[n];
      k.classList.toggle('held', !!held[n]);
      k.classList.toggle('grid-lit', gridLit.indexOf(Number(n)) >= 0);
    });
  }

  var down = {};
  function typing(t) { return t && (t.tagName === 'SELECT' || t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && t.type === 'text')); }
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
    var c = e.key.toLowerCase();
    if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); if (!e.repeat) (playing ? stop : play)(); return; }
    if (c === 'z' || c === 'x') { if (!e.repeat) octave(c === 'z' ? -1 : 1); return; }
    var n = keyMap[c];
    if (n === undefined) return;
    e.preventDefault();
    if (e.repeat || down[c] !== undefined) return;
    down[c] = n; keyOn(n, 100);
  });
  document.addEventListener('keyup', function (e) {
    var c = e.key.toLowerCase(), n = down[c];
    if (n === undefined) return;
    delete down[c]; keyOff(n);
  });
  window.addEventListener('blur', function () { down = {}; allOff(); });
  function octave(d) { view.oct = Math.max(-2, Math.min(2, view.oct + d)); allOff(); down = {}; buildKeyMap(); }

  // MIDI in: the same helper the lessons use. A Pico running usb_midi, or any USB MIDI keyboard (Chrome or Edge).
  midi.onNote(function (n, v) { keyOn(n, v); });
  midi.onNoteOff(function (n) { keyOff(n); });
  midi.onBend(function (b) { setBend(b); });
  $('#midiBtn').addEventListener('click', function () {
    audio();
    $('#midiStatus').textContent = 'Asking the browser…';
    midi.connect().then(function (ok) {
      $('#midiStatus').textContent = ok ? 'Listening to MIDI instruments (plug one in any time).' : 'MIDI is not available here, so a pretend keyboard opened.';
    });
  });

  // ---------- Sound panel ----------
  function fillSoundMenus() {
    var all = allSounds();
    [['#preset', keySoundName()], ['#gridSound', st.gridSound]].forEach(function (pair) {
      var sel = $(pair[0]); sel.replaceChildren();
      if (pair[0] === '#preset') { var o0 = el('option', '', '(my changes)'); o0.value = ''; sel.appendChild(o0); }
      var g1 = el('optgroup'); g1.label = 'Built in';
      Object.keys(PRESETS).forEach(function (k) { var o = el('option', '', k); o.value = k; g1.appendChild(o); });
      sel.appendChild(g1);
      if (Object.keys(mySounds).length) {
        var g2 = el('optgroup'); g2.label = 'My sounds';
        Object.keys(mySounds).forEach(function (k) { var o = el('option', '', k); o.value = k; g2.appendChild(o); });
        sel.appendChild(g2);
      }
      sel.value = all[pair[1]] ? pair[1] : (pair[0] === '#preset' ? '' : 'Pluck');
    });
  }
  function keySoundName() {
    var all = allSounds();
    return Object.keys(all).filter(function (k) { var s = all[k]; return s.wave === keySound.wave && s.attack === keySound.attack && s.release === keySound.release && s.volume === keySound.volume; })[0] || '';
  }
  function paintSound() {
    $('#wave').value = keySound.wave;
    ['attack', 'release', 'volume'].forEach(function (k) {
      $('#' + k).value = keySound[k];
      $('#' + k + 'Out').textContent = k === 'volume' ? Math.round(keySound[k] * 100) + '%' : keySound[k].toFixed(2) + ' s';
    });
    $('#preset').value = keySoundName();
  }
  $('#preset').addEventListener('change', function (e) {
    var s = allSounds()[e.target.value];
    if (s) { keySound = clone(s); $('#soundName').value = mySounds[e.target.value] ? e.target.value : ''; store.set('jam-sound', keySound); paintSound(); }
    e.target.blur();
  });
  $('#wave').addEventListener('change', function (e) { keySound.wave = e.target.value; store.set('jam-sound', keySound); paintSound(); e.target.blur(); });
  ['attack', 'release', 'volume'].forEach(function (k) {
    $('#' + k).addEventListener('input', function (e) { keySound[k] = Number(e.target.value); store.set('jam-sound', keySound); paintSound(); });
  });
  $('#soundSave').addEventListener('click', function () {
    var name = $('#soundName').value.trim();
    if (!name) { $('#soundName').focus(); return; }
    if (PRESETS[name]) { alert('"' + name + '" is a built-in sound. Give yours another name.'); return; }
    mySounds[name] = clone(keySound); store.set('jam-sounds', mySounds);
    fillSoundMenus(); paintSound();
  });
  $('#soundDelete').addEventListener('click', function () {
    var name = $('#preset').value;
    if (!mySounds[name]) { alert('Pick one of your own sounds in Preset to delete it.'); return; }
    delete mySounds[name]; store.set('jam-sounds', mySounds);
    if (st.gridSound === name) { st.gridSound = 'Pluck'; saveCurrent(); }
    fillSoundMenus(); paintSound();
  });
  $('#gridSound').addEventListener('change', function (e) { st.gridSound = e.target.value; saveCurrent(); e.target.blur(); });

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
    nextBeat = nextBeat % st.beats; shown = -1;
    saveCurrent(); drawGrid(); e.target.blur();
  });
  $('#keyMode').addEventListener('change', function (e) { view.keyMode = e.target.value; allOff(); buildKeyMap(); e.target.blur(); });
  $('#octDown').addEventListener('click', function () { octave(-1); });
  $('#octUp').addEventListener('click', function () { octave(1); });
  $('#clear').addEventListener('click', function () { st.cells = {}; st.drums = {}; saveCurrent(); drawGrid(); });

  function fillLoops(select) {
    var sel = $('#loopList'); sel.replaceChildren();
    var g1 = el('optgroup'); g1.label = 'Starters';
    Object.keys(STARTERS).forEach(function (k) { var o = el('option', '', k); o.value = 's:' + k; g1.appendChild(o); });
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
    paintTop(); drawGrid(); buildKeyMap(); fillSoundMenus();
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
    rec.ev.forEach(function (e) { var k = (e.d[0] & 0x0f) + ':' + e.d[1]; if ((e.d[0] & 0xf0) === 0x90) open[k] = e.d[0] & 0x0f; else delete open[k]; });
    Object.keys(open).forEach(function (k) { rec.ev.push({ t: end, d: [0x80 | open[k], Number(k.split(':')[1]), 0] }); });
  }
  // A one-track MIDI file (format 0): keys on channel 1, the grid on channel 2, drums on channel 10.
  function midiFile(ev, bpm) {
    var tpq = 480, us = Math.round(60000000 / bpm);
    var vlq = function (n) { var b = [n & 0x7f]; while ((n >>= 7)) b.unshift((n & 0x7f) | 0x80); return b; };
    var bytes = [0x00, 0xff, 0x51, 0x03, (us >> 16) & 255, (us >> 8) & 255, us & 255], last = 0;
    ev.slice().sort(function (a, b) { return a.t - b.t || ((a.d[0] & 0xf0) === 0x80 ? -1 : 1); }).forEach(function (e) {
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

  // ---------- Start ----------
  if (!SCALES[st.scale] || !(st.beats === 8 || st.beats === 16)) st = clone(STARTERS['Pentatonic groove']);
  paintTop(); paintPlay(); fillSoundMenus(); paintSound(); fillLoops(); drawGrid(); buildKeyMap(); paintRec();
  requestAnimationFrame(frame);
  window.jam = { state: function () { return st; }, play: play, stop: stop, keyOn: keyOn, keyOff: keyOff };   // for testing
})();
