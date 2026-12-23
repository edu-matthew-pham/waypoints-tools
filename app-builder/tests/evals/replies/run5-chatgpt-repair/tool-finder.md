```markdown
# App Tool finder

- size: web
- theme: light
- variable selectedJob = "Home repairs"
- variable borrowCount = 0
- variable borrowMessage = "Choose a tool to add it to your list. Maximum three tools."
- list BorrowList = []
- list VisibleTools = ["Hammer", "Screwdriver", "Spanner"]

- table Tools: name, job

  | name | job |
  |---|---|
  | Hammer | Home repairs |
  | Screwdriver | Home repairs |
  | Spanner | Home repairs |
  | Garden spade | Gardening |
  | Pruners | Gardening |
  | Hand trowel | Gardening |
  | Paint roller | Painting |
  | Paint brush | Painting |
  | Paint tray | Painting |

---

# Screen Finder

- Main: container; x: 16; y: 16; width: 768; height: 568; layout: "column"; gap: 12; padding: 16; scroll: yes; colour: "#F3F7F1"
- JobTitle: text "Choose your job"; width: 720; height: 32; in: Main
- JobPick: dropdown; width: 720; height: 44; options: "Home repairs, Gardening, Painting"; value: "Home repairs"; in: Main
- ToolTitle: text "Tools for this job"; width: 720; height: 30; in: Main
- ToolCards: cards; width: 720; height: 190; shows: Tools; titleField: "name"; bodyField: "job"; layout: "stack"; cols: 3; in: Main
- BorrowTitle: text "Your borrow list (0 of 3)"; width: 720; height: 30; in: Main
- BorrowItems: list; width: 720; height: 90; shows: BorrowList; in: Main
- Message: text "Choose a tool to add to your list. Maximum three tools."; width: 720; height: 38; in: Main
- ClearBtn: button "Clear borrow list"; width: 180; height: 42; colour: "#426B4A"; in: Main

// Show only tools matching the initially selected job.
## Screen starts
- Filter ToolCards: "job" == JobPick.value
- BorrowTitle.text = "Your borrow list (0 of 3)"

// Update the available tools when the neighbour chooses another job.
## JobPick changed
- selectedJob = JobPick.value
- Filter ToolCards: "job" == JobPick.value

// Add a selected tool while preventing duplicates and enforcing the three-tool limit.
## ToolCards item clicked
### BorrowList contains ToolCards.clickedItem
- Message.text = "That tool is already on your list."
### Else
#### borrowCount == 3
- Message.text = "Your list is full. Remove a tool before adding another."
#### Else
- Add ToolCards.clickedItem to BorrowList
- borrowCount += 1
- BorrowTitle.text = "Your borrow list ({borrowCount} of 3)"
- Message.text = "Added to your borrow list."

// Let neighbours clear their selection and start again.
## ClearBtn clicked
- Clear BorrowList
- borrowCount = 0
- BorrowTitle.text = "Your borrow list (0 of 3)"
- Message.text = "Your list is clear. Choose a tool to get started."
```
