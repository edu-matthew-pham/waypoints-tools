# App Cards that flip

- event text: 3
- size: phone

---

# Screen Cards

- Picture: container; x: 24; y: 16; width: 342; height: 164; align: center; justify: center
  - behaviour Flips; onTap: yes
- Photo: image "A heart"; width: 100; height: 100; picture: Pictures.heart; in: Picture
- Look: text "What is this in French?"; width: 210; height: 28; in: Picture
- French: text "le cœur"; width: 80; height: 32; in: Picture; side: back
- Fact: text "Your heart beats about 100,000 times a day."; width: 290; height: 48; in: Picture; side: back
- Missing: container; x: 24; y: 190; width: 342; height: 206
  - behaviour Flips; onTap: no
- Sentence: text "Le ___ dort. (The cat is sleeping.)"; width: 318; height: 32; in: Missing
- Word: text input; width: 318; height: 44; in: Missing
- CheckWord: button "Check"; width: 318; height: 44; in: Missing
- Hint: text "Type the missing word."; width: 318; height: 28; in: Missing
- Right: text "Le chat dort. Yes, chat!"; width: 318; height: 32; in: Missing; side: back
- Again: button "Try it again"; width: 318; height: 44; in: Missing; side: back
- Pick: container; x: 24; y: 406; width: 342; height: 276
  - behaviour Flips; onTap: no
- Question: text "Which one means the house?"; width: 318; height: 28; in: Pick
- Choice: button "la pomme"; width: 318; height: 44; in: Pick
  - behaviour OneChosen; among: copies; firstChosen: no
  - copy "la maison"; width: 318; height: 44; in: Pick
  - copy "le livre"; width: 318; height: 44; in: Pick
- CheckPick: button "Check"; width: 318; height: 44; in: Pick
- Reason: text; width: 318; height: 80; in: Pick; side: back
- Back: button "Back to the question"; width: 318; height: 44; in: Pick; side: back

## CheckWord clicked
### lower(Word.text) == "chat"
- Missing.Flips.flipped = true
### Else
- Hint.text = "Not yet. It starts with ch."

## Again clicked
- Word.text = ""
- Hint.text = "Type the missing word."
- Missing.Flips.flipped = false

## CheckPick clicked
### Choice.OneChosen.chosen == true
- Pick.Flips.flipped = true
#### Choice.text == "la maison"
- Reason.text = "Yes! La maison is the house."
#### Else
- Reason.text = "Not quite. La maison is the house."
### Else
- Question.text = "Choose one first. Which one means the house?"

## Back clicked
- Pick.Flips.flipped = false
- Choice.OneChosen.chosen = false
