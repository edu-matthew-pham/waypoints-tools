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
  | Blue glaze | jars | 2 | 2 | 2026-12-19 |
  | Aprons | in all | 14 | 12 | 2026-12-19 |

- table classes: id (number), name, date, start, places (number), left (number), clay (number), done (remembered)

  | id | name | date | start | places | left | clay | done |
  |---|---|---|---|---|---|---|---|
  | 1 | Hand building | Thursday 7 January | 6 pm | 6 | 6 | 1 | no |
  | 2 | First bowl | Saturday 9 January | 10 am | 6 | 1 | 2 | no |
  | 3 | Family clay | Saturday 9 January | 2 pm | 6 | 6 | 1 | no |
  | 4 | First bowl | Saturday 16 January | 10 am | 6 | 6 | 2 | no |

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
- ClassWhen: text "{row.date}, {row.start}"; width: 300; height: 24; in: ClassCards
- ClassPlaces: text "{if(row.done == "yes", "Finished", if(row.left == 0, "Full", if(row.left == 1, "1 place left", "{row.left} places left")))}"; width: 300; height: 24; in: ClassCards
- Panel: container; x: 372; y: 64; width: 412; height: 520; layout: "column"; gap: 10; padding: 12; border: yes; scroll: yes
- TitleText: text ""; width: 380; height: 30; in: Panel
- WhoHint: text ""; width: 380; height: 26; in: Panel
- WhoCards: cards; width: 380; height: 130; shows: bookings; layout: "stack"; in: Panel
- WhoName: text "{row.name}, {if(row.people == 1, "1 person", "{row.people} people")}: {if(row.paid == "yes", "paid", "hasn’t paid yet")}"; width: 330; height: 26; in: WhoCards
- NameInput: text input; label: "Name"; width: 380; height: 66; in: Panel
  - behaviour MustBeFilledIn
- EmailInput: text input; label: "Email"; width: 380; height: 66; in: Panel
- PeopleInput: text input; label: "How many people"; takes: "number"; from: 1; to: 6; width: 380; height: 66; in: Panel
  - behaviour MustBeFilledIn
- BookButton: button "Book"; width: 380; height: 46; in: Panel
  - behaviour ChecksForm; within: Panel
- DoneButton: button "This class has finished"; width: 380; height: 46; in: Panel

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
- Toast "That class has finished. Choose another one."
#### Else if PeopleInput.value > classes[place].left
- Toast "Sorry, there aren’t enough places. Places left: {classes[place].left}."
#### Else
- Add row to bookings: id = if(count(bookings) == 0, 1, max(bookings, "id") + 1), classId = classes[place].id, name = NameInput.text, email = EmailInput.text, people = PeopleInput.value, paid = "no"
- classes[place].left = classes[place].left - PeopleInput.value
- Toast "{NameInput.text} is booked in"
- NameInput.text = ""
- EmailInput.text = ""
- PeopleInput.text = ""
- ShowClass()
##### reply >= 0
- messages[reply].done = "yes"
- reply = -1

## WhoCards.item clicked
- who = indexOf(bookings, WhoCards.clickedItem)
- bookings[who].paid = if(bookings[who].paid == "yes", "no", "yes")

// A finished class has used its clay, so the stock follows without being typed again.
## DoneButton clicked
### classes[place].done == "yes"
- Toast "You’ve already marked this class as finished"
### Else
- classes[place].done = "yes"
- stock[0].have = stock[0].have - classes[place].clay
- Add row to changes: date = today(), item = stock[0].item, what = "Used {classes[place].clay} for {classes[place].name}, {classes[place].date}."
- Toast "Done. The clay it used has come off your stock."
- ShowClass()

---

# Screen Messages

- MessagesHint: text "People who asked for a place on your website. Tap one to book them in."; x: 16; y: 60; width: 768; height: 30
- OpenButton: button "Add new messages"; x: 16; y: 98; width: 220; height: 46
- OpenHint: text "First, in Google Sheets: File, Download, CSV"; x: 252; y: 106; width: 532; height: 30
- MessageCards: cards; x: 16; y: 160; width: 768; height: 420; shows: messages; layout: "stack"
- MessageWho: text "{row.yourName}{if(row.done == "yes", " (booked)", "")}"; width: 720; height: 26; in: MessageCards
- MessageClass: text "Would like: {row.whichClassAndWhatDay}"; width: 720; height: 26; in: MessageCards
- MessagePeople: text "How many people: {row.howManyPeople}"; width: 720; height: 26; in: MessageCards
- MessageMore: text "{if(row.anythingElse == "", "", "Also said: {row.anythingElse}")}"; width: 720; height: 26; in: MessageCards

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
- StockCards: cards; x: 16; y: 100; width: 470; height: 420; shows: stock; layout: "stack"
- StockName: text "{row.item}: {row.have} {row.unit}{if(row.have <= row.low, ", time to order more", "")}"; width: 430; height: 26; in: StockCards
- StockWhen: text "Last counted on {asDate(row.counted, "short")}"; width: 430; height: 24; in: StockCards
- Panel: container; x: 504; y: 100; width: 280; height: 420; layout: "column"; gap: 10; padding: 12; border: yes; scroll: yes
- ChosenText: text "What are you counting? Tap it in the list."; width: 250; height: 48; in: Panel
- CountInput: text input; label: "How many are there now?"; takes: "number"; from: 0; width: 250; height: 66; in: Panel
  - behaviour MustBeFilledIn
- CountButton: button "Save"; width: 250; height: 46; in: Panel
  - behaviour ChecksForm; within: Panel
- BackupButton: button "Save a copy"; x: 16; y: 536; width: 200; height: 44
- RestoreButton: button "Open a saved copy"; x: 232; y: 536; width: 200; height: 44

// Say what is low as soon as the screen opens.
## Screen starts
- chosen = -1
- ShowLow()

// Remember which item was tapped.
## StockCards.item clicked
- chosen = indexOf(stock, StockCards.clickedItem)
- ChosenText.text = "{stock[chosen].item}: there were {stock[chosen].have} {stock[chosen].unit} last time"

// A stocktake: what is on the shelf takes the place of what we thought.
## CountButton clicked
### CountButton.ChecksForm.passed == true
#### chosen < 0
- Toast "First, tap what you’re counting"
#### Else
- Add row to changes: date = today(), item = stock[chosen].item, what = "Counted {CountInput.value} {stock[chosen].unit}. There were {stock[chosen].have} last time."
- stock[chosen].have = CountInput.value
- stock[chosen].counted = today()
- ChosenText.text = "Saved. {stock[chosen].item}: {stock[chosen].have} {stock[chosen].unit}"
- CountInput.text = ""
- ShowLow()

// Keep a copy somewhere safe, as everything else is in this browser.
## BackupButton clicked
- Export backup

## RestoreButton clicked
- Import backup

---

# Screen History

- HistoryHint: text "What changed, and when"; x: 16; y: 60; width: 768; height: 30
- HistoryCards: cards; x: 16; y: 100; width: 768; height: 460; shows: changes; layout: "stack"
- HistoryWhat: text "{row.item}: {row.what}"; width: 720; height: 26; in: HistoryCards
- HistoryWhen: text "{asDate(row.date)}"; width: 720; height: 24; in: HistoryCards

## Screen starts
### count(changes) == 0
- HistoryHint.text = "Nothing has changed yet"

# Function ShowLow()

// One line that says what to order.
- Clear lowItems
## For each row in stock where row.have <= row.low
- Add row.item to lowItems
## count(lowItems) == 0
- LowText.text = "You have enough of everything"
## Else
- LowText.text = "Time to order more: {join(lowItems, ", ")}"

# Function ShowClass()

// The class that was picked: its name, its places and who is coming.
- TitleText.text = "{classes[place].name}, {classes[place].date}"
- Filter WhoCards by "classId" == classes[place].id
## classes[place].left == classes[place].places
- WhoHint.text = "Nobody is booked in yet"
## Else
- WhoHint.text = "Who’s coming (tap a name when they pay)"
