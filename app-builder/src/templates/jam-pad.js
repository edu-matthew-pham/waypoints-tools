export default {
  id: 'jam-pad',
  title: 'Jam Pad (Beat Sequencer & Synth)',
  tier: 'advanced',
  blurb: '4x8 step sequencer, playable keyboard (A–K), drum pads, scales, learn-a-song guide, and USB MIDI / Pico input.',
  tags: ['Synth', 'Web MIDI', 'Create copy', 'Groups', 'Dark'],
  text: `# App Jam Pad
- size: wide
- theme: dark
- extension synth
- extension midi
- group PianoBtns = [Key0, Key1, Key2, Key3, Key4, Key5, Key6, Key7]
- group DrumPads = [KickBtn, SnareBtn, HatBtn, ClapBtn]
- variable playing = 0
- variable step = 0
- variable r = 0
- variable wave = "triangle"
- variable learnMode = 0
- variable songPos = 0
- variable streak = 0
- variable targetIdx = -1
- list PianoKeys = ["A", "S", "D", "F", "G", "H", "J", "K"]
- list NoteNames = ["C4", "D4", "E4", "F4", "G4", "A4", "B4", "C5"]
- list ScaleNotes = [60, 62, 64, 65, 67, 69, 71, 72]
- list ActiveSong = []
- list Grid = [[1, 0, 0, 0, 1, 0, 1, 0], [0, 0, 1, 0, 0, 0, 0, 1], [1, 0, 0, 0, 1, 0, 0, 0], [0, 0, 1, 0, 0, 0, 1, 0]]
- table Scales: name, notes (list)

  | name | notes |
  |---|---|
  | C Major | [60, 62, 64, 65, 67, 69, 71, 72] |
  | A Minor | [57, 59, 60, 62, 64, 65, 67, 69] |
  | C Pentatonic | [60, 62, 64, 67, 69, 72, 74, 76] |

- table Songs: title, notes (list)

  | title | notes |
  |---|---|
  | Off | [] |
  | Ode to Joy | [2, 2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2, 2, 1, 1] |
  | Twinkle Twinkle | [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0] |
  | Mary Had a Little Lamb | [2, 1, 0, 1, 2, 2, 2, 1, 1, 1, 2, 4, 4] |

# Function HighlightGuide()
- PianoBtns.colour = "#fbfaff"
### learnMode == 1
- targetIdx = ActiveSong[songPos]
#### PianoBtns.idx == targetIdx
- PianoBtns.colour = "#ffd43b"
- GuideMsg.text = "Play: {NoteNames[targetIdx]} (key {PianoKeys[targetIdx]})  ·  Streak: {streak}"

# Function HitNote(idx)
- Play note ScaleNotes[idx] for 0.35
- Status.text = "Played {NoteNames[idx]} (MIDI {ScaleNotes[idx]})"
### learnMode == 1
#### idx == targetIdx
- streak += 1
- songPos = (songPos + 1) % count(ActiveSong)
- Judge.text = "★ Nice!"
- HighlightGuide()
#### Else
- streak = 0
- Judge.text = "Try {NoteNames[targetIdx]}"

# Screen Studio
- Brand: text "Jam Pad"; x: 180; y: 40; width: 130; height: 34; colour: "#f2eefa"
- PlayBtn: button "▶ Play"; x: 316; y: 40; width: 104; height: 36; colour: "#8b6cff"
- ScalePick: dropdown; x: 430; y: 40; width: 148; height: 36; shows: Scales; field: "name"
- WavePick: dropdown; x: 588; y: 40; width: 124; height: 36; options: "triangle, sine, square, sawtooth"; value: "triangle"
- SongPick: dropdown; x: 722; y: 40; width: 196; height: 36; shows: Songs; field: "title"
- ClearBtn: button "Clear"; x: 928; y: 40; width: 76; height: 36; colour: "#2a2338"
- RowLab0: text "Lead G"; x: 180; y: 104; width: 82; height: 28; colour: "#c7b8ff"
- RowLab1: text "Lead E"; x: 180; y: 142; width: 82; height: 28; colour: "#c7b8ff"
- RowLab2: text "Kick"; x: 180; y: 184; width: 82; height: 28; colour: "#ff9f43"
- RowLab3: text "Snare"; x: 180; y: 222; width: 82; height: 28; colour: "#ff9f43"
- Playhead: box; x: 270; y: 90; width: 52; height: 6; colour: "#3ddc97"
- Cell: button ""; x: 270; y: 100; width: 52; height: 32; hidden: yes; colour: "#2a2338"
  - variable row = 0
  - variable col = 0
  - variable on = 0
- KickBtn: button "kick"; x: 746; y: 100; width: 120; height: 64; colour: "#ff9f43"
- SnareBtn: button "snare"; x: 878; y: 100; width: 120; height: 64; colour: "#ff9f43"
- HatBtn: button "hat"; x: 746; y: 176; width: 120; height: 64; colour: "#ff9f43"
- ClapBtn: button "clap"; x: 878; y: 176; width: 120; height: 64; colour: "#ff9f43"
- GuideMsg: text "Pick a song above to light up keys, or jam with A–K / MIDI"; x: 180; y: 278; width: 560; height: 28; colour: "#ffd43b"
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
- Destroy Cell
- Synth.wave = wave
### Repeat 4 times
- r = index
#### Repeat 8 times
- Create Cell at 270 + index * 58, 100 + r * 38
- Cell.row = r
- Cell.col = index
- Cell.on = Grid[r][index]
- Cell.colour = if(Grid[r][index] == 1, if(r < 2, "#8b6cff", "#ff9f43"), "#2a2338")

## PlayBtn clicked
- playing = if(playing == 1, 0, 1)
- PlayBtn.text = if(playing == 1, "■ Stop", "▶ Play")
- PlayBtn.colour = if(playing == 1, "#3ddc97", "#8b6cff")
- step = 0

## ClearBtn clicked
- Grid = [[0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0]]
- Cell.on = 0
- Cell.colour = "#2a2338"
- Status.text = "Grid cleared"

## ScalePick changed
- ScaleNotes = find(Scales, "name", ScalePick.value).notes
- Status.text = "Scale: {ScalePick.value}"

## WavePick changed
- wave = WavePick.value
- Synth.wave = wave
- Status.text = "Sound: {wave}"

## SongPick changed
- ActiveSong = find(Songs, "title", SongPick.value).notes
- songPos = 0
- streak = 0
- Judge.text = ""
- learnMode = if(count(ActiveSong) > 0, 1, 0)
- HighlightGuide()
### learnMode == 0
- GuideMsg.text = "Pick a song above to light up keys, or jam with A–K / MIDI"

## Cell clicked
- Cell.on = if(Cell.on == 1, 0, 1)
- Grid[Cell.row][Cell.col] = Cell.on
- Cell.colour = if(Cell.on == 1, if(Cell.row < 2, "#8b6cff", "#ff9f43"), "#2a2338")

## PianoBtns clicked
- HitNote(idx = PianoBtns.idx)

## DrumPads clicked
- Play drum DrumPads.text
- Status.text = "Drum: {DrumPads.text}"

## Key Any pressed
### indexOf(PianoKeys, Key.last) >= 0
- HitNote(idx = indexOf(PianoKeys, Key.last))

## MIDI note pressed
- Play note MIDI.note for 0.4
- Status.text = "MIDI note {MIDI.note}"

## Every 0.22 seconds
### playing == 1
- Playhead.x = 270 + step * 58
#### Grid[0][step] == 1
- Play note ScaleNotes[4] for 0.2
#### Grid[1][step] == 1
- Play note ScaleNotes[2] for 0.2
#### Grid[2][step] == 1
- Play drum "kick"
#### Grid[3][step] == 1
- Play drum "snare"
#### Always
- step = (step + 1) % 8
`,
};
