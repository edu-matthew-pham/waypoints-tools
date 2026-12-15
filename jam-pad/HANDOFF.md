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
  nothing. Shift + 9 / 10 = octave down / up (`24–84`, C1–C6, so bass reaches low range); Shift + 12 / 13 / 14 = key
  to C / down a semitone / up; Shift + 0 / 1 / 2 = scale / every note / drums.
- **Two pads (8×4) & 3-mode joystick in `code.py`:** `TWO_PADS = True` adds a second independent 4×4 matrix on
  `GP12–15` (rows) + `GP18–21` (cols) — zero cross-pad ghosting and zero clashes with `GP10/11` pedals or
  `GP16/26/27` joystick. On 8×4: Scale = 1 full octave per row, Every note = 31 chromatic notes, Split = left 4×4 MPC
  drums + right 4×4 scale melody, Piano = 2-octave black/white key layout. Joystick click cycles 3 modes: Bend+Mod
  (CC 1), Bend+Filter (CC 74), and Momentary shift (X left/right = flat `−1` / sharp `+1`, Y up/down = octave `+12` /
  `−12`). See `REFERENCE.md` for the full wiring and shortcut cheat sheet.
- **Pads match the hardware:** key 0 is top left, then row by row, as CircuitPython's `keypad.KeyMatrix` and the
  course's `grid.py` (which also covers the Pimoroni RGB keypad) number them. Each player card has its own pad (or a
  small piano) and layout. Open point: pitch therefore rises downwards, unlike most grid instruments; fine for
  following lights, worth deciding before it's written into lessons.
- **Drum pads show short words** ("Kick", "Closed hat"), not icons or codes.
- **Shared Keys piano, pads on Player cards:** the Keys panel is the shared piano display (2 octaves by default, or
  4 octaves C2–C6 via Range — also auto-widens when a player plays bass notes below C4; scrolls horizontally on small
  screens; lights up in each player's colour so Pico pad players can see the matching piano key, plus instant
  laptop/mouse play, a synced Sound picker, and a Hide/Show piano toggle). The duplicate "your pad" view was removed
  from Keys; pads live on Player cards and Pretend players.
- **Pretend players** (no Pico) get plain controls instead of Shift combos (Layout dropdown, Key − / C / +), and the
  laptop keys 1234 / QWER / ASDF / ZXCV play their pad by position, as on the Pico simulator's keypad.
- **Jam station:** all Picos into one computer through a powered USB hub, shown on the room's screen over a long HDMI
  cable. Wireless casting (AirPlay and similar) adds lag; a wireless HDMI kit behaves like a cable.

## Messages from the Pico (all optional)
| MIDI | Meaning | Jam Pad does |
|---|---|---|
| Note on/off, channel 1–9, 11–16 | a note | plays it in the player's sound; lights the player's pad |
| Note on, channel 10 | a drum (General MIDI number) | hits the drum; flashes the pad |
| Pitch bend (`0xE0`) | pitch bend (±2 semitones; joystick X) | bends GM and Synth notes |
| Control change 1 | modulation / vibrato (joystick Y) | forwards to GM / Synth vibrato LFO; card shows "Mod" |
| Control change 64 | sustain pedal (≥64 down, <64 up) | forwards to GM / holds Synth notes; card shows "Sustain" |
| Control change 74 | filter brightness (joystick Y alt mode) | forwards to GM / sweeps Synth low-pass; card shows "Filter" |
| Control change 20 | my key (a note number) | card shows "Key D4"; the pad shifts by the change |
| Control change 21 | Shift held (1) or let go (0) | card goes dashed, "Shift held" |
| Control change 22 | my layout: 0 scale, 1 every note, 2 drums, 3 split (8×4), 4 piano (8×4) | card shows the name; drums/split show drum names |
| Control change 24 | Pedal 2 DIY Looper (`127` down, `0` up) | Boss RC-1 gestures (MIDI + optional Audio in): tap = rec/play/overdub, double-tap = stop, hold 2 s = clear |
| Control change 25 | Joystick mode (`0` Bend+Mod, `1` Bend+Filter, `2` ♭/♯ ±8ve) | card shows current joystick mode |
| Control change 32 + k | the note on pad k (0–15 for 4×4, 0–31 for 8×4; 0 = no note) | card's pad redraws itself and auto-grows to 8×4 when k ≥ 16 |

`pico/code.py` is a reference program that sends all of these (it needs the course's `grid.py` beside it and
`adafruit_midi` in `lib`).

## Better sounds (built, needs listening check)
Implemented using the Pico simulator's General MIDI sound (SpessaSynth, Apache-2.0, playing GeneralUser GS 2.0.3 from
`../pico-sim/sound/`):
1. **Instruments:** `vendor/spessasynth.min.js` (pre-built via `node jam-pad/vendor/rebuild.mjs` using `pico-sim`'s
   `esbuild`, keeping Jam Pad zero-build). Each Sound menu (Keys, Grid, Player cards) has **Instruments** (12 curated GM
   voices, default for Keys and new Players) and **Synth** (the 5 presets + user-saved sounds). Soundfonts lazy-load per
   instrument; until ready (or if AudioWorklet is unavailable), a matching Synth preset plays as fallback.
2. **Drums, two kits & MPC layout:** **Acoustic** (default; `../pico-sim/sound/generaluser/drums.sf3`) and
   **Electronic (808)** (rebuilt 808-style kick, snare, 6-oscillator metallic hats with open-hat choke, and
   staggered-burst clap; also the instant fallback). Drum pads use an MPC-style layout (cymbals top, toms middle,
   kick/snare/closed hat bottom) with subtle family colours. Optional foot pedal on GP10 (pin 14 + GND pin 13, free on
   both matrix and Pimoroni) sends CC 64 Sustain in melodic modes and Kick (36) in drums mode, with auto-detected
   polarity at boot.
3. **Warmer synth:** Synth voices route through a gentle low-pass filter (4.2 kHz) and subtle stereo reverb (~16% wet);
   wave, attack, release and volume remain the only visible synth controls (dimmed when a GM instrument is picked).
4. **Recording:** `.mid` exports now write MIDI Program Changes at `t = 0` (and on mid-recording sound changes) for Keys,
   Grid and each Player channel. GM and Acoustic drums route through `A.bus`, so audio recordings capture them too.

Open follow-ups for later:
- **Shared sound folder:** currently loads `../pico-sim/sound/` without touching `pico-sim`. Moving `sound/` to a
  top-level shared folder can wait until both tools settle.
- **Raspberry Pi check:** lazy loading + automatic fallback are in place; test on a real Pi with 4–6 GM players and add
  a low-CPU toggle only if needed.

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
