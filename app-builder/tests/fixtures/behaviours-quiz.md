# App Quiz and catch

- event text: 3
- size: phone
- variable question = 0
- variable score = 0
- list Questions = ["What is the capital of Japan?", "What is the capital of Peru?", "What is the capital of Kenya?"]
- list Right = ["Tokyo", "Lima", "Nairobi"]

---

# Screen Quiz

- Timer: text "20"; x: 300; y: 24; width: 66; height: 40
  - behaviour CountsDown; from: 20; autoStart: yes; show: yes
- Score: text "Score: 0"; x: 24; y: 24; width: 200; height: 40
- Ask: text ""; x: 24; y: 88; width: 342; height: 64
- Answer: button "Tokyo"; x: 24; y: 170; width: 342; height: 56
  - behaviour OneChosen; among: copies; firstChosen: no
  - copy "Lima"; x: 24; y: 242; width: 342; height: 56
  - copy "Nairobi"; x: 24; y: 314; width: 342; height: 56
- Check: button "Check"; x: 24; y: 400; width: 342; height: 56
- Says: text "Choose an answer, then press Check."; x: 24; y: 472; width: 342; height: 56
- Play: button "Play the game"; x: 24; y: 620; width: 342; height: 56

## Screen starts
- Ask.text = Questions[question]

## Check clicked
### Answer.OneChosen.chosen == true
#### Answer.text == Right[question]
- score += 1
- Score.text = "Score: {score}"
- Says.text = "Yes, {Answer.text}!"
- NextQuestion()
#### Else
- Says.text = "Not {Answer.text}. Try again."
### Else
- Says.text = "Choose an answer first."

## Play clicked
- Go to Catch

## Timer.CountsDown finished
- Says.text = "Time’s up! You scored {score}."
- EndQuiz()

---

# Screen Catch

- Clock: text "30"; x: 300; y: 24; width: 66; height: 40
  - behaviour CountsDown; from: 30; autoStart: yes; show: yes
- Caught: text "Move to the star"; x: 24; y: 24; width: 260; height: 40
- Field: box; x: 24; y: 76; width: 342; height: 420; colour: "#dbeafe"
- Star: image; x: 250; y: 160; width: 48; height: 48; picture: Pictures.star
- Player: box; x: 60; y: 300; width: 44; height: 44; colour: "#1d4ed8"
  - behaviour MovesWithKeys; keys: "both"; directions: "all"; speed: 220; touchArrows: yes
  - behaviour StaysInside; within: Field

## Screen starts
- score = 0

## abs(Player.x - Star.x) < 40 and abs(Player.y - Star.y) < 40
- score += 1
- Caught.text = "Stars: {score}"
- Star.x = random(24, 318)
- Star.y = random(76, 448)

## Clock.CountsDown finished
- Player.MovesWithKeys.enabled = false
- Caught.text = "Time’s up! Stars: {score}"

---

# Function NextQuestion()

## question < count(Questions) - 1
- question += 1
- Ask.text = Questions[question]
- Answer.OneChosen.chosen = false
- Timer.CountsDown.secondsRemaining = 20
## Else
- Says.text = "Finished! You scored {score}."
- Timer.CountsDown.enabled = false
- EndQuiz()

---

# Function EndQuiz()

- Answer.OneChosen.enabled = false
- Check.enabled = false
