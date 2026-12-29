**Logic overview**

- Opening Hires or changing **Count up to** (it starts as today) works out each hire's days late and fee, at $15 a day, up to the return date, or up to Count up to if the tool is still out. It then updates **Late today**, **Total late fees** and the three lists.
- Tapping a hire opens it with its details filled in, and **New hire** opens a blank form. **Days late** and **Late fee** change as you type the dates.
- **Save** needs a tool, who and a due date, then adds or updates the hire and returns to Hires. **Remove** deletes that hire and its fee, and is hidden on a new hire.
- I added an id for each hire, columns for days late, fee, list group and card wording, variables for the chosen date, hire and totals, and a heading above each list. The example dates are now stored as 2027-05-03 and 2027-05-10 so they can be calculated.
- The expected results of "Take a tool back" and "Hire out a tool" each assume you start with only the two example hires. If you do them one after the other, the totals will differ.

Prompt: App Builder 2.70.0

```markdown
# App Late hires

- event text: 3
- variable countUpTo = ""
- variable hireId = 0
- variable feePerDay = 15
- variable hireDaysLate = 0
- variable lateCount = 0
- variable totalFees = 0
- table hires: id (number), tool, who, dueBack, returnedOn, daysLate (number), lateFee (number), status, details (remembered)

  | id | tool | who | dueBack | returnedOn | daysLate | lateFee | status | details |
  |---|---|---|---|---|---|---|---|---|
  | 1 | Hedge trimmer | Priya | 2027-05-03 |  | 0 | 0 |  |  |
  | 2 | Floor sander | Tom | 2027-05-10 |  | 0 | 0 |  |  |

---

# Screen Hires

- height: 968
- HiresHeading: text "Hires"; x: 120; y: 24; width: 560; height: 28
- CountUpToInput: text input; x: 120; y: 64; width: 560; height: 66; label: "Count up to"; takes: "date"
- LateTodayText: text "Late today"; x: 120; y: 142; width: 560; height: 28
- TotalLateFeesText: text "Total late fees"; x: 120; y: 182; width: 560; height: 28
- LateHiresHeading: text "Late hires"; x: 120; y: 222; width: 560; height: 28
- LateHiresCards: cards; x: 120; y: 258; width: 560; height: 180; shows: hires; titleField: "tool"; bodyField: "details"; layout: "stack"
- ReturnedLateHeading: text "Returned late"; x: 120; y: 450; width: 560; height: 28
- ReturnedLateCards: cards; x: 120; y: 486; width: 560; height: 180; shows: hires; titleField: "tool"; bodyField: "details"; layout: "stack"
- OtherHiresHeading: text "Other hires"; x: 120; y: 678; width: 560; height: 28
- OtherHiresCards: cards; x: 120; y: 714; width: 560; height: 180; shows: hires; titleField: "tool"; bodyField: "details"; layout: "stack"
- NewHireButton: button "New hire"; x: 120; y: 906; width: 560; height: 46

// Start counting up to today unless a date was already chosen
## Screen starts
### countUpTo == ""
- countUpTo = today()
### Always
- CountUpToInput.text = countUpTo
- UpdateHires()
- Filter LateHiresCards by "status" == "late"
- Filter ReturnedLateCards by "status" == "returnedLate"
- Filter OtherHiresCards by "status" == "other"

// Work everything out again for the chosen date
## CountUpToInput.text changed
- countUpTo = CountUpToInput.text
### countUpTo == ""
- countUpTo = today()
### Always
- UpdateHires()

// Open the tapped hire, found by its id
## LateHiresCards.item clicked
- hireId = LateHiresCards.clickedItem.id
- Go to Hire

## ReturnedLateCards.item clicked
- hireId = ReturnedLateCards.clickedItem.id
- Go to Hire

## OtherHiresCards.item clicked
- hireId = OtherHiresCards.clickedItem.id
- Go to Hire

// An id of 0 means a new hire
## NewHireButton clicked
- hireId = 0
- Go to Hire

---

# Screen Hire

- height: 642
- HireHeading: text "Hire"; x: 120; y: 24; width: 560; height: 28
- ToolInput: text input; x: 120; y: 64; width: 560; height: 66; label: "Tool"
  - behaviour MustBeFilledIn
- WhoInput: text input; x: 120; y: 142; width: 560; height: 66; label: "Who"
  - behaviour MustBeFilledIn
- DueBackInput: text input; x: 120; y: 220; width: 560; height: 66; label: "Due back"; takes: "date"
  - behaviour MustBeFilledIn
- ReturnedOnInput: text input; x: 120; y: 298; width: 560; height: 66; label: "Returned on"; takes: "date"
- DaysLateText: text "Days late"; x: 120; y: 376; width: 560; height: 28
- LateFeeText: text "Late fee"; x: 120; y: 416; width: 560; height: 28
- SaveButton: button "Save"; x: 120; y: 456; width: 560; height: 46
  - behaviour ChecksForm; within: screen
- RemoveButton: button "Remove"; x: 120; y: 514; width: 560; height: 46
- BackButton: button "Back"; x: 120; y: 572; width: 560; height: 46

// Fill in the chosen hire, or leave the form blank for a new one
## Screen starts
### For each row in hires where row.id == hireId
- ToolInput.text = row.tool
- WhoInput.text = row.who
- DueBackInput.text = row.dueBack
- ReturnedOnInput.text = row.returnedOn
### hireId == 0
- Hide RemoveButton
### Always
- ShowHireFee()

// Keep the days and fee up to date while dates are entered
## DueBackInput.text changed
- ShowHireFee()

## ReturnedOnInput.text changed
- ShowHireFee()

// Save only when the needed boxes are filled in
## SaveButton clicked
### SaveButton.ChecksForm.passed == true
#### hireId == 0
- Add row to hires: id = if(count(hires) == 0, 1, max(hires, "id") + 1), tool = ToolInput.text, who = WhoInput.text, dueBack = DueBackInput.text, returnedOn = ReturnedOnInput.text
#### For each row in hires where row.id == hireId
- hires[index].tool = ToolInput.text
- hires[index].who = WhoInput.text
- hires[index].dueBack = DueBackInput.text
- hires[index].returnedOn = ReturnedOnInput.text
#### Always
- Go to Hires

// Remove this hire and its fee
## RemoveButton clicked
- Remove rows from hires where row.id == hireId
- Go to Hires

// Leave without saving
## BackButton clicked
- Go to Hires

---

# Function UpdateHires()

// Work out each fee, sort each hire into its list, then show the totals
### For each row in hires
- hires[index].daysLate = max(0, daysBetween(row.dueBack, if(row.returnedOn == "", countUpTo, row.returnedOn)))
- hires[index].lateFee = hires[index].daysLate * feePerDay
- hires[index].status = "other"
- hires[index].details = "{row.who}, due back {asDate(row.dueBack)}"
### For each row in hires where row.daysLate > 0 and row.returnedOn == ""
- hires[index].status = "late"
- hires[index].details = "{row.who}, due back {asDate(row.dueBack)}, days late: {row.daysLate}, late fee: {asMoney(row.lateFee)}"
### For each row in hires where row.daysLate > 0 and row.returnedOn != ""
- hires[index].status = "returnedLate"
- hires[index].details = "{row.who}, returned on {asDate(row.returnedOn)}, late fee: {asMoney(row.lateFee)}"
### Always
- lateCount = count(filter(hires, "status", "late"))
- totalFees = sum(hires, "lateFee")
- LateTodayText.text = "Late today: {lateCount}"
- TotalLateFeesText.text = "Total late fees: {asMoney(totalFees)}"

# Function ShowHireFee()

// Show the days late and fee for what's in the form
- hireDaysLate = 0
### DueBackInput.text != ""
- hireDaysLate = max(0, daysBetween(DueBackInput.text, if(ReturnedOnInput.text == "", countUpTo, ReturnedOnInput.text)))
### Always
- DaysLateText.text = "Days late: {hireDaysLate}"
- LateFeeText.text = "Late fee: {asMoney(hireDaysLate * feePerDay)}"
```

Missing from App Builder:
nothing

