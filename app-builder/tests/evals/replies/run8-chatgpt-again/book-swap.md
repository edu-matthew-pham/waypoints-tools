```markdown
# App Class Book Swap

- size: web
- theme: light

- table Books: title, broughtBy, condition, claimedBy, available (remembered)

  | title | broughtBy | condition | claimedBy | available |
  |---|---|---|---|---|
  | Wonder | Mia | Like new | | true |
  | The Wild Robot | Noah | Good | | true |
  | Charlotte's Web | Ava | Worn | | true |
  | Harry Potter | Liam | Like new | | true |

- variable SearchTerm = ""
- variable SelectedBook = -1
- variable AvailableCount = 0
- variable TotalCount = 0

---

# Screen Home

- Main: container; x: 16; y: 12; width: 768; height: 576; layout: "column"; gap: 10; padding: 12; align: stretch; scroll: yes; colour: "#F5F7FB"

- Heading: text "CLASS BOOK SWAP"; width: 720; height: 38; in: Main
- Intro: text "Share a story. Discover a new favourite."; width: 720; height: 26; in: Main
- Stats: container; width: 720; height: 65; layout: "row"; gap: 10; padding: 8; align: stretch; scroll: yes; in: Main
- FreeCount: text "Available: 0"; width: 350; height: 40; in: Stats
- TotalCountText: text "Total books: 0"; width: 350; height: 40; in: Stats

- Nav: tabs; width: 720; height: 440; tabs: "Browse, Add a Book, My Claim"; value: "Browse"; layout: "column"; gap: 10; padding: 10; scroll: yes; in: Main

- BrowseTitle: text "Find your next read"; width: 680; height: 32; in: Nav; tab: "Browse"
- SearchLabel: text "Search by book title"; width: 680; height: 24; in: Nav; tab: "Browse"
- SearchIn: text input; width: 680; height: 42; in: Nav; tab: "Browse"
- ConditionLabel: text "Show books by condition"; width: 680; height: 24; in: Nav; tab: "Browse"
- ConditionPick: dropdown; width: 680; height: 42; options: "All, Like new, Good, Worn"; value: "All"; in: Nav; tab: "Browse"
- BookCards: cards; width: 680; height: 210; shows: Books; titleField: "title"; bodyField: "condition"; layout: "stack"; cols: 1; in: Nav; tab: "Browse"
- BrowseHint: text "Select a book card to view its claim details."; width: 680; height: 28; in: Nav; tab: "Browse"
- SelectedInfo: text "No book selected"; width: 680; height: 28; in: Nav; tab: "Browse"
- ClaimNameLabel: text "Your name to claim this book"; width: 680; height: 24; in: Nav; tab: "Browse"
- ClaimNameIn: text input; width: 680; height: 42; in: Nav; tab: "Browse"
- ClaimBtn: button "Claim selected book"; width: 680; height: 44; in: Nav; tab: "Browse"
- UndoBtn: button "Undo selected book claim"; width: 680; height: 44; in: Nav; tab: "Browse"
- BrowseMsg: text ""; width: 680; height: 28; in: Nav; tab: "Browse"

- AddTitle: text "Add a book to the swap"; width: 680; height: 32; in: Nav; tab: "Add a Book"
- NewBookLabel: text "Book title"; width: 680; height: 24; in: Nav; tab: "Add a Book"
- NewBookIn: text input; width: 680; height: 42; in: Nav; tab: "Add a Book"
- BroughtLabel: text "Who brought this book?"; width: 680; height: 24; in: Nav; tab: "Add a Book"
- BroughtIn: text input; width: 680; height: 42; in: Nav; tab: "Add a Book"
- NewConditionLabel: text "Book condition"; width: 680; height: 24; in: Nav; tab: "Add a Book"
- NewConditionPick: dropdown; width: 680; height: 42; options: "Like new, Good, Worn"; value: "Good"; in: Nav; tab: "Add a Book"
- AddBtn: button "Add book"; width: 680; height: 44; in: Nav; tab: "Add a Book"
- AddMsg: text ""; width: 680; height: 28; in: Nav; tab: "Add a Book"

- ClaimTitle: text "Your claimed books"; width: 680; height: 32; in: Nav; tab: "My Claim"
- ClaimList: table; width: 680; height: 260; shows: Books; columns: "title, broughtBy, condition, claimedBy, available"; in: Nav; tab: "My Claim"
- ClaimHint: text "Select a claimed book in Browse and use Undo to release it."; width: 680; height: 40; in: Nav; tab: "My Claim"

 // Update the available and total book counts when the app opens.
## Screen starts
- UpdateCounts()
- Filter BookCards: "available" == true

// Search the collection by title as students type.
## SearchIn.text changes
- SearchTerm = SearchIn.text
- Filter BookCards: "title" == SearchTerm

// Restore the complete collection when the search is cleared.
## SearchIn.text == ""
- Filter BookCards: "available" == true

// Show only books with the chosen condition.
## ConditionPick changed
### ConditionPick.value == "All"
- Filter BookCards: "available" == true
### Else
- Filter BookCards: "condition" == ConditionPick.value

// Select a book to prepare a claim or release.
## BookCards item clicked
- SelectedBook = BookCards.clickedIndex
- SelectedInfo.text = "Selected: {BookCards.clickedItem.title} | {BookCards.clickedItem.condition} | Brought by {BookCards.clickedItem.broughtBy}"
- BrowseMsg.text = if(BookCards.clickedItem.available == true, "This book is available to claim.", "Claimed by {BookCards.clickedItem.claimedBy}")

// Save a claim only when the selected book is available and a name is entered.
## ClaimBtn clicked
### SelectedBook < 0
- BrowseMsg.text = "Select a book first."
### Else
#### ClaimNameIn.text == ""
- BrowseMsg.text = "Enter your name to claim this book."
#### Else
- If Books[SelectedBook].available == true
- Books[SelectedBook].claimedBy = ClaimNameIn.text
- Books[SelectedBook].available = false
- BrowseMsg.text = "You claimed {Books[SelectedBook].title}. Enjoy reading!"
- ClaimNameIn.text = ""
- UpdateCounts()
- Filter BookCards: "available" == true
#### Else
- BrowseMsg.text = "This book has already been claimed."

// Release a book so another student can claim it.
## UndoBtn clicked
### SelectedBook < 0
- BrowseMsg.text = "Select a book first."
### Else
#### Books[SelectedBook].available == true
- BrowseMsg.text = "This book is already available."
#### Else
- Books[SelectedBook].claimedBy = ""
- Books[SelectedBook].available = true
- BrowseMsg.text = "The book is available again."
- UpdateCounts()
- Filter BookCards: "available" == true

// Add a new book after checking all required information.
## AddBtn clicked
### NewBookIn.text == "" or BroughtIn.text == ""
- AddMsg.text = "Enter the book title and contributor's name."
### Else
- Add row to Books: title = NewBookIn.text, broughtBy = BroughtIn.text, condition = NewConditionPick.value, claimedBy = "", available = true
- AddMsg.text = "Added {NewBookIn.text} to the class book swap!"
- NewBookIn.text = ""
- BroughtIn.text = ""
- UpdateCounts()
- Filter BookCards: "available" == true

// Keep the book totals current whenever the collection changes.
## Always
- UpdateCounts()

# Function UpdateCounts()

// Count all books and those still available for students.
- TotalCount = count(Books)
- AvailableCount = 0
- For each row in Books
### row.available == true
- AvailableCount += 1
### Always
- FreeCount.text = "Available to claim: {AvailableCount}"
- TotalCountText.text = "Total books: {TotalCount}"
```
