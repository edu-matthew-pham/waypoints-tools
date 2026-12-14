/* midi.js: a web page hears a MIDI instrument plugged into this computer (Web MIDI): a Pico running CircuitPython's
   usb_midi, or any USB MIDI keyboard. Made for Learning Waypoints tutorials; free to copy.
   Load it beside your page: <script src="midi.js"></script>

     connectButton.addEventListener("click", midi.connect);   // start from a click
     midi.onNote(function (note, velocity) { ... });         // a key goes down: note 60 is middle C, velocity 1 to 127
     midi.onNoteOff(function (note) { ... });                // that key comes up
     midi.onBend(function (amount) { ... });                 // pitch bend, -1 to 1 (0 is the middle)
     midi.onControl(function (number, value) { ... });       // a control (1 is the mod wheel, 64 sustain), 0 to 127

   Where MIDI is not allowed (the playground's preview, Safari, Firefox, a phone, or the browser said no), connect()
   opens a pretend keyboard instead: an octave of keys from 60 and a bend slider, which send the same messages.
   Download the page and open it in Chrome or Edge on a computer, with the instrument plugged in, to use a real one. */
(function () {
  var fns = { note: [], off: [], bend: [], control: [] }, panel = null, log = null, inputs = 0;

  function emit(kind) { var args = [].slice.call(arguments, 1); fns[kind].forEach(function (f) { f.apply(null, args); }); }
  function note(text) {
    if (!log) return;
    log.textContent = text;
  }

  // One MIDI message (status byte, then data) into the callbacks. Channel is ignored: every channel is heard.
  function handle(data) {
    var type = data[0] & 0xf0, a = data[1], b = data[2];
    if (type === 0x90 && b > 0) emit('note', a, b);
    else if (type === 0x80 || (type === 0x90 && b === 0)) emit('off', a);
    else if (type === 0xe0) emit('bend', Math.max(-1, Math.min(1, ((b << 7 | a) - 8192) / 8192)));
    else if (type === 0xb0) emit('control', a, b);
  }

  function openPretend(reason) {
    if (panel) { panel.hidden = false; return; }
    panel = document.createElement('div');
    panel.setAttribute('role', 'region'); panel.setAttribute('aria-label', 'Pretend MIDI keyboard');
    panel.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:99999;width:300px;max-width:calc(100vw - 24px);background:#fff;color:#1d2430;border:2px solid #6b3fa0;border-radius:12px;padding:10px 12px;font:14px/1.35 system-ui,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.18)';
    var h = document.createElement('b'); h.textContent = 'Pretend MIDI keyboard';
    var why = document.createElement('div'); why.style.cssText = 'color:#5b6472;font-size:12.5px;margin:2px 0 6px'; why.textContent = reason;
    var keys = document.createElement('div'); keys.style.cssText = 'display:flex;gap:2px';
    var names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B', 'C'];
    names.forEach(function (name, i) {
      var n = 60 + i, black = name.length > 1;
      var k = document.createElement('button'); k.type = 'button'; k.textContent = name; k.title = 'Note ' + n;
      k.setAttribute('aria-label', name + ', note ' + n);
      k.style.cssText = 'flex:1;min-width:0;height:56px;padding:0 0 4px;display:flex;align-items:flex-end;justify-content:center;font:11px system-ui,sans-serif;border:1px solid #9a93a6;border-radius:0 0 5px 5px;cursor:pointer;' + (black ? 'background:#2b2433;color:#fff;height:40px' : 'background:#fff;color:#1d2430');
      // Down and up, so a page that listens for note off hears it too. Pointer events cover mouse, pen and touch.
      k.addEventListener('pointerdown', function (e) { e.preventDefault(); try { k.setPointerCapture(e.pointerId); } catch (err) { /* no pointer to capture */ } note('Note on: ' + n); emit('note', n, 100); });
      function up() { note('Note off: ' + n); emit('off', n); }
      k.addEventListener('pointerup', up);
      k.addEventListener('pointercancel', up);
      k.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); note('Note on: ' + n); emit('note', n, 100); } });
      k.addEventListener('keyup', function (e) { if (e.key === 'Enter' || e.key === ' ') up(); });
      keys.append(k);
    });
    var bendRow = document.createElement('label'); bendRow.style.cssText = 'display:flex;gap:6px;align-items:center;margin-top:8px;font-size:13px';
    var bend = document.createElement('input'); bend.type = 'range'; bend.min = -1; bend.max = 1; bend.step = 0.01; bend.value = 0; bend.style.flex = '1';
    bend.addEventListener('input', function () { note('Bend: ' + Number(bend.value).toFixed(2)); emit('bend', Number(bend.value)); });
    // Like a joystick, it springs back to the middle when you let go.
    bend.addEventListener('change', function () { bend.value = 0; note('Bend: 0'); emit('bend', 0); });
    bendRow.append('Bend', bend);
    log = document.createElement('div'); log.style.cssText = 'margin-top:6px;min-height:1.3em;font:12.5px/1.35 ui-monospace,monospace;color:#5b6472';
    panel.append(h, why, keys, bendRow, log);
    document.body.append(panel);
  }

  function listen(access) {
    inputs = 0;
    access.inputs.forEach(function (input) { inputs++; input.onmidimessage = function (e) { handle(e.data); }; });
    return inputs;
  }

  function connect() {
    var pretendWhy = 'This page cannot use MIDI here, so play these keys instead. To use a real instrument, download the page and open it in Chrome or Edge.';
    if (!navigator.requestMIDIAccess) { openPretend(pretendWhy); return Promise.resolve(false); }
    return navigator.requestMIDIAccess({ sysex: false }).then(function (access) {
      // An instrument plugged in later joins too.
      access.onstatechange = function () { listen(access); };
      if (listen(access) === 0) openPretend('No MIDI instrument found. Plug one in (it joins by itself), or play these keys.');
      return true;
    }, function () {
      openPretend(pretendWhy);
      return false;
    });
  }

  window.midi = {
    connect: connect,
    onNote: function (f) { fns.note.push(f); },
    onNoteOff: function (f) { fns.off.push(f); },
    onBend: function (f) { fns.bend.push(f); },
    onControl: function (f) { fns.control.push(f); },
    pretend: function () { openPretend('Pretend keys: they send the same messages as a real instrument.'); }
  };
})();
