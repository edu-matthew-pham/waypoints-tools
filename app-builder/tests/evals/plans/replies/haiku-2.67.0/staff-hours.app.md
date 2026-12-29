**Logic overview**

- Not possible as planned: events cannot add days to a date, so a small Code function (extension `code`) gives the last day of each week, and its answer arrives a moment later. The PIN keeps nobody out: the owner PIN 4321 (added, since the plan had none) and the staff PINs are plain values, so anyone with a copy of the app can read them.
- Clock: Who and PIN pick the person. Start adds a shift row (name, today, time now, empty finish, id) only with the right PIN and when they are not already on shift. Finish fills in the finish time of the open row. Status says on or off shift. A wrong PIN shows Wrong PIN and changes no shift.
- Pay: the owner PIN unlocks the figures. Picking a person or a week works out the week's last day, copies that person's finished shifts in the week into `weekShifts` (half an hour off any shift over 5 hours), then sets Hours (the sum), Owed (hours times rate) and Break note (the count of shifts with the half hour off). Tapping a shift remembers its id and opens Fix.
- Fix and Staff: Fix says "Finish is before start" and saves only when the finish is after the start. Delete shift removes the row. Save person needs a name, PIN and rate (checked by ChecksForm). Remove person removes that person. Added: an `id` column on `shifts`, and variables for the chosen person, the week, the owner unlock and the shift being fixed.

Prompt: App Builder 2.67.0

```markdown
# App Bakery hours

- event text: 3
- size: web
- theme: light
- extension code
- variable whoName = "Mia"
- variable pickedPerson = "Mia"
- variable pickedWeek = ""
- variable weekEnd = ""
- variable ownerPin = 4321
- variable ownerOk = false
- variable pinOk = false
- variable onShift = false
- variable fixId = 0
- variable fixIndex = 0
- variable shiftHours = 0
- variable offCount = 0
- variable shiftWord = "shifts"
- variable weekHours = 0
- variable weekOwed = 0
- table staff: name, pin (number), rate (number) (remembered)

  | name | pin | rate |
  |---|---|---|
  | Mia | 1234 | 28 |
  | Leo | 5678 | 25 |

- table shifts: name, day, start, finish, id (number) (remembered)

  | name | day | start | finish | id |
  |---|---|---|---|---|
  | Mia | 2027-01-04 | 08:00 | 14:00 | 1 |
  | Mia | 2027-01-05 | 09:00 | 13:00 | 2 |

- table weekShifts: name, day, start, finish, hours (number), id (number)

---

# Screen Clock

- ClockHeading: text "Clock"; x: 120; y: 24; width: 560; height: 28
- WhoLabel: text "Who"; x: 120; y: 64; width: 560; height: 24
- WhoPicker: dropdown; x: 120; y: 92; width: 560; height: 42; shows: staff; field: "name"
- PINInput: text input; x: 120; y: 146; width: 560; height: 66; label: "PIN"; takes: "number"
- StatusText: text "Status"; x: 120; y: 224; width: 560; height: 28
- PINWarningText: text "PIN warning"; x: 120; y: 264; width: 560; height: 28
- StartButton: button "Start"; x: 120; y: 304; width: 560; height: 46
- FinishButton: button "Finish"; x: 120; y: 362; width: 560; height: 46
- OwnerButton: button "Owner"; x: 120; y: 420; width: 560; height: 46

// When Clock opens, keep the person picked last time and show their status.
## Screen starts
- WhoPicker.value = whoName
- ShowStatus()

// Picking a name shows whether that person is on shift.
## WhoPicker changed
- whoName = WhoPicker.value
- ShowStatus()
- PINWarningText.text = ""

// Check the PIN as it is typed: Wrong PIN until it matches the person's PIN.
## PINInput.text changed
- CheckPin(typed = PINInput.value)
### pinOk == false
- PINWarningText.text = "Wrong PIN"
### pinOk == true
- PINWarningText.text = ""

// Start: only with the right PIN, and only if the person is not already on shift. A wrong PIN changes no shift.
## StartButton clicked
- CheckPin(typed = PINInput.value)
### pinOk == false
- PINWarningText.text = "Wrong PIN"
### pinOk == true and onShift == false
- Add row to shifts: id = if(count(shifts) == 0, 1, max(shifts, "id") + 1), name = whoName, day = today(), start = time(), finish = ""
- ShowStatus()

// Finish: only with the right PIN, close the open shift of the person picked.
## FinishButton clicked
- CheckPin(typed = PINInput.value)
### pinOk == false
- PINWarningText.text = "Wrong PIN"
### For each row in shifts
#### pinOk == true and row.name == whoName and row.finish == "" and onShift == true
- shifts[index].finish = time()
### Always
- ShowStatus()

// Owner button opens Pay.
## OwnerButton clicked
- Go to Pay

---

# Screen Pay

- height: 862
- PayHeading: text "Pay"; x: 120; y: 24; width: 560; height: 28
- OwnerPINInput: text input; x: 120; y: 64; width: 560; height: 66; label: "Owner PIN"; takes: "number"
- PINWarningText2: text "PIN warning"; x: 120; y: 142; width: 560; height: 28
- PersonLabel: text "Person"; x: 120; y: 182; width: 560; height: 24
- PersonPicker: dropdown; x: 120; y: 210; width: 560; height: 42; shows: staff; field: "name"
- WeekStartingInput: text input; x: 120; y: 264; width: 560; height: 66; label: "Week starting"; takes: "date"
- HoursThisWeekText: text "Hours this week"; x: 120; y: 342; width: 560; height: 28
- OwedThisWeekText: text "Owed this week"; x: 120; y: 382; width: 560; height: 28
- BreakNoteText: text "Break note"; x: 120; y: 422; width: 560; height: 28
- ShiftsThisWeekCards: cards; x: 120; y: 462; width: 560; height: 260; shows: weekShifts; titleField: "name"; bodyField: "day"; layout: "stack"
- StaffButton: button "Staff"; x: 120; y: 734; width: 560; height: 46
- BackButton: button "Back"; x: 120; y: 792; width: 560; height: 46

// When Pay opens, bring back the person and week picked last time, and work the figures out again.
## Screen starts
- PersonPicker.value = pickedPerson
- WeekStartingInput.text = pickedWeek
- PINWarningText2.text = ""
- LastDayOfWeek(start = pickedWeek)

// Owner PIN: the figures show only when it is right. An empty box changes nothing.
## OwnerPINInput.text changed
### OwnerPINInput.text == ""
- PINWarningText2.text = ""
### not OwnerPINInput.text == ""
- ownerOk = if(OwnerPINInput.value == ownerPin, true, false)
- PINWarningText2.text = if(ownerOk, "", "Wrong PIN")
- Totals()
- Figures()

// Pay for the person picked.
## PersonPicker changed
- pickedPerson = PersonPicker.value
- Totals()
- Figures()

// The week: its last day is 6 days after the start, worked out by a small Code function. Its answer comes a moment later.
## WeekStartingInput.text changed
- pickedWeek = WeekStartingInput.text
- LastDayOfWeek(start = pickedWeek)

// When the last day comes back, work out the figures. A date that does not work clears them.
## LastDayOfWeek finished
- weekEnd = LastDayOfWeek.result
- Totals()
- Figures()

## LastDayOfWeek failed
- weekEnd = ""
- Totals()
- Figures()

// Tap a shift to fix it: remember its id, then open Fix.
## ShiftsThisWeekCards.item clicked
- fixId = ShiftsThisWeekCards.clickedItem.id
- Go to Fix

// Staff and Back buttons.
## StaffButton clicked
- Go to Staff

## BackButton clicked
- Go to Clock

---

# Screen Fix

- FixHeading: text "Fix"; x: 120; y: 24; width: 560; height: 28
- StartInput: text input; x: 120; y: 64; width: 560; height: 66; label: "Start"; takes: "time"
- FinishInput: text input; x: 120; y: 142; width: 560; height: 66; label: "Finish"; takes: "time"
- FixNoteText: text "Fix note"; x: 120; y: 220; width: 560; height: 28
- SaveFixButton: button "Save fix"; x: 120; y: 260; width: 560; height: 46
- DeleteShiftButton: button "Delete shift"; x: 120; y: 318; width: 560; height: 46
- BackButton2: button "Back"; x: 120; y: 376; width: 560; height: 46

// When Fix opens, show the tapped shift and remember its place in shifts.
## Screen starts
- FixNoteText.text = ""
### For each row in shifts
#### row.id == fixId
- fixIndex = index
- StartInput.text = row.start
- FinishInput.text = row.finish

// Finish must be after the start. Say so while typing.
## FinishInput.text changed
- FixNoteText.text = ""
### FinishInput.text <= StartInput.text
- FixNoteText.text = "Finish is before start"

// Save fix changes the shift only when the finish is after the start, then goes to Pay.
## SaveFixButton clicked
### FinishInput.text > StartInput.text
- shifts[fixIndex].start = StartInput.text
- shifts[fixIndex].finish = FinishInput.text
- Go to Pay

// Delete shift removes the tapped shift, then goes to Pay.
## DeleteShiftButton clicked
- Remove shifts[fixIndex]
- Go to Pay

## BackButton2 clicked
- Go to Pay

---

# Screen Staff

- height: 698
- StaffHeading: text "Staff"; x: 120; y: 24; width: 560; height: 28
- NameInput: text input; x: 120; y: 64; width: 560; height: 66; label: "Name"
  - behaviour MustBeFilledIn
- PINInput2: text input; x: 120; y: 142; width: 560; height: 66; label: "PIN"; takes: "number"
  - behaviour MustBeFilledIn
- RateInput: text input; x: 120; y: 220; width: 560; height: 66; label: "Rate"; takes: "number"
  - behaviour MustBeFilledIn
- StaffCards: cards; x: 120; y: 298; width: 560; height: 260; shows: staff; titleField: "name"; bodyField: "rate"; layout: "stack"
- SavePersonButton: button "Save person"; x: 120; y: 570; width: 560; height: 46
  - behaviour ChecksForm; within: screen
- StaffName: text "{row.name}"; x: 12; y: 12; width: 220; height: 24; in: StaffCards
- StaffRate: text "{row.rate}"; x: 12; y: 44; width: 220; height: 24; in: StaffCards
- RemovePersonButton: button "Remove person"; x: 12; y: 76; width: 120; height: 36; in: StaffCards
- BackButton3: button "Back"; x: 120; y: 628; width: 560; height: 46

// Save person adds a row to staff, once the form is complete.
## SavePersonButton clicked
### SavePersonButton.ChecksForm.passed == true
- Add row to staff: name = NameInput.text, pin = PINInput2.value, rate = RateInput.value
- NameInput.text = ""
- PINInput2.text = ""
- RateInput.text = ""

// Each person's Remove button removes that person from staff.
## RemovePersonButton clicked
- Remove staff[RemovePersonButton.index]

// Back goes to Pay.
## BackButton3 clicked
- Go to Pay

---

# Function CheckPin(typed)

// Is the PIN typed the right one for the person in Who?
- pinOk = if(count(filter(filter(staff, "name", whoName), "pin", typed)) > 0, true, false)

# Function ShowStatus()

// Is whoName on shift (a shift with no finish time yet)? Then say so in Status.
- onShift = if(count(filter(filter(shifts, "name", whoName), "finish", "")) > 0, true, false)
- StatusText.text = if(onShift, "{whoName} is on shift", "{whoName} is off shift")

# Function Totals()

// Copy the picked person's finished shifts in the week into weekShifts, with half an hour off any shift over 5 hours.
- Clear weekShifts
- offCount = 0
## For each row in shifts
### row.name == pickedPerson and row.finish > "" and row.day >= pickedWeek and row.day <= weekEnd and ownerOk == true
- shiftHours = minutesBetween(row.start, row.finish) / 60
- offCount += if(shiftHours > 5, 1, 0)
- Add row to weekShifts: id = row.id, name = row.name, day = row.day, start = row.start, finish = row.finish, hours = if(shiftHours > 5, shiftHours - 0.5, shiftHours)

# Function Figures()

// Work out the words on Pay from weekShifts, the rate and the owner PIN. Nothing shows until the PIN is right.
- weekHours = sum(weekShifts, "hours")
- weekOwed = weekHours * sum(filter(staff, "name", pickedPerson), "rate")
- shiftWord = if(offCount == 1, "shift", "shifts")
- HoursThisWeekText.text = if(ownerOk, if(weekEnd == "", "Type the week starting date", "Hours this week: {weekHours}"), "Type the owner PIN to see pay")
- OwedThisWeekText.text = if(ownerOk, if(weekEnd == "", "", "Owed this week: {asMoney(weekOwed)}"), "")
- BreakNoteText.text = if(ownerOk, if(weekEnd == "", "", "Half hour off on {offCount} {shiftWord}"), "")

---

# Code LastDayOfWeek

~~~python
def LastDayOfWeek(start):
    from datetime import date, timedelta
    return (date.fromisoformat(start) + timedelta(days=6)).isoformat()
~~~
```

Missing from App Builder:
- Adding days to a date: events cannot do it, so the Code function above (extension `code`) works out the week's last day, and the week's figures follow a moment later.
- Keeping people out with a PIN: the owner PIN and staff PINs are plain values, so anyone with a copy of the app can read them.
- Owner PIN 4321: the plan had none, so I added it as a plain variable. Once it is right, Pay stays unlocked until the app is reloaded.
