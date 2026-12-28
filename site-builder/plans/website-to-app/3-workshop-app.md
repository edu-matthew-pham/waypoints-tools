# App Thimblewick Workshop

- event text: 3
- size: web
- theme: warm
- extension export
- table stock: item, unit, have (number), low (number), counted (remembered)

  | item | unit | have | low | counted |
  |---|---|---|---|---|
  | White clay | bags | 9 | 4 | 2026-12-19 |
  | Red clay | bags | 3 | 3 | 2026-12-19 |
  | Clear glaze | jars | 5 | 2 | 2026-12-19 |
  | Blue glaze | jars | 1 | 2 | 2026-12-19 |
  | Aprons | aprons | 14 | 12 | 2026-12-19 |

- table classes: id (number), name, date, start, places (number), left (number), clay (number), done (remembered)

  | id | name | date | start | places | left | clay | done |
  |---|---|---|---|---|---|---|---|
  | 1 | Hand building | 2027-01-07 | 18:00 | 6 | 6 | 1 | no |
  | 2 | First bowl | 2027-01-09 | 10:00 | 6 | 1 | 2 | no |
  | 3 | Family clay | 2027-01-09 | 14:00 | 6 | 6 | 1 | no |
  | 4 | First bowl | 2027-01-16 | 10:00 | 6 | 6 | 2 | no |

- table bookings: id (number), classId (number), name, email, people (number), paid (remembered)

  | id | classId | name | email | people | paid |
  |---|---|---|---|---|---|
  | 1 | 2 | Noor | noor@example.com | 2 | yes |
  | 2 | 2 | Tam | tam@example.com | 3 | no |

- table messages: timestamp, yourName, yourEmail, whichClassAndWhatDay, howManyPeople, anythingElse, done (remembered)

  | timestamp | yourName | yourEmail | whichClassAndWhatDay | howManyPeople | anythingElse | done |
  |---|---|---|---|---|---|---|
  | 28/12/2026 10:15:22 | Priya | priya@example.com | First bowl, Saturday 16 January | 2 | Is there parking? | |
  | 28/12/2026 14:02:10 | Jo | jo@example.com | Family clay on the 9th | me and my son | | |

- table changes: date, item, what (remembered)
- list lowItems = []
- variable chosen = -1
- variable place = 0
- variable reply = -1
- variable who = -1

---

# Screen Classes

- MainMenu: menu; x: 0; y: 0; width: 800; height: 48; every screen: yes; screens: "Classes, Messages, Stock, History"
- ClassCards: cards; x: 16; y: 64; width: 340; height: 520; shows: classes; layout: "stack"
- ClassName: text "{row.name}"; width: 300; height: 26; in: ClassCards
- ClassWhen: text "{row.date} at {row.start}"; width: 300; height: 24; in: ClassCards
- ClassPlaces: text "{if(row.done == "yes", "Finished", "{row.left} of {row.places} places left")}"; width: 300; height: 24; in: ClassCards
- Panel: container; x: 372; y: 64; width: 412; height: 520; layout: "column"; gap: 10; padding: 12; border: yes; scroll: yes
- TitleText: text ""; width: 380; height: 30; in: Panel
- WhoTable: table; width: 380; height: 112; shows: bookings; columns: "name, people, paid"; in: Panel
- WhoHint: text "Tap a name to change paid or not paid"; width: 380; height: 26; in: Panel
- NameInput: text input; label: "Name"; width: 380; height: 66; in: Panel
  - behaviour MustBeFilledIn
- EmailInput: text input; label: "Email"; width: 380; height: 66; in: Panel
- PeopleInput: text input; label: "How many people"; takes: "number"; from: 1; to: 6; width: 380; height: 66; in: Panel
  - behaviour MustBeFilledIn
- BookButton: button "Book them in"; width: 380; height: 46; in: Panel
  - behaviour ChecksForm; within: Panel
- DoneButton: button "Class is finished: take its clay off"; width: 380; height: 46; in: Panel

// Open on the class that was picked last. A message being answered fills in the boxes.
## Screen starts
- ShowClass()
### reply >= 0
- NameInput.text = messages[reply].yourName
- EmailInput.text = messages[reply].yourEmail
- PeopleInput.text = messages[reply].howManyPeople

## ClassCards.item clicked
- place = indexOf(classes, ClassCards.clickedItem)
- ShowClass()

// Never more people than places.
## BookButton clicked
### BookButton.ChecksForm.passed == true
#### classes[place].done == "yes"
- Toast "That class is finished"
#### Else if PeopleInput.value > classes[place].left
- Toast "Only {classes[place].left} of {classes[place].places} places left"
#### Else
- Add row to bookings: id = if(count(bookings) == 0, 1, max(bookings, "id") + 1), classId = classes[place].id, name = NameInput.text, email = EmailInput.text, people = PeopleInput.value, paid = "no"
- classes[place].left = classes[place].left - PeopleInput.value
- Toast "Booked {NameInput.text} into {classes[place].name}"
- NameInput.text = ""
- EmailInput.text = ""
- PeopleInput.text = ""
- ShowClass()
##### reply >= 0
- messages[reply].done = "yes"
- reply = -1

## WhoTable.item clicked
- who = indexOf(bookings, WhoTable.clickedItem)
- bookings[who].paid = if(bookings[who].paid == "yes", "no", "yes")

// A finished class has used its clay, so the stock follows without being typed again.
## DoneButton clicked
### classes[place].done == "yes"
- Toast "Its clay has been taken off already"
### Else
- classes[place].done = "yes"
- stock[0].have = stock[0].have - classes[place].clay
- Add row to changes: date = today(), item = stock[0].item, what = "{classes[place].name} on {classes[place].date} used {classes[place].clay}"
- Toast "Took {classes[place].clay} off {stock[0].item}"
- ShowClass()

---

# Screen Messages

- MessagesHint: text "From the website’s form. In your Google Sheet: File, Download, CSV. Then open it here."; x: 16; y: 60; width: 768; height: 30
- OpenButton: button "Open the CSV file"; x: 16; y: 98; width: 220; height: 46
- MessageCards: cards; x: 16; y: 160; width: 768; height: 420; shows: messages; layout: "stack"
- MessageWho: text "{row.yourName}, {row.howManyPeople}: {row.whichClassAndWhatDay}{if(row.done == "yes", " (booked)", "")}"; width: 720; height: 28; in: MessageCards
- MessageMore: text "{row.anythingElse}"; width: 720; height: 26; in: MessageCards

// Opening the same sheet again updates the messages, and never adds one twice.
## OpenButton clicked
- Import CSV to messages: match = "timestamp"

// Take a message to the booking screen, with its boxes filled in.
## MessageCards.item clicked
- reply = indexOf(messages, MessageCards.clickedItem)
- Go to Classes

---

# Screen Stock

- LowText: text ""; x: 16; y: 60; width: 768; height: 30
- StockTable: table; x: 16; y: 100; width: 470; height: 380; shows: stock; columns: "item, have, unit, low, counted"
- Panel: container; x: 504; y: 100; width: 280; height: 380; layout: "column"; gap: 10; padding: 12; border: yes; scroll: yes
- ChosenText: text "Tap an item to count it"; width: 250; height: 48; in: Panel
- CountInput: text input; label: "How many are on the shelf?"; takes: "number"; from: 0; width: 250; height: 66; in: Panel
  - behaviour MustBeFilledIn
- CountButton: button "Save the count"; width: 250; height: 46; in: Panel
  - behaviour ChecksForm; within: Panel
- BackupButton: button "Save a backup"; x: 16; y: 496; width: 200; height: 44
- RestoreButton: button "Open a backup"; x: 232; y: 496; width: 200; height: 44

// Say what is low as soon as the screen opens.
## Screen starts
- chosen = -1
- ShowLow()

// Remember which item was tapped.
## StockTable.item clicked
- chosen = indexOf(stock, StockTable.clickedItem)
- ChosenText.text = "{stock[chosen].item}: {stock[chosen].have} {stock[chosen].unit} last time"

// A stocktake: what is on the shelf takes the place of what we thought.
## CountButton clicked
### CountButton.ChecksForm.passed == true
#### chosen < 0
- Toast "Tap an item in the list first"
#### Else
- Add row to changes: date = today(), item = stock[chosen].item, what = "Counted {CountInput.value}, expected {stock[chosen].have}"
- stock[chosen].have = CountInput.value
- stock[chosen].counted = today()
- ChosenText.text = "{stock[chosen].item}: {stock[chosen].have} {stock[chosen].unit}"
- CountInput.text = ""
- ShowLow()

// Keep a copy somewhere safe, as everything else is in this browser.
## BackupButton clicked
- Export backup

## RestoreButton clicked
- Import backup

---

# Screen History

- HistoryTable: table; x: 16; y: 64; width: 768; height: 500; shows: changes

# Function ShowLow()

// One line that says what to order.
- Clear lowItems
## For each row in stock where row.have <= row.low
- Add row.item to lowItems
## count(lowItems) == 0
- LowText.text = "Nothing is running low"
## Else
- LowText.text = "Running low: {join(lowItems, ", ")}"

# Function ShowClass()

// The class that was picked: its name, its places and who is coming.
- TitleText.text = "{classes[place].name}, {classes[place].date}: {classes[place].left} of {classes[place].places} places left"
- Filter WhoTable by "classId" == classes[place].id
