Your idea is clear enough to plan straight away. It does the sums for you, which saves adding up hours and break times by hand.

```text
# Plan Bakery hours
- For: a bakery owner who needs each casual's hours and pay every week
## What it does for you
- Hours this week: finish minus start for each day, less half an hour if that day is more than 5 hours, then added up. Mia's 8:00 to 14:00 counts as 5.5 and 9:00 to 13:00 counts as 4, so 9.5 hours
- Pay this week: hours times that person's rate. 9.5 hours at $28 is $266
- Total to pay: adds up everyone's pay. $266 and $130 is $396
- Missing finish: warns you of any shift with no finish time, which counts as 0 until you fix it. A start at 7:00 with no finish shows that name and date
## Screen Clock
- Choice Name
- Box PIN
- Words Status
- Button Start work: saves to shifts
- Button Finish work: saves to shifts
- Box Owner PIN
- Button Owner: goes to Pay
## Screen Pay
- Box Week starting: date
- Words Total to pay
- Words Missing finish
- List staff: name, hours, pay
- Choice Person
- Words Hours this week
- Words Pay this week
- List shifts: date, name, start, finish
- Tap a shift: goes to Shift
- Button Add shift: goes to Shift
- Button Staff: goes to Staff
- Button Back: goes to Clock
## Screen Shift
- Choice Who
- Box Date: date
- Box Start: time
- Box Finish: time
- Button Save: saves to shifts, goes to Pay
- Button Delete: removes from shifts, goes to Pay
- Button Back: goes to Pay
## Screen Staff
- List staff: name, rate
- Tap a person: goes to Staff
- Box Staff name
- Box Pay an hour: number
- Box Their PIN
- Button Save person: saves to staff
- Button Remove person: removes from staff
- Button Back: goes to Pay
## Saved
- staff: name, rate, PIN
  - Mia, 28, 1234
  - Ben, 26, 5678
- shifts: date, name, start, finish
  - 2026-12-21, Mia, 8:00, 14:00
  - 2026-12-22, Mia, 9:00, 13:00
## How people use it
- Start and finish work
  - Choose Mia in Name
  - Type 1234 in PIN
  - Press Start work
  - See Mia is working in Status
  - Type 1234 in PIN
  - Press Finish work
  - See Mia is not working in Status
- Check the week's pay
  - Type 9999 in Owner PIN
  - Press Owner
  - Type 2026-12-21 in Week starting
  - See $266 in Total to pay
  - See None in Missing finish
  - Choose Mia in Person
  - See 9.5 in Hours this week
  - See $266 in Pay this week
- Fix a wrong time
  - Tap 2026-12-21
  - Type 15:00 in Finish
  - Press Save
  - See 10.5 in Hours this week
  - See $294 in Pay this week
  - See $294 in Total to pay
```

Missing from App Builder: it can't keep PINs or pay rates truly secret, so the PINs stop mix-ups and casual peeking, not a determined person. It also can't remind anyone while it's closed, so it warns you about missing finish times when you check pay.

Here's how the screens join up:

```mermaid
flowchart LR
  Clock -- Owner PIN --> Pay
  Pay -- Back --> Clock
  Pay -- Tap a shift or Add shift --> Shift
  Shift -- Save, Delete or Back --> Pay
  Pay -- Staff --> Staff
  Staff -- Back --> Pay
```

I've assumed:
- Everyone uses the same tablet or computer at the bakery, because records can't be shared between devices.
- Your week runs Monday to Sunday, and no shift goes past midnight.
- Your owner PIN is 9999 for now.
- Each person has one hourly rate. If weekends or public holidays pay more, tell me.

It's worth making a backup each pay day, so a broken tablet doesn't lose your records.

What would you change?
