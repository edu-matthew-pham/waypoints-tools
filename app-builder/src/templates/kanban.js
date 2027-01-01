export default {
  id: 'kanban',
  title: 'Kanban Task Board',
  tier: 'data',
  also: 'work',
  blurb: 'Three filtered Cards columns (To do, Doing, Done) in equal Container columns bound to one remembered tasks table.',
  tags: ['Cards', 'Container', 'Filter', 'Tables', 'Remember'],
  text: `# App Kanban Task Board

- event text: 3
- rearrange on phones: on
- size: wide
- variable selectedIdx = -1
- table tasks: title, status, priority, updated (remembered)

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
- tasks[rowIdx].status = nextStatus
- tasks[rowIdx].updated = "{today()} {time()}"
- StatusMessage.text = "Moved '{tasks[rowIdx].title}' to {nextStatus}."
- RefreshCounts()

# Function AddTask()
## TaskInput.text != ""
- Add row to tasks: title = TaskInput.text, status = "To do", priority = PriorityPicker.value, updated = "{today()} {time()}"
- TaskInput.text = ""
- StatusMessage.text = "Added to To do."
- RefreshCounts()

# Function RefreshCounts()
- TodoHeading.text = "TO DO ({count(filter(tasks, "status", "To do"))})"
- DoingHeading.text = "DOING ({count(filter(tasks, "status", "Doing"))})"
- DoneHeading.text = "DONE ({count(filter(tasks, "status", "Done"))})"

# Screen Board
- TopBar: container; x: 24; y: 10; width: 1152; height: 62; layout: "row"; gap: 12; padding: 0; align: end; border: no
- Title: text "Kanban Board"; width: 220; height: 36; in: TopBar
- TaskInput: text input; label: "New task"; width: 380; height: 62; in: TopBar; fill: yes
- PriorityPicker: dropdown; width: 150; height: 42; options: "High, Medium, Low"; value: "Medium"; in: TopBar
- AddButton: button "+ Add task"; width: 148; height: 42; colour: "#2f6fdd"; in: TopBar
- DeleteButton: button "Delete last clicked"; width: 162; height: 42; colour: "#e5484d"; in: TopBar
- ColumnsRow: container; x: 24; y: 84; width: 1152; height: 564; layout: "row"; gap: 16; padding: 0; border: no
- TodoColumn: container; width: 368; height: 576; layout: "column"; gap: 10; padding: 12; in: ColumnsRow; fill: yes
- TodoHeading: text "TO DO"; width: 344; height: 28; colour: "#2f6fdd"; in: TodoColumn
- TodoCards: cards; width: 344; height: 510; shows: tasks; titleField: "title"; bodyField: "priority"; layout: "stack"; in: TodoColumn; fill: yes
- DoingColumn: container; width: 368; height: 576; layout: "column"; gap: 10; padding: 12; in: ColumnsRow; fill: yes
- DoingHeading: text "DOING"; width: 344; height: 28; colour: "#d97706"; in: DoingColumn
- DoingCards: cards; width: 344; height: 510; shows: tasks; titleField: "title"; bodyField: "priority"; layout: "stack"; in: DoingColumn; fill: yes
- DoneColumn: container; width: 368; height: 576; layout: "column"; gap: 10; padding: 12; in: ColumnsRow; fill: yes
- DoneHeading: text "DONE"; width: 344; height: 28; colour: "#2fa36b"; in: DoneColumn
- DoneCards: cards; width: 344; height: 510; shows: tasks; titleField: "title"; bodyField: "priority"; layout: "stack"; in: DoneColumn; fill: yes
- StatusMessage: text "Click a To do card to start it, a Doing card to finish it, or a Done card to move it back."; x: 24; y: 664; width: 1152; height: 36

## Screen starts
- Filter TodoCards by "status" == "To do"
- Filter DoingCards by "status" == "Doing"
- Filter DoneCards by "status" == "Done"
- RefreshCounts()

## AddButton clicked
- AddTask()

## TaskInput submitted
- AddTask()

## TodoCards.item clicked
- MoveTask(rowIdx = indexOf(tasks, TodoCards.clickedItem), nextStatus = "Doing")

## DoingCards.item clicked
- MoveTask(rowIdx = indexOf(tasks, DoingCards.clickedItem), nextStatus = "Done")

## DoneCards.item clicked
- MoveTask(rowIdx = indexOf(tasks, DoneCards.clickedItem), nextStatus = "To do")

## DeleteButton clicked
### selectedIdx >= 0 and selectedIdx < count(tasks)
- Remove tasks[selectedIdx]
- selectedIdx = -1
- StatusMessage.text = "Task deleted."
- RefreshCounts()
`,
};
