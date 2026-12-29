**Logic overview**
- Nothing in the plan is left out. Today (on Hires, starting at today's date) is the day every late figure counts to. Changing it recounts Total to collect, Late count and the Late today list, which shows only hires past their due back day. The plan gives no year, so the sample dates are 2027 (3 May and 10 May, stored as 2027-05-03 and 2027-05-10).
- Tapping a hire in either list remembers its place and opens Hire with its tool, who and due back filled in. Days late counts from Due back to Returned on, or to Today when Returned on is empty. Late fee is days times $15 (variable `feePerDay`). Late warning says "Late by N days" or "On time". Changing Due back or Returned on updates all three words at once.
- Save checks Tool, Who and Due back first (ChecksForm with MustBeFilledIn). It then updates that hire, or adds a new one with a new id after New hire. Returned removes the hire, so its fee drops out of Total to collect. The return date is not kept.
- Added for the logic: an `id (number)` column on hires, variables `checkDate`, `feePerDay`, `totalToCollect`, `lateCount`, `lateDays` and `hireIndex`, and functions `CountLate`, `ShowHires` and `ShowLateness`. Every name and every way between screens is kept.

Prompt: App Builder 2.70.0

```markdown
# App Tool hire

- event text: 3
- size: web
- theme: light
- variable checkDate = ""
- variable feePerDay = 15
- variable totalToCollect = 0
- variable lateCount = 0
- variable lateDays = 0
- variable hireIndex = -1
- table hires: id (number), tool, who, dueBack (remembered)

  | id | tool | who | dueBack |
  |---|---|---|---|
  | 1 | Hedge trimmer | Priya | 2027-05-03 |
  | 2 | Floor sander | Tom | 2027-05-10 |

---

# Screen Hires

- height: 676
- HiresHeading: text "Hires"; x: 120; y: 24; width: 560; height: 28
- TotalToCollectText: text ""; x: 120; y: 64; width: 560; height: 28
- LateCountText: text ""; x: 120; y: 104; width: 560; height: 28
- TodayInput: text input; x: 120; y: 144; width: 560; height: 66; label: "Today"; takes: "date"
- LateTodayCards: cards; x: 120; y: 222; width: 560; height: 180; shows: hires; titleField: "tool"; bodyField: "who"; layout: "stack"
- LateFeeText: text "Late fee: {asMoney(max(0, daysBetween(row.dueBack, checkDate)) * feePerDay)}"; in: LateTodayCards; width: 500; height: 24
- OutNowCards: cards; x: 120; y: 414; width: 560; height: 180; shows: hires; titleField: "tool"; bodyField: "who"; layout: "stack"
- DueBackText: text "Due back: {asDate(row.dueBack)}"; in: OutNowCards; width: 500; height: 24
- NewHireButton: button "New hire"; x: 120; y: 606; width: 560; height: 46

// Opening Hires restores the Today date, counts the late hires and filters the late list
## Screen starts
- checkDate = if(checkDate == "", today(), checkDate)
- TodayInput.text = checkDate
- CountLate()
- ShowHires()

// Changing Today recounts the late hires for that day
## TodayInput.text changed
- checkDate = if(TodayInput.text == "", today(), TodayInput.text)
- CountLate()
- ShowHires()

// Tapping a hire remembers its place in the table and opens it on Hire
## LateTodayCards.item clicked
- hireIndex = indexOf(hires, LateTodayCards.clickedItem)
- Go to Hire

## OutNowCards.item clicked
- hireIndex = indexOf(hires, OutNowCards.clickedItem)
- Go to Hire

// New hire opens a blank Hire screen
## NewHireButton clicked
- hireIndex = -1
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

// Opening a hire loads its saved values; a new hire starts blank and shows no fee
## Screen starts
### hireIndex >= 0
- ToolInput.text = hires[hireIndex].tool
- WhoInput.text = hires[hireIndex].who
- DueBackInput.text = hires[hireIndex].dueBack
- ShowLateness()
### Else
- ShowLateness()

// Changing Due back or Returned on works out the late days, fee and warning again
## DueBackInput.text changed
- ShowLateness()

## ReturnedOnInput.text changed
- ShowLateness()

// Save checks the boxes, then updates this hire or adds a new one
## SaveButton clicked
### SaveButton.ChecksForm.passed == true
#### hireIndex == -1
- Add row to hires: id = if(count(hires) == 0, 1, max(hires, "id") + 1), tool = ToolInput.text, who = WhoInput.text, dueBack = DueBackInput.text
- Go to Hires
#### Else
- hires[hireIndex].tool = ToolInput.text
- hires[hireIndex].who = WhoInput.text
- hires[hireIndex].dueBack = DueBackInput.text
- Go to Hires

// Returned removes the hire, so its late fee leaves the total on Hires
## ReturnedButton clicked
### hireIndex >= 0
- Remove hires[hireIndex]
- Go to Hires
### Else
- Go to Hires

// Back leaves without saving
## BackButton clicked
- Go to Hires

---

// Adds up the hires still out and past due on Today, with their late fees
# Function CountLate()
- lateCount = 0
- totalToCollect = 0
## For each row in hires where row.dueBack < checkDate
- lateCount += 1
- totalToCollect += max(0, daysBetween(row.dueBack, checkDate)) * feePerDay

// Shows the two totals and keeps the late list to hires past due on Today
# Function ShowHires()
- TotalToCollectText.text = "Total to collect: {asMoney(totalToCollect)}"
- LateCountText.text = "Late count: {lateCount} late"
- Filter LateTodayCards by "dueBack" < checkDate

// Works out days late, late fee and the warning for the hire on screen
# Function ShowLateness()
- lateDays = if(DueBackInput.text == "", 0, max(0, daysBetween(DueBackInput.text, if(ReturnedOnInput.text == "", checkDate, ReturnedOnInput.text))))
- DaysLateText.text = "Days late: {lateDays}"
- LateFeeText.text = "Late fee: {asMoney(lateDays * feePerDay)}"
- LateWarningText.text = if(lateDays > 1, "Late warning: Late by {lateDays} days", if(lateDays == 1, "Late warning: Late by 1 day", "Late warning: On time"))
```

Missing from App Builder:
- The plan's dates have no year, so the sample rows use 2027 and are stored as YYYY-MM-DD dates.
- The plan types "6 May" into date boxes. The instructions only show dates like 2027-05-06, so I assumed a date box accepts a typed day and month. If it does not, type 2027-05-06 instead.
- What Today means when it is blank was not given, so it uses today's real date.
- The instructions do not say a loop can sit inside a function. CountLate uses the same loop form as screen events.
- Returned on is only used for the fee; the return date is not saved anywhere, since the plan removes the hire.
