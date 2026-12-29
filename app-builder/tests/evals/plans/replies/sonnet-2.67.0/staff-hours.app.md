**Logic overview**

- **Clock:** choosing a name shows Working now or Not working. Start work and Finish work check that person's PIN, then add today's time to `shifts` or fill in its finish. Open pay needs the owner PIN, which I set to **9999** (`ownerPIN`). These PINs keep nobody out who opens their own copy of the app, and records stay in one browser on one device.
- **Pay:** the Week starting date covers that day and the next six. Each person's times are added day by day, half an hour comes off any day over 5 hours, and the result is multiplied by their rate. This fills a new `weekPay` table (the week pay list), Total to pay, and the chosen person's Paid hours and Pay owed. Not finished lists every time with no finish, from any week.
- **Times:** tap a time to change or remove it, or press New time. A finish earlier than its start counts as running past midnight. Finish work only closes a time started within the last day, so an older forgotten one stays for the owner to fix.
- **People:** tap a person to change them, or press New person. Two people can't have the same name, and renaming someone renames their times too. Removing someone asks first, then removes their times as well.
- **Added:** variables that hold the chosen week, person and row and do the sums, two working lists, messages, and functions for PIN checks, work status, dates and pay.

Prompt: App Builder 2.67.0

```markdown
# App Bakery hours

- event text: 3
- table staff: name, rate (number), pIN (number) (remembered)

  | name | rate | pIN |
  |---|---|---|
  | Mia | 28 | 1111 |
  | Ben | 26 | 2222 |

- table shifts: name, date, start, finish (remembered)

  | name | date | start | finish |
  |---|---|---|---|
  | Mia | 2026-12-21 | 08:00 | 14:00 |
  | Mia | 2026-12-22 | 09:00 | 13:00 |

- table weekPay: name, hours (number), owed
- variable ownerPIN = 9999
- variable weekStart = ""
- variable chosenPerson = ""
- variable editShiftIndex = -1
- variable editStaffIndex = -1
- variable pinRight = false
- variable openIndex = -1
- variable todayDay = 0
- variable nowTime = ""
- variable shiftDay = 0
- variable weekStartDay = 0
- variable dayOffset = 0
- variable dayHours = 0
- variable weekHours = 0
- variable minutesWorked = 0
- variable owedPay = 0
- variable totalPay = 0
- variable nameTaken = false
- variable oldName = ""
- variable shiftIndex = 0
- variable shiftCount = 0
- variable yearNumber = 0
- variable monthNumber = 0
- list dateParts = []
- list missingNotes = []

---

# Screen Clock

- ClockHeading: text "Clock"; x: 120; y: 24; width: 560; height: 28
- NameLabel: text "Name"; x: 120; y: 64; width: 560; height: 24
- NamePicker: dropdown; x: 120; y: 92; width: 560; height: 42; shows: staff; field: "name"
- PINInput: text input; x: 120; y: 146; width: 560; height: 66; label: "PIN"; takes: "number"
- WorkStatusText: text ""; x: 120; y: 224; width: 560; height: 28
- WrongPINText: text ""; x: 120; y: 264; width: 560; height: 28
- StartWorkButton: button "Start work"; x: 120; y: 304; width: 560; height: 46
- FinishWorkButton: button "Finish work"; x: 120; y: 362; width: 560; height: 46
- OwnerPINInput: text input; x: 120; y: 420; width: 560; height: 66; label: "Owner PIN"; takes: "number"
- OpenPayButton: button "Open pay"; x: 120; y: 498; width: 560; height: 46

// Show whether the first person in the list is working
## Screen starts
- ShowStatus(person = NamePicker.value)

// A new name starts with an empty PIN box and its own status
## NamePicker changed
- PINInput.text = ""
- WrongPINText.text = ""
- ShowStatus(person = NamePicker.value)

// Start a time for today, only with the right PIN and only once
## StartWorkButton clicked
- CheckPIN(person = NamePicker.value)

### pinRight == false
- WrongPINText.text = "Wrong PIN"

### Else
- WrongPINText.text = ""
- FindOpenShift(person = NamePicker.value)

#### openIndex == -1
- Add row to shifts: name = NamePicker.value, date = today(), start = time(), finish = ""
- ShowStatus(person = NamePicker.value)

#### Else
- Toast "You are already working"
- ShowStatus(person = NamePicker.value)

// Finish the time that is still open, only with the right PIN
## FinishWorkButton clicked
- CheckPIN(person = NamePicker.value)

### pinRight == false
- WrongPINText.text = "Wrong PIN"

### Else
- WrongPINText.text = ""
- FindOpenShift(person = NamePicker.value)

#### openIndex >= 0
- shifts[openIndex].finish = time()
- ShowStatus(person = NamePicker.value)

#### Else
- Toast "You haven't started work"
- ShowStatus(person = NamePicker.value)

// Only the owner PIN opens the pay screen
## OpenPayButton clicked

### OwnerPINInput.value == ownerPIN
- Go to Pay

### Else
- WrongPINText.text = "Wrong PIN"

---

# Screen Pay

- height: 1182
- PayHeading: text "Pay"; x: 120; y: 24; width: 560; height: 28
- WeekStartingInput: text input; x: 120; y: 64; width: 560; height: 66; label: "Week starting"; takes: "date"
- WeekPayText: text "Week pay"; x: 120; y: 142; width: 560; height: 28
- WeekPayTable: table; x: 120; y: 176; width: 560; height: 150; shows: weekPay
- TotalToPayText: text ""; x: 120; y: 338; width: 560; height: 28
- NotFinishedText: text ""; x: 120; y: 374; width: 560; height: 52
- PersonLabel: text "Person"; x: 120; y: 438; width: 560; height: 24
- PersonPicker: dropdown; x: 120; y: 466; width: 560; height: 42; shows: staff; field: "name"
- PaidHoursText: text ""; x: 120; y: 520; width: 560; height: 28
- PayOwedText: text ""; x: 120; y: 556; width: 560; height: 28
- ShiftsCards: cards; x: 120; y: 592; width: 560; height: 200; shows: shifts; layout: "stack"
- ShiftNameText: text "{row.name}"; in: ShiftsCards; width: 500; height: 24
- ShiftTimesText: text "{row.date}, {row.start} to {if(row.finish == '', 'no finish', row.finish)}"; in: ShiftsCards; width: 500; height: 24
- NewTimeButton: button "New time"; x: 120; y: 804; width: 560; height: 46
- StaffCards: cards; x: 120; y: 862; width: 560; height: 180; shows: staff; layout: "stack"
- StaffNameText: text "{row.name}"; in: StaffCards; width: 500; height: 24
- StaffRateText: text "{asMoney(row.rate)} an hour"; in: StaffCards; width: 500; height: 24
- NewPersonButton: button "New person"; x: 120; y: 1054; width: 560; height: 46
- LockButton: button "Lock"; x: 120; y: 1112; width: 560; height: 46

// Put back the week and person last looked at, then work out the pay
## Screen starts
- WeekStartingInput.text = weekStart

### chosenPerson == ""
- chosenPerson = PersonPicker.value

### Else
- PersonPicker.value = chosenPerson

### Always
- ShowPay()

// Work out the pay again for a different week or person
## WeekStartingInput.text changed
- weekStart = WeekStartingInput.text
- ShowPay()

## PersonPicker changed
- chosenPerson = PersonPicker.value
- ShowPay()

// Open the tapped time, or an empty one
## ShiftsCards.item clicked
- editShiftIndex = indexOf(shifts, ShiftsCards.clickedItem)
- Go to Time2

## NewTimeButton clicked
- editShiftIndex = -1
- Go to Time2

// Open the tapped person, or an empty one
## StaffCards.item clicked
- editStaffIndex = indexOf(staff, StaffCards.clickedItem)
- Go to Staff member

## NewPersonButton clicked
- editStaffIndex = -1
- Go to Staff member

// Hide pay from staff again
## LockButton clicked
- Go to Clock

---

# Screen Time2

- TimeHeading: text "Time"; x: 120; y: 24; width: 560; height: 28
- NameLabel2: text "Name"; x: 120; y: 64; width: 560; height: 24
- NamePicker2: dropdown; x: 120; y: 92; width: 560; height: 42; shows: staff; field: "name"
  - behaviour MustBeFilledIn
- DateInput: text input; x: 120; y: 146; width: 560; height: 66; label: "Date"; takes: "date"
  - behaviour MustBeFilledIn
- StartInput: text input; x: 120; y: 224; width: 560; height: 66; label: "Start"; takes: "time"
  - behaviour MustBeFilledIn
- FinishInput: text input; x: 120; y: 302; width: 560; height: 66; label: "Finish"; takes: "time"
- SaveTimeButton: button "Save time"; x: 120; y: 380; width: 560; height: 46
  - behaviour ChecksForm; within: screen
- RemoveTimeButton: button "Remove time"; x: 120; y: 438; width: 560; height: 46
- BackButton: button "Back"; x: 120; y: 496; width: 560; height: 46

// Fill the boxes for a tapped time; a new time has nothing to remove
## Screen starts

### editShiftIndex >= 0
- NamePicker2.value = shifts[editShiftIndex].name
- DateInput.text = shifts[editShiftIndex].date
- StartInput.text = shifts[editShiftIndex].start
- FinishInput.text = shifts[editShiftIndex].finish

### Else
- Hide RemoveTimeButton

// Save the checked boxes as a changed or new time
## SaveTimeButton clicked

### SaveTimeButton.ChecksForm.passed == true

#### FinishInput.text == StartInput.text
- Toast "Finish must be different from Start"

#### Else

##### editShiftIndex >= 0
- shifts[editShiftIndex].name = NamePicker2.value
- shifts[editShiftIndex].date = DateInput.text
- shifts[editShiftIndex].start = StartInput.text
- shifts[editShiftIndex].finish = FinishInput.text
- Go to Pay

##### Else
- Add row to shifts: name = NamePicker2.value, date = DateInput.text, start = StartInput.text, finish = FinishInput.text
- Go to Pay

// Remove the time being looked at
## RemoveTimeButton clicked

### editShiftIndex >= 0
- Remove shifts[editShiftIndex]
- Go to Pay

// Leave without saving
## BackButton clicked
- Go to Pay

---

# Screen Staff member

- StaffMemberHeading: text "Staff member"; x: 120; y: 24; width: 560; height: 28
- PersonsNameInput: text input; x: 120; y: 64; width: 560; height: 66; label: "Person's name"
  - behaviour MustBeFilledIn
- HourlyRateInput: text input; x: 120; y: 142; width: 560; height: 66; label: "Hourly rate"; takes: "number"; from: 0
  - behaviour MustBeFilledIn
- TheirPINInput: text input; x: 120; y: 220; width: 560; height: 66; label: "Their PIN"; takes: "number"; from: 1000; to: 9999
  - behaviour MustBeFilledIn
- SavePersonButton: button "Save person"; x: 120; y: 298; width: 560; height: 46
  - behaviour ChecksForm; within: screen
- RemovePersonButton: button "Remove person"; x: 120; y: 356; width: 560; height: 46
- BackButton2: button "Back"; x: 120; y: 414; width: 560; height: 46

// Fill the boxes for a tapped person; a new person has nothing to remove
## Screen starts

### editStaffIndex >= 0
- PersonsNameInput.text = staff[editStaffIndex].name
- HourlyRateInput.value = staff[editStaffIndex].rate
- TheirPINInput.value = staff[editStaffIndex].pIN

### Else
- Hide RemovePersonButton

// Save the person, keeping names different and their times attached
## SavePersonButton clicked

### SavePersonButton.ChecksForm.passed == true
- nameTaken = false

#### For each row in staff where lower(row.name) == lower(PersonsNameInput.text) and index != editStaffIndex
- nameTaken = true

#### nameTaken == true
- Toast "Someone already has that name. Add an initial or surname."

#### Else

##### editStaffIndex >= 0
- oldName = staff[editStaffIndex].name
- staff[editStaffIndex].name = PersonsNameInput.text
- staff[editStaffIndex].rate = HourlyRateInput.value
- staff[editStaffIndex].pIN = TheirPINInput.value

###### For each row in shifts where row.name == oldName
- shifts[index].name = PersonsNameInput.text

###### chosenPerson == oldName
- chosenPerson = PersonsNameInput.text

###### Always
- Go to Pay

##### Else
- Add row to staff: name = PersonsNameInput.text, rate = HourlyRateInput.value, pIN = TheirPINInput.value
- Go to Pay

// Ask first, because their times go too
## RemovePersonButton clicked
- Confirm "remove person": message = "Remove this person and all their times?"

## Dialog "remove person" confirmed
- oldName = staff[editStaffIndex].name
- shiftCount = count(shifts)
- shiftIndex = shiftCount - 1

### Repeat shiftCount times

#### shifts[shiftIndex].name == oldName
- Remove shifts[shiftIndex]

#### Always
- shiftIndex -= 1

### Always
- Remove staff[editStaffIndex]
- chosenPerson = ""
- Go to Pay

// Leave without saving
## BackButton2 clicked
- Go to Pay

---

# Function CheckPIN(person)

// Is the typed PIN this person's own
- pinRight = false

## For each row in staff where row.name == person and row.pIN == PINInput.value and PINInput.value != ""
- pinRight = true

---

# Function FindOpenShift(person)

// Find a time with no finish that started within the last day
- openIndex = -1
- todayDay = DayNumber(today())
- nowTime = time()

## For each row in shifts where row.name == person and row.start != "" and row.finish == ""
- shiftDay = DayNumber(row.date)

### shiftDay == todayDay
- openIndex = index

### shiftDay == todayDay - 1 and row.start > nowTime
- openIndex = index

---

# Function ShowStatus(person)

// Say whether this person is at work
- FindOpenShift(person = person)
- WorkStatusText.text = if(openIndex >= 0, "Working now", "Not working")

---

# Function DayNumber(dateText)

// Turn a date into a count of days, so the days of a week can be matched
- dateParts = split(dateText, "-")
- yearNumber = int(dateParts[0]) - if(int(dateParts[1]) <= 2, 1, 0)
- monthNumber = int(dateParts[1]) + if(int(dateParts[1]) <= 2, 12, 0)
- Return 365 * yearNumber + floor(yearNumber / 4) - floor(yearNumber / 100) + floor(yearNumber / 400) + floor((153 * (monthNumber - 3) + 2) / 5) + int(dateParts[2])

---

# Function ShowPay()

// List the missing finishes, then work out everyone's week
- Clear weekPay
- Clear missingNotes
- totalPay = 0

## For each row in shifts where row.start != "" and row.finish == ""
- Add "{row.name} {row.date} has no finish" to missingNotes

## Always
- NotFinishedText.text = if(count(missingNotes) == 0, "Not finished: none", join(missingNotes, "; "))

## weekStart == ""
- TotalToPayText.text = "Total to pay: type the week starting date"
- PaidHoursText.text = "Paid hours: type the week starting date"
- PayOwedText.text = "Pay owed: type the week starting date"

## weekStart != ""
- weekStartDay = DayNumber(weekStart)
- PaidHoursText.text = "Paid hours: 0"
- PayOwedText.text = "Pay owed: {asMoney(0)}"

### For each row in staff
- CountWeek(person = row.name, rate = row.rate)

### Always
- TotalToPayText.text = "Total to pay: {asMoney(totalPay)}"

---

# Function CountWeek(person, rate)

// Add up one person's week a day at a time, so the break comes off each long day
- weekHours = 0
- dayOffset = 0

## Repeat 7 times
- dayHours = 0

### For each row in shifts where row.name == person and row.start != "" and row.finish != ""
- shiftDay = DayNumber(row.date)

#### shiftDay == weekStartDay + dayOffset
- minutesWorked = minutesBetween(row.start, row.finish)
- dayHours += if(minutesWorked < 0, minutesWorked + 1440, minutesWorked) / 60

### Always
- weekHours += dayHours - if(dayHours > 5, 0.5, 0)
- dayOffset += 1

## Always
- owedPay = round(weekHours * rate, 2)
- totalPay += owedPay
- Add row to weekPay: name = person, hours = round(weekHours, 2), owed = asMoney(owedPay)

### person == chosenPerson
- PaidHoursText.text = "Paid hours: {round(weekHours, 2)}"
- PayOwedText.text = "Pay owed: {asMoney(owedPay)}"
```

Missing from App Builder:

- Adding days to a date: each date is turned into a day count to find the seven days of the week.
- Removing every row that matches: the times are checked one by one from the last to the first.

