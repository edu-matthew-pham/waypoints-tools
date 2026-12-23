**Logic overview**

- **Start:** when Home opens, the word at position `current` in `Deck` appears on screen.
- **Reveal:** the Reveal meaning button shows that row's meaning under the word. The meaning stays blank until it is pressed.
- **Next:** adds one to `current`, going back to row 0 after the last word. It then clears the meaning and shows the new word.
- **Manage:** the Manage words button opens the Manage screen. Add to deck checks both boxes. If either is empty it shows a message; otherwise it adds a row to `Deck` (remembered in the browser), clears both boxes and confirms. Back to flashcards returns Home, where the same word is still showing, because nothing on Manage changes it.

Prompt: App Builder 2.9.5

```markdown
# App Vocab Flashcards

- size: web
- theme: light
- table Deck: word, meaning (remembered)

  | word | meaning |
  |---|---|
  | reluctant | unwilling or hesitant |
  | ambiguous | open to more than one meaning |
  | diligent | careful and hard-working |
  | candid | honest and direct |

- variable current = 0

---

# Screen Home

- Nav: container; x: 0; y: 0; width: 800; height: 600; layout: "column"; gap: 16; padding: 24; align: stretch; scroll: yes
- Title: text "Vocab flashcards"; width: 752; height: 40; in: Nav
- WordShow: text ""; width: 752; height: 80; in: Nav
- MeaningShow: text ""; width: 752; height: 60; in: Nav
- RevealBtn: button "Reveal meaning"; width: 752; height: 46; in: Nav
- NextBtn: button "Next word"; width: 752; height: 46; in: Nav
- ManageBtn: button "Manage words"; width: 752; height: 46; in: Nav

// Show the first word as soon as the screen opens.
## Screen starts
- WordShow.text = "{Deck[current].word}"

// Reveal the meaning of the word that is showing.
## RevealBtn clicked
- MeaningShow.text = "{Deck[current].meaning}"

// Move to the next word, going back to the first after the last, then clear the old meaning.
## NextBtn clicked
- current = if(current + 1 >= count(Deck), 0, current + 1)
- MeaningShow.text = ""
- WordShow.text = "{Deck[current].word}"

// Open the Manage screen to add words.
## ManageBtn clicked
- Go to Manage

---

# Screen Manage

- ManageNav: container; x: 0; y: 0; width: 800; height: 600; layout: "column"; gap: 12; padding: 24; align: stretch; scroll: yes
- ManageTitle: text "Add a word to the deck"; width: 752; height: 40; in: ManageNav
- WordLabel: text "New word"; width: 752; height: 24; in: ManageNav
- WordIn: text input; width: 752; height: 42; in: ManageNav
- MeanLabel: text "Meaning"; width: 752; height: 24; in: ManageNav
- MeanIn: text input; width: 752; height: 42; in: ManageNav
- AddBtn: button "Add to deck"; width: 752; height: 46; in: ManageNav
- Msg: text ""; width: 752; height: 28; in: ManageNav
- BackBtn: button "Back to flashcards"; width: 752; height: 46; in: ManageNav

// Only add a word when both boxes are filled; otherwise say what is missing.
## AddBtn clicked
### WordIn.text == "" or MeanIn.text == ""
- Msg.text = "Type a word and its meaning"
### Else
- Add row to Deck: word = WordIn.text, meaning = MeanIn.text
- Msg.text = "Added {WordIn.text} to the deck"
- WordIn.text = ""
- MeanIn.text = ""

// Return to the flashcards. The word there is unchanged, so nothing else needs updating.
## BackBtn clicked
- Go to Home
```

No extensions are used, and there is no Embed, picture or sound, so the app stays fully editable and shareable as a `#play=` link.

I could not run any tests. This chat has no browser JavaScript and no Node.js, so I did not use `AppBuilder.agent` or `checker.mjs`, and I have not checked that the text reads in App Builder. Please paste it in and check it there. The parts to look at first are the `if(...)` in NextBtn, the `or` condition in AddBtn, and the `Add row to Deck` line.
