**Logic overview**
- The Home screen starts with the current word and keeps the meaning hidden until Reveal.
- Next advances the index and wraps to the first card after the last one.
- Manage adds complete word and meaning pairs to the same Deck used on Home.

```markdown
# App Vocabulary Cards
- variable CardIndex = 0
- table Deck: word, meaning
  | word | meaning |
  | --- | --- |
  | orbit | To travel around another object |
  | habitat | The place where an organism lives |

# Screen Home
- Quiz: container; x: 24; y: 24; width: 520; height: 410; layout: "column"; gap: 12; padding: 16
- Word: text; width: 460; height: 58; in: Quiz
- Meaning: text; width: 460; height: 58; in: Quiz
- Reveal: button "Reveal"; width: 460; height: 44; in: Quiz
- Next: button "Next"; width: 460; height: 44; in: Quiz
- Manage: button "Manage words"; width: 460; height: 44; in: Quiz

// Give the learner a chance to recall the meaning before seeing it.
## Screen starts
- Word.text = Deck[CardIndex].word
- Meaning.text = ""

## Reveal clicked
- Meaning.text = Deck[CardIndex].meaning

// Return to the first card rather than reaching past the end of the deck.
## Next clicked
- CardIndex = (CardIndex + 1) % count(Deck)
- Word.text = Deck[CardIndex].word
- Meaning.text = ""

## Manage clicked
- Go to Manage

# Screen Manage
- Editor: container; x: 24; y: 24; width: 520; height: 390; layout: "column"; gap: 12; padding: 16
- WordInput: text input; width: 460; height: 44; in: Editor
- MeaningInput: text input; width: 460; height: 44; in: Editor
- SaveWord: button "Add word"; width: 460; height: 44; in: Editor
- Feedback: text "Enter a word and its meaning."; width: 460; height: 56; in: Editor
- Back: button "Back to quiz"; width: 460; height: 44; in: Editor

// Only add complete cards so Reveal always has a meaning to show.
## SaveWord clicked
### WordInput.text == "" or MeaningInput.text == ""
- Feedback.text = "Enter a word and its meaning."
### Else
- Add row to Deck: word = WordInput.text, meaning = MeaningInput.text
- WordInput.text = ""
- MeaningInput.text = ""
- Feedback.text = "Card added."

## Back clicked
- Go to Home
```
