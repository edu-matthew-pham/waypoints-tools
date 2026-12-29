That's clear, so here's the plan. I've assumed that if someone has two packs on the go, the older one gets used up first.

```text
# Plan Session counter
- For: a personal trainer who wants to know how many paid sessions each client has left
## What it does for you
- Sessions left: sessions bought minus sessions used. Priya bought 10 and used 8, so 2 are left
- Value still owed: sessions left times the price of one, oldest pack used first. $600 for 10 is $60 each, so 2 left is $120
- Total still owed: adds up every client's value still owed. $120 and $280 is $400
- Time for a new pack: counts and marks clients with 2 or fewer left. Priya has 2 and Tom has 4, so it's 1 client
## Screen Clients
- Words Total still owed
- Words Time for a new pack
- List clients: name, sessions left, a warning if 2 or fewer (fewest first)
- Tap a client: goes to Client
- Button New client: goes to New client
## Screen Client
- Words Name
- Words Sessions left
- Words Value still owed
- Words Time for a new pack
- Button Session done: saves to sessions
- List sessions: date, used
- Tap a session: removes from sessions
- Button New pack: goes to New pack
- Button Back: goes to Clients
## Screen New client
- Box Name
- Box Sessions bought: number
- Box Price paid: number
- Box Already used: number
- Button Save: saves to clients, saves to packs, saves to sessions, goes to Clients
- Button Back: goes to Clients
## Screen New pack
- Box Sessions bought: number
- Box Price paid: number
- Button Save: saves to packs, goes to Client
- Button Back: goes to Client
## Saved
- clients: name
  - Priya
  - Tom
- packs: client, date, sessions, price
  - Priya, 2026-11-02, 10, 600
  - Tom, 2026-12-07, 5, 350
- sessions: client, date, used
  - Priya, 2026-12-21, 8
  - Tom, 2026-12-22, 1
## How people use it
- Count off a session
  - Tap Priya
  - Press Session done
  - See 1 in Sessions left
  - See $60 in Value still owed
  - Press Back
  - See $340 in Total still owed
- Sell a new pack
  - Tap Priya
  - Press New pack
  - Type 10 in Sessions bought
  - Type 600 in Price paid
  - Press Save
  - See 12 in Sessions left
  - See $720 in Value still owed
  - Press Back
  - See $1000 in Total still owed
- Add a new client
  - Press New client
  - Type Ana in Name
  - Type 10 in Sessions bought
  - Type 500 in Price paid
  - Type 0 in Already used
  - Press Save
  - See $900 in Total still owed
```

Missing from App Builder: it can't alert you while the app is closed, so the "2 or fewer" warning shows when you open it, at the top of the first screen and next to the client's name.

```mermaid
flowchart LR
  A[Clients] -->|Tap a client| B[Client]
  B -->|Back| A
  A -->|New client| C[New client]
  C -->|Save or Back| A
  B -->|New pack| D[New pack]
  D -->|Save or Back| B
```

- **Starting off:** "Already used" lets you add people who are partway through a pack.
- **Fixing mistakes:** if you count a session by accident, tap it in that client's list to remove it.

What would you change?
