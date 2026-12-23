**Logic overview**

- Opening Home shows the first word from `Deck` and its position, or a prompt to add words if the deck is empty. The `ShowCard()` function fills the word and clears the meaning.
- **Reveal** fills the meaning text for the current word. If the deck is empty, a message says to add a word on Manage first.
- **Next** moves `current` forward by one, or back to 0 after the last word, then calls `ShowCard()`. The meaning clears again, so each word starts hidden.
- **Manage words** opens the Manage screen. **Add word** checks that both boxes have text, then adds a row to `Deck` and clears the inputs. **Back to Home** reopens the quiz, and Home's Screen starts event shows the current word again.
- Everything uses Core components only: no extensions, no Embed, no pictures or sounds. `Deck` is remembered in the browser.

```markdown
# App Vocab Flashcards

- size: web
- theme: light
- variable current = 0
- table Deck: word, meaning (remembered)

  | word | meaning |
  |---|---|
  | Brave | Ready to face danger or difficulty |
  | Curious | Wanting to know more |
  | Ancient | Very old |

---

# Screen Home

- Quiz: container; x: 16; y: 16; width: 768; height: 568; layout: "column"; gap: 10; padding: 12; align: stretch; scroll: yes
- Summary: text ""; width: 740; height: 28; in: Quiz
- WordText: text ""; width: 740; height: 80; in: Quiz
- RevealBtn: button "Reveal"; width: 740; height: 46; in: Quiz
- MeaningText: text ""; width: 740; height: 60; in: Quiz
- NextBtn: button "Next"; width: 740; height: 46; in: Quiz
- ManageBtn: button "Manage words"; width: 740; height: 46; in: Quiz

// Show the first word as soon as the app opens, or say the deck is empty.
## Screen starts
### count(Deck) == 0
- Summary.text = "No words yet"
- WordText.text = "Tap Manage words to add one"
- MeaningText.text = ""
### Else
- ShowCard()

// Show the meaning only when the student asks for it.
## RevealBtn clicked
### count(Deck) == 0
- Toast "Add a word on Manage first"
### Else
- MeaningText.text = "{Deck[current].meaning}"

// Move to the next word, going back to the first word after the last one.
## NextBtn clicked
### count(Deck) == 0
- Toast "Add a word on Manage first"
### Else
#### current >= count(Deck) - 1
- current = 0
- ShowCard()
#### Else
- current += 1
- ShowCard()

// Switch screens: Manage opens its form for new words.
## ManageBtn clicked
- Go to Manage

---

# Screen Manage

- Form: container; x: 16; y: 16; width: 768; height: 568; layout: "column"; gap: 10; padding: 12; align: stretch; scroll: yes
- WordLabel: text "New word"; width: 740; height: 24; in: Form
- WordIn: text input; width: 740; height: 42; in: Form
- MeaningLabel: text "Meaning"; width: 740; height: 24; in: Form
- MeaningIn: text input; width: 740; height: 42; in: Form
- AddWordBtn: button "Add word"; width: 740; height: 46; in: Form
- Msg: text ""; width: 740; height: 28; in: Form
- HomeBtn: button "Back to Home"; width: 740; height: 46; in: Form

// Save a word and its meaning to Deck only when both boxes have text.
## AddWordBtn clicked
### WordIn.text == "" or MeaningIn.text == ""
- Msg.text = "Type a word and its meaning"
### Else
- Add row to Deck: word = WordIn.text, meaning = MeaningIn.text
- Msg.text = "Added {WordIn.text}"
- WordIn.text = ""
- MeaningIn.text = ""

// Back Home: the quiz screen shows the current word again.
## HomeBtn clicked
- Go to Home

# Function ShowCard()

// Every move to a word ends here, so the card and the position label always match.
- WordText.text = "{Deck[current].word}"
- MeaningText.text = ""
- Summary.text = "Word {current + 1} of {count(Deck)}"
```
