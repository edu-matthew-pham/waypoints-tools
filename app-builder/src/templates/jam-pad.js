export default {
  id: 'jam-pad',
  title: 'Jam Pad (Beat Sequencer & Piano)',
  tier: 'advanced',
  blurb: '4x8 Grid step sequencer, a Piano that marks the notes of a scale or the next note of a song, drum pads, and USB MIDI / Pico input.',
  tags: ['Music', 'Piano', 'Grid', 'Groups', 'Dark'],
  text: `# App Jam Pad

- event text: 3
- size: wide
- theme: dark
- extension music
- group DrumPads = [KickButton, SnareButton, HatButton, ClapButton]
- variable playing = 0
- variable step = 0
- variable learnMode = 0
- variable songPos = 0
- variable streak = 0
- variable target = 0
- variable place = 0
- list typingKeys = ["A", "S", "D", "F", "G", "H", "J", "K"]
- list noteNames = ["C4", "D4", "E4", "F4", "G4", "A4", "B4", "C5"]
- list scaleNotes = [60, 62, 64, 65, 67, 69, 71, 72]
- list activeSong = []
- list grid = [["#8b6cff", 0, 0, 0, "#8b6cff", 0, "#8b6cff", 0], [0, 0, "#8b6cff", 0, 0, 0, 0, "#8b6cff"], ["#ff9f43", 0, 0, 0, "#ff9f43", 0, 0, 0], [0, 0, "#ff9f43", 0, 0, 0, "#ff9f43", 0]] (remembered)
- table scales: name, notes (list), names (list)

  | name | notes | names |
  |---|---|---|
  | C Major | [60, 62, 64, 65, 67, 69, 71, 72] | ["C4", "D4", "E4", "F4", "G4", "A4", "B4", "C5"] |
  | A Minor | [69, 71, 72, 74, 76, 77, 79, 81] | ["A4", "B4", "C5", "D5", "E5", "F5", "G5", "A5"] |
  | C Pentatonic | [60, 62, 64, 67, 69, 72, 74, 76] | ["C4", "D4", "E4", "G4", "A4", "C5", "D5", "E5"] |

- table songs: title, notes (list)

  | title | notes |
  |---|---|
  | Off | [] |
  | Ode to Joy | [2, 2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2, 2, 1, 1] |
  | Twinkle Twinkle | [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0] |
  | Mary Had a Little Lamb | [2, 1, 0, 1, 2, 2, 2, 1, 1, 1, 2, 4, 4] |

# Function MarkKeys()
- Clear Piano
## learnMode == 1
- target = scaleNotes[activeSong[songPos]]
- Highlight Piano: note = target
- GuideMessage.text = "Play the marked key: {noteNames[activeSong[songPos]]}  ·  Streak: {streak}"
## Else
- GuideMessage.text = "The marked keys are the scale. A to K play them too, or pick a song"
### For each item in scaleNotes
- Highlight Piano: note = item

# Function CheckNote(note)
## learnMode == 1
### note == target
- streak += 1
- songPos = (songPos + 1) % count(activeSong)
- Judge.text = "★ Nice!"
### Else
- streak = 0
- Judge.text = "Not that one. Try again"
### Always
- MarkKeys()

# Screen Studio
- Brand: text "Jam Pad"; x: 180; y: 40; width: 130; height: 34; colour: "#f2eefa"
- PlayButton: button "▶ Play"; x: 316; y: 40; width: 104; height: 36; colour: "#8b6cff"
- ScalePicker: dropdown; x: 430; y: 40; width: 148; height: 36; shows: scales; field: "name"
- SoundPicker: dropdown; x: 588; y: 40; width: 124; height: 36; options: "Piano, Soft bells, Organ, Pluck, Strings, Synth lead"; value: "Piano"
- SongPicker: dropdown; x: 722; y: 40; width: 196; height: 36; shows: songs; field: "title"
- ClearButton: button "Clear"; x: 928; y: 40; width: 76; height: 36; colour: "#2a2338"
- RowLabel0: text "Lead G4"; x: 180; y: 104; width: 82; height: 28; colour: "#c7b8ff"
- RowLabel1: text "Lead E4"; x: 180; y: 142; width: 82; height: 28; colour: "#c7b8ff"
- RowLabel2: text "Kick"; x: 180; y: 184; width: 82; height: 28; colour: "#ff9f43"
- RowLabel3: text "Snare"; x: 180; y: 222; width: 82; height: 28; colour: "#ff9f43"
- Playhead: box; x: 270; y: 90; width: 52; height: 6; colour: "#3ddc97"
- SequencerGrid: grid; x: 270; y: 100; width: 458; height: 146; shows: grid; style: toggle; colour: "#8b6cff"
- KickButton: button "kick"; x: 746; y: 100; width: 120; height: 64; colour: "#ff9f43"
- SnareButton: button "snare"; x: 878; y: 100; width: 120; height: 64; colour: "#ff9f43"
- HatButton: button "hat"; x: 746; y: 176; width: 120; height: 64; colour: "#ff9f43"
- ClapButton: button "clap"; x: 878; y: 176; width: 120; height: 64; colour: "#ff9f43"
- GuideMessage: text ""; x: 180; y: 278; width: 560; height: 28; colour: "#ffd43b"
- Judge: text ""; x: 760; y: 278; width: 240; height: 28; colour: "#3ddc97"
- Piano: piano; x: 180; y: 318; width: 818; height: 140; midiKeyboard: yes
- Status: text "Ready: click squares in the grid, press ▶ Play, or play the piano"; x: 180; y: 472; width: 810; height: 28; colour: "#a79cba"

## Screen starts
- MarkKeys()

## PlayButton clicked
- playing = if(playing == 1, 0, 1)
- PlayButton.text = if(playing == 1, "■ Stop", "▶ Play")
- PlayButton.colour = if(playing == 1, "#3ddc97", "#8b6cff")
- step = 0

## ClearButton clicked
- grid = [[0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0]]
- Status.text = "Grid cleared"

## ScalePicker changed
- scaleNotes = find(scales, "name", ScalePicker.value).notes
- noteNames = find(scales, "name", ScalePicker.value).names
- RowLabel0.text = "Lead {noteNames[4]}"
- RowLabel1.text = "Lead {noteNames[2]}"
- MarkKeys()
- Status.text = "Scale: {ScalePicker.value}"

## SoundPicker changed
- Piano.instrument = SoundPicker.value
- Status.text = "Sound: {Piano.instrument}"

## SongPicker changed
- activeSong = find(songs, "title", SongPicker.value).notes
- songPos = 0
- streak = 0
- Judge.text = ""
- learnMode = if(count(activeSong) > 0, 1, 0)
- MarkKeys()

## SequencerGrid.item clicked
- grid[SequencerGrid.clickedRow][SequencerGrid.clickedCol] = if(SequencerGrid.clickedItem == 0, if(SequencerGrid.clickedRow < 2, "#8b6cff", "#ff9f43"), 0)

## Piano played
- Status.text = "Played {Piano.noteName} (MIDI {Piano.note})"
- CheckNote(note = Piano.note)

## DrumPads clicked
- Play drum DrumPads.text
- Status.text = "Drum: {DrumPads.text}"

## Key Any pressed
### indexOf(typingKeys, Key.last) >= 0
- place = indexOf(typingKeys, Key.last)
- Play note scaleNotes[place] for 0.35: instrument = Piano.instrument
- Status.text = "Played {noteNames[place]} (MIDI {scaleNotes[place]})"
- CheckNote(note = scaleNotes[place])

## Every 0.22 seconds
### playing == 1
- Playhead.x = 270 + step * 58
#### grid[0][step] != 0
- Play note scaleNotes[4] for 0.2: instrument = Piano.instrument
#### grid[1][step] != 0
- Play note scaleNotes[2] for 0.2: instrument = Piano.instrument
#### grid[2][step] != 0
- Play drum "kick"
#### grid[3][step] != 0
- Play drum "snare"
#### Always
- step = (step + 1) % 8
`,
};
