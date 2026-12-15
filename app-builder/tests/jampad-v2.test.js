import test from 'node:test';
import assert from 'node:assert/strict';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { Runtime } from '../src/core/runtime.js';

export const JAMPAD_V2 = `# App Jam Pad v2
- theme: dark
- extension synth
- extension midi
- group DrumPads = [KickBtn, SnareBtn, HatBtn, ClapBtn]
- variable wave = "triangle"
- variable step = 0
- variable lastPlayed = ""
- list PianoKeys = ["A", "S", "D", "F", "G", "H", "J", "K"]
- list PianoNotes = [60, 62, 64, 65, 67, 69, 71, 72]
- list ActiveNotes = [64, 64, 65, 67, 67, 65, 64, 62]
- list DrumGrid = [[1, 0, 0, 0, 1, 0, 0, 0], [0, 0, 1, 0, 0, 0, 1, 0]]
- table Songs: title, bpm (number), notes (list)

  | title | bpm | notes |
  |---|---|---|
  | Ode to Joy | 120 | [64, 64, 65, 67, 67, 65, 64, 62] |
  | Twinkle | 110 | [60, 60, 67, 67, 69, 69, 67, 0] |
  | Scale | 130 | [60, 62, 64, 65, 67, 69, 71, 72] |

# Function LoadSong(title)
- ActiveNotes = find(Songs, "title", title).notes
- step = 0
- Status.text = "Loaded {title} ({count(ActiveNotes)} notes)"

# Screen Studio
- Title: text "Jam Pad v2"; x: 24; y: 16; width: 260; height: 34
- Status: text "Press A–K, click drums, or pick a song"; x: 24; y: 52; width: 460; height: 28
- SongPicker: dropdown; x: 24; y: 92; width: 220; height: 42; shows: Songs; field: "title"
- WavePicker: dropdown; x: 256; y: 92; width: 160; height: 42; options: "triangle, sine, square, sawtooth"; value: "triangle"
- PlayLoop: toggle "Play loop"; x: 432; y: 98; width: 140; height: 32
- KickBtn: button "kick"; x: 24; y: 154; width: 110; height: 52; colour: "#ef4444"
- SnareBtn: button "snare"; x: 146; y: 154; width: 110; height: 52; colour: "#f59e0b"
- HatBtn: button "hat"; x: 268; y: 154; width: 110; height: 52; colour: "#10b981"
- ClapBtn: button "clap"; x: 390; y: 154; width: 110; height: 52; colour: "#8b5cf6"
- FlipKick: button "Toggle Kick Step 2"; x: 24; y: 224; width: 220; height: 42

## Screen starts
- Synth.wave = wave
- LoadSong(title = "Ode to Joy")

## SongPicker changed
- LoadSong(title = SongPicker.value)

## WavePicker changed
- wave = WavePicker.value
- Synth.wave = wave
- Status.text = "Wave: {wave}"

## DrumPads clicked
- Play drum DrumPads.text
- lastPlayed = DrumPads.text
- Status.text = "Drum: {DrumPads.text}"

## FlipKick clicked
- DrumGrid[0][2] = if(DrumGrid[0][2] == 1, 0, 1)
- Status.text = "Kick step 2 = {DrumGrid[0][2]}"

## Key Any pressed
### indexOf(PianoKeys, Key.last) >= 0
- Play note PianoNotes[indexOf(PianoKeys, Key.last)] for 0.35
- lastPlayed = Key.last
- Status.text = "Key {Key.last} (MIDI {PianoNotes[indexOf(PianoKeys, Key.last)]})"

## MIDI note pressed
- Play note MIDI.note for 0.4
- Status.text = "MIDI {MIDI.note}"

## Every 0.25 seconds
### PlayLoop.on == true
- Play note ActiveNotes[step] for 0.2
#### DrumGrid[0][step] == 1
- Play drum "kick"
#### DrumGrid[1][step] == 1
- Play drum "snare"
#### Always
- step = (step + 1) % count(ActiveNotes)
`;

test('Jam Pad v2 showcase parses cleanly, round-trips, and exercises Groups, list fields, find(), Key.last, 2D Grid, Synth & MIDI', () => {
  const r = readEventText(JAMPAD_V2);
  assert.deepEqual(r.errors, []);
  const printed = eventText(r.project);
  assert.deepEqual(readEventText(printed).errors, []);

  const played = [];
  const rt = new Runtime(r.project, {
    hooks: { synth: (cmd, data) => played.push([cmd, data]) },
  });
  rt.start();

  // 1. On start loaded Ode to Joy via LoadSong() + find() + list field
  assert.equal(rt.instancesOf('Status')[0].props.text, 'Loaded Ode to Joy (8 notes)');

  // 2. Object Group trigger handles any of the 4 drum pads
  rt.click(rt.instancesOf('SnareBtn')[0].id);
  assert.equal(rt.getVar('lastPlayed'), 'snare');
  assert.ok(played.some(([c, d]) => c === 'playDrum' && d.drum === 'snare'));

  // 3. Keyboard piano plays MIDI 64 on 'D' via Key.last + indexOf()
  rt.key('d', true);
  assert.equal(rt.getVar('lastPlayed'), 'D');
  assert.ok(played.some(([c, d]) => c === 'playNote' && d.note === 64));

  // 4. 2D DrumGrid cell toggles cleanly via listSet2D
  assert.equal(rt.listOf('DrumGrid')[0][2], 0);
  rt.click(rt.instancesOf('FlipKick')[0].id);
  assert.equal(rt.listOf('DrumGrid')[0][2], 1);

  // 5. Dropdown changes song via find() -> list field
  rt.userChange(rt.instancesOf('SongPicker')[0].id, 'Scale');
  assert.deepEqual(rt.listOf('ActiveNotes'), [60, 62, 64, 65, 67, 69, 71, 72]);

  // 6. Sequencer ticks through ActiveNotes + 2D DrumGrid
  played.length = 0;
  rt.userChange(rt.instancesOf('PlayLoop')[0].id, true);
  rt.advance(250);
  assert.ok(played.some(([c, d]) => c === 'playNote' && d.note === 60));
  assert.ok(played.some(([c, d]) => c === 'playDrum' && d.drum === 'kick'));

  // 7. MIDI input triggers synth note
  rt.midiEvent({ kind: 'noteOn', note: 72, velocity: 110, channel: 1 });
  assert.ok(played.some(([c, d]) => c === 'playNote' && d.note === 72));
  assert.deepEqual(rt.errors, []);
});
