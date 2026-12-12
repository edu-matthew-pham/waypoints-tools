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

- General MIDI sound (`src/gm.js`): [SpessaSynth](https://github.com/spessasus/spessasynth_lib)
  (Apache-2.0; its audio processor is `sound/spessasynth_processor.min.js`) plays GeneralUser GS 2.0.3 by S. Christian
  Collins, cut into one SoundFont 3 file per program (`sound/generaluser/`, from
  [@dsebastien/music-notation-sounds](https://github.com/dsebastien/music-notation-sounds); GeneralUser GS licence in
  `sound/generaluser/LICENSE.txt`). The piano loads when sound starts; another instrument on its first program
  change, the drums on the first channel 10 note. Sizes: piano 392 KB, strings 506 KB, drum kit 707 KB, median
  instrument 84 KB; the processor 259 KB gzipped; the page grows by about 110 KB gzipped.
- The simple synth (`src/synth.js`) plays until an instrument has loaded, and for good if General MIDI can't start:
  a triangle voice per note, pitch bend ±2 semitones, control 1 vibrato, control 7 volume, and simple drums on
  channel 10. The 🔊 button turns sound off; `?sound=off` starts it off (for a lesson page whose `midi` board plays
  the sound).
- Clips: `node tools/render-log.mjs log.json out.wav` renders a run's MIDI log (`window.picoSim.midiLog`) with the
  same sounds at the Pico's own timing, so the tempo is right however slowly the simulator ran (10 s of four
  instruments renders in about 0.6 s here).
- USB-MIDI packets are joined back into whole messages on the page (`midiParse` in `src/app.js`): CircuitPython 7
  sent a program change as two one-byte packets.
- Embedding: `?embed=1` trims the header, `?key=<step>` keeps the code per step (`wp-picosim:code:<step>`). On load
  the simulator posts `{ wp: 'picosim-hello', key }` to the page around it, which may answer
  `{ wp: 'picosim-starter', code }`: the step's program fills the editor when that step has no saved code (or still
  has the old starter), and ↺ Reset puts it back. `?starter=<path from the site root>.py` does the same from a file on
  the same site (the page sits one folder below the site root, as `_playground-picosim/` on the tutorials site).
  `?with=<path>.py` (repeatable) puts more files beside `code.py` on the drive under their own names (a module such as
  `grid.py`); they are listed under the editor and not editable.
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

## Firmware and speed

The page loads CircuitPython 11.0.0 (`firmware/firmware.json`; 7.0.0-rc.1 is kept as a fallback). Two things make
11.0 work in rp2040js (both in `src/worker.js`, checked 11 Dec 2026):

- **BOOTSEL.** CircuitPython 9+ reads the BOOTSEL button at boot through the flash chip-select pin (QSPI SS), which
  rp2040js leaves reading low, so it waited for ever. The worker makes that pin read high (not pressed).
- **Real-time pacing.** 11.0 sleeps the core during `time.sleep`, and rp2040js skips straight to the next timer, so
  sleeps took no real time. The worker runs its own loop in which Pico time never runs ahead of real time; when busy
  code has fallen behind, sleeps catch up (up to 250 ms), so timed loops keep their tempo. Measured: 32 steps of
  `time.sleep(0.125)` with a note each took 3.79 s real time (3.875 s expected).

Busy code (no sleeping) runs at about 0.33× a real Pico on this server, slower on weaker laptops; the page shows
"Keeping up with a real Pico" or the speed. `synthio` imports on 11.0 (no audio out is emulated).

## Licences

The page is part of waypoints-tools (PolyForm Noncommercial 1.0.0). Third-party parts keep their own licences:
rp2040js (MIT, Uri Shaked), bundled into the page; SpessaSynth (Apache-2.0, Spessasus), bundled and in `sound/`;
GeneralUser GS (S. Christian Collins, GeneralUser GS licence v2.0) in `sound/generaluser/`; the RP2040 bootrom in `src/vendor/bootrom.js` (Raspberry Pi,
BSD-3-Clause, via rp2040js); CircuitPython (MIT, `firmware/README.md`); adafruit_midi (MIT, `lib/README.md`).
