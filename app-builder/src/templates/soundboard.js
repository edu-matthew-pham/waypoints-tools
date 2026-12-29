export default {
  id: 'soundboard',
  title: 'Soundboard & Sampler Deck',
  tier: 'music',
  blurb: '8-pad Grid soundboard triggered by click, keys 1–8, or USB MIDI pads — plus a Recorder to sample your own clips onto any pad.',
  tags: ['Grid', 'Recorder', 'Sound', 'Music', 'Dark'],
  text: `# App Soundboard & Sampler

- event text: 3
- rearrange on phones: on
- theme: dark
- mic: on
- extension music
- variable slotIdx = 0
- list padKeys = ["1", "2", "3", "4", "5", "6", "7", "8"]
- list padLabels = [["1: Chime", "2: Pop", "3: Win", "4: Oops"], ["5: Beat", "6: Calm", "7: Upbeat", "8: Sleepy"]]
- list padSounds = ["chime", "pop", "win", "oops", "beat", "calm", "upbeat", "sleepy"]

# Function TriggerPad(idx)
- DeckSound.sound = padSounds[idx]
- Play DeckSound
- StatusText.text = "Played pad {idx + 1}: {padLabels[floor(idx / 4)][idx % 4]}"

# Screen Deck
- Title: text "Soundboard & Sampler Deck"; x: 24; y: 16; width: 420; height: 34; colour: "#f8fafc"
- StatusText: text "Click a pad, press keys 1–8, or hit a USB MIDI pad."; x: 24; y: 54; width: 752; height: 28; colour: "#3ddc97"
- PadGrid: grid; x: 24; y: 92; width: 752; height: 220; shows: padLabels; style: text; colour: "#8b6cff"
- RecordingHeading: text "Record your own sample & assign it to a pad"; x: 24; y: 332; width: 752; height: 28; colour: "#94a3b8"
- SamplerRow: container; x: 24; y: 366; width: 752; height: 112; layout: "row"; gap: 18; padding: 0; border: no
- Mic: recorder; width: 360; height: 112; in: SamplerRow
- AssignColumn: container; width: 374; height: 112; layout: "column"; gap: 8; padding: 0; border: no; in: SamplerRow; fill: yes
- AssignInputs: container; width: 374; height: 62; layout: "row"; align: end; gap: 12; padding: 0; border: no; in: AssignColumn
- SlotPicker: dropdown; width: 160; height: 42; options: "1, 2, 3, 4, 5, 6, 7, 8"; value: "1"; in: AssignInputs
- LabelInput: text input; label: "Words on the pad"; width: 200; height: 62; in: AssignInputs; fill: yes
- AssignButton: button "Assign recording to pad"; width: 374; height: 42; colour: "#2fa36b"; in: AssignColumn
- FooterRow: container; x: 24; y: 488; width: 752; height: 52; layout: "row"; gap: 18; padding: 0; align: center; border: no
- StopButton: button "■ Stop sound"; width: 180; height: 44; colour: "#e5484d"; in: FooterRow
- DeckSound: sound; width: 552; height: 52; sound: Sounds.chime; in: FooterRow; fill: yes

## PadGrid.item clicked
- TriggerPad(idx = PadGrid.clickedRow * 4 + PadGrid.clickedCol)

## Key Any pressed
### indexOf(padKeys, Key.last) >= 0
- TriggerPad(idx = indexOf(padKeys, Key.last))

## MIDI.note pressed
- TriggerPad(idx = MIDI.note % 8)

## StopButton clicked
- Stop DeckSound
- StatusText.text = "Stopped."

## AssignButton clicked
### Mic.sound != ""
- slotIdx = int(SlotPicker.value) - 1
- padSounds[slotIdx] = Mic.sound
- padLabels[floor(slotIdx / 4)][slotIdx % 4] = if(LabelInput.text != "", "{SlotPicker.value}: {LabelInput.text}", "{SlotPicker.value}: Sample")
- LabelInput.text = ""
- StatusText.text = "Assigned recording to Pad {SlotPicker.value}!"
### Else
- StatusText.text = "Record a short clip with the microphone first."
`,
};
