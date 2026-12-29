I went straight to the plan, using the details you gave. Each booking is a start time on a day, and two jobs clash when they share a day and time.

```text
# Plan Dog wash
- For: a mobile dog wash that wants bookings without clashes, a clear list for today, and a running total for the week
## What it does for you
- Price of a wash: $45 for small, $60 for medium, $80 for big, picked by the dog's size. A small dog is $45 and a big one is $80
- Money this week: adds up the price of every job marked done since Monday. Two small at $45 and one big at $80 is $170
- Clash warning: shows a red warning when another job is booked on the same day and time. Ana at 09:00 and Tom at 09:00 on the same day gives a warning
- Message to copy: writes the day-before text for each of tomorrow's jobs, ready to paste into your messages. Biscuit at 09:00 gives "Hi Ana, Biscuit's wash is tomorrow at 09:00"
## Screen Today
- Words Jobs today
- List today's jobs: time, dog, size, done
- Tap a job: goes to Job
- Button Book a wash: goes to Book
- Button Customers: goes to Customers
- Button Reminders: goes to Reminders
- Button This week: goes to Week
## Screen Job
- Words Price of a wash
- Choice Paid: cash, card
- Button Mark done: saves to jobs, goes to Today
- Button Back: goes to Today
## Screen Book
- Box Customer
- Box Dog
- Box Date: date
- Box Time: time
- Choice Size: small, medium, big
- Words Price of a wash
- Words Clash warning
- Button Save booking: saves to jobs, goes to Today
- Button Back: goes to Today
## Screen Customers
- List customers: name, dog, phone
- Button New customer: goes to New customer
- Button Back: goes to Today
## Screen New customer
- Box Name
- Box Phone
- Box Address: long
- Box Dog
- Choice Dog size: small, medium, big
- Button Save: saves to customers, goes to Customers
- Button Back: goes to Customers
## Screen Week
- Words Money this week
- Words Small washes done
- Words Medium washes done
- Words Big washes done
- Button Back: goes to Today
## Screen Reminders
- List tomorrow's jobs: customer, dog, time, phone
- Tap a job: goes to Reminder
- Button Back: goes to Today
## Screen Reminder
- Words Message to copy
- Button Back: goes to Reminders
## Saved
- customers: name, phone, address, dog, size
  - Ana Lee, 0400 111 222, 4 Pine Road, Biscuit, small
  - Tom Reid, 0400 333 444, 9 Oak Lane, Bruno, big
- jobs: customer, dog, size, date, time, paid, done
  - Ana Lee, Biscuit, small, 2026-12-29, 09:00, card, yes
  - Tom Reid, Bruno, big, 2026-12-29, 10:00, none, no
## How people use it
- Book a wash
  - Press Book a wash
  - Type Ana Lee in Customer
  - Type Biscuit in Dog
  - Type 2026-12-30 in Date
  - Type 09:00 in Time
  - Choose small in Size
  - See $45 in Price of a wash
  - Press Save booking
- Mark a job done and check the week
  - Tap Bruno
  - Choose cash in Paid
  - Press Mark done
  - Press This week
  - See $125 in Money this week
```

Missing from App Builder:
It can't send the texts by itself or take payments. Instead, Reminders gives you a message to copy into your phone, and you choose cash or card yourself. The clash check is a red warning only, so you could still save a double booking if you press Save anyway.

What would you change?

