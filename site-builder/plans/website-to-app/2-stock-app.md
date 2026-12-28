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

- table changes: date, item, what (remembered)
- list lowItems = []
- variable chosen = -1

---

# Screen Stock

- MainMenu: menu; x: 0; y: 0; width: 800; height: 48; every screen: yes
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
