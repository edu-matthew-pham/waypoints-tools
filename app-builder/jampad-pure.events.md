# App Jam Pad (Pure)

- event text: 3
- size: wide
- theme: dark
- extension synth
- extension midi
- extension instruments
- group WhiteKeys = [W0, W1, W2, W3, W4, W5, W6, W7, W8, W9, W10, W11, W12, W13, W14]
- group BlackKeys = [B0, B1, B2, B3, B4, B5, B6, B7, B8, B9]
- group AllKeys = [W0, W1, W2, W3, W4, W5, W6, W7, W8, W9, W10, W11, W12, W13, W14, B0, B1, B2, B3, B4, B5, B6, B7, B8, B9]
- group PlayerKeys = [PlayerKey0, PlayerKey1, PlayerKey2, PlayerKey3, PlayerKey4, PlayerKey5, PlayerKey6, PlayerKey7, PlayerKey8, PlayerKey9, PlayerKey10, PlayerKey11, PlayerKey12]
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
- variable midiPadIndex = -1
- variable learnMode = 0
- variable lightsOn = 1
- variable songPos = 0
- variable streak = 0
- variable targetSemi = -1
- variable nextSemi = -1
- variable pretendCount = 0
- variable activePlayer = -1
- variable midiSlot = -1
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
- list OctavePadSemis = [0, 2, 4, 5, 7, 9, 11, 12]
- list PianoPadSemis = [-1, 13, 15, -1, 18, 20, 22, -1, 12, 14, 16, 17, 19, 21, 23, 24, -1, 1, 3, -1, 6, 8, 10, -1, 0, 2, 4, 5, 7, 9, 11, -1]
- list PicoLayouts = ["Scale", "Every note", "Drums", "Split (8×4)", "Piano (8×4)"]
- list PicoDrumNotes = [49, 51, 56, 70, 50, 47, 45, 54, 37, 39, 46, 64, 36, 38, 42, 44]
- list NamedDrumNotes = [35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 54, 56, 57, 59, 62, 63, 64, 69, 70]
- list DrumNames = ["Kick", "Kick", "Rim", "Snare", "Clap", "Snare", "Floor tom", "Closed hat", "Floor tom", "Pedal hat", "Low tom", "Open hat", "Mid tom", "Mid tom", "Crash", "High tom", "Ride", "Tamb", "Cowbell", "Crash", "Ride", "Hi conga", "Hi conga", "Low conga", "Cabasa", "Shaker"]
- list PlayerNotes = []
- list PitchNames = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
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

- table Players: playerKey, name, source, lastNote, instrument, slot (number), layout, baseNote (number), padCols (number)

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

# Function ScoreNote(semi)
## learnMode == 1
### semi == targetSemi
- streak += 1
- songPos = (songPos + 1) % count(ActiveSong)
- Judge.text = "★ Nice!"
- HighlightGuide()
### Else
- streak = 0
- Judge.text = "Try {NoteLabels[targetSemi]}"

# Function HitSemi(semi, who)
- Play note (octave + 1) * 12 + semi for 0.35
- Status.text = "{who}: {NoteLabels[semi]} (MIDI {(octave + 1) * 12 + semi})"
- ScoreNote(semi = semi)

# Function IsDrumPad(slot, pad)
## Players[slot].layout == "Drums"
- Return 1
## Players[slot].layout == "Split (8×4)" and pad % 8 < 4
- Return 1
## Always
- Return 0

# Function PadLabel(slot, pad)
## PlayerNotes[slot][pad] == 0
- Return "–"
## IsDrumPad(slot, pad) == 1
- Return if(indexOf(NamedDrumNotes, PlayerNotes[slot][pad]) >= 0, DrumNames[indexOf(NamedDrumNotes, PlayerNotes[slot][pad])], "Drum {PlayerNotes[slot][pad]}")
## Always
- Return "{PitchNames[PlayerNotes[slot][pad] % 12]}{floor(PlayerNotes[slot][pad] / 12) - 1}"

# Function PadRow(slot, start)
## Players[slot].padCols == 8
- Return [PadLabel(slot, start), PadLabel(slot, start + 1), PadLabel(slot, start + 2), PadLabel(slot, start + 3), PadLabel(slot, start + 4), PadLabel(slot, start + 5), PadLabel(slot, start + 6), PadLabel(slot, start + 7)]
## Always
- Return [PadLabel(slot, start), PadLabel(slot, start + 1), PadLabel(slot, start + 2), PadLabel(slot, start + 3)]

# Function RefreshPad(slot)
## PicoPad.slot == slot
- PicoPad.rows = [PadRow(slot, 0), PadRow(slot, Players[slot].padCols), PadRow(slot, 2 * Players[slot].padCols), PadRow(slot, 3 * Players[slot].padCols)]

# Function DefaultPadNote(slot, pad, cols, layout, base)
## pad >= cols * 4
- Return 0
## pad == cols * 4 - 1 and Players[slot].source == "midi"
- Return 0
## IsDrumPad(slot, pad) == 1
- Return PicoDrumNotes[floor(pad / cols) * 4 + pad % cols]
## layout == "Every note"
- Return min(127, base + pad)
## layout == "Piano (8×4)"
- Return if(PianoPadSemis[pad] < 0, 0, min(127, base + PianoPadSemis[pad]))
## layout == "Split (8×4)"
- Return if(pad == 31, 0, min(127, base + PadScaleSemis[floor(pad / 8) * 4 + pad % 8 - 4]))
## cols == 8
- Return min(127, base + floor(pad / 8) * 12 + OctavePadSemis[pad % 8])
## Always
- Return min(127, base + PadScaleSemis[pad])

# Function SetPadLayout(slot, layout, base, cols)
- Players[slot].layout = layout
- Players[slot].baseNote = base
- Players[slot].padCols = cols
## Repeat 32 times
- PlayerNotes[slot][index] = DefaultPadNote(slot, index, cols, layout, base)
## Always
- RefreshPad(slot = slot)
### PadLayoutPick.slot == slot
- PadLayoutPick.value = layout

# Function FindPad(slot, note, drum)
## Repeat Players[slot].padCols * 4 times
### PlayerNotes[slot][index] == note and IsDrumPad(slot, index) == drum
- Return index
## Always
- Return -1

# Function SetOctave(newOctave)
- octave = newOctave
- OctLabel.text = "Oct {octave}"
## For each row in Players
### row.source == "pretend"
- SetPadLayout(slot = row.slot, layout = row.layout, base = (octave + 1) * 12, cols = row.padCols)

# Function AddPlayer(playerKey, name, source, layout, slot)
- Add row to Players: playerKey = playerKey, name = if(count(filter(Players, "name", name)) == 0, name, "{name} · {count(Players) + 1}"), source = source, lastNote = "Ready", instrument = "Pluck", slot = slot, layout = layout, baseNote = (octave + 1) * 12, padCols = 4
- Add [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] to PlayerNotes
- Create PlayerCard at (slot % 2) * 550, floor(slot / 2) * 274: contents = true
- PlayerCard.slot = slot
- PlayerTitle.text = Players[slot].name
- PicoPad.slot = slot
- PadLayoutPick.slot = slot
- PlayerSound.slot = slot
- PlayerKey0.slot = slot
- PlayerKey1.slot = slot
- PlayerKey2.slot = slot
- PlayerKey3.slot = slot
- PlayerKey4.slot = slot
- PlayerKey5.slot = slot
- PlayerKey6.slot = slot
- PlayerKey7.slot = slot
- PlayerKey8.slot = slot
- PlayerKey9.slot = slot
- PlayerKey10.slot = slot
- PlayerKey11.slot = slot
- PlayerKey12.slot = slot
- Hide NoPlayers
- SetPadLayout(slot = slot, layout = layout, base = (octave + 1) * 12, cols = 4)

# Function FindMidiPlayer(layout)
- midiPlayer = "MIDI:{if(MIDI.input == "", MIDI.device, MIDI.input)}"
## count(filter(Players, "playerKey", midiPlayer)) == 0
- AddPlayer(playerKey = midiPlayer, name = MIDI.device, source = "midi", layout = layout, slot = count(Players))
## Always
- midiSlot = find(Players, "playerKey", midiPlayer).slot

# Function HitPad(slot, pad)
## PlayerNotes[slot][pad] > 0
- Players[slot].lastNote = "MIDI {PlayerNotes[slot][pad]}"
- Status.text = "{Players[slot].name}: {PadLabel(slot, pad)}"
### PicoPad.slot == slot
- Highlight PicoPad[floor(pad / Players[slot].padCols)][pad % Players[slot].padCols] for 0.25
### IsDrumPad(slot, pad) == 1
- Hit MIDI.drum: note = PlayerNotes[slot][pad], kit = DrumKitPick.value, velocity = 100
### Else
- Play note PlayerNotes[slot][pad] for 0.35: instrument = Players[slot].instrument
- ScoreNote(semi = PlayerNotes[slot][pad] - (octave + 1) * 12)

# Function PianoBase(slot)
- Return min(108, floor(Players[slot].baseNote / 12) * 12)

# Function FlashPiano(slot, note)
## PlayerKeys.slot == slot
### PlayerKeys.semi == note - PianoBase(slot)
- PlayerKeys.colour = "#ffd43b"
- PlayerKeys.flash = 3

# Screen Studio
- height: 1356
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

- PlayersBg: box; x: 20; y: 450; width: 1160; height: 374; colour: "#211b2c"
- PlayersHead: text "Players — Picos and MIDI keyboards"; x: 36; y: 460; width: 340; height: 26; colour: "#f2eefa"
- AddPretendBtn: button "+ Add pretend player"; x: 36; y: 494; width: 186; height: 34; colour: "#8b6cff"
- PadModeToggle: toggle "Laptop keys → Pico pad"; x: 234; y: 496; width: 210; height: 30
- ClearPlayersBtn: button "Clear"; x: 456; y: 494; width: 72; height: 34; colour: "#2a2338"
- DrumKitLabel: text "Drum kit"; x: 872; y: 496; width: 90; height: 30; colour: "#c7b8ff"
- DrumKitPick: dropdown; x: 972; y: 494; width: 188; height: 34; options: "Acoustic, Electronic"; value: "Acoustic"
- PlayerArea: container; x: 36; y: 536; width: 1128; height: 274; layout: "free"; scroll: yes; padding: 0
- NoPlayers: text "Play a connected Pico or add a pretend player."; x: 8; y: 18; width: 500; height: 32; colour: "#c7b8ff"; in: PlayerArea
- PlayerCard: container; x: 0; y: 0; width: 534; height: 264; layout: "free"; padding: 6; border: yes; visible: false; in: PlayerArea
  - variable slot = -1
- PlayerTitle: text "Player"; x: 8; y: 4; width: 502; height: 28; colour: "#f2eefa"; in: PlayerCard
- PadLayoutLabel: text "Layout"; x: 8; y: 36; width: 60; height: 30; colour: "#c7b8ff"; in: PlayerCard
- PadLayoutPick: dropdown; x: 66; y: 36; width: 140; height: 30; options: "Scale, Every note, Drums, Split (8×4), Piano (8×4)"; value: "Scale"; in: PlayerCard
  - variable slot = -1
- PlayerSoundLabel: text "Sound"; x: 224; y: 36; width: 60; height: 30; colour: "#c7b8ff"; in: PlayerCard
- PlayerSound: dropdown; x: 278; y: 36; width: 226; height: 30; options: "Pluck, Soft bells, Organ, Pad, Chip, Piano, Electric piano, Marimba, MIDI organ, Acoustic guitar, Electric guitar, Acoustic bass, Electric bass, Violin, Viola, Cello, Double bass, Harp, Strings, Flute, Synth lead, Synth pad"; value: "Pluck"; in: PlayerCard
  - variable slot = -1
- PlayerTabs: tabs; x: 8; y: 74; width: 500; height: 175; tabs: "Pad, Piano"; value: "Pad"; padding: 4; in: PlayerCard
- PicoPad: grid; x: 4; y: 3; width: 477; height: 132; in: PlayerTabs; tab: "Pad"
  - variable slot = -1
- PlayerKey0: button "C"; x: 4; y: 3; width: 56; height: 111; colour: "#fbfaff"; valign: bottom; in: PlayerTabs; tab: "Piano"
  - variable slot = -1
  - variable semi = 0
  - variable baseColour = "#fbfaff"
  - variable flash = 0
- PlayerKey2: button "D"; x: 63; y: 3; width: 56; height: 111; colour: "#fbfaff"; valign: bottom; in: PlayerTabs; tab: "Piano"
  - variable slot = -1
  - variable semi = 2
  - variable baseColour = "#fbfaff"
  - variable flash = 0
- PlayerKey4: button "E"; x: 122; y: 3; width: 56; height: 111; colour: "#fbfaff"; valign: bottom; in: PlayerTabs; tab: "Piano"
  - variable slot = -1
  - variable semi = 4
  - variable baseColour = "#fbfaff"
  - variable flash = 0
- PlayerKey5: button "F"; x: 181; y: 3; width: 56; height: 111; colour: "#fbfaff"; valign: bottom; in: PlayerTabs; tab: "Piano"
  - variable slot = -1
  - variable semi = 5
  - variable baseColour = "#fbfaff"
  - variable flash = 0
- PlayerKey7: button "G"; x: 240; y: 3; width: 56; height: 111; colour: "#fbfaff"; valign: bottom; in: PlayerTabs; tab: "Piano"
  - variable slot = -1
  - variable semi = 7
  - variable baseColour = "#fbfaff"
  - variable flash = 0
- PlayerKey9: button "A"; x: 299; y: 3; width: 56; height: 111; colour: "#fbfaff"; valign: bottom; in: PlayerTabs; tab: "Piano"
  - variable slot = -1
  - variable semi = 9
  - variable baseColour = "#fbfaff"
  - variable flash = 0
- PlayerKey11: button "B"; x: 358; y: 3; width: 56; height: 111; colour: "#fbfaff"; valign: bottom; in: PlayerTabs; tab: "Piano"
  - variable slot = -1
  - variable semi = 11
  - variable baseColour = "#fbfaff"
  - variable flash = 0
- PlayerKey12: button "C"; x: 417; y: 3; width: 56; height: 111; colour: "#fbfaff"; valign: bottom; in: PlayerTabs; tab: "Piano"
  - variable slot = -1
  - variable semi = 12
  - variable baseColour = "#fbfaff"
  - variable flash = 0
- PlayerKey1: button "C#"; x: 45; y: 3; width: 36; height: 60; colour: "#2b2433"; valign: bottom; in: PlayerTabs; tab: "Piano"
  - variable slot = -1
  - variable semi = 1
  - variable baseColour = "#2b2433"
  - variable flash = 0
- PlayerKey3: button "D#"; x: 104; y: 3; width: 36; height: 60; colour: "#2b2433"; valign: bottom; in: PlayerTabs; tab: "Piano"
  - variable slot = -1
  - variable semi = 3
  - variable baseColour = "#2b2433"
  - variable flash = 0
- PlayerKey6: button "F#"; x: 222; y: 3; width: 36; height: 60; colour: "#2b2433"; valign: bottom; in: PlayerTabs; tab: "Piano"
  - variable slot = -1
  - variable semi = 6
  - variable baseColour = "#2b2433"
  - variable flash = 0
- PlayerKey8: button "G#"; x: 281; y: 3; width: 36; height: 60; colour: "#2b2433"; valign: bottom; in: PlayerTabs; tab: "Piano"
  - variable slot = -1
  - variable semi = 8
  - variable baseColour = "#2b2433"
  - variable flash = 0
- PlayerKey10: button "A#"; x: 340; y: 3; width: 36; height: 60; colour: "#2b2433"; valign: bottom; in: PlayerTabs; tab: "Piano"
  - variable slot = -1
  - variable semi = 10
  - variable baseColour = "#2b2433"
  - variable flash = 0

- LoopBg: box; x: 20; y: 840; width: 1160; height: 472; colour: "#211b2c"
- LoopHead: text "Loop — jam over a 16-beat backing"; x: 36; y: 850; width: 320; height: 26; colour: "#f2eefa"
- PlayBtn: button "▶ Play"; x: 36; y: 884; width: 112; height: 36; colour: "#8b6cff"
- TempoLabel: text "112 BPM"; x: 162; y: 890; width: 76; height: 26; colour: "#c7b8ff"
- TempoSlider: slider; x: 242; y: 888; width: 160; height: 30; min: 60; max: 180; value: 112
- ScalePick: dropdown; x: 416; y: 884; width: 146; height: 36; shows: Scales; field: "name"
- LoopPresetPick: dropdown; x: 574; y: 884; width: 184; height: 36; options: "Pentatonic groove, Pop chords, Rock beat, Drums only, Empty"; value: "Pentatonic groove"
- ClearGridBtn: button "Clear"; x: 770; y: 884; width: 82; height: 36; colour: "#2a2338"
- RowLab0: text "Note 5"; x: 36; y: 952; width: 76; height: 26; colour: "#c7b8ff"
- RowLab1: text "Note 4"; x: 36; y: 994; width: 76; height: 26; colour: "#c7b8ff"
- RowLab2: text "Note 3"; x: 36; y: 1036; width: 76; height: 26; colour: "#c7b8ff"
- RowLab3: text "Note 2"; x: 36; y: 1078; width: 76; height: 26; colour: "#c7b8ff"
- RowLab4: text "Note 1"; x: 36; y: 1120; width: 76; height: 26; colour: "#c7b8ff"
- RowLab5: text "Hi-hat"; x: 36; y: 1164; width: 76; height: 26; colour: "#ff9f43"
- RowLab6: text "Snare"; x: 36; y: 1206; width: 76; height: 26; colour: "#ff9f43"
- RowLab7: text "Kick"; x: 36; y: 1248; width: 76; height: 26; colour: "#ff9f43"
- Playhead: box; x: 120; y: 934; width: 60; height: 6; colour: "#3ddc97"
- SeqGrid: grid; x: 120; y: 948; width: 1042; height: 344; shows: Grid; style: toggle; colour: "#8b6cff"

- Status: text "Ready — play A–K / Q–I, plug in a Pico/MIDI keyboard, or build a 16-beat loop"; x: 20; y: 1322; width: 1160; height: 26; colour: "#a79cba"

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
- SetPadLayout(slot = PadLayoutPick.slot, layout = PadLayoutPick.value, base = Players[PadLayoutPick.slot].baseNote, cols = if(indexOf(PicoLayouts, PadLayoutPick.value) >= 3, 8, 4))

## WavePick changed
- wave = WavePick.value
- Synth.wave = wave
- Status.text = "Sound: {wave}"

## OctDown clicked
- SetOctave(newOctave = max(2, octave - 1))

## OctUp clicked
- SetOctave(newOctave = min(6, octave + 1))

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
- activePlayer = count(Players)
- AddPlayer(playerKey = "Pretend {pretendCount}", name = "Pretend {pretendCount}", source = "pretend", layout = "Scale", slot = activePlayer)
- Status.text = "Added {Players[activePlayer].name}"

## PlayerSound changed
- Players[PlayerSound.slot].instrument = PlayerSound.value

## ClearPlayersBtn clicked
- Clear Players
- Clear PlayerNotes
- pretendCount = 0
- activePlayer = -1
- Show NoPlayers
### PlayerCard.slot >= 0
- Destroy PlayerCard

## PicoPad.item clicked
- HitPad(slot = PicoPad.slot, pad = PicoPad.clickedRow * Players[PicoPad.slot].padCols + PicoPad.clickedCol)
### Players[PicoPad.slot].source == "pretend"
- activePlayer = PicoPad.slot

## PlayerKeys clicked
- Play note PianoBase(PlayerKeys.slot) + PlayerKeys.semi for 0.35: instrument = Players[PlayerKeys.slot].instrument
- FlashPiano(slot = PlayerKeys.slot, note = PianoBase(PlayerKeys.slot) + PlayerKeys.semi)
- ScoreNote(semi = PianoBase(PlayerKeys.slot) + PlayerKeys.semi - (octave + 1) * 12)

## Every 0.1 seconds
### PlayerKeys.flash > 0
- PlayerKeys.flash += -1
#### PlayerKeys.flash == 0
- PlayerKeys.colour = PlayerKeys.baseColour

## SeqGrid.item clicked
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
##### activePlayer < 0
- pretendCount += 1
- activePlayer = count(Players)
- AddPlayer(playerKey = "Pretend {pretendCount}", name = "Pretend {pretendCount}", source = "pretend", layout = "Scale", slot = activePlayer)
#### indexOf(PadKeyChars, Key.last) >= 0 and activePlayer >= 0
- HitPad(slot = activePlayer, pad = floor(indexOf(PadKeyChars, Key.last) / 4) * Players[activePlayer].padCols + indexOf(PadKeyChars, Key.last) % 4)
### Else
#### Key.last == "Z"
- SetOctave(newOctave = max(2, octave - 1))
#### Key.last == "X"
- SetOctave(newOctave = min(6, octave + 1))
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

## MIDI.control changed
### if(MIDI.cc == 20 or MIDI.cc == 22 or (MIDI.cc >= 32 and MIDI.cc <= 63), 1, 0) == 1
- FindMidiPlayer(layout = "Scale")
#### MIDI.cc == 20
- SetPadLayout(slot = midiSlot, layout = Players[midiSlot].layout, base = MIDI.value, cols = Players[midiSlot].padCols)
#### MIDI.cc == 22 and MIDI.value < count(PicoLayouts)
- SetPadLayout(slot = midiSlot, layout = PicoLayouts[MIDI.value], base = Players[midiSlot].baseNote, cols = if(MIDI.value >= 3, 8, 4))
#### MIDI.cc >= 32 and MIDI.cc <= 63
- PlayerNotes[midiSlot][MIDI.cc - 32] = MIDI.value
- Players[midiSlot].padCols = if(MIDI.cc >= 48, 8, Players[midiSlot].padCols)
- RefreshPad(slot = midiSlot)

## MIDI.note pressed
- FindMidiPlayer(layout = if(MIDI.channel == 10, "Drums", "Scale"))
- Players[midiSlot].lastNote = "MIDI {MIDI.note}"
- Status.text = "{Players[midiSlot].name}: MIDI {MIDI.note}"
- midiPadIndex = FindPad(midiSlot, MIDI.note, if(MIDI.channel == 10, 1, 0))
### MIDI.channel == 10
- Hit MIDI.drum: note = MIDI.note, kit = DrumKitPick.value, velocity = MIDI.velocity
### Else
- Play note MIDI.note for 0.4: instrument = Players[midiSlot].instrument
- FlashPiano(slot = midiSlot, note = MIDI.note)
#### learnMode == 1 and MIDI.note == (octave + 1) * 12 + targetSemi
- ScoreNote(semi = targetSemi)
### midiPadIndex >= 0 and MIDI.note > 0
#### PicoPad.slot == midiSlot
- Highlight PicoPad[floor(midiPadIndex / Players[midiSlot].padCols)][midiPadIndex % Players[midiSlot].padCols] for 0.25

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
- Hit MIDI.drum: note = 42, kit = DrumKitPick.value, velocity = 100
#### Grid[6][step] != 0
- Hit MIDI.drum: note = 38, kit = DrumKitPick.value, velocity = 100
#### Grid[7][step] != 0
- Hit MIDI.drum: note = 36, kit = DrumKitPick.value, velocity = 100
#### Always
- step = (step + 1) % 16
