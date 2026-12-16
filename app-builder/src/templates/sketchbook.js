export default {
  id: 'sketchbook',
  title: 'Sketchbook & Drawing Gallery',
  tier: 'data',
  blurb: 'Draw with colour swatches and a brush-size slider, save sketches into a remembered Cards gallery, and click any card to reopen it.',
  tags: ['Drawing', 'Slider', 'Cards', 'Groups', 'Remember'],
  text: `# App Sketchbook
- size: wide
- group Swatches = [ColDark, ColRed, ColBlue, ColGreen, ColAmber, ColPurple]
- table Sketches: title, savedAt, pic (picture) (remembered)

  | title | savedAt | pic |
  |---|---|---|
  | Star badge | Starter | star |
  | Ocean drop | Starter | water |

# Screen Studio
- Title: text "Sketchbook"; x: 24; y: 16; width: 220; height: 34
- StatusText: text "Pick a colour and brush size, draw below, then save to your gallery."; x: 256; y: 20; width: 920; height: 28
- Pad: drawing; x: 24; y: 64; width: 540; height: 420; pen colour: "#1e293b"; pen size: 6
- ColDark: button ""; x: 24; y: 500; width: 46; height: 40; colour: "#1e293b"
  - variable hex = "#1e293b"
- ColRed: button ""; x: 78; y: 500; width: 46; height: 40; colour: "#e5484d"
  - variable hex = "#e5484d"
- ColBlue: button ""; x: 132; y: 500; width: 46; height: 40; colour: "#2f6fdd"
  - variable hex = "#2f6fdd"
- ColGreen: button ""; x: 186; y: 500; width: 46; height: 40; colour: "#2fa36b"
  - variable hex = "#2fa36b"
- ColAmber: button ""; x: 240; y: 500; width: 46; height: 40; colour: "#f59e0b"
  - variable hex = "#f59e0b"
- ColPurple: button ""; x: 294; y: 500; width: 46; height: 40; colour: "#7c3aed"
  - variable hex = "#7c3aed"
- SizeLbl: text "Pen: 6 px"; x: 356; y: 506; width: 84; height: 28
- SizeSlider: slider; x: 440; y: 504; width: 124; height: 32; min: 2; max: 24; value: 6
- UndoBtn: button "Undo"; x: 24; y: 556; width: 110; height: 42
- ClearBtn: button "Clear"; x: 144; y: 556; width: 110; height: 42
- TitleInput: text input ""; x: 264; y: 556; width: 176; height: 42
- SaveBtn: button "Save sketch"; x: 450; y: 556; width: 114; height: 42; colour: "#2fa36b"
- GalHead: text "Saved gallery (click a card to paint over it)"; x: 590; y: 64; width: 586; height: 28
- Gallery: cards; x: 590; y: 100; width: 586; height: 498; shows: Sketches; titleField: "title"; bodyField: "savedAt"; pictureField: "pic"; layout: "grid"; cols: 2

## Swatches clicked
- Pad.penColour = Swatches.hex
- StatusText.text = "Pen colour changed."

## SizeSlider moved
- Pad.penSize = SizeSlider.value
- SizeLbl.text = "Pen: {SizeSlider.value} px"

## UndoBtn clicked
- Undo Pad

## ClearBtn clicked
- Clear Pad
- Pad.background = ""
- StatusText.text = "Canvas cleared."

## SaveBtn clicked
### Pad.lines > 0
- Add row to Sketches: title = if(TitleInput.text != "", TitleInput.text, "Sketch #{count(Sketches) + 1}"), savedAt = "{today()} {time()}", pic = Pad.picture
- TitleInput.text = ""
- StatusText.text = "Saved to gallery!"
### Else
- StatusText.text = "Draw something on the canvas first."

## Gallery item clicked
- Clear Pad
- Pad.background = Gallery.clickedItem.pic
- StatusText.text = "Loaded '{Gallery.clickedItem.title}' as background — draw on top to remix it!"
`,
};
