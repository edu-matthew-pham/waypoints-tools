```text
# Site Green Street Tool Library
- style: Clean
- colours: Forest

# Page Home
- title: Green Street Tool Library
- Hero
  - Heading 1: Borrow a tool. Lend a hand.
  - Paragraph: Welcome to our neighbourhood tool library. Share useful tools with local neighbours, save money and avoid buying things you only need once. Borrowing is free.
  - Image tools: A hammer, a screwdriver and a spanner on a board, above a ruler
  - Button to #tool-finder: Find a tool to borrow
- Heading 2, id tools: Tools for sharing
- Paragraph: From quick household fixes to garden projects, our neighbours share tools to help everyone get the job done.
- Card row
  - Card
    - Heading 3: Fix and build
    - Paragraph: Hammers, screwdrivers, spanners and measuring tapes for home repairs and DIY.
  - Card
    - Heading 3: Garden jobs
    - Paragraph: Pruners, garden spades and hand tools for keeping outdoor spaces tidy.
  - Card
    - Heading 3: Paint and decorate
    - Paragraph: Rollers, paint brushes and other handy gear for a fresh coat of paint.
- Heading 2, id opening: When we're open
- Row
  - Column
    - Paragraph: **Saturday, 9 am–12 pm**
    - Paragraph: Visit our neighbourhood collection point at the community hall.
  - Column
    - Paragraph: Borrowing is free. Return tools clean and in good condition so the next neighbour can use them.
- Heading 2, id joining: How to join
- List, numbers
  - Come along during our Saturday opening hours.
  - Meet a neighbour from the tool library team.
  - Ask to join the borrowing list.
  - Choose a tool, agree on its return and enjoy your project.
- Heading 2, id tool-finder: Find the right tool
- Paragraph: Choose the kind of job you're doing and discover tools that can help.
- App tool-finder: Choose a job, explore suitable tools and add up to three to your borrow list.
- Footer
  - Paragraph: Green Street Tool Library | Free tools, shared by neighbours. Please return borrowed tools in good condition.
```

```markdown
# App Tool finder

- size: web
- theme: light
- variable selectedJob = "Home repairs"
- variable borrowCount = 0
- variable borrowMessage = "Choose a tool to add it to your list. Maximum three tools."
- list BorrowList = []
- list HomeTools = ["Hammer", "Screwdriver", "Spanner"]
- list GardenTools = ["Garden spade", "Pruners", "Hand trowel"]
- list PaintTools = ["Paint roller", "Paint brush", "Paint tray"]

---

# Screen Finder

- Main: container; x: 16; y: 16; width: 768; height: 568; layout: "column"; gap: 12; padding: 16; scroll: yes; colour: "#F3F7F1"
- JobTitle: text "Choose your job"; width: 720; height: 32; in: Main
- JobPick: dropdown; width: 720; height: 44; options: "Home repairs, Gardening, Painting"; value: "Home repairs"; in: Main
- ToolTitle: text "Tools for this job"; width: 720; height: 30; in: Main
- ToolCards: cards; width: 720; height: 190; shows: HomeTools; titleField: ""; layout: "stack"; cols: 3; in: Main
- BorrowTitle: text "Your borrow list (0 of 3)"; width: 720; height: 30; in: Main
- BorrowItems: list; width: 720; height: 90; shows: BorrowList; in: Main
- Message: text "Choose a tool to add it to your list. Maximum three tools."; width: 720; height: 38; in: Main
- ClearBtn: button "Clear borrow list"; width: 180; height: 42; colour: "#426B4A"; in: Main

// Display the tools that match the selected job.
## Screen starts
- ToolCards.shows = HomeTools
- BorrowTitle.text = "Your borrow list (0 of 3)"

// Change the available tools when the job changes.
## JobPick changed
- selectedJob = JobPick.value
### selectedJob == "Home repairs"
- ToolCards.shows = HomeTools
### Else if selectedJob == "Gardening"
- ToolCards.shows = GardenTools
### Else
- ToolCards.shows = PaintTools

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

// Let neighbours start a fresh selection.
## ClearBtn clicked
- Clear BorrowList
- borrowCount = 0
- BorrowTitle.text = "Your borrow list (0 of 3)"
- Message.text = "Your list is clear. Choose a tool to get started."
```
