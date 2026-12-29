Here's a plan. It assumes everyone uses the same tablet or computer at the bakery, and that your week runs for 7 days from the date you pick.

```text
# Plan Bakery hours
- For: a bakery owner who wants each casual's hours and pay worked out each week
## What it does for you
- Paid hours: each day's hours added up, less half an hour if that day is over 5, then the week added up. 6 hours Monday and 4 on Tuesday is 9.5
- Pay owed: paid hours times that person's hourly rate. 9.5 hours at $28 is $266
- Total to pay: everyone's pay owed added up. $266 and $104 is $370
- Not finished: a warning when a time has a start and no finish. Ben starting on 2026-12-23 with no finish gets the warning
## Screen Clock
- Choice Name: from staff
- Box PIN: number
- Words Work status
- Words Wrong PIN
- Button Start work: saves to shifts
- Button Finish work: saves to shifts
- Box Owner PIN: number
- Button Open pay: goes to Pay
## Screen Pay
- Box Week starting: date
- List week pay: name, hours, owed
- Words Total to pay
- Words Not finished
- Choice Person: from staff
- Words Paid hours
- Words Pay owed
- List shifts: name, date, start, finish
- Tap a shift: goes to Time
- Button New time: goes to Time
- List staff: name, rate
- Tap a person: goes to Staff member
- Button New person: goes to Staff member
- Button Lock: goes to Clock
## Screen Time
- Choice Name: from staff
- Box Date: date
- Box Start: time
- Box Finish: time
- Button Save time: saves to shifts, goes to Pay
- Button Remove time: removes from shifts, goes to Pay
- Button Back: goes to Pay
## Screen Staff member
- Box Person's name
- Box Hourly rate: number
- Box Their PIN: number
- Button Save person: saves to staff, goes to Pay
- Button Remove person: removes from staff, goes to Pay
- Button Back: goes to Pay
## Saved
- staff: name, rate, PIN
  - Mia, 28, 1111
  - Ben, 26, 2222
- shifts: name, date, start, finish
  - Mia, 2026-12-21, 08:00, 14:00
  - Mia, 2026-12-22, 09:00, 13:00
## How people use it
- Start and finish work
  - Choose Ben in Name
  - Type 1111 in PIN
  - Press Start work
  - See Wrong PIN in Wrong PIN
  - Type 2222 in PIN
  - Press Start work
  - See Working now in Work status
  - Press Finish work
  - See Not working in Work status
- Work out the week's pay
  - Type 9999 in Owner PIN
  - Press Open pay
  - Type 2026-12-21 in Week starting
  - Choose Mia in Person
  - See 9.5 in Paid hours
  - See $266 in Pay owed
  - See $266 in Total to pay
- Fix a wrong time and add a missed one
  - Type 9999 in Owner PIN
  - Press Open pay
  - Type 2026-12-21 in Week starting
  - Tap Mia 2026-12-22
  - Type 15:00 in Finish
  - Press Save time
  - Choose Mia in Person
  - See 11 in Paid hours
  - See $308 in Pay owed
  - Press New time
  - Choose Ben in Name
  - Type 2026-12-23 in Date
  - Type 08:00 in Start
  - Press Save time
  - See Ben 2026-12-23 has no finish in Not finished
  - See $308 in Total to pay
```

Missing from App Builder: it can't keep anything secret, so the PINs will stop casual mistakes and mix-ups but not someone determined to get in. It also can't share between devices, so use one shared tablet and make a backup each week.

**What would you change?** For example:
- The owner PIN is 9999 in this plan and is set when the app is built. Would you rather be able to change it yourself?
- "Pay owed" is hours times rate only, with no tax, super or weekend and holiday rates. Do you need any of those?

How the screens join up:

```mermaid
flowchart LR
  Clock -- "owner PIN" --> Pay
  Pay -- "Lock" --> Clock
  Pay <--> Time
  Pay <--> S["Staff member"]
```
