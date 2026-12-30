**Logic overview**

- Each hire's days late run from Due back to Returned on, or to Today when Returned on is blank, and never go below 0. Late fee is those days times $15 (a variable, feePerDay). The hires table computes daysLate, lateFee and isLate for every row, so these update with no event. Late warning says "Late by 3 days", "Late by 1 day" or "On time".
- Total to collect and Late count are sums over the hires table, so they change when Today changes, when a hire is saved, or when one is returned. Words can't hold formulas, so their text is set when Hires opens and when Today changes. The late list shows only hires with days late above 0. Out now shows every hire.
- Tapping a hire, or New hire, stores its id in chosenId (0 for a new hire) and opens Hire. Hire loads the row, and Days late, Late fee and Late warning update as Due back or Returned on change. Save checks Tool, Who and Due back first, then adds a new row or updates the chosen one. Returned removes the hire. Back leaves without changes.
- Added beyond the plan: an id column (rows are found by id, not name, and blank ids are filled in when Hires opens), the todayDate and chosenId variables, a LateDays function shared by the table and Hire, and nextId. Dates are full dates now: the saved rows read 2027-05-03 and 2027-05-10 (were "3 May" and "10 May"), and typed dates like 6 May mean 2027-05-06, because the sums need real dates.
- I could not run the app. I checked the plan's steps against this logic by hand; for example, Get a tool back gives 3 days, $45, then $0 after Returned.

Prompt: App Builder 2.76.0

```markdown
# App Tool hire

- event text: 3
- size: web
- theme: light
- variable todayDate = ""
- variable chosenId = 0
- variable shownDays = 0
- variable feePerDay = 15
- computed totalToCollect = sum(hires, "lateFee")
- computed lateCount = sum(hires, "isLate")
- computed nextId

- table hires: id (number), tool, who, dueBack, daysLate (computed), lateFee (computed), isLate (computed) (remembered)
  - computed daysLate = LateDays(dueBack, "", todayDate)
  - computed lateFee = daysLate * feePerDay
  - computed isLate = if(daysLate > 0, 1, 0)

  | id | tool | who | dueBack |
  |---|---|---|---|
  | 1 | Hedge trimmer | Priya | 2027-05-03 |
  | 2 | Floor sander | Tom | 2027-05-10 |

---

# Computed nextId

// The id for a new hire: one more than the biggest id so far
## count(hires) == 0
- Return 1
## Else
- Return max(hires, "id") + 1

---

# Function LateDays(dueDate, returnedDate, todayDay)

// Days late, from due back to the day returned (or to today), never below 0
- until = if(todayDay == "", today(), todayDay)
## returnedDate != ""
- until = returnedDate
## Always
- days = if(dueDate == "", 0, daysBetween(dueDate, until))
- Return max(0, days)

---

# Screen Hires

- height: 676
- HiresHeading: text "Hires"; x: 120; y: 24; width: 560; height: 28
- TotalToCollectText: text ""; x: 120; y: 64; width: 560; height: 28
- LateCountText: text ""; x: 120; y: 104; width: 560; height: 28
- TodayInput: text input; x: 120; y: 144; width: 560; height: 66; label: "Today"; takes: "date"
- LateTodayCards: cards; x: 120; y: 222; width: 560; height: 180; shows: hires; titleField: "tool"; bodyField: "who"; layout: "stack"
- LateFeeCardText: text "Late fee: {asMoney(row.lateFee)}"; in: LateTodayCards; height: 24
- OutNowCards: cards; x: 120; y: 414; width: 560; height: 180; shows: hires; titleField: "tool"; bodyField: "who"; layout: "stack"
- DueBackCardText: text "Due back: {asDate(row.dueBack)}"; in: OutNowCards; height: 24
- NewHireButton: button "New hire"; x: 120; y: 606; width: 560; height: 46

// Show the totals, keep only the late hires in the late list, and give old rows an id
## Screen starts
- TodayInput.text = todayDate
- TotalToCollectText.text = "Total to collect: {asMoney(totalToCollect)}"
- LateCountText.text = "Late count: {lateCount} late"
- Filter LateTodayCards by "daysLate" > 0
### For each row in hires where row.id == ""
- hires[index].id = nextId

// When Today changes, the late fees and counts are worked out to that day
## TodayInput.text changed
- todayDate = TodayInput.text
- TotalToCollectText.text = "Total to collect: {asMoney(totalToCollect)}"
- LateCountText.text = "Late count: {lateCount} late"

// Tapping a hire, or New hire, opens Hire with that hire (or a blank one)
## LateTodayCards.item clicked
- chosenId = LateTodayCards.clickedItem.id
- Go to Hire

## OutNowCards.item clicked
- chosenId = OutNowCards.clickedItem.id
- Go to Hire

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

// On opening, load the chosen hire (if any) and work out its late days, fee and warning
## Screen starts
- shownDays = 0
### For each row in hires where row.id == chosenId
- ToolInput.text = row.tool
- WhoInput.text = row.who
- DueBackInput.text = row.dueBack
- shownDays = LateDays(row.dueBack, "", todayDate)
### Always
- DaysLateText.text = "Days late: {shownDays}"
- LateFeeText.text = "Late fee: {asMoney(shownDays * feePerDay)}"
### shownDays > 1
- LateWarningText.text = "Late by {shownDays} days"
### Else if shownDays == 1
- LateWarningText.text = "Late by 1 day"
### Else
- LateWarningText.text = "On time"

// Due back changes the late days, fee and warning at once
## DueBackInput.text changed
- shownDays = LateDays(DueBackInput.text, ReturnedOnInput.text, todayDate)
- DaysLateText.text = "Days late: {shownDays}"
- LateFeeText.text = "Late fee: {asMoney(shownDays * feePerDay)}"
### shownDays > 1
- LateWarningText.text = "Late by {shownDays} days"
### Else if shownDays == 1
- LateWarningText.text = "Late by 1 day"
### Else
- LateWarningText.text = "On time"

// Returned on changes the late days, fee and warning at once
## ReturnedOnInput.text changed
- shownDays = LateDays(DueBackInput.text, ReturnedOnInput.text, todayDate)
- DaysLateText.text = "Days late: {shownDays}"
- LateFeeText.text = "Late fee: {asMoney(shownDays * feePerDay)}"
### shownDays > 1
- LateWarningText.text = "Late by {shownDays} days"
### Else if shownDays == 1
- LateWarningText.text = "Late by 1 day"
### Else
- LateWarningText.text = "On time"

// Save, once the boxes pass: a new hire is added, a chosen one is updated, then Hires opens
## SaveButton.ChecksForm.passed == true
### chosenId == 0
- Add row to hires: id = nextId, tool = ToolInput.text, who = WhoInput.text, dueBack = DueBackInput.text
### For each row in hires where row.id == chosenId
- hires[index].tool = ToolInput.text
- hires[index].who = WhoInput.text
- hires[index].dueBack = DueBackInput.text
### Always
- Go to Hires

// Returned removes the hire from hires, then Hires opens
## ReturnedButton clicked
- Remove rows from hires where row.id == chosenId
- Go to Hires

// Back leaves without changes
## BackButton clicked
- Go to Hires
```

Missing from App Builder:
nothing

