# App Jam Pad (Pure)
- size: wide
- theme: dark
- extension synth
- extension midi
- extension instruments
- group WhiteKeys = [W0, W1, W2, W3, W4, W5, W6, W7, W8, W9, W10, W11, W12, W13, W14]
- group BlackKeys = [B0, B1, B2, B3, B4, B5, B6, B7, B8, B9]
- group AllKeys = [W0, W1, W2, W3, W4, W5, W6, W7, W8, W9, W10, W11, W12, W13, W14, B0, B1, B2, B3, B4, B5, B6, B7, B8, B9]
- group LoopPanel = [LoopBg, LoopHead, PlayBtn, TempoLabel, TempoSlider, ScalePick, LoopPresetPick, ClearGridBtn, RowLab0, RowLab1, RowLab2, RowLab3, RowLab4, RowLab5, RowLab6, RowLab7, Playhead, SeqGrid]
- variable octave = 4
- variable wave = "triangle"
- variable keyMode = "Scale"
- variable pianoHidden = 0
- variable playing = 0
- variable hearing = 0
- variable hearStep = 0.35
- variable hearPos = 0
- variable step = 0
- variable padLayout = "Scale"
- variable midiPadIndex = -1
- variable learnMode = 0
- variable lightsOn = 1
- variable songPos = 0
- variable streak = 0
- variable targetSemi = -1
- variable nextSemi = -1
- variable pretendCount = 0
- variable activePlayer = ""
- variable selectedPlayer = ""
- variable midiPlayer = ""
- variable padMode = 0
- list ScaleLowKeys = ["A", "S", "D", "F", "G", "H", "J", "K"]
- list ScaleHighKeys = ["Q", "W", "E", "R", "T", "Y", "U", "I"]
- list WhiteKeyChars = ["A", "S", "D", "F", "G", "H", "J", "K"]
- list WhiteSemis = [0, 2, 4, 5, 7, 9, 11, 12]
- list BlackKeyChars = ["W", "E", "T", "Y", "U"]
- list BlackSemis = [1, 3, 6, 8, 10]
- list PadKeyChars = ["1", "2", "3", "4", "Q", "W", "E", "R", "A", "S", "D", "F", "Z", "X", "C", "V"]
- list PadScaleSemis = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24, 26]
- list PicoDrumNotes = [49, 51, 56, 70, 50, 47, 45, 54, 37, 39, 46, 64, 36, 38, 42, 44]
- list PadDrumNames = ["hat", "hat", "clap", "clap", "hat", "snare", "snare", "clap", "snare", "snare", "hat", "clap", "kick", "snare", "hat", "kick"]
- list PadGrid = [["C4", "D4", "E4", "F4"], ["G4", "A4", "B4", "C5"], ["D5", "E5", "F5", "G5"], ["A5", "B5", "C6", "D6"]]
- list NoteLabels = ["C4", "C#4", "D4", "D#4", "E4", "F4", "F#4", "G4", "G#4", "A4", "A#4", "B4", "C5", "C#5", "D5", "D#5", "E5", "F5", "F#5", "G5", "G#5", "A5", "A#5", "B5", "C6", "C#6", "D6"]
- list ScaleSemis = [0, 2, 4, 7, 9, 12, 14, 16]
- list ActiveSong = []
- list Grid = [["#8b6cff", 0, 0, 0, 0, 0, "#8b6cff", 0, 0, 0, 0, 0, "#8b6cff", 0, 0, 0], [0, 0, "#8b6cff", 0, 0, 0, 0, "#8b6cff", 0, 0, "#8b6cff", 0, 0, 0, 0, 0], [0, 0, 0, 0, "#8b6cff", 0, 0, 0, 0, 0, 0, 0, 0, 0, "#8b6cff", 0], [0, "#8b6cff", 0, 0, 0, "#8b6cff", 0, 0, 0, "#8b6cff", 0, 0, 0, 0, 0, "#8b6cff"], ["#8b6cff", 0, 0, 0, "#8b6cff", 0, 0, 0, "#8b6cff", 0, 0, 0, "#8b6cff", 0, 0, 0], ["#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43"], [0, 0, "#ff9f43", 0, 0, 0, "#ff9f43", 0, 0, 0, "#ff9f43", 0, 0, 0, "#ff9f43", 0], ["#ff9f43", 0, 0, 0, "#ff9f43", 0, 0, 0, "#ff9f43", 0, "#ff9f43", 0, "#ff9f43", 0, 0, 0]]
- table Scales: name, semis (list)

  | name | semis |
  |---|---|
  | Pentatonic | [0, 2, 4, 7, 9, 12, 14, 16] |
  | C Major | [0, 2, 4, 5, 7, 9, 11, 12] |
  | A Minor | [-3, -1, 0, 2, 4, 5, 7, 9] |

- table Songs: title, semis (list)

  | title | semis |
  |---|---|
  | Off | [] |
  | Twinkle Twinkle | [0, 0, 7, 7, 9, 9, 7, 5, 5, 4, 4, 2, 2, 0, 7, 7, 5, 5, 4, 4, 2, 7, 7, 5, 5, 4, 4, 2] |
  | Ode to Joy | [4, 4, 5, 7, 7, 5, 4, 2, 0, 0, 2, 4, 4, 2, 2, 4, 4, 5, 7, 7, 5, 4, 2, 0, 0, 2, 4, 2, 0, 0] |
  | Frère Jacques | [12, 14, 16, 12, 12, 14, 16, 12, 16, 17, 19, 16, 17, 19, 19, 21, 19, 17, 16, 12, 12, 7, 12] |
  | Row Row Row Your Boat | [0, 0, 0, 2, 4, 4, 2, 4, 5, 7, 12, 12, 12, 7, 7, 7, 4, 4, 4, 0, 0, 0, 7, 5, 4, 2, 0] |
  | Happy Birthday | [7, 7, 9, 7, 12, 11, 7, 7, 9, 7, 14, 12, 7, 7, 19, 16, 12, 11, 9, 17, 17, 16, 12, 14, 12] |

- table Players: playerKey, name, source, lastNote, instrument

# Function HighlightGuide()
- WhiteKeys.colour = "#fbfaff"
- BlackKeys.colour = "#2b2433"
### learnMode == 1
- targetSemi = ActiveSong[songPos]
- nextSemi = ActiveSong[(songPos + 1) % count(ActiveSong)]
#### lightsOn == 1
##### AllKeys.semi == targetSemi
- AllKeys.colour = "#ffd43b"
- GuideMsg.text = "Play: {NoteLabels[targetSemi]}  ·  Next: {NoteLabels[nextSemi]}  ·  Note {songPos + 1}/{count(ActiveSong)}  ·  Streak: {streak}"

# Function HitSemi(semi, who)
## count(filter(Players, "playerKey", who)) > 0
- Play instrument filter(Players, "playerKey", who)[0].instrument note (octave + 1) * 12 + semi for 0.35
## Else
- Play note (octave + 1) * 12 + semi for 0.35
## Always
- Status.text = "{who}: {NoteLabels[semi]} (MIDI {(octave + 1) * 12 + semi})"
### learnMode == 1
#### semi == targetSemi
- streak += 1
- songPos = (songPos + 1) % count(ActiveSong)
- Judge.text = "★ Nice!"
- HighlightGuide()
#### Else
- streak = 0
- Judge.text = "Try {NoteLabels[targetSemi]}"

# Function ChoosePlayer(playerKey, pname, soundName)
- selectedPlayer = playerKey
- PlayerSoundLabel.text = "Sound for {pname}"
- PlayerSound.value = soundName
- Show PlayerSound

# Function RecordPlayer(playerKey, pname, src, noteNum)
## count(filter(Players, "playerKey", playerKey)) == 0
- Add row to Players: playerKey = playerKey, name = if(count(filter(Players, "name", pname)) == 0, pname, "{pname} · {count(Players) + 1}"), source = src, lastNote = "MIDI {noteNum}", instrument = "Pluck"
### selectedPlayer == ""
- ChoosePlayer(playerKey = playerKey, pname = pname, soundName = "Pluck")
## Else
### For each row in Players
#### row.playerKey == playerKey
- Players[index].lastNote = "MIDI {noteNum}"

# Function HitPad(idx)
- Highlight PicoPad cell floor(idx / 4), idx % 4 for 0.25 seconds
## activePlayer == ""
- pretendCount += 1
- activePlayer = "Pretend {pretendCount}"
## padLayout == "Drums"
- Play drum PadDrumNames[idx]
- RecordPlayer(playerKey = activePlayer, pname = activePlayer, src = "pretend", noteNum = idx)
- Status.text = "{activePlayer}: {PadDrumNames[idx]}"
## padLayout == "Every note"
- RecordPlayer(playerKey = activePlayer, pname = activePlayer, src = "pretend", noteNum = (octave + 1) * 12 + idx)
- HitSemi(semi = idx, who = activePlayer)
## Else
- RecordPlayer(playerKey = activePlayer, pname = activePlayer, src = "pretend", noteNum = (octave + 1) * 12 + PadScaleSemis[idx])
- HitSemi(semi = PadScaleSemis[idx], who = activePlayer)

# Screen Studio
- height: 1260
- TopBarBg: box; x: 0; y: 0; width: 1200; height: 58; colour: "#1b1624"
- Brand: text "Jam Pad"; x: 20; y: 12; width: 130; height: 34; colour: "#f2eefa"
- WavePick: dropdown; x: 162; y: 12; width: 136; height: 34; options: "triangle, sine, square, sawtooth"; value: "triangle"
- KeyModePick: dropdown; x: 310; y: 12; width: 146; height: 34; options: "Scale, Every note"; value: "Scale"
- OctDown: button "−"; x: 470; y: 12; width: 34; height: 34; colour: "#2a2338"
- OctLabel: text "Oct 4"; x: 510; y: 16; width: 58; height: 26; colour: "#c7b8ff"
- OctUp: button "+"; x: 572; y: 12; width: 34; height: 34; colour: "#2a2338"
- HidePianoBtn: button "Hide piano"; x: 622; y: 12; width: 112; height: 34; colour: "#2a2338"
- LoopsToggle: toggle "Loops (advanced)"; x: 960; y: 14; width: 220; height: 32; on: yes

- LearnBg: box; x: 20; y: 74; width: 1160; height: 108; colour: "#211b2c"
- LearnHead: text "Learn a song — follow the lights"; x: 36; y: 84; width: 320; height: 26; colour: "#f2eefa"
- SongPick: dropdown; x: 36; y: 118; width: 230; height: 38; shows: Songs; field: "title"
- LightsPick: dropdown; x: 276; y: 118; width: 144; height: 38; options: "Wait for me, On my own"; value: "Wait for me"
- SpeedPick: dropdown; x: 430; y: 118; width: 112; height: 38; options: "Medium, Slow, Full"; value: "Medium"
- HearBtn: button "▶ Hear it"; x: 552; y: 118; width: 104; height: 38; colour: "#8b6cff"
- StartOverBtn: button "Start over"; x: 666; y: 118; width: 104; height: 38; colour: "#2a2338"
- GuideMsg: text "Pick a song to light up keys, or play A–K / Q–I / MIDI"; x: 786; y: 84; width: 380; height: 30; colour: "#ffd43b"
- Judge: text ""; x: 786; y: 122; width: 380; height: 34; colour: "#3ddc97"

- KeysBg: box; x: 20; y: 198; width: 1160; height: 236; colour: "#211b2c"
- KeysHead: text "Keys — play along (A–K lower, Q–I upper, Z/X octave, or MIDI)"; x: 36; y: 208; width: 620; height: 26; colour: "#f2eefa"
- W0: button "A\nC4"; x: 36; y: 244; width: 72; height: 174; colour: "#fbfaff"; valign: bottom
  - variable semi = 0
- W1: button "S\nD4"; x: 111; y: 244; width: 72; height: 174; colour: "#fbfaff"; valign: bottom
  - variable semi = 2
- W2: button "D\nE4"; x: 186; y: 244; width: 72; height: 174; colour: "#fbfaff"; valign: bottom
  - variable semi = 4
- W3: button "F\nF4"; x: 261; y: 244; width: 72; height: 174; colour: "#fbfaff"; valign: bottom
  - variable semi = 5
- W4: button "G\nG4"; x: 336; y: 244; width: 72; height: 174; colour: "#fbfaff"; valign: bottom
  - variable semi = 7
- W5: button "H\nA4"; x: 411; y: 244; width: 72; height: 174; colour: "#fbfaff"; valign: bottom
  - variable semi = 9
- W6: button "J\nB4"; x: 486; y: 244; width: 72; height: 174; colour: "#fbfaff"; valign: bottom
  - variable semi = 11
- W7: button "K · Q\nC5"; x: 561; y: 244; width: 72; height: 174; colour: "#fbfaff"; valign: bottom
  - variable semi = 12
- W8: button "W\nD5"; x: 636; y: 244; width: 72; height: 174; colour: "#fbfaff"; valign: bottom
  - variable semi = 14
- W9: button "E\nE5"; x: 711; y: 244; width: 72; height: 174; colour: "#fbfaff"; valign: bottom
  - variable semi = 16
- W10: button "R\nF5"; x: 786; y: 244; width: 72; height: 174; colour: "#fbfaff"; valign: bottom
  - variable semi = 17
- W11: button "T\nG5"; x: 861; y: 244; width: 72; height: 174; colour: "#fbfaff"; valign: bottom
  - variable semi = 19
- W12: button "Y\nA5"; x: 936; y: 244; width: 72; height: 174; colour: "#fbfaff"; valign: bottom
  - variable semi = 21
- W13: button "U\nB5"; x: 1011; y: 244; width: 72; height: 174; colour: "#fbfaff"; valign: bottom
  - variable semi = 23
- W14: button "I\nC6"; x: 1086; y: 244; width: 72; height: 174; colour: "#fbfaff"; valign: bottom
  - variable semi = 24
- B0: button "C#"; x: 88; y: 244; width: 44; height: 98; colour: "#2b2433"; valign: bottom
  - variable semi = 1
- B1: button "D#"; x: 163; y: 244; width: 44; height: 98; colour: "#2b2433"; valign: bottom
  - variable semi = 3
- B2: button "F#"; x: 313; y: 244; width: 44; height: 98; colour: "#2b2433"; valign: bottom
  - variable semi = 6
- B3: button "G#"; x: 388; y: 244; width: 44; height: 98; colour: "#2b2433"; valign: bottom
  - variable semi = 8
- B4: button "A#"; x: 463; y: 244; width: 44; height: 98; colour: "#2b2433"; valign: bottom
  - variable semi = 10
- B5: button "C#5"; x: 613; y: 244; width: 44; height: 98; colour: "#2b2433"; valign: bottom
  - variable semi = 13
- B6: button "D#5"; x: 688; y: 244; width: 44; height: 98; colour: "#2b2433"; valign: bottom
  - variable semi = 15
- B7: button "F#5"; x: 838; y: 244; width: 44; height: 98; colour: "#2b2433"; valign: bottom
  - variable semi = 18
- B8: button "G#5"; x: 913; y: 244; width: 44; height: 98; colour: "#2b2433"; valign: bottom
  - variable semi = 20
- B9: button "A#5"; x: 988; y: 244; width: 44; height: 98; colour: "#2b2433"; valign: bottom
  - variable semi = 22

- PlayersBg: box; x: 20; y: 450; width: 1160; height: 278; colour: "#211b2c"
- PlayersHead: text "Players — Picos and MIDI keyboards"; x: 36; y: 460; width: 340; height: 26; colour: "#f2eefa"
- AddPretendBtn: button "+ Add pretend player"; x: 36; y: 494; width: 186; height: 34; colour: "#8b6cff"
- PadModeToggle: toggle "Laptop keys → Pico pad"; x: 234; y: 496; width: 210; height: 30
- ClearPlayersBtn: button "Clear"; x: 456; y: 494; width: 72; height: 34; colour: "#2a2338"
- PlayerCards: cards; x: 36; y: 538; width: 492; height: 132; shows: Players; titleField: name; bodyField: lastNote; layout: "grid"; cols: 2
- PlayerSoundLabel: text "Select a player to change their sound"; x: 36; y: 678; width: 316; height: 32; colour: "#c7b8ff"
- PlayerSound: dropdown; x: 358; y: 680; width: 170; height: 32; options: "Pluck, Soft bells, Organ, Pad, Chip, Piano, Electric piano, Marimba, MIDI organ, Acoustic guitar, Electric guitar, Acoustic bass, Electric bass, Violin, Viola, Cello, Double bass, Harp, Strings, Flute, Synth lead, Synth pad"; value: "Pluck"; visible: false
- PadHead: text "Pretend Pico 4×4 pad (keys 1–4 / Q–R / A–F / Z–V)"; x: 556; y: 460; width: 420; height: 26; colour: "#c7b8ff"
- PadLayoutPick: dropdown; x: 992; y: 456; width: 170; height: 32; options: "Scale, Every note, Drums"; value: "Scale"
- PicoPad: grid; x: 556; y: 496; width: 606; height: 216; shows: PadGrid

- LoopBg: box; x: 20; y: 744; width: 1160; height: 472; colour: "#211b2c"
- LoopHead: text "Loop — jam over a 16-beat backing"; x: 36; y: 754; width: 320; height: 26; colour: "#f2eefa"
- PlayBtn: button "▶ Play"; x: 36; y: 788; width: 112; height: 36; colour: "#8b6cff"
- TempoLabel: text "112 BPM"; x: 162; y: 794; width: 76; height: 26; colour: "#c7b8ff"
- TempoSlider: slider; x: 242; y: 792; width: 160; height: 30; min: 60; max: 180; value: 112
- ScalePick: dropdown; x: 416; y: 788; width: 146; height: 36; shows: Scales; field: "name"
- LoopPresetPick: dropdown; x: 574; y: 788; width: 184; height: 36; options: "Pentatonic groove, Pop chords, Rock beat, Drums only, Empty"; value: "Pentatonic groove"
- ClearGridBtn: button "Clear"; x: 770; y: 788; width: 82; height: 36; colour: "#2a2338"
- RowLab0: text "Note 5"; x: 36; y: 856; width: 76; height: 26; colour: "#c7b8ff"
- RowLab1: text "Note 4"; x: 36; y: 898; width: 76; height: 26; colour: "#c7b8ff"
- RowLab2: text "Note 3"; x: 36; y: 940; width: 76; height: 26; colour: "#c7b8ff"
- RowLab3: text "Note 2"; x: 36; y: 982; width: 76; height: 26; colour: "#c7b8ff"
- RowLab4: text "Note 1"; x: 36; y: 1024; width: 76; height: 26; colour: "#c7b8ff"
- RowLab5: text "Hi-hat"; x: 36; y: 1068; width: 76; height: 26; colour: "#ff9f43"
- RowLab6: text "Snare"; x: 36; y: 1110; width: 76; height: 26; colour: "#ff9f43"
- RowLab7: text "Kick"; x: 36; y: 1152; width: 76; height: 26; colour: "#ff9f43"
- Playhead: box; x: 120; y: 838; width: 60; height: 6; colour: "#3ddc97"
- SeqGrid: grid; x: 120; y: 852; width: 1042; height: 344; shows: Grid; style: toggle; colour: "#8b6cff"

- Status: text "Ready — play A–K / Q–I, plug in a Pico/MIDI keyboard, or build a 16-beat loop"; x: 20; y: 1226; width: 1160; height: 26; colour: "#a79cba"

## Screen starts
- Synth.wave = wave

## LoopsToggle switched
### LoopsToggle.on == true
- Show LoopPanel
### Else
- Hide LoopPanel

## HidePianoBtn clicked
- pianoHidden = if(pianoHidden == 1, 0, 1)
- HidePianoBtn.text = if(pianoHidden == 1, "Show piano", "Hide piano")
### pianoHidden == 1
- Hide AllKeys
### Else
- Show AllKeys

## KeyModePick changed
- keyMode = KeyModePick.value
- Status.text = if(keyMode == "Scale", "Laptop keys: A–K lower octave, Q–I upper octave, Z/X octave", "Laptop keys: A–K white keys, W E T Y U black keys, Z/X octave")

## PadModeToggle switched
- padMode = if(PadModeToggle.on == true, 1, 0)
- Status.text = if(padMode == 1, "Laptop keys now play the 4×4 Pretend Pico pad (1–4 / Q–R / A–F / Z–V)", "Laptop keys now play the Piano")

## PadLayoutPick changed
- padLayout = PadLayoutPick.value
### padLayout == "Scale"
- PadGrid = [["C4", "D4", "E4", "F4"], ["G4", "A4", "B4", "C5"], ["D5", "E5", "F5", "G5"], ["A5", "B5", "C6", "D6"]]
### padLayout == "Every note"
- PadGrid = [["C4", "C#4", "D4", "D#4"], ["E4", "F4", "F#4", "G4"], ["G#4", "A4", "A#4", "B4"], ["C5", "C#5", "D5", "D#5"]]
### padLayout == "Drums"
- PadGrid = [["hat", "hat", "clap", "clap"], ["hat", "snare", "snare", "clap"], ["snare", "snare", "hat", "clap"], ["kick", "snare", "hat", "kick"]]
- Status.text = "Pico pad layout: {padLayout}"

## WavePick changed
- wave = WavePick.value
- Synth.wave = wave
- Status.text = "Sound: {wave}"

## OctDown clicked
- octave = max(2, octave - 1)
- OctLabel.text = "Oct {octave}"

## OctUp clicked
- octave = min(6, octave + 1)
- OctLabel.text = "Oct {octave}"

## SongPick changed
- ActiveSong = find(Songs, "title", SongPick.value).semis
- songPos = 0
- streak = 0
- hearing = 0
- HearBtn.text = "▶ Hear it"
- Judge.text = ""
- learnMode = if(count(ActiveSong) > 0, 1, 0)
- HighlightGuide()
### learnMode == 0
- GuideMsg.text = "Pick a song to light up keys, or play A–K / Q–I / MIDI"

## LightsPick changed
- lightsOn = if(LightsPick.value == "Wait for me", 1, 0)
- HighlightGuide()

## SpeedPick changed
- hearStep = if(SpeedPick.value == "Slow", 0.55, if(SpeedPick.value == "Full", 0.25, 0.38))

## HearBtn clicked
### count(ActiveSong) > 0
- hearing = if(hearing == 1, 0, 1)
- hearPos = 0
- HearBtn.text = if(hearing == 1, "■ Stop", "▶ Hear it")

## StartOverBtn clicked
- songPos = 0
- streak = 0
- Judge.text = ""
- HighlightGuide()

## AddPretendBtn clicked
- pretendCount += 1
- activePlayer = "Pretend {pretendCount}"
- Add row to Players: playerKey = activePlayer, name = activePlayer, source = "pretend", lastNote = "Ready (tap pad)", instrument = "Pluck"
- ChoosePlayer(playerKey = activePlayer, pname = activePlayer, soundName = "Pluck")
- Status.text = "Added {activePlayer} — tap the 4×4 Pico pad"

## PlayerCards item clicked
- ChoosePlayer(playerKey = PlayerCards.clickedItem.playerKey, pname = PlayerCards.clickedItem.name, soundName = PlayerCards.clickedItem.instrument)

## PlayerSound changed
### For each row in Players
#### row.playerKey == selectedPlayer
- Players[index].instrument = PlayerSound.value

## ClearPlayersBtn clicked
- Clear Players
- pretendCount = 0
- activePlayer = ""
- selectedPlayer = ""
- PlayerSoundLabel.text = "Select a player to change their sound"
- Hide PlayerSound

## PicoPad item clicked
- HitPad(idx = PicoPad.clickedRow * 4 + PicoPad.clickedCol)

## SeqGrid item clicked
- Grid[SeqGrid.clickedRow][SeqGrid.clickedCol] = if(SeqGrid.clickedItem == 0, if(SeqGrid.clickedRow < 5, "#8b6cff", "#ff9f43"), 0)

## PlayBtn clicked
- playing = if(playing == 1, 0, 1)
- PlayBtn.text = if(playing == 1, "■ Stop", "▶ Play")
- PlayBtn.colour = if(playing == 1, "#3ddc97", "#8b6cff")
- step = 0

## TempoSlider moved
- TempoLabel.text = "{TempoSlider.value} BPM"

## LoopPresetPick changed
### LoopPresetPick.value == "Pentatonic groove"
- Grid = [["#8b6cff", 0, 0, 0, 0, 0, "#8b6cff", 0, 0, 0, 0, 0, "#8b6cff", 0, 0, 0], [0, 0, "#8b6cff", 0, 0, 0, 0, "#8b6cff", 0, 0, "#8b6cff", 0, 0, 0, 0, 0], [0, 0, 0, 0, "#8b6cff", 0, 0, 0, 0, 0, 0, 0, 0, 0, "#8b6cff", 0], [0, "#8b6cff", 0, 0, 0, "#8b6cff", 0, 0, 0, "#8b6cff", 0, 0, 0, 0, 0, "#8b6cff"], ["#8b6cff", 0, 0, 0, "#8b6cff", 0, 0, 0, "#8b6cff", 0, 0, 0, "#8b6cff", 0, 0, 0], ["#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43"], [0, 0, "#ff9f43", 0, 0, 0, "#ff9f43", 0, 0, 0, "#ff9f43", 0, 0, 0, "#ff9f43", 0], ["#ff9f43", 0, 0, 0, "#ff9f43", 0, 0, 0, "#ff9f43", 0, "#ff9f43", 0, "#ff9f43", 0, 0, 0]]
### LoopPresetPick.value == "Pop chords"
- Grid = [["#8b6cff", 0, 0, 0, "#8b6cff", 0, 0, 0, "#8b6cff", 0, 0, 0, "#8b6cff", 0, 0, 0], [0, 0, 0, 0, "#8b6cff", 0, 0, 0, "#8b6cff", 0, 0, 0, 0, 0, 0, 0], ["#8b6cff", 0, 0, 0, 0, 0, 0, 0, "#8b6cff", 0, 0, 0, "#8b6cff", 0, 0, 0], [0, 0, 0, 0, "#8b6cff", 0, 0, 0, 0, 0, 0, 0, "#8b6cff", 0, 0, 0], ["#8b6cff", 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], ["#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43"], [0, 0, "#ff9f43", 0, 0, 0, "#ff9f43", 0, 0, 0, "#ff9f43", 0, 0, 0, "#ff9f43", 0], ["#ff9f43", 0, 0, 0, "#ff9f43", 0, 0, 0, "#ff9f43", 0, 0, 0, "#ff9f43", 0, 0, 0]]
### LoopPresetPick.value == "Rock beat"
- Grid = [[0, 0, 0, 0, 0, 0, 0, 0, "#8b6cff", 0, "#8b6cff", 0, 0, 0, 0, 0], [0, 0, 0, 0, "#8b6cff", 0, "#8b6cff", 0, 0, 0, 0, 0, "#8b6cff", 0, "#8b6cff", 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], ["#8b6cff", 0, "#8b6cff", 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], ["#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43"], [0, 0, 0, 0, "#ff9f43", 0, 0, 0, 0, 0, 0, 0, "#ff9f43", 0, 0, 0], ["#ff9f43", 0, 0, "#ff9f43", 0, 0, 0, 0, "#ff9f43", 0, 0, "#ff9f43", 0, 0, 0, 0]]
### LoopPresetPick.value == "Drums only"
- Grid = [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], ["#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43", "#ff9f43"], [0, 0, 0, 0, "#ff9f43", 0, 0, 0, 0, 0, 0, 0, "#ff9f43", 0, 0, 0], ["#ff9f43", 0, 0, 0, 0, 0, 0, "#ff9f43", 0, 0, "#ff9f43", 0, 0, 0, 0, 0]]
### LoopPresetPick.value == "Empty"
- Grid = [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]]

## ClearGridBtn clicked
- Grid = [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]]

## ScalePick changed
- ScaleSemis = find(Scales, "name", ScalePick.value).semis
- Status.text = "Scale: {ScalePick.value}"

## AllKeys clicked
- HitSemi(semi = AllKeys.semi, who = "Piano")

## Key Any pressed
### padMode == 1
#### indexOf(PadKeyChars, Key.last) >= 0
- HitPad(idx = indexOf(PadKeyChars, Key.last))
### Else
#### Key.last == "Z"
- octave = max(2, octave - 1)
- OctLabel.text = "Oct {octave}"
#### Key.last == "X"
- octave = min(6, octave + 1)
- OctLabel.text = "Oct {octave}"
#### keyMode == "Scale"
##### indexOf(ScaleLowKeys, Key.last) >= 0
- HitSemi(semi = WhiteSemis[indexOf(ScaleLowKeys, Key.last)], who = "Keys")
##### indexOf(ScaleHighKeys, Key.last) >= 0
- HitSemi(semi = 12 + WhiteSemis[indexOf(ScaleHighKeys, Key.last)], who = "Keys")
#### Else
##### indexOf(WhiteKeyChars, Key.last) >= 0
- HitSemi(semi = WhiteSemis[indexOf(WhiteKeyChars, Key.last)], who = "Keys")
##### indexOf(BlackKeyChars, Key.last) >= 0
- HitSemi(semi = BlackSemis[indexOf(BlackKeyChars, Key.last)], who = "Keys")

## MIDI note pressed
- midiPlayer = "MIDI:{if(MIDI.input == "", MIDI.device, MIDI.input)}:{MIDI.channel}"
- RecordPlayer(playerKey = midiPlayer, pname = "{MIDI.device} (Ch {MIDI.channel})", src = "midi", noteNum = MIDI.note)
- Play instrument filter(Players, "playerKey", midiPlayer)[0].instrument note MIDI.note for 0.4
- Status.text = "{MIDI.device} Ch {MIDI.channel}: MIDI {MIDI.note}"
- midiPadIndex = -1
### MIDI.channel == 10 and padLayout == "Drums"
- midiPadIndex = indexOf(PicoDrumNotes, MIDI.note)
### MIDI.channel != 10 and padLayout == "Scale"
- midiPadIndex = indexOf(PadScaleSemis, MIDI.note - (octave + 1) * 12)
### MIDI.channel != 10 and padLayout == "Every note"
- midiPadIndex = MIDI.note - (octave + 1) * 12
### midiPadIndex >= 0 and midiPadIndex < 16
- Highlight PicoPad cell floor(midiPadIndex / 4), midiPadIndex % 4 for 0.25 seconds
### learnMode == 1
#### MIDI.note == (octave + 1) * 12 + targetSemi
- streak += 1
- songPos = (songPos + 1) % count(ActiveSong)
- Judge.text = "★ Nice!"
- HighlightGuide()

## Every hearStep seconds
### hearing == 1
- Play note (octave + 1) * 12 + ActiveSong[hearPos] for 0.3
- hearPos += 1
#### hearPos >= count(ActiveSong)
- hearing = 0
- HearBtn.text = "▶ Hear it"

## Every 30 / TempoSlider.value seconds
### playing == 1
- Playhead.x = 120 + step * 65
#### Grid[0][step] != 0
- Play note (octave + 1) * 12 + ScaleSemis[4] for 0.18
#### Grid[1][step] != 0
- Play note (octave + 1) * 12 + ScaleSemis[3] for 0.18
#### Grid[2][step] != 0
- Play note (octave + 1) * 12 + ScaleSemis[2] for 0.18
#### Grid[3][step] != 0
- Play note (octave + 1) * 12 + ScaleSemis[1] for 0.18
#### Grid[4][step] != 0
- Play note (octave + 1) * 12 + ScaleSemis[0] for 0.18
#### Grid[5][step] != 0
- Play drum "hat"
#### Grid[6][step] != 0
- Play drum "snare"
#### Grid[7][step] != 0
- Play drum "kick"
#### Always
- step = (step + 1) % 16
