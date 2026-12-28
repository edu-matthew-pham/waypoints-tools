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

- table changes: date, item, what (remembered)
- list lowItems = []
- variable chosen = -1

---

# Screen Stock

- MainMenu: menu; x: 0; y: 0; width: 800; height: 48; every screen: yes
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
