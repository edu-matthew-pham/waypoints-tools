export default {
  id: 'kanban',
  title: 'Kanban Task Board',
  tier: 'data',
  blurb: 'Three filtered Cards columns (To do, Doing, Done) bound to one remembered Tasks table — click any card to advance its status.',
  tags: ['Cards', 'Filter', 'Tables', 'today()', 'Remember'],
  text: `# App Kanban Task Board
- size: wide
- variable selectedTitle = ""
- table Tasks: title, status, priority, updated (remembered)

  | title | status | priority | updated |
  |---|---|---|---|
  | Sketch app wireframes | Done | High | 2026-12-14 |
  | Build home screen layout | Doing | High | 2026-12-15 |
  | Write test cases | To do | Medium | 2026-12-16 |
  | Record short demo clip | To do | Low | 2026-12-16 |
  | Share link with partner | To do | Medium | 2026-12-16 |

# Function MoveTask(taskTitle, nextStatus)
## For each row in Tasks
### row.title == taskTitle
- Tasks[index].status = nextStatus
- Tasks[index].updated = "{today()} {time()}"
- StatusMsg.text = "Moved '{taskTitle}' to {nextStatus}."

# Function RefreshCounts()
- TodoHead.text = "TO DO ({count(filter(Tasks, "status", "To do"))})"
- DoingHead.text = "DOING ({count(filter(Tasks, "status", "Doing"))})"
- DoneHead.text = "DONE ({count(filter(Tasks, "status", "Done"))})"

# Screen Board
- Title: text "Kanban Board"; x: 24; y: 16; width: 260; height: 36
- TaskInput: text input ""; x: 300; y: 14; width: 380; height: 42
- PriorityPick: dropdown; x: 692; y: 14; width: 150; height: 42; options: "High, Medium, Low"; value: "Medium"
- AddBtn: button "+ Add task"; x: 854; y: 14; width: 148; height: 42; colour: "#2f6fdd"
- DeleteBtn: button "Delete last clicked"; x: 1014; y: 14; width: 162; height: 42; colour: "#e5484d"
- TodoHead: text "TO DO"; x: 24; y: 74; width: 368; height: 30; colour: "#2f6fdd"
- DoingHead: text "DOING"; x: 416; y: 74; width: 368; height: 30; colour: "#d97706"
- DoneHead: text "DONE"; x: 808; y: 74; width: 368; height: 30; colour: "#2fa36b"
- TodoCards: cards; x: 24; y: 112; width: 368; height: 536; shows: Tasks; titleField: "title"; bodyField: "priority"; layout: "stack"
- DoingCards: cards; x: 416; y: 112; width: 368; height: 536; shows: Tasks; titleField: "title"; bodyField: "priority"; layout: "stack"
- DoneCards: cards; x: 808; y: 112; width: 368; height: 536; shows: Tasks; titleField: "title"; bodyField: "priority"; layout: "stack"
- StatusMsg: text "Click a To do card to start it, a Doing card to finish it, or a Done card to move it back."; x: 24; y: 664; width: 1152; height: 36

## Screen starts
- Filter TodoCards: "status" == "To do"
- Filter DoingCards: "status" == "Doing"
- Filter DoneCards: "status" == "Done"
- RefreshCounts()

## AddBtn clicked
### TaskInput.text != ""
- Add row to Tasks: title = TaskInput.text, status = "To do", priority = PriorityPick.value, updated = "{today()} {time()}"
- TaskInput.text = ""
- StatusMsg.text = "Added to To do."
- RefreshCounts()

## Enter in TaskInput
### TaskInput.text != ""
- Add row to Tasks: title = TaskInput.text, status = "To do", priority = PriorityPick.value, updated = "{today()} {time()}"
- TaskInput.text = ""
- StatusMsg.text = "Added to To do."
- RefreshCounts()

## TodoCards item clicked
- selectedTitle = TodoCards.clickedItem.title
- MoveTask(taskTitle = selectedTitle, nextStatus = "Doing")
- RefreshCounts()

## DoingCards item clicked
- selectedTitle = DoingCards.clickedItem.title
- MoveTask(taskTitle = selectedTitle, nextStatus = "Done")
- RefreshCounts()

## DoneCards item clicked
- selectedTitle = DoneCards.clickedItem.title
- MoveTask(taskTitle = selectedTitle, nextStatus = "To do")
- RefreshCounts()

## DeleteBtn clicked
### selectedTitle != ""
#### For each row in Tasks
##### row.title == selectedTitle
- Remove Tasks[index]
- selectedTitle = ""
- StatusMsg.text = "Task deleted."
#### Always
- RefreshCounts()
`,
};
