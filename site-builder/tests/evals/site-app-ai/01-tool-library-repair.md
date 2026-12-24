Fixed by removing the stray duplicate `ActionRow` line that referenced `ActionRowParent`. Here is the full corrected Event Text:

```markdown
# App Tool Borrow List

- size: web
- theme: warm
- table Tools: name, category, status, borrower (remembered)

  | name | category | status | borrower |
  |---|---|---|---|
  | Cordless drill | Power tools | Available | - |
  | Claw hammer | Hand tools | Available | - |
  | Hedge trimmer | Garden | Borrowed | Priya (No. 6) |
  | Extension ladder | Home | Available | - |
  | Orbital sander | Power tools | Borrowed | Sam (No. 19) |
  | Secateurs | Garden | Available | - |
  | Spirit level | Hand tools | Available | - |
  | Pressure washer | Garden | Available | - |

- variable selectedRow = -1
- variable availableCount = 0

---

# Screen Home

- Root: container; x: 16; y: 12; width: 768; height: 576; layout: "column"; gap: 10; padding: 12; scroll: yes
- TitleText: text "Street Tool Borrow List"; width: 740; height: 30; in: Root
- SummaryText: text ""; width: 740; height: 24; in: Root
- FilterRow: container; width: 740; height: 74; layout: "row"; gap: 12; in: Root
- SearchCol: container; width: 460; height: 68; layout: "column"; gap: 4; scroll: yes; in: FilterRow
- SearchLabel: text "Search tools by name"; width: 450; height: 22; in: SearchCol
- SearchIn: text input; width: 450; height: 38; in: SearchCol
- StatusCol: container; width: 260; height: 68; layout: "column"; gap: 4; scroll: yes; in: FilterRow
- StatusLabel: text "Filter by status"; width: 250; height: 22; in: StatusCol
- StatusPick: dropdown; width: 250; height: 38; options: "All, Available, Borrowed"; value: "All"; in: StatusCol
- ToolTable: table; width: 740; height: 210; shows: Tools; columns: "name, category, status, borrower"; in: Root
- ActionBox: container; width: 740; height: 164; layout: "column"; gap: 8; padding: 10; border: yes; scroll: yes; in: Root
- SelectedText: text "Click a tool in the table above to borrow or return it."; width: 716; height: 24; in: ActionBox
- NameLabel: text "Your name and house number (needed to borrow)"; width: 716; height: 22; in: ActionBox
- ActionRow: container; width: 716; height: 44; layout: "row"; gap: 10; in: ActionBox
- BorrowerIn: text input; width: 390; height: 38; in: ActionRow
- BorrowBtn: button "Borrow tool"; width: 150; height: 38; in: ActionRow
- ReturnBtn: button "Return tool"; width: 150; height: 38; in: ActionRow
- FeedbackText: text ""; width: 716; height: 24; in: ActionBox

// Show how many tools are available when the app opens.
## Screen starts
- UpdateSummary()

// Filter the table live as neighbours type a tool name.
## SearchIn.text changes
- Filter ToolTable: "name" contains SearchIn.text

// Filter by availability, or show all tools again.
## StatusPick changed
### StatusPick.value == "All"
- Filter ToolTable: "status" == ""
### Else
- Filter ToolTable: "status" == StatusPick.value

// Remember which tool row was clicked so Borrow and Return act on the right tool even when filtered.
## ToolTable item clicked
- selectedRow = indexOf(Tools, ToolTable.clickedItem)
- FeedbackText.text = ""
### Tools[selectedRow].status == "Available"
- SelectedText.text = "Selected: {Tools[selectedRow].name} (Available)"
### Else
- SelectedText.text = "Selected: {Tools[selectedRow].name} (Borrowed by {Tools[selectedRow].borrower})"

// Borrow the selected tool if it is available and the neighbour entered their details.
## BorrowBtn clicked
### selectedRow < 0
- FeedbackText.text = "Click a tool in the table first."
### Else if Tools[selectedRow].status == "Borrowed"
- FeedbackText.text = "{Tools[selectedRow].name} is already borrowed by {Tools[selectedRow].borrower}."
### Else if BorrowerIn.text == ""
- FeedbackText.text = "Type your name and house number before borrowing."
### Else
- Tools[selectedRow].status = "Borrowed"
- Tools[selectedRow].borrower = BorrowerIn.text
- SelectedText.text = "Selected: {Tools[selectedRow].name} (Borrowed by {BorrowerIn.text})"
- FeedbackText.text = "Marked {Tools[selectedRow].name} as borrowed by {BorrowerIn.text}."
- BorrowerIn.text = ""
- UpdateSummary()

// Return the selected tool so other neighbours can borrow it.
## ReturnBtn clicked
### selectedRow < 0
- FeedbackText.text = "Click a tool in the table first."
### Else if Tools[selectedRow].status == "Available"
- FeedbackText.text = "{Tools[selectedRow].name} is already available."
### Else
- Tools[selectedRow].status = "Available"
- Tools[selectedRow].borrower = "-"
- SelectedText.text = "Selected: {Tools[selectedRow].name} (Available)"
- FeedbackText.text = "Returned {Tools[selectedRow].name}. Thanks for bringing it back!"
- UpdateSummary()

# Function UpdateSummary()

// Count how many tools are currently available and update the summary line.
- availableCount = 0
## For each row in Tools
### row.status == "Available"
- availableCount += 1
## Always
- SummaryText.text = "{availableCount} of {count(Tools)} tools available right now"
```
