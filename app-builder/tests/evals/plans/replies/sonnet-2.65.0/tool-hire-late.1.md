Your idea is clear enough to plan straight away. The app earns its keep over a spreadsheet by picking out what's late, counting the days, working out each fee and keeping track of who still owes you.

```text
# Plan Late tools
- For: a hire shop that wants to know what's late, who has it, and what they owe
## What it does for you
- Late tools: counts the tools still out after their due date and lists the latest first. On 6 May with one due 3 May and one due 10 May that is 1
- Late fee: the days late times $15. Due 3 May and back 6 May is 3 days, so $45
- Fees building up: adds up the fees so far on late tools that aren't back. One tool 3 days late is $45
- Fees to collect: adds up the fees on returned tools that aren't paid. $30 and $15 is $45
## Screen Today
- Box Check date: date
- Words Late tools
- Words Fees building up
- List late: tool, who, date due, days late, fee
- Tap a late tool: goes to Return
- List not due yet: tool, who, date due
- Tap a tool not due yet: goes to Return
- Words Fees to collect
- List owing: who, tool, fee
- Tap an owed fee: goes to Payment
- Button New hire: goes to New hire
## Screen New hire
- Box Tool
- Box Who
- Box Date due: date
- Button Save: saves to out, goes to Today
- Button Back: goes to Today
## Screen Return
- Words Tool and who
- Box Date returned: date
- Words Days late
- Words Late fee
- Button Back and settled: removes from out, goes to Today
- Button Back but owes: saves to owing, removes from out, goes to Today
- Button Back: goes to Today
## Screen Payment
- Words Who owes what
- Button Paid: removes from owing, goes to Today
- Button Back: goes to Today
## Saved
- out: tool, who, date due
  - Hedge trimmer, Priya, 3 May 2027
  - Floor sander, Tom, 10 May 2027
- owing: tool, who, days late, fee
  - Drill, Sam, 2, 30
  - Ladder, Lee, 1, 15
## How people use it
- See what's late and take it back
  - Type 6 May 2027 in Check date
  - See 1 in Late tools
  - See $45 in Fees building up
  - Tap Hedge trimmer
  - Type 6 May 2027 in Date returned
  - See 3 in Days late
  - See $45 in Late fee
  - Press Back but owes
  - See $90 in Fees to collect
- Lend a tool
  - Press New hire
  - Type Tile cutter in Tool
  - Type Ana in Who
  - Type 12 May 2027 in Date due
  - Press Save
- Collect a fee
  - Tap Drill
  - Press Paid
  - See $15 in Fees to collect
```

Missing from App Builder: nothing your idea asks for. Records stay on one device, so use the same one at the counter and back it up now and then.

```mermaid
flowchart LR
  T[Today] -->|New hire| N[New hire]
  N -->|Save or Back| T
  T -->|Tap a tool that's out| R[Return]
  R -->|Settled, owes or Back| T
  T -->|Tap an owed fee| P[Payment]
  P -->|Paid or Back| T
```

A few things I've assumed:
- **Dates:** Check date and Date returned both start as today, and you can change them. I've put your May dates in 2027.
- **Fees:** $15 is for each tool, for every day after the due date, including days you're closed. There's no fee if it comes back on the due date.
- **Buttons:** use **Back and settled** if it's on time or they pay on the spot, and **Back but owes** if they'll pay later.

What would you change?
