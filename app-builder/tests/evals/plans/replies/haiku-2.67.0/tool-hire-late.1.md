I'll go straight to the plan. I've assumed late days run from the due-back day to the return day (or to Today, if the tool is still out), and that $15 is charged per late day.

```text
# Plan Tool hire
- For: a hire shop that wants to know what's late today, who has it, and what they owe
## What it does for you
- Late fee: the days from Due back to Returned on (or to Today, if Returned on is empty), times $15. Due 3 May, back 6 May is 3 days, so $45
- Total to collect: adds up the late fee of every hire still out, counted to Today. $45 and $0 is $45
- Late warning: says how late a hire is, or On time. Due 3 May with Today 6 May shows Late by 3 days
- Late count: how many hires are past their due back day. One late hire shows 1 late
## Screen Hires
- Words Total to collect
- Words Late count
- Box Today: date
- List Late today: tool, who, late fee
- List Out now: tool, who, due back
- Tap a hire: goes to Hire
- Button New hire: goes to Hire
## Screen Hire
- Box Tool
- Box Who
- Box Due back: date
- Box Returned on: date
- Words Days late
- Words Late fee
- Words Late warning
- Button Save: saves to hires, goes to Hires
- Button Returned: removes from hires, goes to Hires
- Button Back: goes to Hires
## Saved
- hires: tool, who, due back
  - Hedge trimmer, Priya, 3 May
  - Floor sander, Tom, 10 May
## How people use it
- Get a tool back
  - Type 6 May in Today
  - See 1 late in Late count
  - See $45 in Total to collect
  - Tap Hedge trimmer
  - Type 6 May in Returned on
  - See 3 in Days late
  - See $45 in Late fee
  - See Late by 3 days in Late warning
  - Press Returned
  - See $0 in Total to collect
- Keep a tool for longer
  - Type 6 May in Today
  - Tap Hedge trimmer
  - Type 10 May in Due back
  - See $0 in Late fee
  - See On time in Late warning
  - Press Save
  - See 0 late in Late count
  - See $0 in Total to collect
- Hire out a tool
  - Type 6 May in Today
  - Press New hire
  - Type Tile cutter in Tool
  - Type Ana in Who
  - Type 12 May in Due back
  - Press Save
  - See $45 in Total to collect
```

Missing from App Builder: the hires are saved on this one device only, so staff can't see the same list at the same time, and a Google Sheet can show the list but the app can't write changes back to it. The app also can't remind anyone that a tool is late, and I'm not sure it fills in today's date by itself, so you type it in Today. Once a tool is returned its fee drops out of Total to collect, so the Hire screen shows the fee to take at the counter; I left out a record of paid fees because you didn't ask for a history.

What would you change?
