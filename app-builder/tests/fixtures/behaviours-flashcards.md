# App French flashcards

- event text: 3
- size: phone

---

# Screen Cards

- Title: text "French words"; x: 24; y: 24; width: 342; height: 36
- Says: text "Tap a card to see the English."; x: 24; y: 60; width: 342; height: 32
- Card: button "le chat"; Flips.back: "the cat"; x: 24; y: 108; width: 163; height: 120
  - behaviour Flips
  - copy "le chien"; Flips.back: "the dog"; x: 203; y: 108; width: 163; height: 120
  - copy "la maison"; Flips.back: "the house"; x: 24; y: 244; width: 163; height: 120
  - copy "l’école"; Flips.back: "the school"; x: 203; y: 244; width: 163; height: 120
  - copy "le livre"; Flips.back: "the book"; x: 24; y: 380; width: 163; height: 120
  - copy "la pomme"; Flips.back: "the apple"; x: 203; y: 380; width: 163; height: 120
- TurnBack: button "Turn them all back"; x: 24; y: 524; width: 342; height: 48

## Card clicked
### Card.Flips.flipped == true
- Says.text = "{Card.text} means {Card.Flips.back}."
### Else
- Says.text = "What does {Card.text} mean?"

## TurnBack clicked
- Card.Flips.flipped = false
- Says.text = "Tap a card to see the English."
