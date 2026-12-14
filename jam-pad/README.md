# Jam Pad (prototype)

A jam tool for the Year 10 web route: a loop grid, a keyboard you play over it, sounds and a recorder. It is the
example and the ceiling for the student synth project; students then build their own, simpler synth from scratch.

- **Loop:** the grid from the tutorials site's `sequencer` board widget: 10 rows of scale notes (name and note
  number) plus hi-hat, snare and kick, 8 or 16 beats, tempo, scale (major, minor, pentatonic) and key. Twelve starter
  loops; your own loops are saved in this browser.
- **Keys:** laptop keys, mouse or touch, or MIDI. By default the middle row (A to ;) plays the scale's notes and the
  top row the same an octave up; "every note" switches to a piano layout. Z and X change the octave.
- **Sound:** wave, attack, release and volume (the lessons' words), five presets, and your own saved sounds, which
  can also be the grid's sound.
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
  channels 3 to 8, drums channel 10) or as a sound file.

Static, no accounts, nothing sent anywhere; storage is per browser (`localStorage`).

Still to do: a fixed version per school year with a short teacher guide. Later (Term 4): a
looper, several instruments with a mixer, a shared class tempo.
