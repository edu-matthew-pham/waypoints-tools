export default {
  id: 'memory-match',
  title: 'Memory Match',
  tier: 'games',
  blurb: 'Procedural 4x4 card grid built with Create copy, picking, instance variables, timer flip-back, and remembered best score.',
  tags: ['Create copy', 'Picking', 'Timers', 'Dark', 'Remember'],
  text: `# App Memory Match

- event text: 3
- rearrange on phones: on
- theme: dark
- variable moves = 0
- variable pairs = 0
- variable bestMoves = 0 (remembered)
- variable firstIdx = -1
- variable firstSym = ""
- variable locked = 0
- variable flipWait = 0
- variable swapIdx = 0
- variable tmpSym = ""
- list symbols = ["★", "★", "♥", "♥", "♪", "♪", "☀", "☀", "✿", "✿", "◆", "◆", "▲", "▲", "●", "●"]

# Function BuildBoard()
- Destroy Tile
- moves = 0
- pairs = 0
- firstIdx = -1
- firstSym = ""
- locked = 0
- flipWait = 0
- symbols = ["★", "★", "♥", "♥", "♪", "♪", "☀", "☀", "✿", "✿", "◆", "◆", "▲", "▲", "●", "●"]
### Repeat 16 times
- swapIdx = random(16)
- tmpSym = symbols[index]
- symbols[index] = symbols[swapIdx]
- symbols[swapIdx] = tmpSym
### Repeat 16 times
- Create Tile at 176 + (index % 4) * 114, 118 + floor(index / 4) * 104
- Tile.idx = index
- Tile.sym = symbols[index]
- Tile.state = 0
- Tile.text = "?"
- Tile.colour = "#273043"
### Always
- StatsText.text = "Moves: 0  ·  Pairs: 0 / 8{if(bestMoves > 0, "  ·  Best: {bestMoves}", "")}"
- MessageText.text = "Flip two cards to find all 8 pairs!"

# Function MarkMatch()
## Tile.state == 1
- Tile.state = 2
- Tile.colour = "#2fa36b"

# Function FlipBack()
## Tile.state == 1
- Tile.state = 0
- Tile.text = "?"
- Tile.colour = "#273043"

# Function RecordBest()
## bestMoves == 0 or moves < bestMoves
- bestMoves = moves

# Function CheckMatch(sym)
## sym == firstSym
- MarkMatch()
- pairs += 1
- firstIdx = -1
- firstSym = ""
### pairs == 8
- EffectSound.sound = Sounds.win
- Play EffectSound
- MessageText.text = "You cleared the board in {moves} moves!"
- RecordBest()
### Else
- EffectSound.sound = Sounds.chime
- Play EffectSound
- MessageText.text = "Match! Keep going."
## Else
- locked = 1
- flipWait = 4
- MessageText.text = "Not a match..."

# Screen Game
- Title: text "Memory Match"; x: 176; y: 20; width: 280; height: 36; colour: "#f8fafc"
- NewButton: button "New game"; x: 486; y: 20; width: 138; height: 38; colour: "#3b82f6"
- StatsText: text "Moves: 0  ·  Pairs: 0 / 8"; x: 176; y: 68; width: 448; height: 28; colour: "#94a3b8"
- Tile: button "?"; x: 176; y: 118; width: 102; height: 92; hidden: yes; colour: "#273043"
  - variable idx = 0
  - variable sym = ""
  - variable state = 0
- MessageText: text "Flip two cards to find all 8 pairs!"; x: 176; y: 540; width: 448; height: 32; colour: "#ffd43b"
- EffectSound: sound; x: 24; y: 540; width: 140; height: 42; hidden: yes; sound: Sounds.chime; player: no

## Screen starts
- BuildBoard()

## NewButton clicked
- BuildBoard()

## Tile clicked
### locked == 0 and Tile.state == 0
- Tile.state = 1
- Tile.text = Tile.sym
- Tile.colour = "#3b82f6"
#### firstIdx < 0
- firstIdx = Tile.idx
- firstSym = Tile.sym
#### Else
- moves += 1
- CheckMatch(sym = Tile.sym)
#### Always
- StatsText.text = "Moves: {moves}  ·  Pairs: {pairs} / 8{if(bestMoves > 0, "  ·  Best: {bestMoves}", "")}"

## Every 0.2 seconds
### flipWait > 0
- flipWait -= 1
#### flipWait == 0
- FlipBack()
- locked = 0
- firstIdx = -1
- firstSym = ""
- MessageText.text = "Pick a card"
`,
};
