**Logic overview**

- Not everything in the plan can be fully done: the owner PIN only shows "Wrong PIN" on Pay and does not lock Pay, Staff or Fix, because a PIN made with events keeps nobody out. Shifts are kept in one browser only.
- Clock: the staff PIN is checked on every change. A wrong PIN shows "Wrong PIN" and nothing starts or finishes. Start adds a shift for today from the time now, only with the right PIN and when that person is not already on shift. Finish sets the finish to the time now on the open shift. Status follows whether that person has an open shift.
- Pay: Person and Week starting are remembered in `chosenPerson` and `chosenWeek`, so they return after Fix. A `weekShifts` table (added) lists that person's shifts in the week, with the half hour taken off any shift over 5 hours. Hours this week is the total, Owed this week is that total times the rate, and Break note counts the shifts with the half hour off. These are worked out on every tick, so they stay right after any change.
- Fix: tapping a shift remembers its `id` (added to `shifts`, so rows are found by id, not name). A finish that is not after the start shows "Finish is before start" and is not saved. Save fix and Delete shift both return to Pay, which recalculates.
- Also added: an `id` column on `shifts` with the two example rows numbered 1 and 2, the owner PIN as `ownerPin`, a Remove person button on each staff card, and the staff boxes must pass before Save person adds a row.

Prompt: App Builder 2.70.0

```markdown
# App Bakery hours

- event text: 3
- size: web
- theme: light
- variable ownerPin = 4321
- variable chosenPerson = ""
- variable chosenWeek = ""
- variable weekEnd = ""
- variable fixShiftId = 0
- variable pinCount = 0
- variable openCount = 0
- variable breakCount = 0
- variable dayHours = 0
- variable hoursThisWeek = 0
- variable personRate = 0
- variable owedThisWeek = 0
- variable shiftWord = "shifts"

- table staff: name, pin (number), rate (number) (remembered)

  | name | pin | rate |
  |---|---|---|
  | Mia | 1234 | 28 |
  | Leo | 5678 | 25 |

- table shifts: id (number), name, day, start, finish (remembered)

  | id | name | day | start | finish |
  |---|---|---|---|---|
  | 1 | Mia | 2027-01-04 | 08:00 | 14:00 |
  | 2 | Mia | 2027-01-05 | 09:00 | 13:00 |

- table weekShifts: id (number), name, day, start, finish, hours (number)

---

# Screen Clock

- ClockHeading: text "Clock"; x: 120; y: 24; width: 560; height: 28
- WhoLabel: text "Who"; x: 120; y: 64; width: 560; height: 24
- WhoPicker: dropdown; x: 120; y: 92; width: 560; height: 42; shows: staff; field: "name"
- PINInput: text input; x: 120; y: 146; width: 560; height: 66; label: "PIN"; takes: "number"
- StatusText: text ""; x: 120; y: 224; width: 560; height: 28
- PINWarningText: text ""; x: 120; y: 264; width: 560; height: 28
- StartButton: button "Start"; x: 120; y: 304; width: 560; height: 46
- FinishButton: button "Finish"; x: 120; y: 362; width: 560; height: 46
- OwnerButton: button "Owner"; x: 120; y: 420; width: 560; height: 46

// Keep the PIN warning and the status up to date: a wrong PIN is shown as soon as it is typed
## Always
- pinCount = 0
- openCount = 0
### For each row in staff where row.name == WhoPicker.value and row.pin == PINInput.value
- pinCount += 1
### For each row in shifts where row.name == WhoPicker.value and row.finish == ""
- openCount += 1
### Always
#### PINInput.text == ""
- PINWarningText.text = ""
#### PINInput.text != "" and pinCount == 0
- PINWarningText.text = "Wrong PIN"
#### pinCount > 0
- PINWarningText.text = ""
#### openCount > 0
- StatusText.text = "{WhoPicker.value} is on shift"
#### openCount == 0
- StatusText.text = "{WhoPicker.value} is off shift"

// Start a shift, but only with the chosen person's PIN and when they are not already on shift
## StartButton clicked
- pinCount = 0
- openCount = 0
### For each row in staff where row.name == WhoPicker.value and row.pin == PINInput.value
- pinCount += 1
### For each row in shifts where row.name == WhoPicker.value and row.finish == ""
- openCount += 1
### Always
#### pinCount > 0 and openCount == 0
- Add row to shifts: id = if(count(shifts) == 0, 1, max(shifts, "id") + 1), name = WhoPicker.value, day = today(), start = time(), finish = ""

// Finish the open shift, but only with the chosen person's PIN; the finish is the time now
## FinishButton clicked
- pinCount = 0
### For each row in staff where row.name == WhoPicker.value and row.pin == PINInput.value
- pinCount += 1
### For each row in shifts where row.name == WhoPicker.value and row.finish == "" and pinCount > 0
- shifts[index].finish = time()

// Go to Pay for the owner
## OwnerButton clicked
- Go to Pay

---

# Screen Pay

- height: 862
- PayHeading: text "Pay"; x: 120; y: 24; width: 560; height: 28
- OwnerPINInput: text input; x: 120; y: 64; width: 560; height: 66; label: "Owner PIN"; takes: "number"
- PINWarningText2: text ""; x: 120; y: 142; width: 560; height: 28
- PersonLabel: text "Person"; x: 120; y: 182; width: 560; height: 24
- PersonPicker: dropdown; x: 120; y: 210; width: 560; height: 42; shows: staff; field: "name"
- WeekStartingInput: text input; x: 120; y: 264; width: 560; height: 66; label: "Week starting"; takes: "date"
- HoursThisWeekText: text ""; x: 120; y: 342; width: 560; height: 28
- OwedThisWeekText: text ""; x: 120; y: 382; width: 560; height: 28
- BreakNoteText: text ""; x: 120; y: 422; width: 560; height: 28
- ShiftsThisWeekCards: cards; x: 120; y: 462; width: 560; height: 260; shows: weekShifts; titleField: "name"; bodyField: "day"; layout: "stack"
- ShiftTimesText: text "{row.start} to {row.finish}"; x: 12; y: 44; width: 220; height: 24; in: ShiftsThisWeekCards
- ShiftHoursText: text "{row.hours} hours"; x: 12; y: 76; width: 220; height: 24; in: ShiftsThisWeekCards
- StaffButton: button "Staff"; x: 120; y: 734; width: 560; height: 46
- BackButton: button "Back"; x: 120; y: 792; width: 560; height: 46

// Put back the person and week chosen before, and rebuild the week's shifts when the screen opens
## Screen starts
- WeekStartingInput.text = chosenWeek
- Clear weekShifts
- weekEnd = addDays(chosenWeek, 6)
### chosenPerson == ""
- chosenPerson = PersonPicker.value
### chosenPerson != ""
- PersonPicker.value = chosenPerson
### For each row in shifts where row.name == chosenPerson and row.day >= chosenWeek and row.day <= weekEnd
- dayHours = minutesBetween(row.start, row.finish) / 60
- dayHours = if(dayHours > 5, dayHours - 0.5, dayHours)
- Add row to weekShifts: id = row.id, name = row.name, day = row.day, start = row.start, finish = row.finish, hours = dayHours

// Warn when the owner PIN does not match
## OwnerPINInput.text changed
- PINWarningText2.text = if(OwnerPINInput.value == ownerPin, "", "Wrong PIN")

// Remember the person chosen and rebuild the week's shifts
## PersonPicker changed
- chosenPerson = PersonPicker.value
- Clear weekShifts
- weekEnd = addDays(chosenWeek, 6)
### For each row in shifts where row.name == chosenPerson and row.day >= chosenWeek and row.day <= weekEnd
- dayHours = minutesBetween(row.start, row.finish) / 60
- dayHours = if(dayHours > 5, dayHours - 0.5, dayHours)
- Add row to weekShifts: id = row.id, name = row.name, day = row.day, start = row.start, finish = row.finish, hours = dayHours

// Remember the week typed and rebuild the week's shifts
## WeekStartingInput.text changed
- chosenWeek = WeekStartingInput.text
- Clear weekShifts
- weekEnd = addDays(chosenWeek, 6)
### For each row in shifts where row.name == chosenPerson and row.day >= chosenWeek and row.day <= weekEnd
- dayHours = minutesBetween(row.start, row.finish) / 60
- dayHours = if(dayHours > 5, dayHours - 0.5, dayHours)
- Add row to weekShifts: id = row.id, name = row.name, day = row.day, start = row.start, finish = row.finish, hours = dayHours

// Work out the totals on every tick, so they stay right whatever changes
## Always
- hoursThisWeek = 0
- breakCount = 0
- weekEnd = addDays(chosenWeek, 6)
### For each row in shifts where row.name == chosenPerson and row.day >= chosenWeek and row.day <= weekEnd
- dayHours = minutesBetween(row.start, row.finish) / 60
- breakCount = if(dayHours > 5, breakCount + 1, breakCount)
- dayHours = if(dayHours > 5, dayHours - 0.5, dayHours)
- hoursThisWeek += dayHours
### Always
- personRate = 0
### For each row in staff where row.name == chosenPerson
- personRate = row.rate
### Always
- owedThisWeek = hoursThisWeek * personRate
- shiftWord = if(breakCount == 1, "shift", "shifts")
- HoursThisWeekText.text = "Hours this week: {hoursThisWeek}"
- OwedThisWeekText.text = "Owed this week: {asMoney(owedThisWeek)}"
- BreakNoteText.text = "Break note: Half hour off on {breakCount} {shiftWord}"

// Tap a shift to fix it: remember which one, then open Fix
## ShiftsThisWeekCards.item clicked
- fixShiftId = ShiftsThisWeekCards.clickedItem.id
- Go to Fix

// Buttons on Pay
## StaffButton clicked
- Go to Staff

## BackButton clicked
- Go to Clock

---

# Screen Fix

- FixHeading: text "Fix"; x: 120; y: 24; width: 560; height: 28
- StartInput: text input; x: 120; y: 64; width: 560; height: 66; label: "Start"; takes: "time"
  - behaviour MustBeFilledIn
- FinishInput: text input; x: 120; y: 142; width: 560; height: 66; label: "Finish"; takes: "time"
  - behaviour MustBeFilledIn
- FixNoteText: text ""; x: 120; y: 220; width: 560; height: 28
- SaveFixButton: button "Save fix"; x: 120; y: 260; width: 560; height: 46
  - behaviour ChecksForm; within: screen
- DeleteShiftButton: button "Delete shift"; x: 120; y: 318; width: 560; height: 46
- BackButton2: button "Back"; x: 120; y: 376; width: 560; height: 46

// Fill the boxes with the shift tapped on Pay
## Screen starts
- FixNoteText.text = ""
### For each row in shifts where row.id == fixShiftId
- StartInput.text = row.start
- FinishInput.text = row.finish

// Say when the finish is before the start, while typing
## FinishInput.text changed
### FinishInput.text != "" and FinishInput.text <= StartInput.text
- FixNoteText.text = "Finish is before start"
### FinishInput.text > StartInput.text
- FixNoteText.text = ""

## StartInput.text changed
### FinishInput.text != "" and FinishInput.text <= StartInput.text
- FixNoteText.text = "Finish is before start"
### FinishInput.text > StartInput.text
- FixNoteText.text = ""

// Save the corrected times once both boxes pass and the finish is after the start, then back to Pay
## SaveFixButton clicked
### SaveFixButton.ChecksForm.passed == true
#### FinishInput.text <= StartInput.text
- FixNoteText.text = "Finish is before start"
#### For each row in shifts where row.id == fixShiftId and FinishInput.text > StartInput.text
- shifts[index].start = StartInput.text
- shifts[index].finish = FinishInput.text
- Go to Pay

// Remove the shift tapped on Pay, then back to Pay
## DeleteShiftButton clicked
### For each row in shifts where row.id == fixShiftId
- Remove shifts[index]
- Go to Pay

// Back to Pay without changing anything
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

// Add a person only when the boxes pass
## SavePersonButton clicked
### SavePersonButton.ChecksForm.passed == true
- Add row to staff: name = NameInput.text, pin = PINInput2.value, rate = RateInput.value
- NameInput.text = ""
- PINInput2.text = ""
- RateInput.text = ""

// Remove the person whose card's button was pressed
## RemovePersonButton clicked
- Remove staff[RemovePersonButton.index]

// Back to Pay
## BackButton3 clicked
- Go to Pay
```

Missing from App Builder:
- A PIN that really locks Pay, Staff and Fix: a PIN made with events keeps nobody out, so the owner PIN only shows a warning.
- Sharing the shifts between devices: this version keeps them in one browser only.
