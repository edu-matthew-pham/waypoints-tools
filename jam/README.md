# Jam (prototype)

A jam tool for the Year 10 web route: a loop grid, a keyboard you play over it, sounds and a recorder. It is the
example and the ceiling for the student synth project; students then build their own, simpler synth from scratch.

- **Loop:** the grid from the tutorials site's `sequencer` board widget: 10 rows of scale notes (name and note
  number) plus hi-hat, snare and kick, 8 or 16 beats, tempo, scale (major, minor, pentatonic) and key. Two starter
  loops; your own loops are saved in this browser.
- **Keys:** laptop keys, mouse or touch, or MIDI. By default the middle row (A to ;) plays the scale's notes and the
  top row the same an octave up; "every note" switches to a piano layout. Z and X change the octave.
- **Sound:** wave, attack, release and volume (the lessons' words), five presets, and your own saved sounds, which
  can also be the grid's sound.
- **MIDI in:** `midi.js` is the tutorials site's `web-helpers/midi.js`, unchanged (note on/off, pitch bend; a
  pretend keyboard where Web MIDI is blocked). Chrome or Edge; Safari has no Web MIDI.
- **Record:** the loop and what you play, downloaded as a `.mid` file (keys channel 1, grid channel 2, drums
  channel 10) or as a sound file.

Static, no accounts, nothing sent anywhere; storage is per browser (`localStorage`).

Not yet decided: the final name, and a fixed version per school year with a short teacher guide. Later (Term 4): a
looper, several instruments with a mixer, a shared class tempo.
