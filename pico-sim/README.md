# Pico simulator (prototype)

Runs a student's real CircuitPython `code.py` on an emulated Raspberry Pi Pico in the browser, for the Build an
instrument course on tutorials.learningwaypoints.com. Fixed parts only (no wiring), matching the midi board's pretend
profiles: the onboard LED; either 8 buttons on GP2–GP9 or a 4×4 keypad (rows GP2–GP5, columns GP6–GP9), chosen on the
page or with `?parts=buttons|keypad`; the joystick on GP26/GP27 and its press on GP16. The board's computer keys work
too (A–K for buttons; 1234 / QWER / ASDF / ZXCV for the keypad). USB MIDI from the program is shown, played by a small
built-in synth (drums on channel 10) and posted to the page around it.

## Parts

A layout in `src/parts.js` (`LAYOUTS`) is a list of parts, so a new layout is a new entry: `buttons` (pins), `keypad`
(rows, cols; keys numbered row by row) and `stick` (x and y ADC pins, press pin), each with optional computer keys.
The worker wires whatever the layout lists. A second keypad (the planned extension) would be one more `keypad` part,
for example rows GP10–GP13 and columns GP18–GP21. Parts that talk over I2C or SPI (NeoTrellis, Pimoroni RGB Keypad)
would need their chip imitated in the worker; not tried.

## Sound and the page around it

- The built-in synth (`src/synth.js`): a triangle voice per note, pitch bend ±2 semitones, control 1 vibrato,
  control 7 volume, and simple General MIDI drums on channel 10 (kick, snare, clap, hi-hats, toms, cymbals). The
  🔊 button turns it off; `?sound=off` starts it off (for a lesson page whose `midi` board plays the sound).
- Every MIDI message is posted to `window.parent` as `{ wp: 'midi', bytes: [status, data1, data2], t }`, where `t` is
  Pico time in ms.

```
npm install
npm run build          # index.html (app, worker, style and lib/ inlined)
npm run test:browser   # boots CircuitPython in Chromium; LESSON6=path/to/code.py also tests keypad, stick and MIDI
                       # CHROMIUM=path/to/chrome if Playwright's own browser isn't installed
```

## How it works

- `src/worker.js`: [rp2040js](https://github.com/wokwi/rp2040js) (1.4.3) runs the CircuitPython firmware in a Web
  Worker. Pin glue joins pressed buttons and keypad keys to their pins; USB MIDI packets are read from endpoint 5 and
  stamped with Pico time (`t`, ms), so a run's notes can be replayed at the right tempo for clips.
- `src/fat12.js`: writes the CIRCUITPY drive (1 MB FAT12, long file names) with `code.py` and `lib/`, so no Python is
  needed.
- Runs: the Pico boots from a drive with an empty `code.py` and gets the student's drive once its USB serial is
  connected (output printed before that is lost). Each Run stops the program (Ctrl-C), opens the REPL, lists `/lib`,
  puts the new drive into flash and reloads (Ctrl-D). Listing `/lib` matters: CircuitPython keeps one filesystem sector
  cached across a reload, and if that is the root folder it re-runs the old `code.py`.
- `src/app.js`: the editor (a text box), Run/Stop, the serial console (type into the REPL), the LED, MIDI out, the
  sound button and the speed line. `window.picoSim` exposes `midiLog`, `send`, `parts` and `synth` for tests.

## Speed

The emulator runs at roughly 0.25–0.45× a real Pico on a fast desktop CPU (measured in headless Chromium and Node), and slower on weaker
laptops. Live playing stays responsive (key to MIDI in tens of milliseconds); `time.sleep` and timed loops run slower,
which the page says.

## Licences

The page is part of waypoints-tools (PolyForm Noncommercial 1.0.0). Third-party parts keep their own licences:
rp2040js (MIT, Uri Shaked), bundled into the page; the RP2040 bootrom in `src/vendor/bootrom.js` (Raspberry Pi,
BSD-3-Clause, via rp2040js); CircuitPython (MIT, `firmware/README.md`); adafruit_midi (MIT, `lib/README.md`).
