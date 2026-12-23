```markdown
# App Class Book Swap

- size: wide
- theme: light

- variable SelectedIndex = -1
- variable FreeCount = 0

- table Books: title, broughtBy, condition, claimedBy (remembered)

  | title | broughtBy | condition | claimedBy |
  |---|---|---|---|
  | The Wild Robot | Alex | Like new | |
  | Wonder | Mia | Good | |
  | Harry Potter | Sam | Worn | |
  | Charlotte's Web | Jamie | Like new | |

---

# Screen BookSwap

- Main: container; x: 20; y: 16; width: 1160; height: 688; layout: "column"; gap: 12; padding: 16; align: stretch; scroll: yes; colour: "#F5F7FA"

- Heading: text "CLASS BOOK SWAP"; width: 1120; height: 44; in: Main
- Subtitle: text "Share a book. Find a new favourite. Keep the reading going!"; width: 1120; height: 30; in: Main
- FreeLabel: text "Books still available: 0"; width: 1120; height: 38; in: Main; colour: "#167A55"

- Pages: tabs; tabs: "Browse books, Add a book"; value: "Browse books"; layout: "column"; gap: 12; padding: 12; scroll: yes; in: Main

- SearchLabel: text "Search by book title"; width: 1080; height: 24; in: Pages; tab: "Browse books"
- SearchIn: text input; width: 1080; height: 42; in: Pages; tab: "Browse books"

- ConditionLabel: text "Filter by condition"; width: 1080; height: 24; in: Pages; tab: "Browse books"
- ConditionPick: dropdown; width: 1080; height: 42; options: "All, Like new, Good, Worn"; value: "All"; in: Pages; tab: "Browse books"

- BooksTable: table; width: 1080; height: 230; shows: Books; columns: "title, broughtBy, condition, claimedBy"; in: Pages; tab: "Browse books"

- SelectedLabel: text "Selected book: None"; width: 1080; height: 28; in: Pages; tab: "Browse books"

- ClaimNameLabel: text "Your name to claim or undo a claim"; width: 1080; height: 24; in: Pages; tab: "Browse books"
- ClaimNameIn: text input; width: 1080; height: 42; in: Pages; tab: "Browse books"

- ClaimBtn: button "Claim selected book"; width: 250; height: 46; colour: "#167A55"; in: Pages; tab: "Browse books"
- UndoBtn: button "Undo claim"; width: 250; height: 46; colour: "#B45309"; in: Pages; tab: "Browse books"

- BrowseMsg: text "Select a book to see its details and claim status."; width: 1080; height: 40; in: Pages; tab: "Browse books"

- AddTitleLabel: text "Book title"; width: 1080; height: 24; in: Pages; tab: "Add a book"
- AddTitleIn: text input; width: 1080; height: 42; in: Pages; tab: "Add a book"

- BroughtByLabel: text "Who brought this book?"; width: 1080; height: 24; in: Pages; tab: "Add a book"
- BroughtByIn: text input; width: 1080; height: 42; in: Pages; tab: "Add a book"

- AddConditionLabel: text "Book condition"; width: 1080; height: 24; in: Pages; tab: "Add a book"
- AddConditionPick: dropdown; width: 1080; height: 42; options: "Like new, Good, Worn"; value: "Good"; in: Pages; tab: "Add a book"

- AddBtn: button "Add book to swap"; width: 250; height: 46; colour: "#167A55"; in: Pages; tab: "Add a book"
- AddMsg: text "Add a book to share it with the class."; width: 1080; height: 40; in: Pages; tab: "Add a book"

// Calculate the number of unclaimed books whenever the screen opens.
## Screen starts
- RefreshFree()

// Searching by title narrows the displayed books.
## SearchIn.text changes
- Filter BooksTable: "title" contains SearchIn.text

// The condition filter works alongside the title search.
## ConditionPick changed
### ConditionPick.value == "All"
- Filter BooksTable: "condition" == ""
### Else
- Filter BooksTable: "condition" == ConditionPick.value

// Remember which book was selected so the claim buttons update the correct row.
## BooksTable item clicked
- SelectedIndex = indexOf(Books, BooksTable.clickedItem)
- SelectedLabel.text = "Selected book: {Books[SelectedIndex].title}"
### Books[SelectedIndex].claimedBy == ""
- BrowseMsg.text = "This book is available to claim."
### Else
- BrowseMsg.text = "Claimed by: {Books[SelectedIndex].claimedBy}"

// Claim only an available book and record the student's name.
## ClaimBtn clicked
### SelectedIndex < 0
- BrowseMsg.text = "Select a book from the table first."
### Else
#### ClaimNameIn.text == ""
- BrowseMsg.text = "Type your name before claiming a book."
#### Else
##### Books[SelectedIndex].claimedBy == ""
- Books[SelectedIndex].claimedBy = ClaimNameIn.text
- BrowseMsg.text = "You claimed {Books[SelectedIndex].title}. Happy reading!"
- RefreshFree()
##### Else
- BrowseMsg.text = "This book is already claimed by {Books[SelectedIndex].claimedBy}."

// Release a selected book so another student can claim it.
## UndoBtn clicked
### SelectedIndex < 0
- BrowseMsg.text = "Select a book from the table first."
### Else
#### Books[SelectedIndex].claimedBy == ""
- BrowseMsg.text = "This book has no claim to undo."
#### Else
- Books[SelectedIndex].claimedBy = ""
- BrowseMsg.text = "The claim has been undone. This book is available again!"
- RefreshFree()

// Add a book only when its title and contributor are provided.
## AddBtn clicked
### AddTitleIn.text == "" or BroughtByIn.text == ""
- AddMsg.text = "Enter both a book title and the name of the student bringing it."
### Else
- Add row to Books: title = AddTitleIn.text, broughtBy = BroughtByIn.text, condition = AddConditionPick.value, claimedBy = ""
- AddMsg.text = "Successfully added {AddTitleIn.text} to the class book swap!"
- AddTitleIn.text = ""
- BroughtByIn.text = ""
- AddConditionPick.value = "Good"
- RefreshFree()

# Function RefreshFree()

// Count all unclaimed books and update the availability display.
## Always
- FreeCount = 0
### For each row in Books
#### row.claimedBy == ""
- FreeCount += 1
### Always
- FreeLabel.text = "Books still available: {FreeCount}"
```
