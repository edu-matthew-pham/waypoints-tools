# App French pairs

- event text: 3
- size: phone
- list Words = ["le chien","the dog","la maison","the house","le livre","the book"]
- list Pairs = ["le chien = the dog","la maison = the house","le livre = the book"]
- variable turned = 0
- variable first = ""
- variable found = 0

---

# Function KeepOpen()

## Card.Flips.flipped == true
- Card.kept = true

---

# Function TurnBack()

## Card.kept == false
- Card.Flips.flipped = false

---

# Screen Pairs

- Title: text "Find the pairs"; x: 24; y: 24; width: 342; height: 36
- Says: text "Turn over two cards that mean the same."; x: 24; y: 64; width: 342; height: 60
- Card: button "?"; x: 24; y: 150; width: 108; height: 108
  - behaviour Flips; onTap: no
  - variable place = 0
  - variable kept = false
  - copy "?"; x: 141; y: 150; width: 108; height: 108; variable place: 1
  - copy "?"; x: 258; y: 150; width: 108; height: 108; variable place: 2
  - copy "?"; x: 24; y: 266; width: 108; height: 108; variable place: 3
  - copy "?"; x: 141; y: 266; width: 108; height: 108; variable place: 4
  - copy "?"; x: 258; y: 266; width: 108; height: 108; variable place: 5

## Screen starts
- Shuffle Words
- Card.Flips.back = Words[Card.place]

## Card clicked
### turned < 2 and Card.Flips.flipped == false
- Card.Flips.flipped = true
- turned += 1
#### turned == 1
- first = Card.Flips.back
#### Else
##### Pairs contains "{first} = {Card.Flips.back}" or Pairs contains "{Card.Flips.back} = {first}"
- found += 1
- turned = 0
- KeepOpen()
- Says.text = if(found == 3, "You found all the pairs!", "{first} and {Card.Flips.back} are a pair.")
##### Else
- Says.text = "{first} and {Card.Flips.back} aren’t a pair."
###### After 1.5 seconds
- turned = 0
- TurnBack()
