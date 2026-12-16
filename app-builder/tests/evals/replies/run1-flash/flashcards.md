```markdown
# App Vocab Flashcard Quiz

- size: web
- theme: light
- variable currentIndex = 0
- table Deck: word, meaning (remembered)

  | word | meaning |
  |---|---|
  | Ephemeral | Lasting for a very short time |
  | Candid | Truthful and straightforward |
  | Pragmatic | Dealing with things sensibly and realistically |
  | Lucid | Expressed clearly and easy to understand |

---

# Screen Home

- MainBox: container; x: 100; y: 30; width: 600; height: 540; layout: "column"; gap: 16; padding: 24; align: stretch
- HeaderRow: container; width: 552; height: 48; layout: "row"; gap: 12; align: center; in: MainBox
- TitleText: text "Vocab Flashcards"; width: 268; height: 36; in: HeaderRow; fill: yes
- ProgressText: text "Card 1 of 4"; width: 120; height: 32; in: HeaderRow
- ManageBtn: button "Manage Deck"; width: 140; height: 42; in: HeaderRow
- CardBox: container; width: 552; height: 310; layout: "column"; gap: 16; padding: 24; align: stretch; justify: center; colour: "#f8fafc"; border: "#cbd5e1"; in: MainBox; fill: yes
- WordLabel: text "WORD"; width: 500; height: 24; colour: "#64748b"; in: CardBox
- WordText: text ""; width: 500; height: 64; in: CardBox
- Divider: box; width: 500; height: 2; colour: "#e2e8f0"; in: CardBox
- MeaningLabel: text "MEANING"; width: 500; height: 24; colour: "#64748b"; in: CardBox
- MeaningText: text "Tap Reveal to see the meaning"; width: 500; height: 80; in: CardBox
- ControlsRow: container; width: 552; height: 52; layout: "row"; gap: 16; in: MainBox
- RevealBtn: button "Reveal Meaning"; width: 268; height: 48; colour: "#2563eb"; in: ControlsRow; fill: yes
- NextBtn: button "Next Word"; width: 268; height: 48; colour: "#0f766e"; in: ControlsRow; fill: yes

## Screen starts
### count(Deck) == 0
- WordText.text = "No words yet"
- MeaningText.text = "Go to Manage Deck to add a word."
- ProgressText.text = "0 of 0"
### Else
- WordText.text = Deck[currentIndex].word
- MeaningText.text = "Tap Reveal to see the meaning"
- ProgressText.text = "Card {currentIndex + 1} of {count(Deck)}"

## RevealBtn clicked
### count(Deck) == 0
- Toast "Add a word first"
### Else
- MeaningText.text = Deck[currentIndex].meaning

## NextBtn clicked
### count(Deck) == 0
- WordText.text = "No words yet"
- MeaningText.text = "Go to Manage Deck to add a word."
- ProgressText.text = "0 of 0"
### Else if currentIndex + 1 == count(Deck)
- currentIndex = 0
- WordText.text = Deck[currentIndex].word
- MeaningText.text = "Tap Reveal to see the meaning"
- ProgressText.text = "Card {currentIndex + 1} of {count(Deck)}"
### Else
- currentIndex += 1
- WordText.text = Deck[currentIndex].word
- MeaningText.text = "Tap Reveal to see the meaning"
- ProgressText.text = "Card {currentIndex + 1} of {count(Deck)}"

## ManageBtn clicked
- Go to Manage

---

# Screen Manage

- ManageBox: container; x: 60; y: 24; width: 680; height: 552; layout: "column"; gap: 14; padding: 20; align: stretch
- ManageHeader: container; width: 640; height: 48; layout: "row"; gap: 12; align: center; in: ManageBox
- ManageTitle: text "Manage Deck"; width: 488; height: 36; in: ManageHeader; fill: yes
- BackBtn: button "Back Home"; width: 140; height: 42; in: ManageHeader
- AddForm: container; width: 640; height: 236; layout: "column"; gap: 10; padding: 14; colour: "#f8fafc"; border: "#cbd5e1"; in: ManageBox
- WordPrompt: text "New word"; width: 612; height: 22; in: AddForm
- WordIn: text input; width: 612; height: 38; in: AddForm
- MeaningPrompt: text "Meaning"; width: 612; height: 22; in: AddForm
- MeaningIn: text input; width: 612; height: 38; in: AddForm
- ActionRow: container; width: 612; height: 44; layout: "row"; gap: 12; align: center; in: AddForm
- AddWordBtn: button "Add to Deck"; width: 160; height: 40; colour: "#2563eb"; in: ActionRow
- StatusMsg: text ""; width: 440; height: 28; in: ActionRow; fill: yes
- DeckCountText: text "Cards in deck: 4"; width: 640; height: 24; in: ManageBox
- DeckCards: cards; width: 640; height: 150; shows: Deck; titleField: "word"; bodyField: "meaning"; layout: "grid"; cols: 2; in: ManageBox; fill: yes

## Screen starts
- DeckCountText.text = "Cards in deck: {count(Deck)}"
- StatusMsg.text = ""

## AddWordBtn clicked
### WordIn.text == "" or MeaningIn.text == ""
- StatusMsg.text = "Enter both a word and a meaning."
### Else
- Add row to Deck: word = WordIn.text, meaning = MeaningIn.text
- WordIn.text = ""
- MeaningIn.text = ""
- StatusMsg.text = "Added to deck!"
- DeckCountText.text = "Cards in deck: {count(Deck)}"

## BackBtn clicked
- Go to Home
```
