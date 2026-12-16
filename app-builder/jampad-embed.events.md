# App Jam Pad (+ Piano-Roll Embed)
- size: wide
- theme: dark
- extension synth
- extension midi
- uploaded page pianoroll
- group WhiteKeys = [W0, W1, W2, W3, W4, W5, W6, W7, W8, W9, W10, W11, W12, W13, W14]
- group BlackKeys = [B0, B1, B2, B3, B4, B5, B6, B7, B8, B9]
- group AllKeys = [W0, W1, W2, W3, W4, W5, W6, W7, W8, W9, W10, W11, W12, W13, W14, B0, B1, B2, B3, B4, B5, B6, B7, B8, B9]
- group DrumPads = [KickBtn, SnareBtn, HatBtn, ClapBtn]
- group LoopPanel = [LoopBg, LoopHead, PlayBtn, ScalePick, ClearGridBtn, RowLab0, RowLab1, RowLab2, RowLab3, Playhead, Cell]
- variable octave = 4
- variable wave = "triangle"
- variable playing = 0
- variable hearing = 0
- variable hearPos = 0
- variable step = 0
- variable r = 0
- variable padIdx = 0
- variable learnMode = 0
- variable lightsOn = 1
- variable songPos = 0
- variable streak = 0
- variable targetSemi = -1
- variable pretendCount = 0
- variable activePlayer = ""
- variable padMode = 0
- list WhiteKeyChars = ["A", "S", "D", "F", "G", "H", "J", "K"]
- list WhiteSemis = [0, 2, 4, 5, 7, 9, 11, 12]
- list BlackKeyChars = ["W", "E", "T", "Y", "U"]
- list BlackSemis = [1, 3, 6, 8, 10]
- list PadKeyChars = ["1", "2", "3", "4", "Q", "W", "E", "R", "A", "S", "D", "F", "Z", "X", "C", "V"]
- list NoteLabels = ["C4", "C#4", "D4", "D#4", "E4", "F4", "F#4", "G4", "G#4", "A4", "A#4", "B4", "C5", "C#5", "D5", "D#5", "E5", "F5", "F#5", "G5", "G#5", "A5", "A#5", "B5", "C6"]
- list ScaleSemis = [0, 2, 4, 5, 7, 9, 11, 12]
- list ActiveSong = []
- list Grid = [[1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0], [0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1], [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0]]
- table Scales: name, semis (list)

  | name | semis |
  |---|---|
  | C Major | [0, 2, 4, 5, 7, 9, 11, 12] |
  | A Minor | [-3, -1, 0, 2, 4, 5, 7, 9] |
  | Pentatonic | [0, 2, 4, 7, 9, 12, 14, 16] |

- table Songs: title, semis (list)

  | title | semis |
  |---|---|
  | Off | [] |
  | Ode to Joy | [4, 4, 5, 7, 7, 5, 4, 2, 0, 0, 2, 4, 4, 2, 2] |
  | Twinkle Twinkle | [0, 0, 7, 7, 9, 9, 7, 5, 5, 4, 4, 2, 2, 0] |
  | Mary Had a Little Lamb | [4, 2, 0, 2, 4, 4, 4, 2, 2, 2, 4, 7, 7] |

- table Players: name, source, lastNote

# Function HighlightGuide()
- WhiteKeys.colour = "#fbfaff"
- BlackKeys.colour = "#2b2433"
### learnMode == 1
- targetSemi = ActiveSong[songPos]
- Send pos = songPos to Roll
#### lightsOn == 1
##### AllKeys.semi == targetSemi
- AllKeys.colour = "#ffd43b"
- GuideMsg.text = "Play: {NoteLabels[targetSemi]}  ·  Streak: {streak}"

# Function HitSemi(semi, who)
- Play note (octave + 1) * 12 + semi for 0.35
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

# Function RecordPlayer(pname, src, noteNum)
## count(filter(Players, "name", pname)) == 0
- Add row to Players: name = pname, source = src, lastNote = "MIDI {noteNum}"
## Else
### For each row in Players
#### row.name == pname
- Players[index].lastNote = "MIDI {noteNum}"

# Screen Studio
- height: 1180
- TopBarBg: box; x: 0; y: 0; width: 1200; height: 58; colour: "#1b1624"
- Brand: text "Jam Pad"; x: 20; y: 12; width: 140; height: 36; colour: "#f2eefa"
- WavePick: dropdown; x: 180; y: 12; width: 140; height: 34; options: "triangle, sine, square, sawtooth"; value: "triangle"
- OctDown: button "−"; x: 336; y: 12; width: 34; height: 34; colour: "#2a2338"
- OctLabel: text "Oct 4"; x: 376; y: 16; width: 58; height: 26; colour: "#c7b8ff"
- OctUp: button "+"; x: 438; y: 12; width: 34; height: 34; colour: "#2a2338"
- LoopsToggle: toggle "Loops (advanced)"; x: 960; y: 14; width: 220; height: 32; on: yes

- LearnBg: box; x: 20; y: 74; width: 1160; height: 170; colour: "#211b2c"
- LearnHead: text "Learn a song — follow the gold keys"; x: 36; y: 84; width: 340; height: 26; colour: "#f2eefa"
- SongPick: dropdown; x: 36; y: 116; width: 240; height: 36; shows: Songs; field: "title"
- LightsPick: dropdown; x: 288; y: 116; width: 156; height: 36; options: "Wait for me, On my own"; value: "Wait for me"
- HearBtn: button "▶ Hear it"; x: 456; y: 116; width: 110; height: 36; colour: "#8b6cff"
- StartOverBtn: button "Start over"; x: 578; y: 116; width: 110; height: 36; colour: "#2a2338"
- GuideMsg: text "Pick a song to light up keys, or play A–K / MIDI"; x: 706; y: 84; width: 456; height: 28; colour: "#ffd43b"
- Judge: text ""; x: 706; y: 118; width: 456; height: 32; colour: "#3ddc97"
- Roll: embed "Piano roll"; x: 36; y: 164; width: 1128; height: 66; page: "pianoroll"; listens: "song, pos"

- KeysBg: box; x: 20; y: 260; width: 1160; height: 236; colour: "#211b2c"
- KeysHead: text "Keys — play along (laptop A–K + W E T Y U, mouse, or MIDI)"; x: 36; y: 270; width: 560; height: 26; colour: "#f2eefa"
- W0: button "C (A)"; x: 36; y: 306; width: 72; height: 174; colour: "#fbfaff"
  - variable semi = 0
- W1: button "D (S)"; x: 111; y: 306; width: 72; height: 174; colour: "#fbfaff"
  - variable semi = 2
- W2: button "E (D)"; x: 186; y: 306; width: 72; height: 174; colour: "#fbfaff"
  - variable semi = 4
- W3: button "F (F)"; x: 261; y: 306; width: 72; height: 174; colour: "#fbfaff"
  - variable semi = 5
- W4: button "G (G)"; x: 336; y: 306; width: 72; height: 174; colour: "#fbfaff"
  - variable semi = 7
- W5: button "A (H)"; x: 411; y: 306; width: 72; height: 174; colour: "#fbfaff"
  - variable semi = 9
- W6: button "B (J)"; x: 486; y: 306; width: 72; height: 174; colour: "#fbfaff"
  - variable semi = 11
- W7: button "C5 (K)"; x: 561; y: 306; width: 72; height: 174; colour: "#fbfaff"
  - variable semi = 12
- W8: button "D5"; x: 636; y: 306; width: 72; height: 174; colour: "#fbfaff"
  - variable semi = 14
- W9: button "E5"; x: 711; y: 306; width: 72; height: 174; colour: "#fbfaff"
  - variable semi = 16
- W10: button "F5"; x: 786; y: 306; width: 72; height: 174; colour: "#fbfaff"
  - variable semi = 17
- W11: button "G5"; x: 861; y: 306; width: 72; height: 174; colour: "#fbfaff"
  - variable semi = 19
- W12: button "A5"; x: 936; y: 306; width: 72; height: 174; colour: "#fbfaff"
  - variable semi = 21
- W13: button "B5"; x: 1011; y: 306; width: 72; height: 174; colour: "#fbfaff"
  - variable semi = 23
- W14: button "C6"; x: 1086; y: 306; width: 72; height: 174; colour: "#fbfaff"
  - variable semi = 24
- B0: button "C#"; x: 88; y: 306; width: 44; height: 102; colour: "#2b2433"
  - variable semi = 1
- B1: button "D#"; x: 163; y: 306; width: 44; height: 102; colour: "#2b2433"
  - variable semi = 3
- B2: button "F#"; x: 313; y: 306; width: 44; height: 102; colour: "#2b2433"
  - variable semi = 6
- B3: button "G#"; x: 388; y: 306; width: 44; height: 102; colour: "#2b2433"
  - variable semi = 8
- B4: button "A#"; x: 463; y: 306; width: 44; height: 102; colour: "#2b2433"
  - variable semi = 10
- B5: button "C#5"; x: 613; y: 306; width: 44; height: 102; colour: "#2b2433"
  - variable semi = 13
- B6: button "D#5"; x: 688; y: 306; width: 44; height: 102; colour: "#2b2433"
  - variable semi = 15
- B7: button "F#5"; x: 838; y: 306; width: 44; height: 102; colour: "#2b2433"
  - variable semi = 18
- B8: button "G#5"; x: 913; y: 306; width: 44; height: 102; colour: "#2b2433"
  - variable semi = 20
- B9: button "A#5"; x: 988; y: 306; width: 44; height: 102; colour: "#2b2433"
  - variable semi = 22

- PlayersBg: box; x: 20; y: 512; width: 1160; height: 274; colour: "#211b2c"
- PlayersHead: text "Players — Picos and MIDI keyboards"; x: 36; y: 522; width: 340; height: 26; colour: "#f2eefa"
- AddPretendBtn: button "+ Add pretend player"; x: 36; y: 556; width: 190; height: 34; colour: "#8b6cff"
- PadModeToggle: toggle "Laptop keys → Pico pad"; x: 238; y: 558; width: 210; height: 30
- ClearPlayersBtn: button "Clear"; x: 460; y: 556; width: 72; height: 34; colour: "#2a2338"
- PlayerCards: cards; x: 36; y: 600; width: 496; height: 170; shows: Players; titleField: name; bodyField: lastNote; layout: "grid"; cols: 2
- PadHead: text "Pretend Pico 4×4 pad"; x: 556; y: 522; width: 220; height: 26; colour: "#c7b8ff"
- Pad: button ""; x: 556; y: 556; width: 76; height: 48; hidden: yes; colour: "#2a2338"
  - variable idx = 0
- DrumsHead: text "Quick drums"; x: 904; y: 522; width: 140; height: 26; colour: "#ff9f43"
- KickBtn: button "kick"; x: 904; y: 556; width: 122; height: 98; colour: "#ff9f43"
- SnareBtn: button "snare"; x: 1038; y: 556; width: 122; height: 98; colour: "#ff9f43"
- HatBtn: button "hat"; x: 904; y: 666; width: 122; height: 98; colour: "#ff9f43"
- ClapBtn: button "clap"; x: 1038; y: 666; width: 122; height: 98; colour: "#ff9f43"

- LoopBg: box; x: 20; y: 802; width: 1160; height: 332; colour: "#211b2c"
- LoopHead: text "Loop — click squares to build a 16-beat backing"; x: 36; y: 812; width: 420; height: 26; colour: "#f2eefa"
- PlayBtn: button "▶ Play"; x: 36; y: 846; width: 116; height: 36; colour: "#8b6cff"
- ScalePick: dropdown; x: 164; y: 846; width: 156; height: 36; shows: Scales; field: "name"
- ClearGridBtn: button "Clear grid"; x: 332; y: 846; width: 106; height: 36; colour: "#2a2338"
- RowLab0: text "Lead G"; x: 36; y: 914; width: 76; height: 28; colour: "#c7b8ff"
- RowLab1: text "Lead E"; x: 36; y: 960; width: 76; height: 28; colour: "#c7b8ff"
- RowLab2: text "Kick"; x: 36; y: 1006; width: 76; height: 28; colour: "#ff9f43"
- RowLab3: text "Snare"; x: 36; y: 1052; width: 76; height: 28; colour: "#ff9f43"
- Playhead: box; x: 120; y: 896; width: 60; height: 6; colour: "#3ddc97"
- Cell: button ""; x: 120; y: 910; width: 60; height: 36; hidden: yes; colour: "#2a2338"
  - variable row = 0
  - variable col = 0
  - variable on = 0

- Status: text "Ready — play the 2-octave piano, plug in a Pico/MIDI keyboard, or toggle Loop squares"; x: 20; y: 1144; width: 1160; height: 28; colour: "#a79cba"

## Screen starts
- Synth.wave = wave
### Repeat 4 times
- r = index
#### Repeat 16 times
- Create Cell at 120 + index * 65, 910 + r * 46
- Cell.row = r
- Cell.col = index
- Cell.on = Grid[r][index]
- Cell.colour = if(Grid[r][index] == 1, if(r < 2, "#8b6cff", "#ff9f43"), "#2a2338")
### Repeat 4 times
- r = index
#### Repeat 4 times
- padIdx = r * 4 + index
- Create Pad at 556 + index * 82, 556 + r * 54
- Pad.idx = padIdx
- Pad.text = PadKeyChars[padIdx]
- Pad.colour = if(r < 2, "#3a3150", "#2a2338")

## LoopsToggle switched
### LoopsToggle.on == true
- Show LoopPanel
### Else
- Hide LoopPanel

## PadModeToggle switched
- padMode = if(PadModeToggle.on == true, 1, 0)
- Status.text = if(padMode == 1, "Laptop keys now play the 4×4 Pretend Pico pad", "Laptop keys now play the Piano")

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
- Send song = join(ActiveSong, ",") to Roll
- HighlightGuide()
### learnMode == 0
- GuideMsg.text = "Pick a song to light up keys, or play A–K / MIDI"

## LightsPick changed
- lightsOn = if(LightsPick.value == "Wait for me", 1, 0)
- HighlightGuide()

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
- Add row to Players: name = activePlayer, source = "pretend", lastNote = "Ready (tap pad)"
- Status.text = "Added {activePlayer} — tap the 4×4 Pico pad"

## ClearPlayersBtn clicked
- Clear Players
- pretendCount = 0
- activePlayer = ""

## Pad clicked
### activePlayer == ""
- pretendCount += 1
- activePlayer = "Pretend {pretendCount}"
- HitSemi(semi = ScaleSemis[Pad.idx % count(ScaleSemis)], who = activePlayer)
- RecordPlayer(pname = activePlayer, src = "pretend", noteNum = (octave + 1) * 12 + ScaleSemis[Pad.idx % count(ScaleSemis)])

## PlayBtn clicked
- playing = if(playing == 1, 0, 1)
- PlayBtn.text = if(playing == 1, "■ Stop", "▶ Play")
- PlayBtn.colour = if(playing == 1, "#3ddc97", "#8b6cff")
- step = 0

## ClearGridBtn clicked
- Grid = [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]]
- Cell.on = 0
- Cell.colour = "#2a2338"

## ScalePick changed
- ScaleSemis = find(Scales, "name", ScalePick.value).semis
- Status.text = "Scale: {ScalePick.value}"

## Cell clicked
- Cell.on = if(Cell.on == 1, 0, 1)
- Grid[Cell.row][Cell.col] = Cell.on
- Cell.colour = if(Cell.on == 1, if(Cell.row < 2, "#8b6cff", "#ff9f43"), "#2a2338")

## AllKeys clicked
- HitSemi(semi = AllKeys.semi, who = "Piano")

## DrumPads clicked
- Play drum DrumPads.text
- Status.text = "Drum: {DrumPads.text}"

## Key Any pressed
### padMode == 1
#### indexOf(PadKeyChars, Key.last) >= 0
##### activePlayer == ""
- pretendCount += 1
- activePlayer = "Pretend {pretendCount}"
- HitSemi(semi = ScaleSemis[indexOf(PadKeyChars, Key.last) % count(ScaleSemis)], who = activePlayer)
- RecordPlayer(pname = activePlayer, src = "pretend", noteNum = (octave + 1) * 12 + ScaleSemis[indexOf(PadKeyChars, Key.last) % count(ScaleSemis)])
### Else
#### indexOf(WhiteKeyChars, Key.last) >= 0
- HitSemi(semi = WhiteSemis[indexOf(WhiteKeyChars, Key.last)], who = "Keys")
#### indexOf(BlackKeyChars, Key.last) >= 0
- HitSemi(semi = BlackSemis[indexOf(BlackKeyChars, Key.last)], who = "Keys")

## MIDI note pressed
- Play note MIDI.note for 0.4
- RecordPlayer(pname = "{MIDI.device} (Ch {MIDI.channel})", src = "midi", noteNum = MIDI.note)
- Status.text = "{MIDI.device} Ch {MIDI.channel}: MIDI {MIDI.note}"
### learnMode == 1
#### MIDI.note == (octave + 1) * 12 + targetSemi
- streak += 1
- songPos = (songPos + 1) % count(ActiveSong)
- Judge.text = "★ Nice!"
- HighlightGuide()

## Every 0.35 seconds
### hearing == 1
- Play note (octave + 1) * 12 + ActiveSong[hearPos] for 0.3
- hearPos += 1
#### hearPos >= count(ActiveSong)
- hearing = 0
- HearBtn.text = "▶ Hear it"

## Every 0.2 seconds
### playing == 1
- Playhead.x = 120 + step * 65
#### Grid[0][step] == 1
- Play note (octave + 1) * 12 + ScaleSemis[4] for 0.18
#### Grid[1][step] == 1
- Play note (octave + 1) * 12 + ScaleSemis[2] for 0.18
#### Grid[2][step] == 1
- Play drum "kick"
#### Grid[3][step] == 1
- Play drum "snare"
#### Always
- step = (step + 1) % 16
