export default {
  id: 'pretend-users',
  title: 'Reading Log (Pretend Users)',
  tier: 'data',
  blurb: 'Choose who you are from a list of made-up people. Each book is saved with its owner, so you see your own and can change only your own. It isn’t a real sign-in.',
  tags: ['Pretend users', 'Linked tables', 'Filter', 'Remember'],
  text: `# App Reading Log

- event text: 3
- size: phone
- variable currentUser = ""
- table people: name

  | name |
  |---|
  | Ana |
  | Ben |
  | Cam |

- table readingLog: owner (links to people), book, finished (remembered)

  | owner | book | finished |
  |---|---|---|
  | Ana | The Paper Lighthouse | yes |
  | Ben | Robots at Breakfast | no |
  | Ana | Storm Over Gull Island | no |
  | Cam | How Bridges Stay Up | yes |
  | Ben | The Last Map | no |

# Function ShowMyBooks()
- Filter LogTable by "owner" == currentUser
- HeadingText.text = "{currentUser}'s books ({count(filter(readingLog, "owner", currentUser))})"

# Function ShowEveryone()
- Filter LogTable by "owner" == ""
- HeadingText.text = "Everyone's books ({count(readingLog)})"

# Function AddBook()
## BookInput.text != ""
- Add row to readingLog: owner = currentUser, book = BookInput.text, finished = "no"
- MessageText.text = "Saved as {currentUser}'s book."
- BookInput.text = ""
- ShowMyBooks()
## Else
- MessageText.text = "Type the name of a book first."

# Screen Log
- Title: text "Reading log"; x: 24; y: 16; width: 342; height: 36
- PretendText: text "Pretend users: this isn't a real sign-in. Use made-up details only."; x: 24; y: 50; width: 342; height: 52; colour: "#9a5710"
- PersonLabel: text "Who are you?"; x: 24; y: 118; width: 130; height: 28
- PersonPicker: dropdown; x: 160; y: 110; width: 206; height: 42; shows: people; field: "name"
- BookLabel: text "Add a book"; x: 24; y: 166; width: 252; height: 24
- BookInput: text input ""; x: 24; y: 192; width: 252; height: 42
- AddButton: button "Add"; x: 286; y: 192; width: 80; height: 42; colour: "#2f6fdd"
- MineButton: button "My books"; x: 24; y: 246; width: 166; height: 42
- EveryoneButton: button "Everyone's books"; x: 200; y: 246; width: 166; height: 42
- HeadingText: text "Ana's books"; x: 24; y: 298; width: 342; height: 28
- LogTable: table; x: 24; y: 330; width: 342; height: 290; shows: readingLog; columns: "owner, book, finished"
- MessageText: text "Press one of your books to change finished to yes or no."; x: 24; y: 632; width: 342; height: 52

## Screen starts
- currentUser = people[0].name
- PersonPicker.value = currentUser
- ShowMyBooks()

## PersonPicker changed
- currentUser = PersonPicker.value
- MessageText.text = "You are now {currentUser}."
- ShowMyBooks()

## AddButton clicked
- AddBook()

## MineButton clicked
- ShowMyBooks()

## EveryoneButton clicked
- ShowEveryone()

## LogTable.item clicked
### LogTable.clickedItem.owner != currentUser
- MessageText.text = "That's {LogTable.clickedItem.owner}'s book. Only {LogTable.clickedItem.owner} can change it."
### Else if LogTable.clickedItem.finished == "yes"
- readingLog[indexOf(readingLog, LogTable.clickedItem)].finished = "no"
- MessageText.text = "Changed to not finished."
### Else
- readingLog[indexOf(readingLog, LogTable.clickedItem)].finished = "yes"
- MessageText.text = "Changed to finished."
`,
};
