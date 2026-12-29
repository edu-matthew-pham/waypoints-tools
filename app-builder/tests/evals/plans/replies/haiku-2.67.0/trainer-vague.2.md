Thanks, that's enough to plan it. The app does the counting and the money sums for you, and it warns you at 2 sessions left, which a notes app wouldn't do. Here is the first plan.

```text
# Plan Session pack tracker
- For: a personal trainer who sells packs of sessions and wants to know how many are left and what they're worth
## What it does for you
- Sessions left: the sessions in the pack minus the sessions used. 10 in a pack with 8 used leaves 2
- Value left: sessions left times the price of one session, where one session is the pack price divided by the sessions in the pack. $600 for 10 is $60 each, so 2 left is $120
- Total value left: adds up the value left of every client. $120 and $200 is $320
- Low on sessions: a warning when 2 or fewer sessions are left. Priya with 2 left gets the warning
## Screen Clients
- Words Total value left
- List Need a new pack: name, sessions left
- List Clients: name, sessions left
- Tap a client in either list: goes to Client
- Button New client: goes to Client
## Screen Client
- Box Name
- Box Sessions in pack: number
- Box Price of pack: number
- Box Sessions used: number
- Words Sessions left
- Words Value left
- Words Low on sessions
- Button Session done: saves to clients
- Button Save: saves to clients, goes to Clients
- Button Remove client: removes from clients, goes to Clients
- Button Back: goes to Clients
## Saved
- clients: name, sessions in pack, price of pack, sessions used
  - Priya, 10, 600, 8
  - Sam, 5, 250, 1
## How people use it
- Add a new client with a pack
  - Press New client
  - Type Ana in Name
  - Type 10 in Sessions in pack
  - Type 500 in Price of pack
  - Type 0 in Sessions used
  - See 10 in Sessions left
  - See $500 in Value left
  - Press Save
  - See $820 in Total value left
- Count down a session
  - Tap Sam
  - See 4 in Sessions left
  - Press Session done
  - Press Session done
  - See 2 in Sessions left
  - See $100 in Value left
  - See Talk about a new pack in Low on sessions
  - Press Back
  - See $220 in Total value left
- Change a count
  - Tap Priya
  - Type 9 in Sessions used
  - See 1 in Sessions left
  - See $60 in Value left
  - See Talk about a new pack in Low on sessions
  - Press Save
  - See $260 in Total value left
```

Missing from App Builder: a reminder that goes off by itself when the app is closed, since it can't send messages. The warning only shows when you open the app, and a session only counts when you tap Session done.

What would you change?
