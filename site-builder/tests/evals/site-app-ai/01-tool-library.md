- **What visitors see first:** A single-page site in the Clean style and Forest colours that opens with a short welcome and a button straight to the borrow list, followed by opening times and how borrowing works so neighbours get the essentials right away.
- **What the page covers:** One Home page holds everything neighbours need—when the shed is open, the three-step borrowing rules, the interactive borrow list, a quick look at the kinds of tools on offer, and answers to two common questions.
- **How the app works:** Typing in the search box filters the `Tools` table by name, and the status dropdown filters by `All`, `Available`, or `Borrowed`. Clicking a row stores its index in `selectedRow` and shows its details; clicking **Borrow tool** checks that a tool is selected, currently `Available`, and has a name/house number entered, then marks it `Borrowed`, saves the borrower, and updates `availableCount` in the summary line via `UpdateSummary()`. Clicking **Return tool** resets a `Borrowed` tool back to `Available` and `-`, and updates the summary.
- **Everything made up (please check and change to match your street):** Street name and shed address (Wattle Street, the green shed at 14 Wattle Street), opening hours (Saturdays 9 am to 11 am, Wednesdays 5:30 pm to 6:30 pm), 7-day loan period, contact email (`hello@wattlestreettools.example`), and the 8 sample tools and 2 sample borrowers (`Priya (No. 6)` and `Sam (No. 19)`).

Prompt: App Builder 2.10.0

```text
# Site Wattle Street Tool Library
- style: Clean
- colours: Forest

# Page Home
- title: Wattle Street Tool Library
- Hero
  - Heading 1: Borrow tools for free on Wattle Street
  - Paragraph: Why buy a drill or hedge trimmer you only use twice a year? Our street tool library lends everyday tools to Wattle Street neighbours at no cost.
  - Button to #borrow-list: Check the borrow list
- Row
  - Column
    - Heading 2: When we’re open
    - List
      - Saturdays, 9 am to 11 am
      - Wednesdays, 5:30 pm to 6:30 pm
      - Find us at the green shed behind 14 Wattle Street
  - Column
    - Heading 2: How borrowing works
    - List, numbers
      - Check the borrow list below to see what is available.
      - Drop by during open hours—no fee, just give your name and house number.
      - Bring the tool back clean within seven days so the next neighbour can use it.
- Heading 2, id borrow-list: Borrow list
- Paragraph: Search by tool name or filter by status, then click a row to borrow an available tool or mark a borrowed one as returned.
- App tool-borrow-list: Search, borrow and return street tools
- Heading 2: What we lend
- Card row
  - Card
    - Image tools: A hammer, a screwdriver and a spanner on a board, above a ruler
    - Heading 3: Hand and power tools
    - Paragraph: Cordless drills, orbital sanders, hammers, spanners and screwdriver sets for weekend jobs.
  - Card
    - Image plant: A plant in a pot
    - Heading 3: Garden gear
    - Paragraph: Hedge trimmers, secateurs, pressure washers and rakes to keep your yard tidy.
  - Card
    - Image desk: An open notebook, a pencil and a mug on a wooden desk
    - Heading 3: Home and repair kit
    - Paragraph: Extension ladders, spirit levels and basic repair gear for odd jobs around the house.
- Heading 2: Common questions
- Show more: What if a tool breaks while I’m using it?
  - Paragraph: Normal wear and tear happens. Just let us know when you bring it back so we can repair or replace it before the next person borrows it.
- Show more: Can I donate a spare tool?
  - Paragraph: Yes—clean, working tools are always welcome. Bring them along during open hours or email [hello@wattlestreettools.example](mailto:hello@wattlestreettools.example).
- Footer
  - Paragraph: Run by neighbours on Wattle Street. Questions or tool donations? Email [hello@wattlestreettools.example](mailto:hello@wattlestreettools.example) or drop by the shed on Saturday morning.
```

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
- ActionRow: container; width: 716; height: 44; layout: "row"; gap: 10; in: ActionRowParent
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

**Photos that would help:** A real photo of the shed or tool wall on your street (so neighbours know where to go) and one or two photos of your actual tool shelves would make the "What we lend" cards feel more local than the built-in drawings.

**Testing note:** I could not run the App Builder checker or browser tests from this chat, so please paste the Event Text into App Builder to test searching, filtering, borrowing, and returning.
