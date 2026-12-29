Thanks, that settles most of it. I've taken it that the app lives on the one shared bakery computer, weeks run Monday to Sunday, and no shift crosses midnight, so each shift sits on one day. I've also assumed you have your own manager PIN, separate from the staff PINs, and that each person has one hourly rate for the whole week. If rates can change partway through a week, tell me and I'll change the plan.

```text
# Bakery hours
- For: a bakery with six casual staff who tap in and out on one shared computer, and the owner who checks the week and pays them
## What it does for you
- Hours paid for a day: the time from start to finish, with 30 minutes taken off when it is more than 5 hours. 8:00 to 14:00 is 6 hours, so 5.5 is paid. 9:00 to 13:00 is 4 hours, so 4 is paid
- Hours for the week: adds up the hours paid for each day of one person. 5.5 and 4 is 9.5
- Owed for the week: hours for the week times the hourly rate. 9.5 hours at $28 is $266
- Total to pay: adds up what is owed to everyone. $266 and $180 is $446
## Screen Home
- List staff: name
- Tap a name: goes to Clock
- Button Manager: goes to Manager sign in
## Screen Clock
- Box PIN: number
- Button Start: saves to times, goes to Home
- Button Finish: saves to times, goes to Home
- Button Back: goes to Home
## Screen Manager sign in
- Box Manager PIN: number
- Button Open: goes to Week
- Button Back: goes to Home
## Screen Week
- Choice Week starting: a Monday
- Words Total to pay
- List staff pay: name, Hours for the week, Owed for the week
- Tap a name: goes to Fix times
- Button Back: goes to Home
## Screen Fix times
- Words Hours for the week
- List times: day, start, finish, Hours paid for a day
- Box Day: date
- Box Start: time
- Box Finish: time
- Box Why changed: long
- Button Save fix: saves to times, goes to Week
- Button Back: goes to Week
## Saved
- staff: name, PIN, hourly rate
  - Mia, 4821, 28
  - Sam, 1307, 24
- times: person, day, start, finish, why changed
  - Mia, 2027-01-04, 08:00, 14:00, none
  - Mia, 2027-01-05, 09:00, 13:00, Typed the wrong finish
- manager: PIN
  - 9352
  - 1204
## How people use it
- Start work
  - Tap Mia
  - Type 4821 in PIN
  - Press Start
- Finish work
  - Tap Mia
  - Type 4821 in PIN
  - Press Finish
- Fix a wrong time
  - Press Manager
  - Type 9352 in Manager PIN
  - Press Open
  - Tap Mia
  - Type 2027-01-05 in Day
  - Type 09:00 in Start
  - Type 13:00 in Finish
  - Type Wrong finish in Why changed
  - Press Save fix
  - See $446 in Total to pay
```

Missing from App Builder: a PIN that really keeps people out, and a full history of who changed what. The PINs only stop mistakes, since anyone standing at the counter can see them, and the Why changed box is the closest thing to a history.

What would you change?
