# App Bakery Hours

- event text: 3
- size: web
- extension export
- table staff: name, pin, started, startDate (remembered)

  | name | pin | started | startDate |
  |---|---|---|---|
  | Ava | 1111 | | |
  | Ben | 2222 | | |
  | Chloe | 3333 | | |
  | Dev | 4444 | | |
  | Ella | 5555 | | |
  | Finn | 6666 | | |

- table shifts: date, name, start, finish, hours (number) (remembered)
- table week: name, shifts (number), hours (number)
- variable ownerPin = "9999" (remembered)
- variable person = -1
- variable shiftPlace = -1
- variable worked = 0

---

# Screen Clock

- TitleText: text "Tap your name"; x: 16; y: 16; width: 500; height: 34
- OwnerButton: button "Owner"; x: 660; y: 12; width: 124; height: 42
- StaffCards: cards; x: 16; y: 64; width: 440; height: 510; shows: staff; layout: "grid"; cols: 2
- StaffName: text "{row.name}"; width: 180; height: 30; in: StaffCards
- StaffState: text "{if(row.started == "", "Not working", "Working since")} {row.started}"; width: 180; height: 26; in: StaffCards
- Panel: container; x: 476; y: 64; width: 308; height: 300; layout: "column"; gap: 10; padding: 12; border: yes; scroll: yes
- WhoText: text "Nobody chosen"; width: 280; height: 30; in: Panel
- PinInput: text input; label: "PIN"; width: 280; height: 66; in: Panel
- StartButton: button "Start work"; width: 280; height: 46; in: Panel
- FinishButton: button "Finish work"; width: 280; height: 46; in: Panel

// Choose who is at the counter.
## StaffCards.item clicked
- person = indexOf(staff, StaffCards.clickedItem)
- WhoText.text = staff[person].name
- PinInput.text = ""

// Start only with the right PIN, and only once.
## StartButton clicked
### person < 0
- Toast "Tap your name first"
### Else if PinInput.text != staff[person].pin
- Toast "That PIN is not right"
### Else if staff[person].started != ""
- Toast "You have already started"
### Else
- staff[person].started = time()
- staff[person].startDate = today()
- Toast "Hello {staff[person].name}, started at {time()}"
- PinInput.text = ""

// Write the shift down, with the break taken off.
## FinishButton clicked
### person < 0
- Toast "Tap your name first"
### Else if PinInput.text != staff[person].pin
- Toast "That PIN is not right"
### Else if staff[person].started == ""
- Toast "You haven't started yet"
### Else
- worked = HoursFor(staff[person].started, time())
- Add row to shifts: date = staff[person].startDate, name = staff[person].name, start = staff[person].started, finish = time(), hours = worked
- staff[person].started = ""
- Toast "Bye {staff[person].name}, {worked} hours"
- PinInput.text = ""

// Only the owner gets past here.
## OwnerButton clicked
- Prompt "owner": message = "Owner PIN"

## Dialog "owner" confirmed
### Dialog.value == ownerPin
- Go to Owner
### Else
- Toast "That PIN is not right"

---

# Screen Owner

- BackButton: button "Lock"; x: 660; y: 12; width: 124; height: 42
- WeekLabel: text "Last 7 days"; x: 16; y: 16; width: 300; height: 30
- WeekTable: table; x: 16; y: 60; width: 370; height: 240; shows: week
- SheetButton: button "Spreadsheet for the bookkeeper"; x: 16; y: 312; width: 370; height: 46
- ShiftLabel: text "Tap a shift to fix it"; x: 402; y: 60; width: 380; height: 26
- ShiftTable: table; x: 402; y: 90; width: 382; height: 268; shows: shifts
- FixText: text ""; x: 16; y: 376; width: 768; height: 28
- FixStart: text input; label: "Start"; takes: "time"; x: 16; y: 410; width: 180; height: 66
- FixFinish: text input; label: "Finish"; takes: "time"; x: 210; y: 410; width: 180; height: 66
- SaveFixButton: button "Save the new times"; x: 410; y: 430; width: 220; height: 46

// Add up the week as soon as the owner comes in.
## Screen starts
- shiftPlace = -1
- AddUpWeek()

// Put the tapped shift in the boxes.
## ShiftTable.item clicked
- shiftPlace = indexOf(shifts, ShiftTable.clickedItem)
- FixText.text = "Fixing {shifts[shiftPlace].name} on {shifts[shiftPlace].date}"
- FixStart.text = shifts[shiftPlace].start
- FixFinish.text = shifts[shiftPlace].finish

// Save the fixed times and add up again.
## SaveFixButton clicked
### shiftPlace < 0
- Toast "Tap a shift first"
### Else
- shifts[shiftPlace].start = FixStart.text
- shifts[shiftPlace].finish = FixFinish.text
- shifts[shiftPlace].hours = HoursFor(FixStart.text, FixFinish.text)
- AddUpWeek()
- Toast "Saved"

## SheetButton clicked
- Export Excel "week, shifts"

## BackButton clicked
- Go to Clock

# Function HoursFor(start, finish)

// Half an hour comes off a shift longer than 5 hours.
- worked = minutesBetween(start, finish) / 60
## worked < 0
- worked += 24
## worked > 5
- worked -= 0.5
## Always
- Return round(worked, 2)

# Function AddUpWeek()

// One row for each person, from the last 7 days.
- Clear week
## For each row in staff
- Add row to week: name = row.name, shifts = 0, hours = 0
## For each row in shifts where row.date >= daysAgo(6)
- week[indexOf(week, find(week, "name", row.name))].hours += row.hours
- week[indexOf(week, find(week, "name", row.name))].shifts += 1
