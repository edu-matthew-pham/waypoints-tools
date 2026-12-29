Thanks. One computer and a week that starts on Monday make the plan simpler. Here it is.

```text
# Plan Bakery hours
- For: a bakery that wants each casual's hours for the week, with the half hour off long days, and what is owed
## What it does for you
- Hours this week: adds up each shift's hours for the chosen person, with half an hour off any day over 5 hours. Mia's Monday 8:00 to 14:00 is 6 hours, so 5.5. Her Tuesday 9:00 to 13:00 is 4, so 4. Total 9.5 hours
- Owed this week: hours this week times the rate. 9.5 hours at $28 is $266
- Break note: says how many shifts had the half hour off. Mia's week has one, so Half hour off on 1 shift
- PIN warning: says Wrong PIN when a PIN does not match. A wrong PIN gets no shift started or finished
## Screen Clock
- Choice Who: from staff
- Box PIN: number
- Words Status
- Words PIN warning
- Button Start: saves to shifts
- Button Finish: saves to shifts
- Button Owner: goes to Pay
## Screen Pay
- Box Owner PIN: number
- Words PIN warning
- Choice Person: from staff
- Box Week starting: date
- Words Hours this week
- Words Owed this week
- Words Break note
- List Shifts this week: name, day, start, finish, hours
- Tap a shift: goes to Fix
- Button Staff: goes to Staff
- Button Back: goes to Clock
## Screen Fix
- Box Start: time
- Box Finish: time
- Words Fix note
- Button Save fix: saves to shifts, goes to Pay
- Button Delete shift: removes from shifts, goes to Pay
- Button Back: goes to Pay
## Screen Staff
- Box Name
- Box PIN: number
- Box Rate: number
- List staff: name, rate
- Button Save person: saves to staff
- Button Remove person: removes from staff
- Button Back: goes to Pay
## Saved
- staff: name, pin, rate
  - Mia, 1234, 28
  - Leo, 5678, 25
- shifts: name, day, start, finish
  - Mia, 2027-01-04, 08:00, 14:00
  - Mia, 2027-01-05, 09:00, 13:00
## How people use it
- Start work and finish it
  - Choose Leo in Who
  - Type 0000 in PIN
  - See Wrong PIN in PIN warning
  - Type 5678 in PIN
  - Press Start
  - See Leo is on shift in Status
  - Press Finish
  - See Leo is off shift in Status
- Pay the week
  - Press Owner
  - Type 4321 in Owner PIN
  - Choose Mia in Person
  - Type 2027-01-04 in Week starting
  - See 9.5 in Hours this week
  - See $266 in Owed this week
  - See Half hour off on 1 shift in Break note
- Fix a wrong time
  - Press Owner
  - Type 4321 in Owner PIN
  - Choose Mia in Person
  - Type 2027-01-04 in Week starting
  - Tap Mia 2027-01-05
  - Type 08:00 in Finish
  - See Finish is before start in Fix note
  - Type 12:00 in Finish
  - Press Save fix
  - See 8.5 in Hours this week
  - See $238 in Owed this week
```

Missing from App Builder: the PIN can't be kept truly secret, so the owner PIN is set when the app is made. It stops mistakes, not a determined cheat. The app also can't show the hours on your phone, so the week stays on this computer. Print it or back it up to share it.

What would you change? I've also taken your yes on the half hour as once per day, and I've assumed one shift per person per day.
