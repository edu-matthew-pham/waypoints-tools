**Logic overview**

- **Count up to** starts at today. When it changes, or you return to Hires, every hire's days late and fee ($15 a day) are worked out again, up to the returned date or, if the tool is still out, up to the Count up to date.
- Late today counts tools still out past their due date, and Total late fees adds every fee in the table. Each hire shows in one list: Late hires, Returned late, or Other hires (which includes tools returned on time).
- Tapping a hire opens it, and New hire opens an empty form. Days late and Late fee update as you change the dates. Save checks Tool, Who and Due back, and Remove deletes the hire (the button is hidden for a new one).
- I added columns for an id, days late, late fee, which list and the card's words, plus headings over the three lists and a few working variables. The example dates are now written in the date box's own format (2027-05-03).

Prompt: App Builder 2.67.0

```markdown
# App Late hires

- event text: 3
- variable countDate = ""
- variable hireId = 0
- variable endDate = ""
- variable shiftedYear = 0
- variable shiftedMonth = 0
- variable shownDays = 0
- variable lateCount = 0
- variable totalFees = 0
- list dateParts = []
- table hires: tool, who, dueBack, returnedOn, id (number), daysLate (number), lateFee (number), listName, summary (remembered)

  | tool | who | dueBack | returnedOn | id | daysLate | lateFee | listName | summary |
  |---|---|---|---|---|---|---|---|---|
  | Hedge trimmer | Priya | 2027-05-03 | (empty) | 1 | 0 | 0 | other | (empty) |
  | Floor sander | Tom | 2027-05-10 | (empty) | 2 | 0 | 0 | other | (empty) |

---

# Screen Hires

- height: 954
- HiresHeading: text "Hires"; x: 120; y: 24; width: 560; height: 28
- CountUpToInput: text input; x: 120; y: 64; width: 560; height: 66; label: "Count up to"; takes: "date"
- LateTodayText: text "Late today"; x: 120; y: 142; width: 560; height: 28
- TotalLateFeesText: text "Total late fees"; x: 120; y: 182; width: 560; height: 28
- LateHiresHeading: text "Late hires"; x: 120; y: 222; width: 560; height: 28
- LateHiresCards: cards; x: 120; y: 254; width: 560; height: 180; shows: hires; titleField: "tool"; bodyField: "summary"; layout: "stack"
- ReturnedLateHeading: text "Returned late"; x: 120; y: 446; width: 560; height: 28
- ReturnedLateCards: cards; x: 120; y: 478; width: 560; height: 180; shows: hires; titleField: "tool"; bodyField: "summary"; layout: "stack"
- OtherHiresHeading: text "Other hires"; x: 120; y: 670; width: 560; height: 28
- OtherHiresCards: cards; x: 120; y: 702; width: 560; height: 180; shows: hires; titleField: "tool"; bodyField: "summary"; layout: "stack"
- NewHireButton: button "New hire"; x: 120; y: 894; width: 560; height: 46

// Show up-to-date figures and put each hire in its own list
## Screen starts
- RefreshHires()
- CountUpToInput.text = countDate
- Filter LateHiresCards by "listName" == "late"
- Filter ReturnedLateCards by "listName" == "returned"
- Filter OtherHiresCards by "listName" == "other"

// Work everything out again for the chosen date
## CountUpToInput.text changed
- countDate = CountUpToInput.text
- RefreshHires()

// Remember which hire was tapped, then open it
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

// Fill in the tapped hire, or leave the form empty for a new one
## Screen starts
### For each row in hires where row.id == hireId
- ToolInput.text = row.tool
- WhoInput.text = row.who
- DueBackInput.text = row.dueBack
- ReturnedOnInput.text = row.returnedOn

### hireId == 0
- Hide RemoveButton

### Always
- ShowFee()

// Keep the days and fee matching the dates typed
## DueBackInput.text changed
- ShowFee()

## ReturnedOnInput.text changed
- ShowFee()

// Add a new hire or update the open one, once the boxes are filled in
## SaveButton clicked
### SaveButton.ChecksForm.passed == true
#### hireId == 0
- hireId = if(count(hires) == 0, 1, max(hires, "id") + 1)
- Add row to hires: tool = ToolInput.text, who = WhoInput.text, dueBack = DueBackInput.text, returnedOn = ReturnedOnInput.text, id = hireId, daysLate = 0, lateFee = 0, listName = "other", summary = ""

#### Else
##### For each row in hires where row.id == hireId
- hires[index].tool = ToolInput.text
- hires[index].who = WhoInput.text
- hires[index].dueBack = DueBackInput.text
- hires[index].returnedOn = ReturnedOnInput.text

#### Always
- Go to Hires

// Delete the open hire, so its fee no longer counts
## RemoveButton clicked
### For each row in hires where row.id == hireId
- Remove hires[index]

### Always
- Go to Hires

// Leave without saving
## BackButton clicked
- Go to Hires

---

# Function DayNumber(date)

// Turns a date into a count of days, so two dates can be subtracted
- dateParts = split(date, "-")
- shiftedYear = int(dateParts[0]) - if(int(dateParts[1]) <= 2, 1, 0)
- shiftedMonth = int(dateParts[1]) + if(int(dateParts[1]) <= 2, 12, 0)
- Return 365 * shiftedYear + floor(shiftedYear / 4) - floor(shiftedYear / 100) + floor(shiftedYear / 400) + floor((153 * (shiftedMonth - 3) + 2) / 5) + int(dateParts[2])

# Function RefreshHires()

// Works out every hire's days late and fee, then the two totals
- countDate = if(countDate == "", today(), countDate)

### For each row in hires
- endDate = if(row.returnedOn == "", countDate, row.returnedOn)
- hires[index].daysLate = max(0, DayNumber(endDate) - DayNumber(row.dueBack))
- hires[index].lateFee = hires[index].daysLate * 15
- hires[index].listName = if(hires[index].daysLate == 0, "other", if(row.returnedOn == "", "late", "returned"))

#### hires[index].listName == "other"
- hires[index].summary = "{row.who} · due back {asDate(row.dueBack)}"

#### hires[index].listName == "late"
- hires[index].summary = "{row.who} · due back {asDate(row.dueBack)} · days late: {hires[index].daysLate} · late fee: {asMoney(hires[index].lateFee)}"

#### hires[index].listName == "returned"
- hires[index].summary = "{row.who} · returned on {asDate(row.returnedOn)} · late fee: {asMoney(hires[index].lateFee)}"

### Always
- lateCount = count(filter(hires, "listName", "late"))
- totalFees = sum(hires, "lateFee")
- LateTodayText.text = "Late today: {lateCount}"
- TotalLateFeesText.text = "Total late fees: {asMoney(totalFees)}"

# Function ShowFee()

// Shows the days late and fee for the dates in the boxes
- shownDays = 0

### DueBackInput.text != ""
- endDate = if(ReturnedOnInput.text == "", countDate, ReturnedOnInput.text)
- shownDays = max(0, DayNumber(endDate) - DayNumber(DueBackInput.text))

### Always
- DaysLateText.text = "Days late: {shownDays}"
- LateFeeText.text = "Late fee: {asMoney(shownDays * 15)}"
```

Missing from App Builder:
- A formula for the days between two dates: I wrote a DayNumber function and subtracted its two answers.

