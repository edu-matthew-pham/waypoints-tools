Here's the plan. I've assumed a hire is late from the day after its due-back date, so a tool due back on 3 May and returned on 3 May is on time. The fee is $15 for each day late.

```text
# Plan Late hires
- For: a hire shop that wants to know what's late today, who has it, and what they owe
## What it does for you
- Days late: today minus the due-back date, or 0 if it isn't late. Due back 3 May, today 6 May is 3 days late
- Fee to collect: days late times $15. 3 days late is $45
- Total late fees: adds up the fee to collect for every late hire. $45 and $30 is $75
## Screen Late today
- Box Today: date
- Words Total late fees
- List late hires: tool, who, days late, fee to collect
- Tap a hire: goes to Hire
- Button All hires: goes to All hires
- Button New hire: goes to New hire
## Screen All hires
- List hires: tool, who, due back
- Tap a hire: goes to Hire
- Button New hire: goes to New hire
- Button Back: goes to Late today
## Screen New hire
- Box Tool
- Box Who
- Box Due back: date
- Button Save: saves to hires, goes to All hires
- Button Back: goes to All hires
## Screen Hire
- Words Who
- Words Days late
- Words Fee to collect
- Button Returned: removes from hires, goes to Late today
- Button Back: goes to All hires
## Saved
- hires: tool, who, due back
  - Hedge trimmer, Priya, 3 May
  - Floor sander, Tom, 10 May
## How people use it
- Check what's late today
  - Type 6 May in Today
  - See $45 in Total late fees
  - Tap Hedge trimmer
  - See 3 in Days late
- Get a tool back
  - Tap Hedge trimmer
  - See $45 in Fee to collect
  - Press Returned
  - See $0 in Total late fees
```

Missing from App Builder: the app can't know today's date by itself, so you type it into the Today box, and the plan assumes that box keeps its date on every screen. I'm not sure App Builder can filter a list by a date you type; if it can't, the list shows every hire with its days late, and you look for the ones above 0.

What would you change?
