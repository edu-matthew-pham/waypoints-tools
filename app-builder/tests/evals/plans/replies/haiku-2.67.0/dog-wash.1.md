Here's the plan. I didn't need to ask anything first; the two assumptions are written into the plan (a clash means the same date and time, and a week runs Monday to Sunday).

```text
# Plan Dog wash
- For: a mobile dog wash that books washes, marks them done and shows the week's money
## What it does for you
- Price of this wash: looks up the price for the dog's size. Small $45, medium $60, big $80. Example: a big dog gives $80
- Made this week: adds up the price of each wash marked done from Monday to Sunday. Example: two small washes and one big one give $170
- Clash warning: a warning, and no saving, when a wash has the same date and time as another. Example: Tom Reid's wash at 10:00 on 2026-12-29 means a new 10:00 gets the warning
- Tomorrow's texts: lists the washes dated tomorrow, each with its text to send. Example: Tom Reid's wash tomorrow at 09:00 shows in the list
## Screen Today
- Words Made this week
- List Today's jobs: time, dog, customer
- Tap a job: goes to Job
- List Tomorrow's texts: dog, time
- Tap a text: goes to Job
- Button New booking: goes to Job
- Button Customers: goes to Customers
## Screen Job
- Choice Customer: from customers
- Box Date: date
- Box Time: time
- Words Price of this wash
- Words Clash warning
- Words Text to send
- Choice Paid: cash, card
- Button Save booking: saves to jobs, goes to Today
- Button Mark done: saves to jobs, goes to Today
- Button Delete booking: removes from jobs, goes to Today
- Button Back: goes to Today
## Screen Customers
- List Customers: name, dog, size
- Tap a customer: goes to Customer
- Button New customer: goes to Customer
- Button Back: goes to Today
## Screen Customer
- Box Name
- Box Phone
- Box Address
- Box Dog name
- Choice Size: from prices
- Button Save customer: saves to customers, goes to Customers
- Button Remove customer: removes from customers, goes to Customers
- Button Back: goes to Customers
## Saved
- customers: name, phone, address, dog, size
  - Ana Lee, 0400 111 222, 12 Hill St, Biscuit, small
  - Tom Reid, 0411 333 444, 9 Bay Rd, Rex, big
- jobs: customer, date, time, done, paid
  - Ana Lee, 2026-12-28, 09:00, yes, cash
  - Tom Reid, 2026-12-29, 10:00, no, none
- prices: size, price
  - small, 45
  - medium, 60
  - big, 80
## How people use it
- Finish a wash
  - Tap Tom Reid
  - Choose card in Paid
  - Press Mark done
  - See $125 in Made this week
- Book a wash
  - Press New booking
  - Choose Ana Lee in Customer
  - Type 2026-12-29 in Date
  - Type 11:00 in Time
  - See $45 in Price of this wash
  - Choose cash in Paid
  - Press Mark done
  - See $170 in Made this week
- Try a double booking
  - Press New booking
  - Choose Ana Lee in Customer
  - Type 2026-12-29 in Date
  - Type 10:00 in Time
  - See Double booked in Clash warning
  - Press Back
```

Missing from App Builder: it can't send texts by itself, so Tomorrow's texts shows each message in Text to send and you copy it into your phone to send. It also can't take card payments or share bookings between phones, so each phone keeps its own list; it only records whether each wash was paid by cash or card.

What would you change?
