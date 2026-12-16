export default {
  id: 'soundboard',
  title: 'Soundboard & Sampler Deck',
  tier: 'advanced',
  blurb: '8-pad Grid soundboard triggered by click, keys 1–8, or USB MIDI pads — plus a Recorder to sample your own clips onto any pad.',
  tags: ['Grid', 'Recorder', 'Sound', 'Web MIDI', 'Dark'],
  text: `# App Soundboard & Sampler
- theme: dark
- mic: on
- extension midi
- variable slotIdx = 0
- list PadKeys = ["1", "2", "3", "4", "5", "6", "7", "8"]
- list PadLabels = [["1: Chime", "2: Pop", "3: Win", "4: Oops"], ["5: Beat", "6: Calm", "7: Upbeat", "8: Sleepy"]]
- list PadSounds = ["chime", "pop", "win", "oops", "beat", "calm", "upbeat", "sleepy"]

# Function TriggerPad(idx)
- DeckSound.sound = PadSounds[idx]
- Play DeckSound
- StatusText.text = "Played pad {idx + 1}: {PadLabels[floor(idx / 4)][idx % 4]}"

# Screen Deck
- Title: text "Soundboard & Sampler Deck"; x: 24; y: 16; width: 420; height: 34; colour: "#f8fafc"
- StatusText: text "Click a pad, press keys 1–8, or hit a USB MIDI pad."; x: 24; y: 54; width: 752; height: 28; colour: "#3ddc97"
- PadGrid: grid; x: 24; y: 92; width: 752; height: 220; shows: PadLabels; style: text; colour: "#8b6cff"
- RecHead: text "Record your own sample & assign it to a pad"; x: 24; y: 334; width: 752; height: 28; colour: "#94a3b8"
- Mic: recorder; x: 24; y: 368; width: 360; height: 104
- SlotPick: dropdown; x: 404; y: 368; width: 170; height: 42; options: "1, 2, 3, 4, 5, 6, 7, 8"; value: "1"
- LabelInput: text input ""; x: 586; y: 368; width: 190; height: 42
- AssignBtn: button "Assign recording to pad"; x: 404; y: 424; width: 372; height: 46; colour: "#2fa36b"
- StopBtn: button "■ Stop sound"; x: 24; y: 492; width: 180; height: 44; colour: "#e5484d"
- DeckSound: sound; x: 224; y: 488; width: 552; height: 52; sound: Sounds.chime

## PadGrid item clicked
- TriggerPad(idx = PadGrid.clickedRow * 4 + PadGrid.clickedCol)

## Key Any pressed
### indexOf(PadKeys, Key.last) >= 0
- TriggerPad(idx = indexOf(PadKeys, Key.last))

## MIDI note pressed
- TriggerPad(idx = MIDI.note % 8)

## StopBtn clicked
- Stop DeckSound
- StatusText.text = "Stopped."

## AssignBtn clicked
### Mic.sound != ""
- slotIdx = int(SlotPick.value) - 1
- PadSounds[slotIdx] = Mic.sound
- PadLabels[floor(slotIdx / 4)][slotIdx % 4] = if(LabelInput.text != "", "{SlotPick.value}: {LabelInput.text}", "{SlotPick.value}: Sample")
- LabelInput.text = ""
- StatusText.text = "Assigned recording to Pad {SlotPick.value}!"
### Else
- StatusText.text = "Record a short clip with the microphone first."
`,
};
