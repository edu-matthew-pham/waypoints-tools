# Jam Pad: handoff notes

Notes for whoever (or whatever tool) continues Jam Pad. What it is and how each part works is in `README.md`; this
file covers where things stand, what was decided and why, and what's next.

## What Jam Pad is for
A browser tool for learning and playing music with a Raspberry Pi Pico (or several) as the instrument, used alongside
a course where students build their own web synth and a Pico instrument. Jam Pad is the polished example and the
ceiling, not a replacement for what students build: its controls use the same words as the lessons (wave, attack,
release, key, note numbers). Keep it small and focused on making music; it is a proof of concept, not a music
production tool.

## Decisions so far (and why)
- **Songs first, loops later.** Starting with backing loops proved too much at once. The page opens with "Learn a song":
  well-known public-domain tunes in C on the white keys, so a Pico playing C scales fits. Order: hear it, follow
  waiting lights, play on your own (a wrong note lights the right one), play in time, then add a backing.
- **Loops are an advanced option**, hidden behind "Loops (advanced)". The song backing defaults to a click; drums are
  the "now play along" option.
- **Feedback is light.** The ear is the real feedback. In time gives Perfect / Great / OK / Miss with generous windows
  and a streak; no scores or fail screens. Only the lit note counts (same octave).
- **The Pico's code is the source of truth for notes.** Transposing or remapping is a `code.py` change (KEY, SCALE).
  Jam Pad's pad layout only describes what the Pico sends; Jam Pad never transposes incoming notes.
- **The Pico tells Jam Pad what it's doing** with MIDI control changes, written out in `code.py` (no helper module:
  the message is the lesson). The player's card is the Pico's display. See "Messages" below.
- **Pad 15 is a Shift (Fn) key** on a 4×4 pad: pads 0–14 already give two full octaves of a scale, so it costs
  nothing. Shift + 12 / 13 / 14 = key to C / down a semitone / up; Shift + 0 / 1 / 2 = scale / every note / drums.
- **Three layouts for now:** scale (major from KEY), every note (KEY + pad), drums (General MIDI on channel 10). More
  scales (minor, pentatonic, blues) can come later on Shift.
- **Pads match the hardware:** key 0 is top left, then row by row, as CircuitPython's `keypad.KeyMatrix` and the
  course's `grid.py` (which also covers the Pimoroni RGB keypad) number them. Each player card has its own pad (or a
  small piano) and layout. Open point: pitch therefore rises downwards, unlike most grid instruments; fine for
  following lights, worth deciding before it's written into lessons.
- **Drum pads show short words** ("Kick", "Closed hat"), not icons or codes.
- **Pretend players** (no Pico) get plain controls instead of Shift combos (Layout dropdown, Key − / C / +), and the
  laptop keys 1234 / QWER / ASDF / ZXCV play their pad by position, as on the Pico simulator's keypad.
- **Jam station:** all Picos into one computer through a powered USB hub, shown on the room's screen over a long HDMI
  cable. Wireless casting (AirPlay and similar) adds lag; a wireless HDMI kit behaves like a cable.

## Messages from the Pico (all optional)
| MIDI | Meaning | Jam Pad does |
|---|---|---|
| Note on/off, channel 1–9, 11–16 | a note | plays it in the player's sound; lights the player's pad |
| Note on, channel 10 | a drum (General MIDI number) | hits the drum; flashes the pad |
| Control change 20 | my key (a note number) | card shows "Key D4"; the pad shifts by the change |
| Control change 21 | Shift held (1) or let go (0) | card goes dashed, "Shift held" |
| Control change 22 | my layout: 0 scale, 1 every note, 2 drums | card shows the name; drums show drum names |
| Control change 32 + k | the note on pad k, 0 = no note | card's pad redraws itself (sent when the layout changes) |

`pico/code.py` is a reference program that sends all of these (it needs the course's `grid.py` beside it and
`adafruit_midi` in `lib`).

## Next: better sounds (agreed plan, not built)
The made-in-browser drums sound thin, and the synth voices are plain (deliberately: one oscillator with wave, attack
and release, matching the lessons).
1. **Instruments:** reuse the Pico simulator's General MIDI sound (SpessaSynth, Apache-2.0, playing GeneralUser GS 2.0.3
   under its own licence; see `../pico-sim/src/gm.js` and `../pico-sim/sound/`). Each player's Sound choice gets two
   groups: **Synth** (Jam Pad's own) and **Instruments** (a short General MIDI list: piano, electric piano, organ,
   guitar, bass, strings, marimba, flute, synth lead or similar). Same sounds as the simulator.
2. **Drums, two kits:** **Acoustic** (the recorded GM kit, `../pico-sim/sound/generaluser/drums.sf3`, 707 KB) and
   **Electronic** (Jam Pad's drums rebuilt 808-style: kick = click + pitch sweep; snare = tone + noise; hats = six
   square waves through a band-pass filter; clap = noise bursts with a tail). Electronic is the fallback.
3. **Warmer synth:** a gentle low-pass filter and a little reverb on Jam Pad's own voices; keep wave, attack and release
   as the visible controls.

Choices to settle first (check with the project owner):
- **Getting SpessaSynth into Jam Pad without a build step.** Jam Pad is plain static files; pico-sim bundles
  `spessasynth_lib` with esbuild. Lean: a small pre-built bundle committed in `jam-pad/vendor/`, with a note on how to
  rebuild it.
- **Where the sound files live.** Load `../pico-sim/sound/` (no copy, but ties Jam Pad to pico-sim's folder), or move
  `sound/` to a shared folder used by both (cleaner; touches pico-sim and its tests). Don't copy the 16 MB.
- **Performance** on a Raspberry Pi with several General MIDI players; keep the simple synth as the fallback.
- **Recording:** write instrument choices into the `.mid` as program changes.

## Other ideas (not agreed)
A timing offset if keypads read late; more scales on Shift; a colour per drum family; joystick, knob and lever parts
beside the pads; Jam Pad controls from the Pico (start or stop the song); lights on the Pico keypad itself (Jam Pad
sends MIDI out, for example on channel 16; `code.py` reads `usb_midi.ports[0]`); more than six players; a bass
backing; more tunes (one was held back until its rhythm is checked by ear).

## Known limits
Drums can't be taken over in loops; no bass backing; one song for everyone; six players at most; the drum and
instrument sounds have been checked by tests but need listening to.

## Working rules
- Static site, no accounts, nothing sent anywhere; storage is per browser only. Web MIDI needs Chrome or Edge.
- `jam.js?v=dev` / `midi.js?v=dev`: the publish workflow stamps the commit id in, so browsers fetch new scripts.
- `midi.js` is a copy of a shared helper; Jam Pad uses it only for its pretend keyboard. Don't edit it here.
- Ask the project owner before pushing to `main` (it goes live) and before changing pico-sim.
- Versions are tagged `jam-pad-vX.Y.Z` (0.1.0 is the first prototype checkpoint).
- Agree a plan before building anything with real trade-offs; keep replies short and plain.
- Test with `tests/test_jam_pad.py` (pretend MIDI instruments in headless Chrome), and look at the page, not just the
  checks.
