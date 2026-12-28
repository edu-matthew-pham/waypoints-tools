export default {
  id: 'word-guess',
  title: '5-Letter Word Guess',
  tier: 'games',
  blurb: 'Wordle-style 6x5 puzzle using Create copy, split(), colour feedback, and an editable words list for any topic.',
  tags: ['Create copy', 'Lists', 'Picking', 'Dark'],
  text: `# App 5-Letter Word Guess

- event text: 3
- size: phone
- theme: dark
- variable secret = "APPLE"
- variable attempt = 0
- variable gameOver = 0
- variable guess = ""
- variable wins = 0 (remembered)
- list words = ["APPLE", "PLANT", "RIVER", "CLOUD", "MUSIC", "TRAIN", "LIGHT", "STONE", "BREAD", "SMILE", "OCEAN", "SPARK", "FLAME", "EARTH", "TRAIL"]
- list guessLetters = []
- list secretLetters = []
- list lettersLeft = []

# Function StartRound()
- Destroy Cell
- Destroy Letter
- secret = upper(words[random(count(words))])
- secretLetters = split(secret, "")
- attempt = 0
- gameOver = 0
- GuessInput.text = ""
- MessageText.text = "Type a 5-letter word and press Guess."
### Repeat 30 times
- Create Cell at 50 + (index % 5) * 60, 106 + floor(index / 5) * 60
- Cell.place = index
- Create Letter at 69 + (index % 5) * 60, 116 + floor(index / 5) * 60
- Letter.place = index
- Letter.text = ""

# Function ColourRow()
// First, each letter goes in its square. It's green if it's in the right place. If not, lettersLeft keeps the letter that belonged there
## Always
- Clear lettersLeft
## Repeat 5 times
### Letter.place == attempt * 5 + index
- Letter.text = guessLetters[index]
### Cell.place == attempt * 5 + index
- Cell.colour = "#475569"
#### guessLetters[index] == secretLetters[index]
- Cell.colour = "#1f7a4d"
#### Else
- Add secretLetters[index] to lettersLeft
// Then a letter that's in the word, but somewhere else, turns orange. Each letter left is used once, so a double letter isn't counted twice
## Repeat 5 times
### guessLetters[index] != secretLetters[index] and lettersLeft contains guessLetters[index]
- Remove guessLetters[index] from lettersLeft
#### Cell.place == attempt * 5 + index
- Cell.colour = "#b45309"

# Function SubmitGuess()
## gameOver == 0
- guess = upper(GuessInput.text)
### len(guess) == 5
- guessLetters = split(guess, "")
- ColourRow()
### Always
- attempt += 1
- GuessInput.text = ""
#### guess == secret
- gameOver = 1
- wins += 1
- WinsText.text = "Wins: {wins}"
- MessageText.text = "Nice! You got {secret} in {attempt}."
- EffectSound.sound = Sounds.win
- Play EffectSound
#### Else if attempt >= 6
- gameOver = 1
- MessageText.text = "Out of tries! The word was {secret}."
- EffectSound.sound = Sounds.oops
- Play EffectSound
#### Else
- MessageText.text = "{6 - attempt} tries left"
### Else
- MessageText.text = "Enter exactly 5 letters."

# Screen Play
- Title: text "Word Guess"; x: 24; y: 18; width: 200; height: 34; colour: "#f8fafc"
- WinsText: text "Wins: 0"; x: 240; y: 22; width: 126; height: 28; colour: "#3ddc97"
- NewButton: button "New word"; x: 24; y: 58; width: 130; height: 36; colour: "#3b82f6"
- MessageText: text "Type a 5-letter word and press Guess."; x: 24; y: 472; width: 342; height: 40; colour: "#ffd43b"
- GuessInput: text input ""; x: 24; y: 522; width: 214; height: 46
- GuessButton: button "Guess"; x: 248; y: 522; width: 118; height: 46; colour: "#2fa36b"
- Cell: box; x: 50; y: 106; width: 52; height: 52; hidden: yes; colour: "#1e293b"
  - variable place = 0
- Letter: text ""; x: 69; y: 116; width: 24; height: 32; hidden: yes; colour: "#f8fafc"
  - variable place = 0
- TipText: text "Edit the words list in the sidebar for your own vocabulary!"; x: 24; y: 584; width: 342; height: 46; colour: "#94a3b8"
- EffectSound: sound; x: 24; y: 640; width: 140; height: 40; hidden: yes; sound: Sounds.win; player: no

## Screen starts
- WinsText.text = "Wins: {wins}"
- StartRound()

## NewButton clicked
- StartRound()

## GuessButton clicked
- SubmitGuess()

## GuessInput submitted
- SubmitGuess()
`,
};
