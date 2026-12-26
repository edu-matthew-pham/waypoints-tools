# App Sort the animals

- event text: 3
- size: phone
- variable score = 0

---

# Screen Sort

- Title: text "Sort the animals"; x: 24; y: 20; width: 342; height: 36
- Message: text "Which animals have a backbone?"; x: 24; y: 58; width: 342; height: 32
- Card: button "Frog"; x: 24; y: 104; width: 106; height: 44
  - behaviour Draggable; dropOn: Bin; missed: "back"; lineUp: yes
  - variable group = "backbone"
  - copy "Spider"; x: 142; y: 104; width: 106; height: 44; variable group: "none"
  - copy "Eagle"; x: 260; y: 104; width: 106; height: 44
  - copy "Octopus"; x: 24; y: 160; width: 106; height: 44; variable group: "none"
  - copy "Snake"; x: 142; y: 160; width: 106; height: 44
  - copy "Beetle"; x: 260; y: 160; width: 106; height: 44; variable group: "none"
- Label: text "Backbone"; x: 24; y: 226; width: 164; height: 32
  - copy "No backbone"; x: 202; y: 226; width: 164; height: 32
- Bin: container; x: 24; y: 262; width: 164; height: 220; gap: 8; align: start
  - variable group = "backbone"
  - copy; x: 202; y: 262; width: 164; height: 220; gap: 8; align: start; variable group: "none"

## Card dropped on Bin

### Card.group == Bin.group
- Card.text = "✓ {Card.text}"
- Card.Draggable.enabled = false
- score += 1
- Message.text = "Yes! {score} of 6 sorted."

### Else
- Message.text = "Not that box. Try the other one."

## Once while score == 6
- Message.text = "All sorted. Well done!"
