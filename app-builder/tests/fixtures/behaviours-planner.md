# App Weekly planner

- event text: 3
- size: phone
- list Days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
- list Times = ["before school", "at lunch", "after school"]

---

# Screen Plan

- Hint: text "Choose a task, then move it to a time."; x: 20; y: 16; width: 350; height: 32
- Time: text "Before"; x: 72; y: 56; width: 98; height: 24
  - copy "Lunch"; x: 170; y: 56; width: 98; height: 24
  - copy "After"; x: 268; y: 56; width: 98; height: 24
- Day: text "Mon"; x: 20; y: 98; width: 48; height: 24
  - copy "Tue"; x: 20; y: 154; width: 48; height: 24
  - copy "Wed"; x: 20; y: 210; width: 48; height: 24
  - copy "Thu"; x: 20; y: 266; width: 48; height: 24
  - copy "Fri"; x: 20; y: 322; width: 48; height: 24
- Week: box; x: 72; y: 82; width: 294; height: 280; colour: "#e8edf5"
- Line: box; x: 72; y: 137; width: 294; height: 2; colour: "#ffffff"
  - copy; x: 72; y: 193; width: 294; height: 2; colour: "#ffffff"
  - copy; x: 72; y: 249; width: 294; height: 2; colour: "#ffffff"
  - copy; x: 72; y: 305; width: 294; height: 2; colour: "#ffffff"
  - copy; x: 169; y: 82; width: 2; height: 280; colour: "#ffffff"
  - copy; x: 267; y: 82; width: 2; height: 280; colour: "#ffffff"
- Task: button "Maths"; x: 76; y: 378; width: 90; height: 46
  - behaviour OneChosen; among: copies; firstChosen: yes
  - behaviour MovesWithKeys; keys: "both"; directions: "all"; speed: 300; showArrows: yes
  - behaviour Draggable; dropOn: anywhere
  - behaviour SnapsToGrid; within: Week; width: 98; height: 56
  - behaviour StaysInside; within: screen
  - copy "English"; x: 174; y: 378; width: 90; height: 46
  - copy "Science"; x: 272; y: 378; width: 90; height: 46
  - copy "Reading"; x: 76; y: 430; width: 90; height: 46
- Says: text ""; x: 200; y: 520; width: 170; height: 80
- Reset: button "Start again"; x: 200; y: 620; width: 166; height: 48

## Screen starts
- MoveChosen()

## Task clicked
- MoveChosen()

## Task dropped
- Task.OneChosen.chosen = true
- MoveChosen()

## Every tick
### Task.OneChosen.chosen == true
#### Task.SnapsToGrid.column >= 0
- Says.text = "{Task.text}: {Days[Task.SnapsToGrid.row]} {Times[Task.SnapsToGrid.column]}"
#### Else
- Says.text = "{Task.text} isn’t planned yet."

## Reset clicked
- Go to Plan

---

# Function MoveChosen()

- Task.MovesWithKeys.enabled = false

## Task.OneChosen.chosen == true
- Task.MovesWithKeys.enabled = true
