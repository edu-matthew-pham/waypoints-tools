**Logic overview**

- Everything in the plan is built. One part is unverified: there is no days-between formula, so days are counted with `minutesBetween` divided by 1440, which I could not test here.
- Late fee and totals: each hire still out is counted to its Returned on date, or to Today when that is empty, at $15 a day. Typing Today on Hires refreshes the Late today list, Total to collect and Late count, and reopening Hires does the same.
- Tapping a hire in either list (or New hire) opens Hire with that hire's boxes loaded. Save checks Tool, Who and Due back, then adds a new hire or updates the chosen one. Returned removes it, so it drops out of the lists and totals. Back changes nothing.
- Added for the logic: an `id` column on hires (so each row is found by its own number), a `lateHires` table rebuilt from hires each time Hires opens or Today changes, and the variables `countDate` (Today), `chosenId` and the working values. The sample dates are now 2027-05-03 and 2027-05-10, so they can be counted.

Prompt: App Builder 2.67.0

```markdown
# App Tool hire

- event text: 3
- size: web
- theme: light
- variable countDate = ""
- variable chosenId = 0
- variable lateTotal = 0
- variable lateCount = 0
- variable rowDays = 0
- variable dueDay = ""
- variable endDay = ""
- variable daysLate = 0
- variable lateFee = 0
- table hires: id (number), tool, who, dueBack (remembered)

  | id | tool | who | dueBack |
  |---|---|---|---|
  | 1 | Hedge trimmer | Priya | 2027-05-03 |
  | 2 | Floor sander | Tom | 2027-05-10 |

- table lateHires: id (number), tool, who, lateFee (number)

---

# Screen Hires

- height: 676
- HiresHeading: text "Hires"; x: 120; y: 24; width: 560; height: 28
- TotalToCollectText: text ""; x: 120; y: 64; width: 560; height: 28
- LateCountText: text ""; x: 120; y: 104; width: 560; height: 28
- TodayInput: text input; x: 120; y: 144; width: 560; height: 66; label: "Today"; takes: "date"
- LateTodayCards: cards; x: 120; y: 222; width: 560; height: 180; shows: lateHires; titleField: "tool"; bodyField: "who"; layout: "stack"
- LateTodayFeeText: text "Late fee {asMoney(row.lateFee)}"; in: LateTodayCards
- OutNowCards: cards; x: 120; y: 414; width: 560; height: 180; shows: hires; titleField: "tool"; bodyField: "who"; layout: "stack"
- OutNowDueText: text "Due back {asDate(row.dueBack)}"; in: OutNowCards
- NewHireButton: button "New hire"; x: 120; y: 606; width: 560; height: 46

// Start: count from Today, then fill the late list and the totals
## Screen starts
- countDate = if(countDate == "", today(), countDate)
- TodayInput.text = countDate
- RefreshLate()
- ShowTotals()

// Changing Today re-counts every hire still out
## TodayInput.text changed
- countDate = if(TodayInput.text == "", today(), TodayInput.text)
- RefreshLate()
- ShowTotals()

// Tapping a hire in either list opens it on the Hire screen
## LateTodayCards.item clicked
- chosenId = LateTodayCards.clickedItem.id
- Go to Hire

## OutNowCards.item clicked
- chosenId = OutNowCards.clickedItem.id
- Go to Hire

// New hire opens Hire with no hire chosen, so its boxes start blank
## NewHireButton clicked
- chosenId = 0
- Go to Hire

---

# Screen Hire

- height: 682
- HireHeading: text "Hire"; x: 120; y: 24; width: 560; height: 28
- ToolInput: text input; x: 120; y: 64; width: 560; height: 66; label: "Tool"
  - behaviour MustBeFilledIn
- WhoInput: text input; x: 120; y: 142; width: 560; height: 66; label: "Who"
  - behaviour MustBeFilledIn
- DueBackInput: text input; x: 120; y: 220; width: 560; height: 66; label: "Due back"; takes: "date"
  - behaviour MustBeFilledIn
- ReturnedOnInput: text input; x: 120; y: 298; width: 560; height: 66; label: "Returned on"; takes: "date"
- DaysLateText: text ""; x: 120; y: 376; width: 560; height: 28
- LateFeeText: text ""; x: 120; y: 416; width: 560; height: 28
- LateWarningText: text ""; x: 120; y: 456; width: 560; height: 28
- SaveButton: button "Save"; x: 120; y: 496; width: 560; height: 46
  - behaviour ChecksForm; within: screen
- ReturnedButton: button "Returned"; x: 120; y: 554; width: 560; height: 46
- BackButton: button "Back"; x: 120; y: 612; width: 560; height: 46

// Opening the screen loads the chosen hire, or leaves the boxes blank for a new one
## Screen starts
### For each row in hires where row.id == chosenId
- ToolInput.text = row.tool
- WhoInput.text = row.who
- DueBackInput.text = row.dueBack
### Always
- ShowLate()

// Changing the due or returned date works out the late days and fee again
## DueBackInput.text changed
- ShowLate()

## ReturnedOnInput.text changed
- ShowLate()

// Save adds a new hire, or updates the chosen one, once the boxes pass their checks
## SaveButton clicked
### SaveButton.ChecksForm.passed == true
#### chosenId == 0
- chosenId = if(count(hires) == 0, 1, max(hires, "id") + 1)
- Add row to hires: id = chosenId, tool = ToolInput.text, who = WhoInput.text, dueBack = DueBackInput.text
#### For each row in hires where row.id == chosenId
- hires[index].tool = ToolInput.text
- hires[index].who = WhoInput.text
- hires[index].dueBack = DueBackInput.text
#### Always
- Go to Hires

// Returned removes the chosen hire, so it leaves the lists and the totals
## ReturnedButton clicked
### For each row in hires where row.id == chosenId
- Remove hires[index]
### Always
- Go to Hires

// Back leaves without changing anything
## BackButton clicked
- Go to Hires

// Works out the days late and the fee for this hire, counted to Returned on or to Today
# Function ShowLate()
- dueDay = if(DueBackInput.text == "", countDate, DueBackInput.text)
- endDay = if(ReturnedOnInput.text == "", countDate, ReturnedOnInput.text)
- daysLate = max(0, round(minutesBetween(dueDay, endDay) / 1440))
- lateFee = daysLate * 15
- DaysLateText.text = "Days late: {daysLate}"
- LateFeeText.text = "Late fee: {asMoney(lateFee)}"
- LateWarningText.text = if(daysLate > 0, "Late by {daysLate} days", "On time")

// Rebuilds the late list: every hire still out, counted to Today, with a fee of $15 a day
# Function RefreshLate()
- Clear lateHires
### For each row in hires
- rowDays = max(0, round(minutesBetween(row.dueBack, countDate) / 1440))
#### rowDays > 0
- Add row to lateHires: id = row.id, tool = row.tool, who = row.who, lateFee = rowDays * 15

// Shows the total to collect and the late count on Hires
# Function ShowTotals()
- lateTotal = sum(lateHires, "lateFee")
- lateCount = count(lateHires)
- TotalToCollectText.text = "Total to collect: {asMoney(lateTotal)}"
- LateCountText.text = "Late count: {lateCount} late"
```

Missing from App Builder:
- A days-between formula: days are counted with `minutesBetween` divided by 1440 (not tested here).
- A date filter for "due before Today": the late list is a separate `lateHires` table rebuilt by a loop.
- A fee or due-date field on cards: Late fee and Due back are text objects placed inside the cards.
- Singular wording: "Late by 1 days" is shown as written, since there is no plural rule.
- Date entry: date boxes keep YYYY-MM-DD text, so "6 May" is typed as 2027-05-06 (the year is assumed).
