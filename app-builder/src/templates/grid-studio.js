export default {
  id: 'grid-studio',
  title: '2D Grid Studio (Pixel Art & Board)',
  tier: 'games',
  blurb: '8x8 Grid pixel editor with a colour palette Grid, eraser toggle, and one-click preset patterns.',
  tags: ['Grid', '2D Lists', 'Container', 'Dark'],
  text: `# App 2D Grid Studio

- event text: 3
- rearrange on phones: on
- theme: dark
- variable brush = "#f43f5e"
- list palette = [["#f43f5e", "#f59e0b", "#22c55e", "#3b82f6", "#a855f7", "#f8fafc"]]
- list pixels = [[0, 0, 0, 0, 0, 0, 0, 0], [0, "#f43f5e", "#f43f5e", 0, 0, "#f43f5e", "#f43f5e", 0], ["#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e"], ["#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e"], [0, "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", 0], [0, 0, "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", 0, 0], [0, 0, 0, "#f43f5e", "#f43f5e", 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0]] (remembered)

# Screen Studio
- Title: text "2D Grid Studio"; x: 24; y: 16; width: 260; height: 34; colour: "#f8fafc"
- StatusText: text "Click cells to paint or toggle them off. Pick a colour on the right."; x: 24; y: 54; width: 752; height: 26; colour: "#94a3b8"
- CanvasGrid: grid; x: 24; y: 94; width: 460; height: 460; shows: pixels; style: toggle; colour: "#f43f5e"
- ControlsColumn: container; x: 512; y: 94; width: 264; height: 460; layout: "column"; gap: 12; padding: 0; border: no
- PaletteHeading: text "Brush colour"; width: 264; height: 24; colour: "#94a3b8"; in: ControlsColumn
- PaletteGrid: grid; width: 264; height: 46; shows: palette; style: toggle; in: ControlsColumn
- EraserButton: button "Eraser mode: OFF"; width: 264; height: 44; colour: "#334155"; in: ControlsColumn
- PresetHeading: text "Presets"; width: 264; height: 24; colour: "#94a3b8"; in: ControlsColumn
- PresetRow: container; width: 264; height: 42; layout: "row"; gap: 12; padding: 0; border: no; in: ControlsColumn
- HeartButton: button "Heart"; width: 126; height: 42; colour: "#e11d48"; in: PresetRow; fill: yes
- SmileButton: button "Smiley"; width: 126; height: 42; colour: "#d97706"; in: PresetRow; fill: yes
- ClearButton: button "Clear grid"; width: 264; height: 42; colour: "#475569"; in: ControlsColumn
- TipText: text "Grid is bound directly to a 2D list (pixels[row][col]) — great for pixel art, seating charts, or board games."; width: 264; height: 120; colour: "#94a3b8"; in: ControlsColumn; fill: yes

## CanvasGrid.item clicked
### brush == "0"
- pixels[CanvasGrid.clickedRow][CanvasGrid.clickedCol] = 0
### Else
- pixels[CanvasGrid.clickedRow][CanvasGrid.clickedCol] = if(CanvasGrid.clickedItem == brush, 0, brush)

## PaletteGrid.item clicked
- brush = PaletteGrid.clickedItem
- EraserButton.text = "Eraser mode: OFF"
- EraserButton.colour = "#334155"
- StatusText.text = "Brush set to {brush}"

## EraserButton clicked
### brush == "0"
- brush = "#f43f5e"
- EraserButton.text = "Eraser mode: OFF"
- EraserButton.colour = "#334155"
### Else
- brush = "0"
- EraserButton.text = "Eraser mode: ON"
- EraserButton.colour = "#f59e0b"

## HeartButton clicked
- pixels = [[0, 0, 0, 0, 0, 0, 0, 0], [0, "#f43f5e", "#f43f5e", 0, 0, "#f43f5e", "#f43f5e", 0], ["#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e"], ["#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e"], [0, "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", 0], [0, 0, "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", 0, 0], [0, 0, 0, "#f43f5e", "#f43f5e", 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0]]
- StatusText.text = "Loaded Heart pattern."

## SmileButton clicked
- pixels = [[0, 0, "#f59e0b", "#f59e0b", "#f59e0b", "#f59e0b", 0, 0], [0, "#f59e0b", 0, 0, 0, 0, "#f59e0b", 0], ["#f59e0b", 0, "#f8fafc", 0, 0, "#f8fafc", 0, "#f59e0b"], ["#f59e0b", 0, 0, 0, 0, 0, 0, "#f59e0b"], ["#f59e0b", 0, "#f8fafc", 0, 0, "#f8fafc", 0, "#f59e0b"], ["#f59e0b", 0, 0, "#f8fafc", "#f8fafc", 0, 0, "#f59e0b"], [0, "#f59e0b", 0, 0, 0, 0, "#f59e0b", 0], [0, 0, "#f59e0b", "#f59e0b", "#f59e0b", "#f59e0b", 0, 0]]
- StatusText.text = "Loaded Smiley pattern."

## ClearButton clicked
- pixels = [[0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0]]
- StatusText.text = "Grid cleared."
`,
};
