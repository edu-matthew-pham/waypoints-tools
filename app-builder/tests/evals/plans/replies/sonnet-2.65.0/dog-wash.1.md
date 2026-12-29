Your idea already does more than a spreadsheet would: it stops double bookings, adds up your week and gets your reminders ready. So here's the plan. I've assumed each wash takes up an hour, including the drive, and your week runs Monday to Sunday.

```text
# Plan Dog wash
- For: a mobile dog washer who needs to book washes and track what's been paid
## What it does for you
- Price: set by the dog's size. Small is $45 and medium is $60 and big is $80
- Clash check: each wash takes an hour and Save won't book one that overlaps. With 09:00 booked 09:30 is refused and 10:00 is fine
- Made this week: adds the price of every paid wash from Monday to Sunday. $45 and $45 and $80 is $170
- Reminder message: writes the text for a wash booked tomorrow. "Hi Jo Park! Moose's wash is tomorrow at 10:00. It's $80."
## Screen Today
- Words Made this week
- List jobs for today in time order: time, name, dog, paid
- Tap a job: goes to Job
- Button Book: goes to Book
- Button Tomorrow: goes to Tomorrow
- Button Customers: goes to Customers
## Screen Book
- Choice Customer
- Box Date: date
- Box Time: time
- Words Price
- Words Clash check
- Button Save: saves to jobs, goes to Today
- Button Back: goes to Today
## Screen Job
- Words Name, dog, phone and address
- Words Price
- Button Paid cash: saves to jobs, goes to Today
- Button Paid card: saves to jobs, goes to Today
- Button Cancel booking: removes from jobs, goes to Today
- Button Back: goes to Today
## Screen Customers
- List customers: name, dog, size, phone
- Tap a customer: goes to Customer
- Button New customer: goes to Customer
- Button Back: goes to Today
## Screen Customer
- Box Name
- Box Phone
- Box Address
- Box Dog
- Choice Size: small, medium, big
- Button Save: saves to customers, goes to Customers
- Button Back: goes to Customers
## Screen Tomorrow
- List jobs for tomorrow in time order: time, name, dog, texted
- Tap a job: goes to Reminder
- Button Back: goes to Today
## Screen Reminder
- Words Phone
- Words Reminder message
- Button Sent: saves to jobs, goes to Tomorrow
- Button Back: goes to Tomorrow
## Saved
- customers: name, phone, address, dog, size
  - Sam Lee, 0400 111 222, 4 Wattle St, Biscuit, small
  - Jo Park, 0400 333 444, 9 River Rd, Moose, big
- jobs: name, date, time, price, paid, texted
  - Sam Lee, 2026-12-29, 09:00, 45, not yet, no
  - Jo Park, 2026-12-29, 11:00, 80, not yet, no
## How people use it
- Add a customer and book them
  - Press Customers
  - Press New customer
  - Type Ana Cruz in Name
  - Type 0400 555 666 in Phone
  - Type 2 Hill Cres in Address
  - Type Pip in Dog
  - Choose small in Size
  - Press Save
  - Press Back
  - Press Book
  - Choose Ana Cruz in Customer
  - Type 2026-12-29 in Date
  - Type 09:30 in Time
  - See Clashes with Sam Lee at 09:00 in Clash check
  - Type 13:00 in Time
  - See Time is free in Clash check
  - See $45 in Price
  - Press Save
- Finish washes and see your week
  - Tap Sam Lee
  - Press Paid cash
  - See $45 in Made this week
  - Tap Jo Park
  - Press Paid card
  - See $125 in Made this week
  - Tap Ana Cruz
  - Press Paid cash
  - See $170 in Made this week
- Remind tomorrow's customers
  - Press Book
  - Choose Jo Park in Customer
  - Type 2026-12-30 in Date
  - Type 10:00 in Time
  - Press Save
  - Press Tomorrow
  - Tap Jo Park
  - See Hi Jo Park! Moose's wash is tomorrow at 10:00. It's $80. in Reminder message
  - Press Sent
```

Missing from App Builder: it can't send texts by itself or remind you while it's closed. Instead, open Tomorrow each day, send each message from your own phone, then press Sent.

Here's how the screens join up:

```mermaid
flowchart LR
  Today <--> Book
  Today <--> Job
  Today <--> Customers
  Customers <--> Customer
  Today <--> Tomorrow
  Tomorrow <--> Reminder
```

What would you change? For example, is an hour right for every wash, or do big dogs or longer drives need more time?
