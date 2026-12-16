```markdown
# App Vocab Flashcards

- size: web
- theme: light
- variable currentIndex = 0
- table Deck: word, meaning (remembered)

  | word | meaning |
  |---|---|
  | Hello | A greeting used when meeting someone |
  | Flashcard | A card bearing information on both sides, used in classroom drills |
  | Prototype | An early sample or model built to test a concept |

---

# Screen Home

- Nav: tabs; x: 16; y: 16; width: 768; height: 568; tabs: "Quiz, Manage"; layout: "column"; gap: 10; padding: 16
- QuizContainer: container; width: 720; height: 460; layout: "column"; gap: 16; padding: 16; align: center; justify: center; in: Nav; tab: "Quiz"
- WordDisplay: text "Word"; width: 600; height: 60; colour: "#2563eb"; in: QuizContainer
- MeaningDisplay: text ""; width: 600; height: 80; colour: "#4b5563"; in: QuizContainer
- ButtonRow: container; width: 600; height: 60; layout: "row"; gap: 16; justify: center; in: QuizContainer
- RevealBtn: button "Reveal Meaning"; width: 180; height: 46; in: ButtonRow
- NextBtn: button "Next Word"; width: 180; height: 46; in: ButtonRow

- ManageContainer: container; width: 720; height: 460; layout: "column"; gap: 16; padding: 16; align: center; in: Nav; tab: "Manage"
- TitleLabel: text "Add New Vocab Word"; width: 500; height: 36; in: ManageContainer
- WordInput: text input; width: 500; height: 44; in: ManageContainer
- MeaningInput: text input; width: 500; height: 44; in: ManageContainer
- AddBtn: button "Add to Deck"; width: 200; height: 46; in: ManageContainer
- StatusMsg: text ""; width: 500; height: 28; in: ManageContainer

## Screen starts
- WordDisplay.text = Deck[currentIndex].word
- MeaningDisplay.text = ""

## RevealBtn clicked
- MeaningDisplay.text = Deck[currentIndex].meaning

## NextBtn clicked
- currentIndex += 1
- ### currentIndex >= count(Deck)
- currentIndex = 0
- WordDisplay.text = Deck[currentIndex].word
- MeaningDisplay.text = ""

## AddBtn clicked
- ### WordInput.text == ""
- StatusMsg.text = "Please enter a word"
- ### Else if MeaningInput.text == ""
- StatusMsg.text = "Please enter a meaning"
- ### Else
- Add row to Deck: word = WordInput.text, meaning = MeaningInput.text
- WordInput.text = ""
- MeaningInput.text = ""
- StatusMsg.text = "Added successfully!"
- WordDisplay.text = Deck[currentIndex].word
- Nav.value = "Quiz"
```
