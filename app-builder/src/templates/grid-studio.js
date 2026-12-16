export default {
  id: 'grid-studio',
  title: '2D Grid Studio (Pixel Art & Board)',
  tier: 'games',
  blurb: '8x8 Grid pixel editor with a colour palette Grid, eraser toggle, and one-click preset patterns.',
  tags: ['Grid', '2D Lists', 'Dark'],
  text: `# App 2D Grid Studio
- theme: dark
- variable brush = "#f43f5e"
- list Palette = [["#f43f5e", "#f59e0b", "#22c55e", "#3b82f6", "#a855f7", "#f8fafc"]]
- list Pixels = [[0, 0, 0, 0, 0, 0, 0, 0], [0, "#f43f5e", "#f43f5e", 0, 0, "#f43f5e", "#f43f5e", 0], ["#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e"], ["#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e"], [0, "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", 0], [0, 0, "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", 0, 0], [0, 0, 0, "#f43f5e", "#f43f5e", 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0]]

# Screen Studio
- Title: text "2D Grid Studio"; x: 24; y: 16; width: 260; height: 34; colour: "#f8fafc"
- StatusText: text "Click cells to paint or toggle them off. Pick a colour on the right."; x: 24; y: 54; width: 752; height: 26; colour: "#94a3b8"
- CanvasGrid: grid; x: 24; y: 94; width: 460; height: 460; shows: Pixels; style: toggle; colour: "#f43f5e"
- PalHead: text "Brush colour"; x: 512; y: 94; width: 264; height: 26; colour: "#94a3b8"
- PaletteGrid: grid; x: 512; y: 126; width: 264; height: 46; shows: Palette; style: toggle
- EraserBtn: button "Eraser mode: OFF"; x: 512; y: 190; width: 264; height: 44; colour: "#334155"
- PresetHead: text "Presets"; x: 512; y: 260; width: 264; height: 26; colour: "#94a3b8"
- HeartBtn: button "Heart"; x: 512; y: 294; width: 126; height: 42; colour: "#e11d48"
- SmileBtn: button "Smiley"; x: 650; y: 294; width: 126; height: 42; colour: "#d97706"
- ClearBtn: button "Clear grid"; x: 512; y: 350; width: 264; height: 42; colour: "#475569"
- TipText: text "Grid is bound directly to a 2D list (Pixels[row][col]) — great for pixel art, seating charts, or board games."; x: 512; y: 420; width: 264; height: 120; colour: "#94a3b8"

## CanvasGrid item clicked
### brush == "0"
- Pixels[CanvasGrid.clickedRow][CanvasGrid.clickedCol] = 0
### Else
- Pixels[CanvasGrid.clickedRow][CanvasGrid.clickedCol] = if(CanvasGrid.clickedItem == brush, 0, brush)

## PaletteGrid item clicked
- brush = PaletteGrid.clickedItem
- EraserBtn.text = "Eraser mode: OFF"
- EraserBtn.colour = "#334155"
- StatusText.text = "Brush set to {brush}"

## EraserBtn clicked
### brush == "0"
- brush = "#f43f5e"
- EraserBtn.text = "Eraser mode: OFF"
- EraserBtn.colour = "#334155"
### Else
- brush = "0"
- EraserBtn.text = "Eraser mode: ON"
- EraserBtn.colour = "#f59e0b"

## HeartBtn clicked
- Pixels = [[0, 0, 0, 0, 0, 0, 0, 0], [0, "#f43f5e", "#f43f5e", 0, 0, "#f43f5e", "#f43f5e", 0], ["#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e"], ["#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e"], [0, "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", 0], [0, 0, "#f43f5e", "#f43f5e", "#f43f5e", "#f43f5e", 0, 0], [0, 0, 0, "#f43f5e", "#f43f5e", 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0]]
- StatusText.text = "Loaded Heart pattern."

## SmileBtn clicked
- Pixels = [[0, 0, "#f59e0b", "#f59e0b", "#f59e0b", "#f59e0b", 0, 0], [0, "#f59e0b", 0, 0, 0, 0, "#f59e0b", 0], ["#f59e0b", 0, "#f8fafc", 0, 0, "#f8fafc", 0, "#f59e0b"], ["#f59e0b", 0, 0, 0, 0, 0, 0, "#f59e0b"], ["#f59e0b", 0, "#f8fafc", 0, 0, "#f8fafc", 0, "#f59e0b"], ["#f59e0b", 0, 0, "#f8fafc", "#f8fafc", 0, 0, "#f59e0b"], [0, "#f59e0b", 0, 0, 0, 0, "#f59e0b", 0], [0, 0, "#f59e0b", "#f59e0b", "#f59e0b", "#f59e0b", 0, 0]]
- StatusText.text = "Loaded Smiley pattern."

## ClearBtn clicked
- Pixels = [[0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0]]
- StatusText.text = "Grid cleared."
`,
};
