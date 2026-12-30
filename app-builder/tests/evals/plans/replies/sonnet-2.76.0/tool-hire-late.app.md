**Logic overview**

- **Counting days:** each hire's days late run from its due date to the day it came back, or to **Count up to** if it's still out (today, unless you change it). The fee is $15 a day, and the totals and the three lists (late and still out, returned late, everything else) update from that.
- **Changing hires:** tap a hire to edit it, or press **New hire**. **Days late** and **Late fee** update as you enter dates, **Save** asks for Tool, Who and Due back first, and **Remove** (hidden on a new hire) takes the hire and its fee away.
- **What I added:** worked-out columns for days late, late fee and status, a few variables, a heading over each list, and a "Returned" line under Other hires for tools that came back on time. I also rewrote the example dates so they can be used in sums.
- **Your steps:** I checked the numbers by hand but haven't run the app. **Hire out a tool** gives 2 late and $120 when you start from the two example hires; if you've just done **Take a tool back**, including Remove, you'll see 1 and $75.
- **Saving:** hires are kept in one browser on one device, so this version doesn't share them between staff.

Prompt: App Builder 2.76.0

```markdown
# App Late hires

- event text: 3
- variable feePerDay = 15
- variable countUpTo = ""
- variable chosenHire = -1
- variable daysOnForm = 0
- computed totalFees = sum(hires, "lateFee")
- computed lateCount
- table hires: tool, who, dueBack, returnedOn, daysLate (computed), lateFee (computed), status (computed) (remembered)
  - computed daysLate = DaysLateFor(dueBack, returnedOn, countUpTo)
  - computed lateFee = FeeFor(daysLate)

  | tool | who | dueBack | returnedOn |
  |---|---|---|---|
  | Hedge trimmer | Priya | 2027-05-03 |  |
  | Floor sander | Tom | 2027-05-10 |  |

# Computed hires.status
// Decides which of the three lists a hire belongs in
## daysLate > 0 and returnedOn == ""
- Return "late"
## Else if daysLate > 0
- Return "returnedLate"
## Else
- Return "other"

# Computed lateCount
- lateRows = filter(hires, "status", "late")
- Return count(lateRows)

---

# Function DaysLateFor(due, back, upTo)
// Count to the return date, or to the chosen date (else today) while the tool is still out
## due == ""
- Return 0
## Else if back != ""
- Return max(0, daysBetween(due, back))
## Else if upTo != ""
- Return max(0, daysBetween(due, upTo))
## Else
- Return max(0, daysBetween(due, today()))

# Function FeeFor(days)
- Return days * feePerDay

# Function ShowHires()
- Filter LateHiresCards by "status" == "late"
- Filter ReturnedLateCards by "status" == "returnedLate"
- Filter OtherHiresCards by "status" == "other"
- LateTodayText.text = "Late today: {lateCount}"
- TotalLateFeesText.text = "Total late fees: {asMoney(totalFees)}"

# Function ShowHireSums()
- daysOnForm = DaysLateFor(DueBackInput.text, ReturnedOnInput.text, countUpTo)
- DaysLateText.text = "Days late: {daysOnForm}"
- LateFeeText.text = "Late fee: {asMoney(FeeFor(daysOnForm))}"

---

# Screen Hires

- height: 1030
- HiresHeading: text "Hires"; x: 120; y: 24; width: 560; height: 28
- CountUpToInput: text input; x: 120; y: 64; width: 560; height: 66; label: "Count up to"; takes: "date"
- LateTodayText: text "Late today"; x: 120; y: 142; width: 560; height: 28
- TotalLateFeesText: text "Total late fees"; x: 120; y: 182; width: 560; height: 28
- LateHiresHeading: text "Late hires"; x: 120; y: 222; width: 560; height: 28
- LateHiresCards: cards; x: 120; y: 256; width: 560; height: 200; shows: hires; layout: "stack"
- LateToolText: text "{row.tool} · {row.who}"; in: LateHiresCards; width: 500; height: 28
- LateDueText: text "Due back {asDate(row.dueBack)}"; in: LateHiresCards; width: 500; height: 28
- LateSumText: text "Days late: {row.daysLate} · Late fee: {asMoney(row.lateFee)}"; in: LateHiresCards; width: 500; height: 28
- ReturnedLateHeading: text "Returned late"; x: 120; y: 468; width: 560; height: 28
- ReturnedLateCards: cards; x: 120; y: 502; width: 560; height: 200; shows: hires; layout: "stack"
- ReturnedToolText: text "{row.tool} · {row.who}"; in: ReturnedLateCards; width: 500; height: 28
- ReturnedDateText: text "Returned on {asDate(row.returnedOn)}"; in: ReturnedLateCards; width: 500; height: 28
- ReturnedFeeText: text "Late fee: {asMoney(row.lateFee)}"; in: ReturnedLateCards; width: 500; height: 28
- OtherHiresHeading: text "Other hires"; x: 120; y: 714; width: 560; height: 28
- OtherHiresCards: cards; x: 120; y: 748; width: 560; height: 200; shows: hires; layout: "stack"
- OtherToolText: text "{row.tool} · {row.who}"; in: OtherHiresCards; width: 500; height: 28
- OtherDueText: text "Due back {asDate(row.dueBack)}"; in: OtherHiresCards; width: 500; height: 28
- OtherReturnedText: text "Returned {asDate(row.returnedOn)}"; in: OtherHiresCards; width: 500; height: 28; hidden: row.returnedOn == ""
- NewHireButton: button "New hire"; x: 120; y: 960; width: 560; height: 46

// Fix example dates saved by the starter app, then show the lists for the chosen date
## Screen starts
### For each row in hires where row.dueBack == "3 May 2027"
- hires[index].dueBack = "2027-05-03"
### For each row in hires where row.dueBack == "10 May 2027"
- hires[index].dueBack = "2027-05-10"
### countUpTo == ""
- countUpTo = today()
### Always
- CountUpToInput.text = countUpTo
- ShowHires()

// Recount when the date changes
## CountUpToInput.text changed
- countUpTo = CountUpToInput.text
- ShowHires()

// Remember which hire was tapped, then open it
## LateHiresCards.item clicked
- chosenHire = indexOf(hires, LateHiresCards.clickedItem)
- Go to Hire

## ReturnedLateCards.item clicked
- chosenHire = indexOf(hires, ReturnedLateCards.clickedItem)
- Go to Hire

## OtherHiresCards.item clicked
- chosenHire = indexOf(hires, OtherHiresCards.clickedItem)
- Go to Hire

// Open an empty form
## NewHireButton clicked
- chosenHire = -1
- Go to Hire

---

# Screen Hire

- height: 690
- HireHeading: text "Hire"; x: 120; y: 24; width: 560; height: 28
- ToolInput: text input; x: 120; y: 64; width: 560; height: 66; label: "Tool"
  - behaviour MustBeFilledIn
- WhoInput: text input; x: 120; y: 154; width: 560; height: 66; label: "Who"
  - behaviour MustBeFilledIn
- DueBackInput: text input; x: 120; y: 244; width: 560; height: 66; label: "Due back"; takes: "date"
  - behaviour MustBeFilledIn
- ReturnedOnInput: text input; x: 120; y: 334; width: 560; height: 66; label: "Returned on"; takes: "date"
- DaysLateText: text "Days late"; x: 120; y: 424; width: 560; height: 28
- LateFeeText: text "Late fee"; x: 120; y: 464; width: 560; height: 28
- SaveButton: button "Save"; x: 120; y: 504; width: 560; height: 46
  - behaviour ChecksForm; within: screen
- RemoveButton: button "Remove"; x: 120; y: 562; width: 560; height: 46
- BackButton: button "Back"; x: 120; y: 620; width: 560; height: 46

// Fill in the tapped hire, or leave the form empty for a new one
## Screen starts
### chosenHire >= 0
- ToolInput.text = hires[chosenHire].tool
- WhoInput.text = hires[chosenHire].who
- DueBackInput.text = hires[chosenHire].dueBack
- ReturnedOnInput.text = hires[chosenHire].returnedOn
### Else
- Hide RemoveButton
### Always
- ShowHireSums()

// Keep the days late and fee matching the dates on the form
## DueBackInput.text changed
- ShowHireSums()

## ReturnedOnInput.text changed
- ShowHireSums()

// Save only when the needed boxes are filled in
## SaveButton clicked
### SaveButton.ChecksForm.passed == true
#### chosenHire >= 0
- hires[chosenHire].tool = ToolInput.text
- hires[chosenHire].who = WhoInput.text
- hires[chosenHire].dueBack = DueBackInput.text
- hires[chosenHire].returnedOn = ReturnedOnInput.text
- Go to Hires
#### Else
- Add row to hires: tool = ToolInput.text, who = WhoInput.text, dueBack = DueBackInput.text, returnedOn = ReturnedOnInput.text
- Go to Hires

// Take this hire and its fee out of the records
## RemoveButton clicked
### chosenHire >= 0
- Remove hires[chosenHire]
- chosenHire = -1
- Go to Hires

// Leave without saving
## BackButton clicked
- Go to Hires
```

Missing from App Builder:
nothing

