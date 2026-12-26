# App Planets quiz

- event text: 3
- size: phone
- variable Place = 0
- variable Score = 0
- variable Word = ""
- list Used = []
- table Questions: ask, answer

  | ask | answer |
  |---|---|
  | Which planet is closest to the Sun? | Mercury |
  | Which planet is the largest? | Jupiter |
  | Which planet do we live on? | Earth |
  | Which planet is called the red planet? | Mars |

- group Answers = [A, B, C, D]

# Function ShowQuestion()

- Ask.text = Questions[Place].ask
- Msg.text = ""
- ScoreText.text = "Score: {Score}"
- Answers.enabled = true
- NextBtn.enabled = false

# Function LockAnswers()

- Answers.enabled = false
- NextBtn.enabled = true

# Screen Quiz

- Title: text "Planets quiz"; x: 20; y: 20; width: 350; height: 40
- ScoreText: text "Score: 0"; x: 20; y: 64; width: 350; height: 28
- Ask: text ""; x: 20; y: 104; width: 350; height: 56
- A: button "Earth"; x: 20; y: 172; width: 170; height: 52
- B: button "Jupiter"; x: 200; y: 172; width: 170; height: 52
- C: button "Mars"; x: 20; y: 234; width: 170; height: 52
- D: button "Mercury"; x: 200; y: 234; width: 170; height: 52
- Msg: text ""; x: 20; y: 300; width: 350; height: 32
- NextBtn: button "Next question"; x: 20; y: 342; width: 170; height: 48
- NewBtn: button "New game"; x: 200; y: 342; width: 170; height: 48
- WordTitle: text "Name things in space. No repeats!"; x: 20; y: 430; width: 350; height: 28
- WordIn: text input; x: 20; y: 464; width: 240; height: 46
- AddBtn: button "Add"; x: 270; y: 464; width: 100; height: 46
- WordMsg: text ""; x: 20; y: 518; width: 350; height: 28
- UsedList: list ""; source: Used; x: 20; y: 552; width: 350; height: 130

## Screen starts
- Shuffle Questions
- ShowQuestion()

## Answers clicked
- LockAnswers()
### Answers.text == Questions[Place].answer
- Score += 1
- ScoreText.text = "Score: {Score}"
- Msg.text = "Yes!"
### Else
- Msg.text = "No, it's {Questions[Place].answer}."

## NextBtn clicked
- Place += 1
### Place < count(Questions)
- ShowQuestion()
### Else
- Msg.text = "Finished! You got {Score}."
- NextBtn.enabled = false

## NewBtn clicked
- Reset variables
- Shuffle Questions
- ShowQuestion()

## AddBtn clicked
- Word = lower(WordIn.text)
### not Used contains Word and Word != ""
- Add Word to Used
- Sort Used
- WordIn.text = ""
- WordMsg.text = ""
### Else
- WordMsg.text = "Try a new word."
