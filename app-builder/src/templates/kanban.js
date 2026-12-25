export default {
  id: 'kanban',
  title: 'Kanban Task Board',
  tier: 'data',
  blurb: 'Three filtered Cards columns (To do, Doing, Done) in equal Container columns bound to one remembered Tasks table.',
  tags: ['Cards', 'Container', 'Filter', 'Tables', 'Remember'],
  text: `# App Kanban Task Board

- event text: 3
- size: wide
- variable selectedIdx = -1
- table Tasks: title, status, priority, updated (remembered)

  | title | status | priority | updated |
  |---|---|---|---|
  | Sketch app wireframes | Done | High | 2026-12-14 |
  | Build home screen layout | Doing | High | 2026-12-15 |
  | Write test cases | To do | Medium | 2026-12-16 |
  | Record short demo clip | To do | Low | 2026-12-16 |
  | Share link with partner | To do | Medium | 2026-12-16 |

# Function MoveTask(rowIdx, nextStatus)
## rowIdx >= 0
- selectedIdx = rowIdx
- Tasks[rowIdx].status = nextStatus
- Tasks[rowIdx].updated = "{today()} {time()}"
- StatusMsg.text = "Moved '{Tasks[rowIdx].title}' to {nextStatus}."
- RefreshCounts()

# Function AddTask()
## TaskInput.text != ""
- Add row to Tasks: title = TaskInput.text, status = "To do", priority = PriorityPick.value, updated = "{today()} {time()}"
- TaskInput.text = ""
- StatusMsg.text = "Added to To do."
- RefreshCounts()

# Function RefreshCounts()
- TodoHead.text = "TO DO ({count(filter(Tasks, "status", "To do"))})"
- DoingHead.text = "DOING ({count(filter(Tasks, "status", "Doing"))})"
- DoneHead.text = "DONE ({count(filter(Tasks, "status", "Done"))})"

# Screen Board
- TopBar: container; x: 24; y: 14; width: 1152; height: 42; layout: "row"; gap: 12; padding: 0; align: center; border: no
- Title: text "Kanban Board"; width: 220; height: 36; in: TopBar
- TaskInput: text input ""; width: 380; height: 42; in: TopBar; fill: yes
- PriorityPick: dropdown; width: 150; height: 42; options: "High, Medium, Low"; value: "Medium"; in: TopBar
- AddBtn: button "+ Add task"; width: 148; height: 42; colour: "#2f6fdd"; in: TopBar
- DeleteBtn: button "Delete last clicked"; width: 162; height: 42; colour: "#e5484d"; in: TopBar
- ColumnsRow: container; x: 24; y: 72; width: 1152; height: 576; layout: "row"; gap: 16; padding: 0; border: no
- TodoCol: container; width: 368; height: 576; layout: "column"; gap: 10; padding: 12; in: ColumnsRow; fill: yes
- TodoHead: text "TO DO"; width: 344; height: 28; colour: "#2f6fdd"; in: TodoCol
- TodoCards: cards; width: 344; height: 510; shows: Tasks; titleField: "title"; bodyField: "priority"; layout: "stack"; in: TodoCol; fill: yes
- DoingCol: container; width: 368; height: 576; layout: "column"; gap: 10; padding: 12; in: ColumnsRow; fill: yes
- DoingHead: text "DOING"; width: 344; height: 28; colour: "#d97706"; in: DoingCol
- DoingCards: cards; width: 344; height: 510; shows: Tasks; titleField: "title"; bodyField: "priority"; layout: "stack"; in: DoingCol; fill: yes
- DoneCol: container; width: 368; height: 576; layout: "column"; gap: 10; padding: 12; in: ColumnsRow; fill: yes
- DoneHead: text "DONE"; width: 344; height: 28; colour: "#2fa36b"; in: DoneCol
- DoneCards: cards; width: 344; height: 510; shows: Tasks; titleField: "title"; bodyField: "priority"; layout: "stack"; in: DoneCol; fill: yes
- StatusMsg: text "Click a To do card to start it, a Doing card to finish it, or a Done card to move it back."; x: 24; y: 664; width: 1152; height: 36

## Screen starts
- Filter TodoCards by "status" == "To do"
- Filter DoingCards by "status" == "Doing"
- Filter DoneCards by "status" == "Done"
- RefreshCounts()

## AddBtn clicked
- AddTask()

## TaskInput submitted
- AddTask()

## TodoCards.item clicked
- MoveTask(rowIdx = indexOf(Tasks, TodoCards.clickedItem), nextStatus = "Doing")

## DoingCards.item clicked
- MoveTask(rowIdx = indexOf(Tasks, DoingCards.clickedItem), nextStatus = "Done")

## DoneCards.item clicked
- MoveTask(rowIdx = indexOf(Tasks, DoneCards.clickedItem), nextStatus = "To do")

## DeleteBtn clicked
### selectedIdx >= 0 and selectedIdx < count(Tasks)
- Remove Tasks[selectedIdx]
- selectedIdx = -1
- StatusMsg.text = "Task deleted."
- RefreshCounts()
`,
};
