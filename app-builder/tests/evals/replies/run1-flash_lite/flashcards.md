Here is the complete vocab flashcard app code in Event Text (events v2) matching the requirements:

```markdown
# App VocabFlashcards

- size: web
- theme: light
- variable currentIndex = 0
- table Deck: word, meaning (remembered)

  | word | meaning |
  |---|---|
  | Hello | Hola |
  | Cat | Gato |
  | House | Casa |
  | Book | Libro |

---

# Screen Home

- Nav: tabs; x: 20; y: 20; width: 760; height: 560; tabs: "Quiz, Manage"; layout: "column"; gap: 15; padding: 20
- QuizBox: container; width: 700; height: 420; layout: "column"; gap: 15; padding: 20; in: Nav; tab: "Quiz"; align: center
- WordTitle: text "Current Word:"; width: 600; height: 30; in: QuizBox
- WordText: text ""; width: 600; height: 50; in: QuizBox
- MeaningText: text ""; width: 600; height: 50; in: QuizBox
- BtnRow: container; width: 600; height: 50; layout: "row"; gap: 10; in: QuizBox
- RevealBtn: button "Reveal Meaning"; width: 180; height: 45; in: BtnRow
- NextBtn: button "Next Word"; width: 180; height: 45; in: BtnRow
- ManageBtn: button "Manage Deck"; width: 180; height: 45; in: BtnRow

- ManageBox: container; width: 700; height: 420; layout: "column"; gap: 15; padding: 20; in: Nav; tab: "Manage"; align: center
- ManageTitle: text "Add New Vocab Word"; width: 600; height: 30; in: ManageBox
- WordIn: text input; width: 600; height: 45; in: ManageBox
- MeaningIn: text input; width: 600; height: 45; in: ManageBox
- AddBtn: button "Add to Deck"; width: 200; height: 45; in: ManageBox
- Msg: text ""; width: 600; height: 30; in: ManageBox
- DeckTable: table; width: 600; height: 160; shows: Deck; in: ManageBox

## Screen starts
### count(Deck) > 0
- WordText.text = Deck[currentIndex].word
- MeaningText.text = "???"
### Else
- WordText.text = "No words in deck!"
- MeaningText.text = ""

## RevealBtn clicked
### count(Deck) > 0
- MeaningText.text = Deck[currentIndex].meaning
### Else
- MeaningText.text = ""

## NextBtn clicked
### count(Deck) > 0
- currentIndex = if(currentIndex + 1 < count(Deck), currentIndex + 1, 0)
- WordText.text = Deck[currentIndex].word
- MeaningText.text = "???"

## ManageBtn clicked
- Nav.value = "Manage"

## AddBtn clicked
### WordIn.text == ""
- Msg.text = "Please enter a word."
### Else if MeaningIn.text == ""
- Msg.text = "Please enter a meaning."
### Else
- Add row to Deck: word = WordIn.text, meaning = MeaningIn.text
- WordIn.text = ""
- MeaningIn.text = ""
- Msg.text = "Added successfully!"
- DeckTable.shows = Deck
- currentIndex = count(Deck) - 1
- WordText.text = Deck[currentIndex].word
- MeaningText.text = "???"
- Nav.value = "Quiz"
```
