```markdown
# App Classroom Book Swap

- size: web
- theme: light

- table Books: title, broughtBy, condition, claimedBy (remembered)

  | title | broughtBy | condition | claimedBy |
  |---|---|---|---|
  | The Wild Robot | Mia | Like new | |
  | Charlotte's Web | Noah | Good | |
  | Harry Potter and the Philosopher's Stone | Ava | Worn | |
  | Wonder | Leo | Like new | |
  | Matilda | Sophie | Good | |

- variable FreeCount = 0

---

# Screen BookSwap

- Main: container; x: 16; y: 16; width: 768; height: 568; layout: "column"; gap: 10; padding: 14; align: stretch; scroll: yes; colour: "#F5F7FB"
- Heading: text "CLASSROOM BOOK SWAP"; width: 730; height: 38; in: Main
- Intro: text "Share a story. Find your next favourite book."; width: 730; height: 26; in: Main
- FreeTotal: text "Free books: 0"; width: 730; height: 34; in: Main
- Nav: tabs; width: 730; height: 460; tabs: "Browse Books, Add a Book"; value: "Browse Books"; layout: "column"; gap: 10; padding: 12; scroll: yes; in: Main

- BrowsePanel: container; width: 700; height: 420; layout: "column"; gap: 8; padding: 8; scroll: yes; in: Nav; tab: "Browse Books"
- SearchLabel: text "Search by book title"; width: 670; height: 24; in: BrowsePanel
- SearchIn: text input; width: 670; height: 40; in: BrowsePanel
- ConditionLabel: text "Filter by condition"; width: 670; height: 24; in: BrowsePanel
- ConditionPick: dropdown; width: 670; height: 40; options: "All, Like new, Good, Worn"; value: "All"; in: BrowsePanel
- BookHelp: text "Select a book below to claim it or release an existing claim."; width: 670; height: 28; in: BrowsePanel
- BookCards: cards; width: 670; height: 220; shows: Books; titleField: "title"; bodyField: "broughtBy"; layout: "stack"; cols: 1; in: BrowsePanel
- ClaimLabel: text "Your name to claim or release a book"; width: 670; height: 24; in: BrowsePanel
- ClaimName: text input; width: 670; height: 40; in: BrowsePanel
- ClaimBtn: button "Claim selected book"; width: 670; height: 42; in: BrowsePanel
- ReleaseBtn: button "Release selected book"; width: 670; height: 42; in: BrowsePanel
- BrowseMsg: text ""; width: 670; height: 30; in: BrowsePanel

- AddPanel: container; width: 700; height: 420; layout: "column"; gap: 8; padding: 8; scroll: yes; in: Nav; tab: "Add a Book"
- NewTitleLabel: text "Book title"; width: 670; height: 24; in: AddPanel
- NewTitle: text input; width: 670; height: 40; in: AddPanel
- BroughtByLabel: text "Who brought this book?"; width: 670; height: 24; in: AddPanel
- BroughtBy: text input; width: 670; height: 40; in: AddPanel
- NewConditionLabel: text "Book condition"; width: 670; height: 24; in: AddPanel
- NewCondition: dropdown; width: 670; height: 40; options: "Like new, Good, Worn"; value: "Good"; in: AddPanel
- AddBtn: button "Add book to swap"; width: 670; height: 44; in: AddPanel
- AddMsg: text ""; width: 670; height: 30; in: AddPanel

// Initialise the book count and show every book when the app opens.
## Screen starts
- ShowBookCount()
- Filter BookCards: "title" contains SearchIn.text
- Filter BookCards: "condition" == ""

## Search the titles as students type.
## SearchIn.text changes
### SearchIn.text == ""
- Filter BookCards: "condition" == ""
### Else
- Filter BookCards: "title" contains SearchIn.text

// Apply the condition filter while keeping the title search active.
## ConditionPick changed
### ConditionPick.value == "All"
- Filter BookCards: "title" contains SearchIn.text
### Else
- Filter BookCards: "condition" == ConditionPick.value

// Validate the student and selected book before making a claim.
## ClaimBtn clicked
### ClaimName.text == ""
- BrowseMsg.text = "Type your name before claiming a book."
### Else
- BrowseMsg.text = "Select a book from the book list first."

// Release claims by selecting a claimed book and entering its owner's name.
## ReleaseBtn clicked
### ClaimName.text == ""
- BrowseMsg.text = "Type the name used for the claim."
### Else
- BrowseMsg.text = "Select a claimed book from the book list first."

// Add only complete book entries to the shared collection.
## AddBtn clicked
### NewTitle.text == "" or BroughtBy.text == ""
- AddMsg.text = "Enter the book title and contributor's name."
### Else
- Add row to Books: title = NewTitle.text, broughtBy = BroughtBy.text, condition = NewCondition.value, claimedBy = ""
- AddMsg.text = "Added {NewTitle.text} to the book swap!"
- NewTitle.text = ""
- BroughtBy.text = ""
- NewCondition.value = "Good"
- ShowBookCount()

# Function ShowBookCount()

// Count books without a claimant so everyone can see current availability.
- FreeCount = 0
- For each row in Books
### Always
- If row.claimedBy == ""
- FreeCount += 1
### Always
- FreeTotal.text = "Free books: {FreeCount} of {count(Books)}"
```
