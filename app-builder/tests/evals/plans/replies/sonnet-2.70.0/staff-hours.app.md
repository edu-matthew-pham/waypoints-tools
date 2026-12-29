**Logic overview**

- **Clock:** Start work and Finish work check the chosen person's PIN, then add a time or close their open one, and Work status shows **Working now** or **Not working**. The owner PIN is 9999 and opens Pay. These PINs keep nobody out (anyone with the app can open a copy and read them), and saved times stay in one browser on one device.
- **Pay:** choosing Week starting, or coming back to Pay, works out that day and the next six for everyone. Each day's times are added, half an hour comes off a day over 5 hours, and hours (to 2 decimals) are multiplied by the rate. This fills the week pay list, Paid hours, Pay owed and Total to pay. Not finished shows up to three times with no finish, from any week, and counts the rest.
- **Editing:** tapping a time or person opens it filled in, while New time and New person open a blank form. Boxes are checked before saving, Finish may be left empty, and names must be different. A finish earlier than its start counts as the next day. Removing asks first, and removing a person also removes their times.
- **Added:** an `id` for each person and a `staffId` on each time, columns for hours, owed and the card wording, variables that remember what you're working on, messages and confirm boxes, and a little more space between some objects.
Prompt: App Builder 2.70.0

```markdown
# App Bakery hours

- event text: 3
- variable ownerPIN = 9999
- variable weekStart = ""
- variable payPersonId = 0
- variable editPersonId = 0
- variable editShift = -1
- variable clockId = 0
- variable pinIsRight = false
- variable openShift = -1
- variable pickedId = 0
- variable nameIsTaken = false
- variable warnings = ""
- variable openCount = 0
- variable weekMinutes = 0
- variable dayMinutes = 0
- variable shiftMinutes = 0
- variable dayNumber = 0
- variable day = ""
- variable weekTotal = 0
- table staff: id (number), name, rate (number), pIN (number), hours (number), owed (number), summary (remembered)

  | id | name | rate | pIN | hours | owed | summary |
  |---|---|---|---|---|---|---|
  | 1 | Mia | 28 | 1111 | 0 | 0 | |
  | 2 | Ben | 26 | 2222 | 0 | 0 | |

- table shifts: staffId (number), name, date, start, finish, details (remembered)

  | staffId | name | date | start | finish | details |
  |---|---|---|---|---|---|
  | 1 | Mia | 2026-12-21 | 08:00 | 14:00 | |
  | 1 | Mia | 2026-12-22 | 09:00 | 13:00 | |

---

# Screen Clock

- ClockHeading: text "Clock"; x: 120; y: 24; width: 560; height: 28
- NameLabel: text "Name"; x: 120; y: 64; width: 560; height: 24
- NamePicker: dropdown; x: 120; y: 92; width: 560; height: 42; shows: staff; field: "name"
- PINInput: text input; x: 120; y: 146; width: 560; height: 66; label: "PIN"; takes: "number"
- WorkStatusText: text "Work status"; x: 120; y: 224; width: 560; height: 28
- WrongPINText: text ""; x: 120; y: 264; width: 560; height: 28
- StartWorkButton: button "Start work"; x: 120; y: 304; width: 560; height: 46
- FinishWorkButton: button "Finish work"; x: 120; y: 362; width: 560; height: 46
- OwnerPINInput: text input; x: 120; y: 420; width: 560; height: 66; label: "Owner PIN"; takes: "number"
- OpenPayButton: button "Open pay"; x: 120; y: 498; width: 560; height: 46

// Show whether the chosen person is working
## Screen starts
- ShowStatus()

// A different person starts with an empty PIN
## NamePicker changed
- PINInput.text = ""
- WrongPINText.text = ""
- ShowStatus()

// Start a new time, only with the right PIN and if not already working
## StartWorkButton clicked
- CheckPIN()

### pinIsRight == true
- FindOpenShift()

#### openShift >= 0
- Toast "You are already working"

#### Else
- Add row to shifts: staffId = clockId, name = NamePicker.value, date = today(), start = time(), finish = "", details = ""

#### Always
- ShowStatus()

// Finish the open time, only with the right PIN
## FinishWorkButton clicked
- CheckPIN()

### pinIsRight == true
- FindOpenShift()

#### openShift >= 0
- shifts[openShift].finish = time()

#### Else
- Toast "You haven't started work"

#### Always
- ShowStatus()

// Only the owner PIN opens the pay screen
## OpenPayButton clicked

### OwnerPINInput.value == ownerPIN
- Go to Pay

### Else
- WrongPINText.text = "Wrong owner PIN"

---

# Screen Pay

- height: 1218
- PayHeading: text "Pay"; x: 120; y: 24; width: 560; height: 28
- WeekStartingInput: text input; x: 120; y: 64; width: 560; height: 66; label: "Week starting"; takes: "date"
- WeekPayCards: cards; x: 120; y: 142; width: 560; height: 180; shows: staff; titleField: "name"; bodyField: "summary"; layout: "stack"
- TotalToPayText: text "Total to pay"; x: 120; y: 334; width: 560; height: 28
- NotFinishedText: text "Not finished"; x: 120; y: 374; width: 560; height: 100
- PersonLabel: text "Person"; x: 120; y: 486; width: 560; height: 24
- PersonPicker: dropdown; x: 120; y: 514; width: 560; height: 42; shows: staff; field: "name"
- PaidHoursText: text "Paid hours"; x: 120; y: 568; width: 560; height: 28
- PayOwedText: text "Pay owed"; x: 120; y: 608; width: 560; height: 28
- ShiftsCards: cards; x: 120; y: 648; width: 560; height: 180; shows: shifts; titleField: "name"; bodyField: "details"; layout: "stack"
- NewTimeButton: button "New time"; x: 120; y: 840; width: 560; height: 46
- StaffCards: cards; x: 120; y: 898; width: 560; height: 180; shows: staff; titleField: "name"; bodyField: "rate"; layout: "stack"
- NewPersonButton: button "New person"; x: 120; y: 1090; width: 560; height: 46
- LockButton: button "Lock"; x: 120; y: 1148; width: 560; height: 46

// Put back the week and person, then work everything out again
## Screen starts
- WeekStartingInput.text = weekStart

### For each row in staff where row.id == payPersonId
- PersonPicker.value = row.name

### Always
- RefreshPay()

// A new week changes every total
## WeekStartingInput.text changed
- weekStart = WeekStartingInput.text
- RefreshPay()

// Show the chosen person's week
## PersonPicker changed

### For each row in staff where row.name == PersonPicker.value
- payPersonId = row.id

### Always
- ShowPerson()

// Open a time to change it, or a blank one
## ShiftsCards.item clicked
- editShift = indexOf(shifts, ShiftsCards.clickedItem)
- Go to Time

## NewTimeButton clicked
- editShift = -1
- Go to Time

// Open a person to change them, or a blank one
## WeekPayCards.item clicked
- editPersonId = WeekPayCards.clickedItem.id
- Go to Staff member

## StaffCards.item clicked
- editPersonId = StaffCards.clickedItem.id
- Go to Staff member

## NewPersonButton clicked
- editPersonId = 0
- Go to Staff member

// Go back to the clock screen
## LockButton clicked
- Go to Clock

---

# Screen Time

- TimeHeading: text "Time"; x: 120; y: 24; width: 560; height: 28
- NameLabel2: text "Name"; x: 120; y: 64; width: 560; height: 24
- NamePicker2: dropdown; x: 120; y: 92; width: 560; height: 42; shows: staff; field: "name"
  - behaviour MustBeFilledIn
- DateInput: text input; x: 120; y: 166; width: 560; height: 66; label: "Date"; takes: "date"
  - behaviour MustBeFilledIn
- StartInput: text input; x: 120; y: 254; width: 560; height: 66; label: "Start"; takes: "time"
  - behaviour MustBeFilledIn
- FinishInput: text input; x: 120; y: 342; width: 560; height: 66; label: "Finish"; takes: "time"
- SaveTimeButton: button "Save time"; x: 120; y: 434; width: 560; height: 46
  - behaviour ChecksForm; within: screen
- RemoveTimeButton: button "Remove time"; x: 120; y: 492; width: 560; height: 46
- BackButton: button "Back"; x: 120; y: 550; width: 560; height: 46

// Fill in the tapped time, or get ready for a new one
## Screen starts

### editShift >= 0
- NamePicker2.value = shifts[editShift].name
- DateInput.text = shifts[editShift].date
- StartInput.text = shifts[editShift].start
- FinishInput.text = shifts[editShift].finish

### Else
- DateInput.text = today()
- Hide RemoveTimeButton

// Save the time once the boxes are filled in
## SaveTimeButton clicked

### SaveTimeButton.ChecksForm.passed == true

#### For each row in staff where row.name == NamePicker2.value
- pickedId = row.id

#### editShift >= 0
- shifts[editShift].staffId = pickedId
- shifts[editShift].name = NamePicker2.value
- shifts[editShift].date = DateInput.text
- shifts[editShift].start = StartInput.text
- shifts[editShift].finish = FinishInput.text

#### Else
- Add row to shifts: staffId = pickedId, name = NamePicker2.value, date = DateInput.text, start = StartInput.text, finish = FinishInput.text, details = ""

#### Always
- Go to Pay

// Ask before removing a time
## RemoveTimeButton clicked
- Confirm "removetime": message = "Remove this time?"

## Dialog "removetime" confirmed
- Remove shifts[editShift]
- editShift = -1
- Go to Pay

// Leave without saving
## BackButton clicked
- Go to Pay

---

# Screen Staff member

- StaffMemberHeading: text "Staff member"; x: 120; y: 24; width: 560; height: 28
- PersonsNameInput: text input; x: 120; y: 64; width: 560; height: 66; label: "Person's name"
  - behaviour MustBeFilledIn
- HourlyRateInput: text input; x: 120; y: 158; width: 560; height: 66; label: "Hourly rate"; takes: "number"; from: 0
  - behaviour MustBeFilledIn
- TheirPINInput: text input; x: 120; y: 252; width: 560; height: 66; label: "Their PIN"; takes: "number"; from: 1000; to: 9999
  - behaviour MustBeFilledIn
- SavePersonButton: button "Save person"; x: 120; y: 346; width: 560; height: 46
  - behaviour ChecksForm; within: screen
- RemovePersonButton: button "Remove person"; x: 120; y: 404; width: 560; height: 46
- BackButton2: button "Back"; x: 120; y: 462; width: 560; height: 46

// Fill in the tapped person, or leave the form blank
## Screen starts

### editPersonId == 0
- Hide RemovePersonButton

### For each row in staff where row.id == editPersonId
- PersonsNameInput.text = row.name
- HourlyRateInput.text = row.rate
- TheirPINInput.text = row.pIN

// Save the person, keeping names different and their times matched
## SavePersonButton clicked

### SavePersonButton.ChecksForm.passed == true
- nameIsTaken = false

#### For each row in staff where row.id != editPersonId

##### lower(row.name) == lower(PersonsNameInput.text)
- nameIsTaken = true

#### nameIsTaken == true
- Toast "Someone already has that name. Add a last initial."

#### Else

##### editPersonId == 0
- Add row to staff: id = if(count(staff) == 0, 1, max(staff, "id") + 1), name = PersonsNameInput.text, rate = HourlyRateInput.value, pIN = TheirPINInput.value, hours = 0, owed = 0, summary = ""

##### Else

###### For each row in staff where row.id == editPersonId
- staff[index].name = PersonsNameInput.text
- staff[index].rate = HourlyRateInput.value
- staff[index].pIN = TheirPINInput.value

###### For each row in shifts where row.staffId == editPersonId
- shifts[index].name = PersonsNameInput.text

##### Always
- Go to Pay

// Ask before removing a person and their times
## RemovePersonButton clicked
- Confirm "removeperson": message = "Remove this person and all their times?"

## Dialog "removeperson" confirmed
- Remove rows from shifts where row.staffId == editPersonId
- Remove rows from staff where row.id == editPersonId
- editPersonId = 0
- Go to Pay

// Leave without saving
## BackButton2 clicked
- Go to Pay

---

# Function CheckPIN()

// Check the typed PIN belongs to the chosen person
## Always
- pinIsRight = false
- clockId = 0

### For each row in staff where row.name == NamePicker.value
- clockId = row.id

#### PINInput.value != "" and PINInput.value == row.pIN
- pinIsRight = true

### pinIsRight == true
- WrongPINText.text = ""

### Else
- WrongPINText.text = "Wrong PIN"

---

# Function FindOpenShift()

// Find today's unfinished time, or one that began last evening and runs past midnight
## Always
- openShift = -1

### For each row in shifts where row.staffId == clockId and row.finish == ""

#### row.date == today()
- openShift = index

#### row.date == addDays(today(), -1) and row.start > time() and row.start >= "12:00"
- openShift = index

---

# Function ShowStatus()

// Say whether the chosen person is working
## Always
- clockId = 0

### For each row in staff where row.name == NamePicker.value
- clockId = row.id

### Always
- FindOpenShift()

#### openShift >= 0
- WorkStatusText.text = "Working now"

#### Else
- WorkStatusText.text = "Not working"

---

# Function WorkOutPerson(place)

// Add up one person's week, a day at a time, taking the break off long days
## Always
- weekMinutes = 0
- dayNumber = 0

### weekStart != ""

#### Repeat 7 times
- day = addDays(weekStart, dayNumber)
- dayMinutes = 0

##### For each row in shifts where row.staffId == staff[place].id and row.date == day and row.finish != ""
- shiftMinutes = minutesBetween(row.start, row.finish)

###### shiftMinutes < 0
- shiftMinutes += 1440

###### Always
- dayMinutes += shiftMinutes

##### dayMinutes > 300
- dayMinutes -= 30

##### Always
- weekMinutes += dayMinutes
- dayNumber += 1

### Always
- staff[place].hours = round(weekMinutes / 60, 2)
- staff[place].owed = round(staff[place].hours * staff[place].rate, 2)
- staff[place].summary = "{staff[place].hours} hours, {asMoney(staff[place].owed)}"

#### weekStart == ""
- staff[place].summary = "Choose a week starting date"

---

# Function ShowPerson()

// Show the chosen person's hours and pay
## Always
- PaidHoursText.text = "Paid hours:"
- PayOwedText.text = "Pay owed:"

### weekStart != ""

#### For each row in staff where row.name == PersonPicker.value
- PaidHoursText.text = "Paid hours: {row.hours}"
- PayOwedText.text = "Pay owed: {asMoney(row.owed)}"

---

# Function RefreshPay()

// Rebuild the time cards, warnings and every total
## Always
- warnings = ""
- openCount = 0

### For each row in shifts
- shifts[index].details = "{row.date}, {row.start} to {row.finish}"

#### row.finish != "" and row.finish < row.start
- shifts[index].details = "{row.date}, {row.start} to {row.finish} (next day)"

#### row.finish == ""
- shifts[index].details = "{row.date}, {row.start}, no finish"
- openCount += 1

##### openCount <= 3
- warnings = "{warnings}{row.name} {row.date} has no finish\n"

### openCount == 0
- warnings = "Every time has a finish"

### openCount > 3
- warnings = "{warnings}and {openCount - 3} more"

### Always
- NotFinishedText.text = warnings

### For each row in staff
- WorkOutPerson(place = index)

### Always
- weekTotal = sum(staff, "owed")
- TotalToPayText.text = "Total to pay: {asMoney(weekTotal)}"

#### weekStart == ""
- TotalToPayText.text = "Total to pay: choose a week starting date"

#### Always
- ShowPerson()
```

Missing from App Builder:
nothing
