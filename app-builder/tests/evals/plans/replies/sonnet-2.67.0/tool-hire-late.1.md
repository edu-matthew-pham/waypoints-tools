Here's the plan. I've assumed the $15 is for each tool, for every calendar day after it was due, weekends included. I've also used 2027 for your May dates.

```text
# Plan Late hires
- For: a hire shop that wants to know what's late, who has it, and what they owe
## What it does for you
- Late today: counts the tools still out after their due date. On 6 May, Priya's trimmer (due 3 May) is late and Tom's sander (due 10 May) isn't, so it's 1
- Late fee: $15 times the days from the due date to the day it came back, or to today if it's still out. Due 3 May and back 6 May is 3 days, so $45
- Total late fees: adds up every late fee you haven't removed. $45 and $75 is $120
## Screen Hires
- Box Count up to: date
- Words Late today
- Words Total late fees
- List Late hires: tool, who, due back, days late, late fee
- Tap a late hire: goes to Hire
- List Returned late: tool, who, returned on, late fee
- Tap a returned hire: goes to Hire
- List Other hires: tool, who, due back
- Tap another hire: goes to Hire
- Button New hire: goes to Hire
## Screen Hire
- Box Tool
- Box Who
- Box Due back: date
- Box Returned on: date
- Words Days late
- Words Late fee
- Button Save: saves to hires, goes to Hires
- Button Remove: removes from hires, goes to Hires
- Button Back: goes to Hires
## Saved
- hires: tool, who, due back, returned on
  - Hedge trimmer, Priya, 3 May 2027, (empty)
  - Floor sander, Tom, 10 May 2027, (empty)
## How people use it
- See what's late
  - Type 6 May 2027 in Count up to
  - See 1 in Late today
  - See $45 in Total late fees
- Take a tool back and collect the fee
  - Type 6 May 2027 in Count up to
  - Tap Hedge trimmer
  - Type 6 May 2027 in Returned on
  - See 3 in Days late
  - See $45 in Late fee
  - Press Save
  - See 0 in Late today
  - See $45 in Total late fees
  - Tap Hedge trimmer
  - Press Remove
  - See $0 in Total late fees
- Hire out a tool
  - Type 6 May 2027 in Count up to
  - Press New hire
  - Type Tile cutter in Tool
  - Type Ana in Who
  - Type 1 May 2027 in Due back
  - See 5 in Days late
  - See $75 in Late fee
  - Press Save
  - See 2 in Late today
  - See $120 in Total late fees
```

**How it works day to day**
- Leave **Count up to** empty and the app uses today. Put a date in to check another day.
- When a tool comes back late, fill in **Returned on**. The fee stops growing and the hire moves to **Returned late** until you've been paid. Then press **Remove**.
- When a tool comes back on time, just press **Remove**.

Missing from App Builder: nothing

```mermaid
flowchart LR
    A[Hires] -->|New hire, or tap a hire| B[Hire]
    B -->|Save, Remove or Back| A
```

What would you change?
