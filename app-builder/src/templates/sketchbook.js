export default {
  id: 'sketchbook',
  title: 'Sketchbook & Drawing Gallery',
  tier: 'data',
  blurb: 'Draw with a Grid colour palette and brush-size slider, save sketches into a remembered Cards gallery, and click any card to reopen it.',
  tags: ['Drawing', 'Grid', 'Container', 'Cards', 'Remember'],
  text: `# App Sketchbook

- event text: 3
- size: wide
- list Palette = [["#1e293b", "#e5484d", "#2f6fdd", "#2fa36b", "#f59e0b", "#7c3aed"]]
- table Sketches: title, savedAt, pic (picture) (remembered)

  | title | savedAt | pic |
  |---|---|---|
  | Star badge | Starter | star |
  | Ocean drop | Starter | water |

# Screen Studio
- HeaderRow: container; x: 24; y: 14; width: 1152; height: 36; layout: "row"; gap: 16; padding: 0; align: center; border: no
- Title: text "Sketchbook"; width: 220; height: 34; in: HeaderRow
- StatusText: text "Pick a colour and brush size, draw below, then save to your gallery."; width: 900; height: 28; in: HeaderRow; fill: yes
- MainRow: container; x: 24; y: 62; width: 1152; height: 540; layout: "row"; gap: 24; padding: 0; border: no
- LeftCol: container; width: 540; height: 540; layout: "column"; gap: 12; padding: 0; border: no; in: MainRow
- Pad: drawing; width: 540; height: 420; pen colour: "#1e293b"; pen size: 6; in: LeftCol; fill: yes
- ToolsRow: container; width: 540; height: 44; layout: "row"; gap: 12; padding: 0; align: center; border: no; in: LeftCol
- PaletteGrid: grid; width: 316; height: 44; shows: Palette; style: toggle; in: ToolsRow; fill: yes
- SizeLbl: text "Pen: 6 px"; width: 84; height: 28; in: ToolsRow
- SizeSlider: slider; width: 120; height: 32; min: 2; max: 24; value: 6; in: ToolsRow
- ActionRow: container; width: 540; height: 42; layout: "row"; gap: 10; padding: 0; border: no; in: LeftCol
- UndoBtn: button "Undo"; width: 100; height: 42; in: ActionRow
- ClearBtn: button "Clear"; width: 100; height: 42; in: ActionRow
- TitleInput: text input ""; width: 180; height: 42; in: ActionRow; fill: yes
- SaveBtn: button "Save sketch"; width: 120; height: 42; colour: "#2fa36b"; in: ActionRow
- RightCol: container; width: 588; height: 540; layout: "column"; gap: 10; padding: 0; border: no; in: MainRow; fill: yes
- GalHead: text "Saved gallery (click a card to paint over it)"; width: 588; height: 28; in: RightCol
- Gallery: cards; width: 588; height: 500; shows: Sketches; titleField: "title"; bodyField: "savedAt"; pictureField: "pic"; layout: "grid"; cols: 2; in: RightCol; fill: yes

## PaletteGrid.item clicked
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

## Gallery.item clicked
- Clear Pad
- Pad.background = Gallery.clickedItem.pic
- StatusText.text = "Loaded '{Gallery.clickedItem.title}' as background — draw on top to remix it!"
`,
};
