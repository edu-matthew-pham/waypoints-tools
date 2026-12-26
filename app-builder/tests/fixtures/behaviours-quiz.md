# App Capitals quiz

- event text: 3
- size: phone
- variable question = 0
- variable score = 0
- list Questions = ["What is the capital of Japan?", "What is the capital of Peru?", "What is the capital of Kenya?"]
- list Right = ["Tokyo", "Lima", "Nairobi"]

---

# Screen Quiz

- TimeLabel: text "Seconds left"; x: 200; y: 24; width: 110; height: 40
- Timer: text "20"; x: 316; y: 24; width: 66; height: 40
  - behaviour CountsDown; from: 20; autoStart: yes; show: yes
- Score: text "Score: 0"; x: 24; y: 24; width: 160; height: 40
- Ask: text ""; x: 24; y: 88; width: 342; height: 64
- Answer: button "Tokyo"; x: 24; y: 170; width: 342; height: 56
  - behaviour OneChosen; among: copies; firstChosen: no
  - copy "Lima"; x: 24; y: 242; width: 342; height: 56
  - copy "Nairobi"; x: 24; y: 314; width: 342; height: 56
- Check: button "Check"; x: 24; y: 400; width: 342; height: 56
- Says: text "Choose an answer, then press Check."; x: 24; y: 472; width: 342; height: 56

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

## Timer.CountsDown finished
- Says.text = "Time’s up! You scored {score}."
- EndQuiz()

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
