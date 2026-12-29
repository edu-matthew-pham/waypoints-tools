Your idea is clear, so here's the plan.

```text
# Plan Room hire
- For: someone who hires out community centre rooms and needs a quick price while a caller is on the phone
## What it does for you
- Cheapest room: the lowest priced room that holds that many people. 20 people gets the Loft
- Price: that room's price an hour times the hours. $55 an hour for 3 hours is $165
- Nothing big enough: a warning when no room holds that many people. 80 people gets the warning
## Screen Quote
- Box People: number
- Box Hours: number
- Words Cheapest room
- Words Price
- Words Nothing big enough
- List rooms: name, most people, price an hour
- Tap a room: goes to Room
- Button New room: goes to Room
## Screen Room
- Box Name
- Box Most people: number
- Box Price an hour: number
- Button Save: saves to rooms, goes to Quote
- Button Remove: removes from rooms, goes to Quote
- Button Back: goes to Quote
## Saved
- rooms: name, most people, price an hour
  - Studio, 12, 40
  - Loft, 25, 55
  - Hall, 60, 90
## How people use it
- Give a caller a price
  - Type 20 in People
  - Type 3 in Hours
  - See Loft in Cheapest room
  - See $165 in Price
- Tell a caller nothing is big enough
  - Type 80 in People
  - Type 3 in Hours
  - See No room is big enough in Nothing big enough
- Change a room's price
  - Tap Loft
  - Type 60 in Price an hour
  - Press Save
  - Type 20 in People
  - Type 3 in Hours
  - See Loft in Cheapest room
  - See $180 in Price
```

Missing from App Builder: nothing.

Here's how the screens join up:

```mermaid
flowchart LR
  Q[Quote] -->|Tap a room or New room| R[Room]
  R -->|Save, Remove or Back| Q
```

When nothing is big enough, Cheapest room and Price stay empty, so you can't read out a wrong price by mistake. I added the Room screen so you can change a price or a room without rebuilding the app.

What would you change?
