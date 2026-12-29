export default {
  id: 'make-a-tune',
  title: 'Make a Tune (Piano)',
  tier: 'music',
  blurb: 'Play the Piano and it remembers your notes, then plays them back on any instrument. A small app to add your own ideas to.',
  tags: ['Music', 'Piano', 'Lists', 'Timers'],
  text: `# App Make a Tune

- event text: 3
- rearrange on phones: on
- extension music
- variable playing = 0
- variable place = 0
- variable beat = 0.5
- list tune = [64, 62, 60, 62, 64, 64, 64]
- list noteNames = ["E", "D", "C", "D", "E", "E", "E"]

# Function ShowTune()
- TuneText.text = if(count(tune) > 0, join(noteNames, "  "), "No notes yet. Play the piano.")

# Screen Studio
- Title: text "Make a tune"; x: 24; y: 16; width: 752; height: 36
- HelpText: text "Press Play tune to hear this one. Play the piano to add to it, or press Start again to make your own."; x: 24; y: 54; width: 752; height: 48
- Piano: piano; x: 24; y: 112; width: 752; height: 230; instrument: "Piano"
- TuneLabel: text "Your tune"; x: 24; y: 358; width: 752; height: 26
- TuneText: text ""; x: 24; y: 386; width: 752; height: 76; colour: "#2f6fdd"
- PlayButton: button "Play tune"; x: 24; y: 478; width: 236; height: 48; colour: "#1f7a4d"
- UndoButton: button "Undo last note"; x: 282; y: 478; width: 236; height: 48
- ClearButton: button "Start again"; x: 540; y: 478; width: 236; height: 48
- SoundLabel: text "Play it back on"; x: 24; y: 546; width: 150; height: 28
- SoundPicker: dropdown; x: 180; y: 540; width: 236; height: 42; options: "Piano, Violin, Flute, Acoustic guitar, Marimba, Soft bells"; value: "Piano"

## Screen starts
- ShowTune()

// tune keeps each note's number, to play it. noteNames keeps its letter, to show it
## Piano played
### playing == 0
- Add Piano.note to tune
- Add Piano.noteName to noteNames
- ShowTune()

## PlayButton clicked
- place = 0
- playing = 1

// Plays one note each beat. A smaller beat makes the tune faster
## Every beat seconds
### playing == 1
- Clear Piano
#### place < count(tune)
- Highlight Piano: note = tune[place]
- Play note tune[place] for beat: instrument = SoundPicker.value
- place += 1
#### Else
- playing = 0

## UndoButton clicked
### playing == 0 and count(tune) > 0
- Remove tune[count(tune) - 1]
- Remove noteNames[count(noteNames) - 1]
- ShowTune()

## ClearButton clicked
- playing = 0
- Clear Piano
- Clear tune
- Clear noteNames
- ShowTune()
`,
};
