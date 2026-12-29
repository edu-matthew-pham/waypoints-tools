I didn't need to ask anything, so here is the plan. I used your three rooms as the saved examples, and I've assumed each room has one hourly price with no minimum hours.

```text
# Plan Room hire
- For: a community centre that wants to quote the cheapest room that fits a booking
## What it does for you
- Room to use: the room with the lowest price an hour that holds the people. Bigger rooms cost more, so this is the cheapest fit. Example: 20 people gives Loft, not Hall
- Price: the room's price an hour times the hours. Example: Loft for 3 hours is $165
- Warning: says when no room holds the people. Example: 80 people gets "Nothing big enough for this many people"
## Screen Find a room
- Box People: number
- Box Hours: number
- Words Room to use
- Words Price
- Words Warning
- Button Rooms: goes to Rooms
## Screen Rooms
- List rooms: name, people, price an hour
- Tap a room: goes to Edit room
- Button New room: goes to Edit room
- Button Back: goes to Find a room
## Screen Edit room
- Box Name
- Box People: number
- Box Price an hour: number
- Button Save: saves to rooms, goes to Rooms
- Button Remove: removes from rooms, goes to Rooms
- Button Back: goes to Rooms
## Saved
- rooms: name, people, price an hour
  - Studio, 12, 40
  - Loft, 25, 55
  - Hall, 60, 90
## How people use it
- Find a room for a booking
  - Type 20 in People
  - Type 3 in Hours
  - See Loft in Room to use
  - See $165 in Price
- Too many people for any room
  - Type 80 in People
  - Type 3 in Hours
  - See Nothing big enough for this many people in Warning
- Change a room's price
  - Tap Hall
  - Type 95 in Price an hour
  - Press Save
  - Press Back
  - Type 60 in People
  - Type 2 in Hours
  - See Hall in Room to use
  - See $190 in Price
```

Missing from App Builder:
It can't keep bookings that others can see, so the app gives a quote but doesn't record who has booked. If you want that list later, a shared Google Sheet could hold it.

What would you change?
