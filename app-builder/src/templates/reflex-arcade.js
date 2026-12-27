export default {
  id: 'reflex-arcade',
  title: 'Reflex Target Arcade',
  tier: 'games',
  blurb: 'Fast 20-second target game with dynamic speed scaling, random x/y jumps, sound effects, and a remembered high score.',
  tags: ['Timers', 'Motion', 'Sound', 'Dark', 'Remember'],
  text: `# App Reflex Target Arcade

- event text: 3
- theme: dark
- variable score = 0
- variable highScore = 0 (remembered)
- variable timeLeft = 20
- variable playing = 0
- variable gap = 1.2

# Function MoveTarget()
- Target.x = 34 + random(640)
- Target.y = 124 + random(340)

# Function EndGame()
- playing = 0
- Hide Target
- StartButton.text = "▶ Play again"
### score > highScore
- highScore = score
- EffectSound.sound = Sounds.win
- Play EffectSound
- StatsText.text = "Score: {score}  ·  Time: 0 s  ·  Best: {highScore}"
- MessageText.text = "New high score: {score}!"
### Else
- MessageText.text = "Time's up! Final score: {score} (Best: {highScore})."

# Screen Arena
- Title: text "Reflex Target Arcade"; x: 24; y: 16; width: 320; height: 34; colour: "#f8fafc"
- StartButton: button "▶ Start 20s round"; x: 560; y: 14; width: 216; height: 40; colour: "#3ddc97"
- StatsText: text "Score: 0  ·  Time: 20 s  ·  Best: 0"; x: 24; y: 60; width: 752; height: 28; colour: "#ffd43b"
- ArenaBox: box; x: 24; y: 100; width: 752; height: 430; colour: "#1e293b"
- Target: button "★"; x: 350; y: 270; width: 88; height: 64; hidden: yes; colour: "#f43f5e"
- MessageText: text "Click Start and tap the moving target as many times as you can!"; x: 24; y: 546; width: 752; height: 32; colour: "#94a3b8"
- EffectSound: sound; x: 24; y: 546; width: 120; height: 36; hidden: yes; sound: Sounds.pop; player: no

## Screen starts
- StatsText.text = "Score: {score}  ·  Time: {timeLeft} s  ·  Best: {highScore}"

## StartButton clicked
- score = 0
- timeLeft = 20
- gap = 1.2
- playing = 1
- Show Target
- MoveTarget()
- StartButton.text = "↻ Restart"
- StatsText.text = "Score: 0  ·  Time: 20 s  ·  Best: {highScore}"
- MessageText.text = "Go! Target speeds up as you score."

## Target clicked
### playing == 1
- score += 1
- gap = max(0.45, 1.2 - score * 0.04)
- EffectSound.sound = Sounds.pop
- Play EffectSound
- MoveTarget()
- StatsText.text = "Score: {score}  ·  Time: {timeLeft} s  ·  Best: {highScore}"

## Every gap seconds
### playing == 1
- MoveTarget()

## Every 1 seconds
### playing == 1 and timeLeft > 0
- timeLeft -= 1
- StatsText.text = "Score: {score}  ·  Time: {timeLeft} s  ·  Best: {highScore}"
#### timeLeft == 0
- EndGame()
`,
};
