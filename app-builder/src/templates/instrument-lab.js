export default {
  id: 'instrument-lab',
  title: 'Instrument Sound Lab',
  tier: 'advanced',
  blurb: 'Compare the same note on different instrument presets and change a drum kit. A small alternative to the full Jam Pad.',
  tags: ['MIDI Instruments', 'Synth', 'Audio'],
  text: `# App Instrument Sound Lab

- event text: 3
- size: web
- extension instruments

# Screen Sound Lab
- Title: text "Compare instrument sounds"; x: 24; y: 16; width: 752; height: 38
- NotePrompt: text "Choose an instrument and play the same MIDI note (60, middle C). Listen for differences in the sound."; x: 24; y: 64; width: 752; height: 62
- Instrument: dropdown; x: 24; y: 144; width: 360; height: 44; options: "Piano, Harp, Soft bells, Pluck"; value: "Piano"
- Play: button "Play middle C"; x: 410; y: 144; width: 360; height: 44
- NoteInfo: text "Choose an instrument."; x: 24; y: 208; width: 752; height: 44
- DrumPrompt: text "Now compare an acoustic and electronic kick drum."; x: 24; y: 294; width: 752; height: 50
- Acoustic: button "Acoustic kick"; x: 24; y: 360; width: 360; height: 54
- Electronic: button "Electronic kick"; x: 410; y: 360; width: 360; height: 54
- DrumInfo: text ""; x: 24; y: 432; width: 752; height: 44

## Play clicked
- Play note 60 for 0.5: instrument = Instrument.value
- NoteInfo.text = "{Instrument.value}, MIDI note 60"

## Acoustic clicked
- Hit MIDI.drum: note = 36, kit = "Acoustic", velocity = 100
- DrumInfo.text = "Acoustic kick"

## Electronic clicked
- Hit MIDI.drum: note = 36, kit = "Electronic", velocity = 100
- DrumInfo.text = "Electronic kick"
`,
};
