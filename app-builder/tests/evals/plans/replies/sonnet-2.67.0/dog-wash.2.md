Here's the plan. You didn't mention customers with more than one dog, so I've assumed one dog per customer and per booking. Tell me if that's wrong.

```text
# Plan Dog wash
- For: a one-person mobile dog wash that needs bookings without clashes and a running total for the week
## What it does for you
- Clash: a wash takes 1 hour, so a warning when a booking starts less than 60 minutes before or after another on the same day. Save won't book while it shows. With Max at 9:00, 9:30 gets the warning and 10:00 is fine
- Price: $45 for a small dog, $60 for medium, $80 for big. A big dog is $80
- Made this week: adds the price of every job marked done from Monday to Sunday. Two small and one big is $45 + $45 + $80 = $170
- Reminder message: words the text for a job booked for tomorrow. For Max at 9:00 it reads Hi Jo, a reminder that I'm washing Max tomorrow at 9:00.
## Screen Today
- Words Made this week
- List Today's jobs: time, dog, customer, status
- List Tomorrow's jobs: time, dog, customer
- List Other jobs not done: date, time, dog, customer
- Tap a job: goes to Booking
- Button New booking: goes to Booking
- Button Customers: goes to Customers
## Screen Booking
- Choice Customer: from customers
- Box Date: date
- Box Time: time
- Choice Status: Booked, Done - cash, Done - card
- Words Clash
- Words Price
- Words Phone and address
- Words Reminder message
- Button Save: saves to bookings, goes to Today
- Button Remove booking: removes from bookings, goes to Today
- Button Back: goes to Today
## Screen Customers
- List customers: name, dog, size
- Tap a customer: goes to Customer
- Button New customer: goes to Customer
- Button Back: goes to Today
## Screen Customer
- Box Name
- Box Phone
- Box Address
- Box Dog's name
- Choice Size: Small, Medium, Big
- Button Save: saves to customers, goes to Customers
- Button Remove customer: removes from customers, goes to Customers
- Button Back: goes to Customers
## Saved
- customers: name, phone, address, dog, size
  - Sam Lee, 0400 111 222, 12 Oak Street, Bella, Small
  - Jo Park, 0400 333 444, 5 Hill Road, Max, Big
- bookings: customer, dog, size, date, time, status
  - Sam Lee, Bella, Small, today, 8:00, Done - cash
  - Jo Park, Max, Big, today, 9:00, Booked
## How people use it
- Book a wash for today
  - Press New booking
  - Choose Sam Lee in Customer
  - Type 9:30 in Time
  - See Clashes with Max at 9:00 in Clash
  - Type 11:00 in Time
  - See $45 in Price
  - Press Save
- Mark washes done and check the week
  - See $45 in Made this week
  - Tap Max
  - Choose Done - card in Status
  - Press Save
  - See $125 in Made this week
  - Press New booking
  - Choose Sam Lee in Customer
  - Type 11:00 in Time
  - Choose Done - cash in Status
  - Press Save
  - See $170 in Made this week
- Move a wash to tomorrow and get the reminder
  - Tap Max
  - Type tomorrow in Date
  - See Hi Jo, a reminder that I'm washing Max tomorrow at 9:00. in Reminder message
  - Press Save
```

A few things that aren't obvious from the lines:
- A new booking starts with today's date and the status Booked.
- Jobs in each list are in date and time order.
- In the examples, "today" and "tomorrow" stand for the real dates.
- If a dog's size changes, save its booked jobs again so they pick up the new price.

Missing from App Builder: it can't send texts by itself. The plan words the reminder and shows the phone number, and you send it from your phone.

```mermaid
flowchart LR
  Today -->|Tap a job / New booking| Booking
  Booking -->|Save / Remove / Back| Today
  Today -->|Customers| Customers
  Customers -->|Back| Today
  Customers -->|Tap / New customer| Customer
  Customer -->|Save / Remove / Back| Customers
```

What would you change?
