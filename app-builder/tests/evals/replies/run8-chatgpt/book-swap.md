```markdown
# App Classroom Book Swap

- size: web
- theme: light

- table Books: title, broughtBy, condition, claimedBy, status (remembered)

  | title | broughtBy | condition | claimedBy | status |
  |---|---|---|---|---|
  | The Hobbit | Alex | Good | | Available |
  | Matilda | Sam | Like new | | Available |
  | Wonder | Jamie | Worn | | Available |

- variable SelectedBook = -1

---

# Screen Home

- MainTabs: tabs; x: 16; y: 16; width: 768; height: 568; tabs: "Browse, Add a Book"; value: "Browse"; layout: "column"; gap: 10; padding: 14; scroll: yes

- Heading: text "CLASSROOM BOOK SWAP"; width: 720; height: 42; in: MainTabs; tab: "Browse"
- Welcome: text "Share a book, discover a story and give books a new home!"; width: 720; height: 28; in: MainTabs; tab: "Browse"

- Stats: container; width: 720; height: 72; layout: "row"; gap: 12; padding: 8; scroll: yes; in: MainTabs; tab: "Browse"
- TotalLabel: text "Total books: 3"; width: 220; height: 44; in: Stats
- FreeLabel: text "Available: 3"; width: 220; height: 44; in: Stats
- ClaimedLabel: text "Claimed: 0"; width: 220; height: 44; in: Stats

- SearchLabel: text "Search by book title"; width: 720; height: 24; in: MainTabs; tab: "Browse"
- SearchIn: text input; width: 720; height: 42; in: MainTabs; tab: "Browse"

- ConditionLabel: text "Filter by condition"; width: 720; height: 24; in: MainTabs; tab: "Browse"
- ConditionPick: dropdown; width: 720; height: 42; options: "All, Like new, Good, Worn"; value: "All"; in: MainTabs; tab: "Browse"

- BrowseMsg: text "Select a book to claim it or undo a claim."; width: 720; height: 28; in: MainTabs; tab: "Browse"
- BookCards: cards; width: 720; height: 245; shows: Books; titleField: "title"; bodyField: "condition"; layout: "stack"; in: MainTabs; tab: "Browse"

- SelectedLabel: text "Selected book"; width: 720; height: 24; in: MainTabs; tab: "Browse"
- SelectedInfo: text "Select a book from the list above."; width: 720; height: 28; in: MainTabs; tab: "Browse"

- ClaimLabel: text "Your name to claim or undo a claim"; width: 720; height: 24; in: MainTabs; tab: "Browse"
- ClaimName: text input; width: 720; height: 42; in: MainTabs; tab: "Browse"

- ClaimBtn: button "Claim selected book"; width: 350; height: 44; in: MainTabs; tab: "Browse"
- UndoBtn: button "Undo selected claim"; width: 350; height: 44; in: MainTabs; tab: "Browse"

- AddHeading: text "ADD A BOOK TO THE SWAP"; width: 720; height: 42; in: MainTabs; tab: "Add a Book"
- AddIntro: text "Share a book with your classmates."; width: 720; height: 28; in: MainTabs; tab: "Add a Book"

- TitleLabel: text "Book title"; width: 720; height: 24; in: MainTabs; tab: "Add a Book"
- TitleIn: text input; width: 720; height: 42; in: MainTabs; tab: "Add a Book"

- BroughtLabel: text "Who brought this book?"; width: 720; height: 24; in: MainTabs; tab: "Add a Book"
- BroughtIn: text input; width: 720; height: 42; in: MainTabs; tab: "Add a Book"

- ConditionAddLabel: text "Book condition"; width: 720; height: 24; in: MainTabs; tab: "Add a Book"
- ConditionAdd: dropdown; width: 720; height: 42; options: "Like new, Good, Worn"; value: "Good"; in: MainTabs; tab: "Add a Book"

- AddBtn: button "Add book to swap"; width: 720; height: 46; in: MainTabs; tab: "Add a Book"
- AddMsg: text ""; width: 720; height: 32; in: MainTabs; tab: "Add a Book"

// Update the book totals whenever the app opens.
## Screen starts
- UpdateStats()

// Search titles as students type.
## SearchIn.text changes
- FilterBooks()

// Refresh the book list when the condition changes.
## ConditionPick changed
- FilterBooks()

// Select a book to see its claim details.
## BookCards item clicked
- SelectedBook = BookCards.clickedIndex
- SelectedInfo.text = "{Books[SelectedBook].title} | {Books[SelectedBook].condition} | Brought by {Books[SelectedBook].broughtBy}"
- ClaimName.text = Books[SelectedBook].claimedBy

// Add a new book after checking the required information.
## AddBtn clicked
### TitleIn.text == "" or BroughtIn.text == ""
- AddMsg.text = "Please enter the book title and contributor name."
### Else
- Add row to Books: title = TitleIn.text, broughtBy = BroughtIn.text, condition = ConditionAdd.value, claimedBy = "", status = "Available"
- AddMsg.text = "Book added successfully!"
- TitleIn.text = ""
- BroughtIn.text = ""
- ConditionAdd.value = "Good"
- UpdateStats()
- FilterBooks()

// Claim only books that are available.
## ClaimBtn clicked
### SelectedBook < 0
- Toast "Please select a book first."
### Else
#### ClaimName.text == ""
- Toast "Please enter your name."
#### Else
##### Books[SelectedBook].status == "Claimed"
- Toast "This book has already been claimed."
##### Else
- Books[SelectedBook].claimedBy = ClaimName.text
- Books[SelectedBook].status = "Claimed"
- SelectedInfo.text = "{Books[SelectedBook].title} is claimed by {ClaimName.text}"
- Toast "Book successfully claimed!"
- UpdateStats()
- FilterBooks()

// Undo a claim to make a book available again.
## UndoBtn clicked
### SelectedBook < 0
- Toast "Please select a book first."
### Else
#### Books[SelectedBook].status == "Available"
- Toast "This book is already available."
#### Else
- Books[SelectedBook].claimedBy = ""
- Books[SelectedBook].status = "Available"
- SelectedInfo.text = "{Books[SelectedBook].title} is available again."
- ClaimName.text = ""
- Toast "Claim undone. The book is available!"
- UpdateStats()
- FilterBooks()

---

# Function FilterBooks()

// Apply the title search and condition filter to the book collection.
- Filter BookCards: "title" == SearchIn.text
```
