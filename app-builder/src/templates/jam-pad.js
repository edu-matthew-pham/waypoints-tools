export default {
  id: 'jam-pad',
  title: 'Jam Pad (Beat Sequencer & Synth)',
  tier: 'advanced',
  blurb: '4x8 Grid step sequencer, playable keyboard (A–K), drum pads, scales, learn-a-song guide, and USB MIDI / Pico input.',
  tags: ['Synth', 'Music', 'Grid', 'Groups', 'Dark'],
  text: `# App Jam Pad

- event text: 3
- size: wide
- theme: dark
- extension music
- group PianoButtons = [Key0, Key1, Key2, Key3, Key4, Key5, Key6, Key7]
- group DrumPads = [KickButton, SnareButton, HatButton, ClapButton]
- variable playing = 0
- variable step = 0
- variable wave = "triangle"
- variable learnMode = 0
- variable songPos = 0
- variable streak = 0
- variable targetIdx = -1
- list pianoKeys = ["A", "S", "D", "F", "G", "H", "J", "K"]
- list noteNames = ["C4", "D4", "E4", "F4", "G4", "A4", "B4", "C5"]
- list scaleNotes = [60, 62, 64, 65, 67, 69, 71, 72]
- list activeSong = []
- list grid = [["#8b6cff", 0, 0, 0, "#8b6cff", 0, "#8b6cff", 0], [0, 0, "#8b6cff", 0, 0, 0, 0, "#8b6cff"], ["#ff9f43", 0, 0, 0, "#ff9f43", 0, 0, 0], [0, 0, "#ff9f43", 0, 0, 0, "#ff9f43", 0]] (remembered)
- table scales: name, notes (list), names (list)

  | name | notes | names |
  |---|---|---|
  | C Major | [60, 62, 64, 65, 67, 69, 71, 72] | ["C4", "D4", "E4", "F4", "G4", "A4", "B4", "C5"] |
  | A Minor | [57, 59, 60, 62, 64, 65, 67, 69] | ["A3", "B3", "C4", "D4", "E4", "F4", "G4", "A4"] |
  | C Pentatonic | [60, 62, 64, 67, 69, 72, 74, 76] | ["C4", "D4", "E4", "G4", "A4", "C5", "D5", "E5"] |

- table songs: title, notes (list)

  | title | notes |
  |---|---|
  | Off | [] |
  | Ode to Joy | [2, 2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2, 2, 1, 1] |
  | Twinkle Twinkle | [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0] |
  | Mary Had a Little Lamb | [2, 1, 0, 1, 2, 2, 2, 1, 1, 1, 2, 4, 4] |

# Function HighlightGuide()
- PianoButtons.colour = "#fbfaff"
### learnMode == 1
- targetIdx = activeSong[songPos]
#### PianoButtons.idx == targetIdx
- PianoButtons.colour = "#ffd43b"
- GuideMessage.text = "Play: {noteNames[targetIdx]} (key {pianoKeys[targetIdx]})  ·  Streak: {streak}"

# Function HitNote(idx)
- Play note scaleNotes[idx] for 0.35
- Status.text = "Played {noteNames[idx]} (MIDI {scaleNotes[idx]})"
### learnMode == 1
#### idx == targetIdx
- streak += 1
- songPos = (songPos + 1) % count(activeSong)
- Judge.text = "★ Nice!"
- HighlightGuide()
#### Else
- streak = 0
- Judge.text = "Try {noteNames[targetIdx]}"

# Screen Studio
- Brand: text "Jam Pad"; x: 180; y: 40; width: 130; height: 34; colour: "#f2eefa"
- PlayButton: button "▶ Play"; x: 316; y: 40; width: 104; height: 36; colour: "#8b6cff"
- ScalePicker: dropdown; x: 430; y: 40; width: 148; height: 36; shows: scales; field: "name"
- WavePicker: dropdown; x: 588; y: 40; width: 124; height: 36; options: "triangle, sine, square, sawtooth"; value: "triangle"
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
- GuideMessage: text "Pick a song above to light up keys, or jam with A–K / MIDI"; x: 180; y: 278; width: 560; height: 28; colour: "#ffd43b"
- Judge: text ""; x: 760; y: 278; width: 240; height: 28; colour: "#3ddc97"
- Key0: button "C4 (A)"; x: 180; y: 318; width: 96; height: 128; colour: "#fbfaff"
  - variable idx = 0
- Key1: button "D4 (S)"; x: 282; y: 318; width: 96; height: 128; colour: "#fbfaff"
  - variable idx = 1
- Key2: button "E4 (D)"; x: 384; y: 318; width: 96; height: 128; colour: "#fbfaff"
  - variable idx = 2
- Key3: button "F4 (F)"; x: 486; y: 318; width: 96; height: 128; colour: "#fbfaff"
  - variable idx = 3
- Key4: button "G4 (G)"; x: 588; y: 318; width: 96; height: 128; colour: "#fbfaff"
  - variable idx = 4
- Key5: button "A4 (H)"; x: 690; y: 318; width: 96; height: 128; colour: "#fbfaff"
  - variable idx = 5
- Key6: button "B4 (J)"; x: 792; y: 318; width: 96; height: 128; colour: "#fbfaff"
  - variable idx = 6
- Key7: button "C5 (K)"; x: 894; y: 318; width: 96; height: 128; colour: "#fbfaff"
  - variable idx = 7
- Status: text "Ready — click grid cells, press ▶ Play, or hit keys A–K"; x: 180; y: 472; width: 810; height: 28; colour: "#a79cba"

## Screen starts
- Synth.wave = wave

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
- PianoButtons.text = "{noteNames[PianoButtons.idx]} ({pianoKeys[PianoButtons.idx]})"
- RowLabel0.text = "Lead {noteNames[4]}"
- RowLabel1.text = "Lead {noteNames[2]}"
- HighlightGuide()
- Status.text = "Scale: {ScalePicker.value}"

## WavePicker changed
- wave = WavePicker.value
- Synth.wave = wave
- Status.text = "Sound: {wave}"

## SongPicker changed
- activeSong = find(songs, "title", SongPicker.value).notes
- songPos = 0
- streak = 0
- Judge.text = ""
- learnMode = if(count(activeSong) > 0, 1, 0)
- HighlightGuide()
### learnMode == 0
- GuideMessage.text = "Pick a song above to light up keys, or jam with A–K / MIDI"

## SequencerGrid.item clicked
- grid[SequencerGrid.clickedRow][SequencerGrid.clickedCol] = if(SequencerGrid.clickedItem == 0, if(SequencerGrid.clickedRow < 2, "#8b6cff", "#ff9f43"), 0)

## PianoButtons clicked
- HitNote(idx = PianoButtons.idx)

## DrumPads clicked
- Play drum DrumPads.text
- Status.text = "Drum: {DrumPads.text}"

## Key Any pressed
### indexOf(pianoKeys, Key.last) >= 0
- HitNote(idx = indexOf(pianoKeys, Key.last))

## MIDI.note pressed
- Play note MIDI.note for 0.4
- Status.text = "MIDI note {MIDI.note}"

## Every 0.22 seconds
### playing == 1
- Playhead.x = 270 + step * 58
#### grid[0][step] != 0
- Play note scaleNotes[4] for 0.2
#### grid[1][step] != 0
- Play note scaleNotes[2] for 0.2
#### grid[2][step] != 0
- Play drum "kick"
#### grid[3][step] != 0
- Play drum "snare"
#### Always
- step = (step + 1) % 8
`,
};
