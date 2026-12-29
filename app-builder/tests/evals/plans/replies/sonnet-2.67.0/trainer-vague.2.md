That's clear, so here's the plan. I've counted each session you owe at the price that client paid per session, and included what happens when someone buys a new pack.

```text
# Plan Session packs
- For: a personal trainer who wants to know how many sessions each client has left, and what those are worth
## What it does for you
- Sessions left: sessions bought take away sessions used. Priya bought 10 and used 8, so 2 are left
- Running low: a warning when someone has 2 or fewer left. Priya has 2, so it says Talk about a new pack
- Value owed: price paid divided by sessions bought, times sessions left. $600 for 10 with 2 left is $120
- Total owed: adds up every client's value owed. $120 and $330 is $450
## Screen Clients
- Words Total owed
- List Running low: name, sessions left
- List clients: name, sessions left
- Tap a client: goes to Client
- Button New client: goes to Client
## Screen Client
- Box Name
- Box Sessions bought: number
- Box Price paid: number
- Box Sessions used: number
- Words Sessions left
- Words Value owed
- Words Running low
- Button Used a session: saves to clients, goes to Clients
- Box New pack sessions: number
- Box New pack price: number
- Button Save: saves to clients, goes to Clients
- Button Remove: removes from clients, goes to Clients
- Button Back: goes to Clients
## Saved
- clients: name, bought, price, used
  - Priya, 10, 600, 8
  - Tom, 10, 550, 4
## How people use it
- Count off a session
  - Tap Priya
  - Press Used a session
  - See $390 in Total owed
  - Tap Priya
  - See 1 in Sessions left
  - See Talk about a new pack in Running low
  - Press Back
- Sell a new pack
  - Tap Priya
  - Type 10 in New pack sessions
  - Type 650 in New pack price
  - See 12 in Sessions left
  - See $770 in Value owed
  - Press Save
  - See $1,100 in Total owed
- Add a client
  - Press New client
  - Type Ana in Name
  - Type 5 in Sessions bought
  - Type 325 in Price paid
  - Type 0 in Sessions used
  - See 5 in Sessions left
  - See $325 in Value owed
  - Press Save
  - See $775 in Total owed
```

Missing from App Builder: nothing.

**How a new pack works:** the sessions left over are added to the new ones and keep their old value. Priya's 2 sessions worth $120, plus 10 for $650, become 12 sessions worth $770. Her boxes then show 12 bought, $770 paid and 0 used.

```mermaid
flowchart LR
  A[Clients] -- tap a client, or New client --> B[Client]
  B -- Used a session, Save, Remove or Back --> A
```

What would you change?
