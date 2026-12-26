# App Room planner

- event text: 3
- size: phone

---

# Screen Plan

- Hint: text "Choose a table, then move it."; x: 24; y: 20; width: 342; height: 36
- Room: box; x: 24; y: 68; width: 342; height: 400; colour: "#e8edf5"
- Board: box; x: 105; y: 76; width: 180; height: 12; colour: "#64748b"
- Desk: button "Table 1"; x: 44; y: 130; width: 110; height: 60
  - behaviour OneChosen; among: copies; firstChosen: yes
  - behaviour MovesWithKeys; keys: "both"; directions: "all"; speed: 120; touchArrows: yes
  - behaviour StaysInside; within: Room
  - copy "Table 2"; x: 236; y: 130; width: 110; height: 60
  - copy "Table 3"; x: 44; y: 250; width: 110; height: 60
  - copy "Table 4"; x: 236; y: 250; width: 110; height: 60
- Reset: button "Start again"; x: 206; y: 500; width: 160; height: 52

## Screen starts
- MoveChosen()

## Desk clicked
- MoveChosen()

## Reset clicked
- Go to Plan

---

# Function MoveChosen()

- Desk.MovesWithKeys.enabled = false

## Desk.OneChosen.chosen == true
- Desk.MovesWithKeys.enabled = true
