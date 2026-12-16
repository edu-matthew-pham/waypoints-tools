export default {
  id: 'sketchbook',
  title: 'Sketchbook & Drawing Gallery',
  tier: 'data',
  blurb: 'Draw with a Grid colour palette and brush-size slider, save sketches into a remembered Cards gallery, and click any card to reopen it.',
  tags: ['Drawing', 'Grid', 'Slider', 'Cards', 'Remember'],
  text: `# App Sketchbook
- size: wide
- list Palette = [["#1e293b", "#e5484d", "#2f6fdd", "#2fa36b", "#f59e0b", "#7c3aed"]]
- table Sketches: title, savedAt, pic (picture) (remembered)

  | title | savedAt | pic |
  |---|---|---|
  | Star badge | Starter | star |
  | Ocean drop | Starter | water |

# Screen Studio
- Title: text "Sketchbook"; x: 24; y: 16; width: 220; height: 34
- StatusText: text "Pick a colour and brush size, draw below, then save to your gallery."; x: 256; y: 20; width: 920; height: 28
- Pad: drawing; x: 24; y: 64; width: 540; height: 420; pen colour: "#1e293b"; pen size: 6
- PaletteGrid: grid; x: 24; y: 498; width: 316; height: 44; shows: Palette; style: toggle
- SizeLbl: text "Pen: 6 px"; x: 356; y: 506; width: 84; height: 28
- SizeSlider: slider; x: 440; y: 504; width: 124; height: 32; min: 2; max: 24; value: 6
- UndoBtn: button "Undo"; x: 24; y: 556; width: 110; height: 42
- ClearBtn: button "Clear"; x: 144; y: 556; width: 110; height: 42
- TitleInput: text input ""; x: 264; y: 556; width: 176; height: 42
- SaveBtn: button "Save sketch"; x: 450; y: 556; width: 114; height: 42; colour: "#2fa36b"
- GalHead: text "Saved gallery (click a card to paint over it)"; x: 590; y: 64; width: 586; height: 28
- Gallery: cards; x: 590; y: 100; width: 586; height: 498; shows: Sketches; titleField: "title"; bodyField: "savedAt"; pictureField: "pic"; layout: "grid"; cols: 2

## PaletteGrid item clicked
- Pad.penColour = PaletteGrid.clickedItem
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
