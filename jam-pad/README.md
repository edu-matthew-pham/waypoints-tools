# Jam Pad (prototype)

A jam tool for the Year 10 web route: a loop grid, a keyboard you play over it, sounds and a recorder. It is the
example and the ceiling for the student synth project; students then build their own, simpler synth from scratch.

- **Learn a song (first on the page):** five well-known tunes, all on the white keys in C so a Pico playing C scales
  fits: Twinkle Twinkle, Ode to Joy, Frère Jacques, Row Row Row Your Boat, Happy Birthday. Hear it (the tune plays
  and lights the keys), then three ways of lighting it: **Wait for me** (the gold key waits until you play it; the
  next is outlined), **On my own** (no lights; a wrong note lights the right one), **In time** (a bar of clicks, then
  the lights move at the speed you choose). Only the lit note counts, in its octave; picking a song puts the keys on
  their home octave. Each note gets a word over the piano, like a dance game but generous: Perfect, Great or OK by
  how close to the beat (within about 0.1, 0.2, 0.3 s, wider at slower speeds), Miss if it goes by; "Nice!" in the
  other modes. A streak counter, and a summary at the end or on Stop (Perfect 18 · Great 12 · OK 6 · Miss 4). A strip shows
  the tune's shape and rhythm (one bar per note). While a song is picked the laptop keys play C major. Any player
  can play it (laptop keys, pretend player, Pico). Backing for Hear it and In time: a click (the default), a simple
  drum beat in the song's metre (four, three, or six in two threes), or none; the count-in always clicks. Songs are
  written as note names in `SONGS` in `jam.js`.
- **Pads, per player:** each player card shows that player's own pad (or a small piano, switched on the card), laid
  out like the Pico's buttons (key 0 top left, row by row, as `keypad.KeyMatrix` and the course's `grid.py` number
  them) and lit with that player's presses in their colour plus the song's gold and outline lights. Each card has its
  own pad layout, so different keypads can play together. Cards sit four across; more scroll sideways. **Set up** (on a
  player card) opens a window: layouts from the course code and the Pico simulator's parts (4×4 C major scale from 60,
  as in Keys to notes and Any grid, which also suits the Pimoroni keypad; 4×4 every note, as in Sixteen keys; 8 buttons
  on GP2–GP9; empty 4×4), five sizes; tap a pad, then press the key that belongs there (or a laptop key, or type C4 or
  60), and it moves to the next pad, so pressing your keys in order fills the layout; save layouts by name (this
  browser); a Python `NOTES = [...]` list to compare with `code.py`. A song that needs notes a layout lacks says which.
  Later: a joystick and other parts beside the pads.
- **A Pico can tell Jam Pad what it's doing**, so its card works as the Pico's display (all optional MIDI control
  changes): 20 = key (the card shows "Key D4" and its pad shifts to match), 21 = Shift held (1) or not (0; the card
  goes dashed), 22 = layout (0 scale, 1 every note, 2 drums), 32 + k = the note on pad k (0 = none), sent when the
  layout changes so the card's pad redraws itself in any layout. **Drums:** notes on channel 10 play General MIDI
  drums (kick, snare, hats, clap, toms, crash, ride, rim, cowbell, shaker, tambourine, congas), made in the browser;
  a drum card shows drum names, flashes on each hit, has no song lights and no Sound choice.
- **Pretend players** stand in for a Pico: their card has a Layout choice (scale, every note, drums) and Key − / C / +
  (what a Pico's Shift + 0–2 and 12–14 do), and while one has the laptop keys, 1234 / QWER / ASDF / ZXCV are its pad,
  row by row, as on the Pico simulator's keypad.
- **Loops are the advanced part:** hidden until "Loops (advanced)" is ticked in the top bar; the loop's own controls
  (Play, tempo, scale, key, beats, loop menu) live in its panel. With loops off the keys play C major and player cards
  have no Part choice.
- **Loop (advanced):** the grid from the tutorials site's `sequencer` board widget: 10 rows of scale notes (name and note
  number) plus hi-hat, snare and kick, 8 or 16 beats, tempo, scale (major, minor, pentatonic) and key. Twelve starter
  loops; your own loops are saved in this browser.
- **Keys:** laptop keys, mouse or touch, or MIDI. By default the middle row (A to ;) plays the scale's notes and the
  top row the same an octave up; "every note" switches to a piano layout. Z and X change the octave.
- **Sound:** General MIDI instruments (SpessaSynth playing GeneralUser GS 2.0.3 from `../pico-sim/sound/`, lazy-loaded
  per instrument with automatic synth fallback) plus Jam Pad's own synth voices (wave, attack, release and volume —
  the lessons' words — routed through a gentle low-pass filter and light reverb), five presets, and your own saved
  sounds. **Drums:** Acoustic (the recorded GM drum kit, `drums.sf3`) or Electronic (rebuilt 808-style in the browser,
  also the instant fallback).
  - `vendor/spessasynth.min.js` is a pre-built browser bundle of `spessasynth_lib` (no build step for Jam Pad). To
    rebuild it after updating `pico-sim`, run `cd pico-sim && npm ci` then `node jam-pad/vendor/rebuild.mjs`.
- **Light-up guide:** four starter loops (marked "♪ melody") come with a melody to learn. As the loop plays, the
  key to press lights gold and the next one is outlined; a tick box turns the lights off so students can play it on
  their own. The melody is stored as scale steps (`guide: [beat, row, length]`), so it follows the key and the
  laptop-key letters.
- **Players:** each MIDI instrument (a Pico running `usb_midi`, or a USB keyboard) gets its own card ("Player 1",
  "Player 2", up to six) with its own colour and sound; students can rename it, and the card and piano keys light up
  in that colour when it plays. One that unplugs frees its card; the next one plugged in takes the first empty card.
  A player can take over the loop's bass (the lowest note on each beat) or all its notes; the loop leaves those out,
  shown as dashed squares, while that player is plugged in. Cards are remembered in this browser. No change to the
  students' `code.py`: players are told apart by which Pico, not by MIDI channel.
- **MIDI in:** Jam Pad listens to each input itself (to know who played). `midi.js` is the tutorials site's
  `web-helpers/midi.js`, unchanged, used only for its pretend keyboard where Web MIDI is missing (it plays the Keys
  sound). Chrome or Edge; Safari has no Web MIDI.
- **Record:** the loop and what you play, downloaded as a `.mid` file (keys channel 1, grid channel 2, players
  channels 3 to 8, drums channel 10, with GM program changes for each channel's chosen sound) or as a sound file.

Static, no accounts, nothing sent anywhere; storage is per browser (`localStorage`).

Still to do: a fixed version per school year with a short teacher guide. Later (Term 4): a
looper, several instruments with a mixer, a shared class tempo.

## More
- `REFERENCE.md`: quick-reference guide (Pico pin map, Shift shortcuts, MPC drums, pedal, joystick modes, MIDI table).
- `HANDOFF.md`: where things stand, what was decided and why, and the next piece of work (better sounds).
- `pico/code.py`: a reference Pico program that sends every message Jam Pad understands (Shift key, three layouts,
  drums). It needs the course's `grid.py` beside it and `adafruit_midi` in `lib`.
- `tests/test_jam_pad.py`: checks in headless Chrome with pretend MIDI instruments
  (`python3 jam-pad/tests/test_jam_pad.py`; needs `pip install playwright` and `python3 -m playwright install chromium`).

