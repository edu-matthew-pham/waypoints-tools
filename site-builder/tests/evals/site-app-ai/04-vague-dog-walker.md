- **What visitors see first:** The Home page opens with a clear headline for Bayside Paws, a short summary of local dog walks, and a button that jumps straight to the price calculator and booking list.
- **What each page is for:** **Home** introduces the three walk options, explains how pickup and updates work, and answers common owner questions. **Book a walk** holds the interactive price calculator and booking list alongside walk hours and contact details.
- **How the app works:** On the **Price & Book** tab, changing the walk type, day dropdown, dog-count slider, or wash toggle immediately recalculates `quoteTotal` and updates the price breakdown; clicking **Add booking** checks that both owner and dog names are filled in, adds a new row to the remembered `Bookings` table, and updates the summary totals. On the **Bookings** tab, typing in the search box or changing the status dropdown filters the table, and clicking any row selects it so the buttons can mark it as Done, mark it as Booked, or remove it.
- **Everything made up (please check and replace with real details):** Service name (**Bayside Paws**), walker name (**Tessa Reid**), suburbs (**Seaview, Bayford and Pier Point**), hours (**Monday to Sunday, 7 am to 6 pm**), prices (**$28** Solo 30 min, **$45** Solo 60 min, **$32** Group 60 min, **+$15** per extra dog, **+$8** weekend, **+$10** wash and towel-dry), contact details (`hello@baysidepaws.example`, `0400 123 456`), and three sample bookings (**Maya Chen / Biscuit**, **Liam Patel / Archie**, **Chloe Grant / Milo**).

Prompt: App Builder 2.10.0

```text
# Site Bayside Paws
- style: Clean
- colours: Ocean

# Every page
- Navbar, site name first
- Footer
  - Paragraph: Bayside Paws — local dog walking in Seaview, Bayford and Pier Point. Call 0400 123 456 or email [hello@baysidepaws.example](mailto:hello@baysidepaws.example).

# Page Home
- title: Bayside Paws — Local Dog Walking
- Hero
  - Heading 1: Happy dogs, relaxed walks by the bay
  - Paragraph: Reliable solo and small-group dog walks across Seaview, Bayford and Pier Point, with photo updates after every outing.
  - Button to book-a-walk.html: Calculate price and book
- Heading 2, id walks: Our walks and prices
- Card row
  - Card
    - Image hills: Green hills under a morning sun
    - Heading 3: Solo 30-minute walk — $28
    - Paragraph: A calm one-on-one neighbourhood stroll, ideal for older dogs, shy pups or quick midday breaks.
  - Card
    - Image coast: Waves meeting a sandy beach, seen from above
    - Heading 3: Solo 60-minute walk — $45
    - Paragraph: A full hour of individual attention along the foreshore or local parks, paced to suit your dog.
  - Card
    - Image river: A river winding through green hills, with mountains behind
    - Heading 3: Group 60-minute walk — $32
    - Paragraph: Social walks with a maximum of four friendly dogs, matched by size and energy level.
- Row
  - Column
    - Heading 2: How every walk works
    - List, numbers
      - Pick a walk length and estimate your fee on the [Book a walk](book-a-walk.html) page.
      - We arrange a free 15-minute meet-and-greet at your home before the first walk.
      - Your dog is picked up on lead, walked locally, and returned with fresh water and a towel-dry if needed.
      - You receive a short text and photo once your dog is safely back home.
  - Column
    - Heading 2: Common questions
    - Show more: What if I have more than one dog?
      - Paragraph: Extra dogs from the same household are **$15 each** on any walk type, up to three dogs per booking.
    - Show more: Do you walk on weekends or in light rain?
      - Paragraph: Yes, walks run seven days a week. Weekend walks carry an **$8 surcharge**, and we bring towels for wet paws.
    - Show more: Can I add a quick wash after a beach walk?
      - Paragraph: You can add a rinse and towel-dry for **$10** when you calculate your price.

# Page Book a walk
- title: Book a walk — Bayside Paws
- Hero
  - Heading 1: Price calculator and bookings
  - Paragraph: Work out your walk total in seconds, add a booking to the list, or update an existing walk below.
- App walk-bookings: Dog walking price calculator and booking list
- Row
  - Column
    - Heading 2: Hours and service area
    - List
      - Walks run Monday to Sunday, 7 am to 6 pm
      - Serving Seaview, Bayford and Pier Point
      - See [our walks and prices](index.html#walks) for full descriptions
  - Column
    - Heading 2: Get in touch
    - Paragraph: Have a question about a nervous dog or special routine? Call **Tessa Reid** on **0400 123 456** or email [hello@baysidepaws.example](mailto:hello@baysidepaws.example).
```

```markdown
# App Walk Bookings

- size: web
- theme: light
- table Bookings: owner, dog, walk, day, dogs (number), total (number), status (remembered)

  | owner | dog | walk | day | dogs | total | status |
  |---|---|---|---|---|---|---|
  | Maya Chen | Biscuit | Group 60 min | Weekday | 1 | 32 | Booked |
  | Liam Patel | Archie | Solo 60 min | Weekend | 2 | 68 | Booked |
  | Chloe Grant | Milo | Solo 30 min | Weekday | 1 | 28 | Done |

- variable basePrice = 32
- variable dogCount = 1
- variable quoteTotal = 32
- variable selectedRow = -1
- variable bookedCount = 0
- variable activeTotal = 0

---

# Screen Home

- Nav: tabs; x: 16; y: 12; width: 768; height: 576; tabs: "Price & Book, Bookings"; value: "Price & Book"; layout: "column"; gap: 10; padding: 14; scroll: yes
- CalcIntro: text "Choose a walk to see the live price, then add a booking."; width: 730; height: 24; in: Nav; tab: "Price & Book"
- OwnerRow: container; width: 730; height: 74; layout: "row"; gap: 12; in: Nav; tab: "Price & Book"
- OwnerCol: container; width: 356; height: 74; layout: "column"; gap: 4; scroll: yes; in: OwnerRow
- OwnerLabel: text "Owner name"; width: 350; height: 22; in: OwnerCol
- OwnerIn: text input; width: 350; height: 40; in: OwnerCol
- DogCol: container; width: 356; height: 74; layout: "column"; gap: 4; scroll: yes; in: OwnerRow
- DogLabel: text "Dog name"; width: 350; height: 22; in: DogCol
- DogIn: text input; width: 350; height: 40; in: DogCol
- PickRow: container; width: 730; height: 74; layout: "row"; gap: 12; in: Nav; tab: "Price & Book"
- WalkCol: container; width: 240; height: 74; layout: "column"; gap: 4; scroll: yes; in: PickRow
- WalkLabel: text "Walk type"; width: 234; height: 22; in: WalkCol
- WalkPick: dropdown; width: 234; height: 40; options: "Solo 30 min, Solo 60 min, Group 60 min"; value: "Group 60 min"; in: WalkCol
- DayCol: container; width: 220; height: 74; layout: "column"; gap: 4; scroll: yes; in: PickRow
- DayLabel: text "Day"; width: 214; height: 22; in: DayCol
- DayPick: dropdown; width: 214; height: 40; options: "Weekday, Weekend"; value: "Weekday"; in: DayCol
- DogsCol: container; width: 240; height: 74; layout: "column"; gap: 4; scroll: yes; in: PickRow
- DogsLabel: text "Dogs from your home: 1"; width: 234; height: 22; in: DogsCol
- DogsSlider: slider; width: 234; height: 40; min: 1; max: 3; value: 1; in: DogsCol
- WashToggle: toggle "Add wash and towel-dry (+$10)"; width: 730; height: 38; on: no; in: Nav; tab: "Price & Book"
- PriceBox: container; width: 730; height: 86; layout: "column"; gap: 4; padding: 12; scroll: yes; border: yes; in: Nav; tab: "Price & Book"
- PriceText: text "Estimated total: $32"; width: 700; height: 28; in: PriceBox
- BreakdownText: text "Group 60 min ($32), 1 dog(s), Weekday"; width: 700; height: 24; in: PriceBox
- BookBtn: button "Add booking"; width: 730; height: 44; in: Nav; tab: "Price & Book"
- BookMsg: text ""; width: 730; height: 26; in: Nav; tab: "Price & Book"
- SummaryText: text ""; width: 730; height: 26; in: Nav; tab: "Bookings"
- FilterRow: container; width: 730; height: 74; layout: "row"; gap: 12; in: Nav; tab: "Bookings"
- SearchCol: container; width: 420; height: 74; layout: "column"; gap: 4; scroll: yes; in: FilterRow
- SearchLabel: text "Search by owner"; width: 414; height: 22; in: SearchCol
- SearchIn: text input; width: 414; height: 40; in: SearchCol
- StatusCol: container; width: 290; height: 74; layout: "column"; gap: 4; scroll: yes; in: FilterRow
- StatusLabel: text "Show status"; width: 284; height: 22; in: StatusCol
- StatusView: dropdown; width: 284; height: 40; options: "All, Booked, Done"; value: "All"; in: StatusCol
- BookingTable: table; width: 730; height: 210; shows: Bookings; columns: "owner, dog, walk, day, dogs, total, status"; in: Nav; tab: "Bookings"
- SelectedText: text "Click a booking row to mark it done or remove it."; width: 730; height: 24; in: Nav; tab: "Bookings"
- ActionRow: container; width: 730; height: 46; layout: "row"; gap: 12; in: Nav; tab: "Bookings"
- DoneBtn: button "Mark as Done"; width: 235; height: 42; in: ActionRow
- ReopenBtn: button "Mark as Booked"; width: 235; height: 42; in: ActionRow
- RemoveBtn: button "Remove booking"; width: 235; height: 42; in: ActionRow

// Show the initial quote and booking totals when the app opens.
## Screen starts
- UpdatePrice()
- UpdateSummary()

// Recalculate the price whenever any calculator option changes.
## WalkPick changed
- UpdatePrice()

## DayPick changed
- UpdatePrice()

## DogsSlider moved
- UpdatePrice()

## WashToggle switched
- UpdatePrice()

// Save a new booking only when both owner and dog names are filled in.
## BookBtn clicked
### OwnerIn.text == "" or DogIn.text == ""
- BookMsg.text = "Please type both the owner name and dog name."
### Else
- UpdatePrice()
- Add row to Bookings: owner = OwnerIn.text, dog = DogIn.text, walk = WalkPick.value, day = DayPick.value, dogs = dogCount, total = quoteTotal, status = "Booked"
- BookMsg.text = "Booked {DogIn.text} ({OwnerIn.text}) for ${quoteTotal}."
- Toast "Booking added"
- OwnerIn.text = ""
- DogIn.text = ""
- UpdateSummary()

// Filter the booking list by owner name and booking status.
## SearchIn.text changes
- Filter BookingTable: "owner" contains SearchIn.text

## StatusView changed
### StatusView.value == "All"
- Filter BookingTable: "status" == ""
### Else
- Filter BookingTable: "status" == StatusView.value

// Remember the clicked booking's real row index in the Bookings table.
## BookingTable item clicked
- selectedRow = indexOf(Bookings, BookingTable.clickedItem)
- SelectedText.text = "Selected: {BookingTable.clickedItem.dog} ({BookingTable.clickedItem.owner}) — {BookingTable.clickedItem.status}"

// Update or remove the selected booking row.
## DoneBtn clicked
### selectedRow < 0
- Toast "Click a booking first"
### Else
- Bookings[selectedRow].status = "Done"
- SelectedText.text = "Marked {Bookings[selectedRow].dog} as Done."
- UpdateSummary()

## ReopenBtn clicked
### selectedRow < 0
- Toast "Click a booking first"
### Else
- Bookings[selectedRow].status = "Booked"
- SelectedText.text = "Marked {Bookings[selectedRow].dog} as Booked."
- UpdateSummary()

## RemoveBtn clicked
### selectedRow < 0
- Toast "Click a booking first"
### Else
- Remove Bookings[selectedRow]
- selectedRow = -1
- SelectedText.text = "Booking removed. Click another row to edit it."
- UpdateSummary()

# Function UpdatePrice()

// Work out the base price from the chosen walk type.
## WalkPick.value == "Solo 30 min"
- basePrice = 28
## Else if WalkPick.value == "Solo 60 min"
- basePrice = 45
## Else
- basePrice = 32

// Add extra dogs, weekend surcharge, and optional wash.
## Always
- dogCount = round(DogsSlider.value)
- DogsLabel.text = "Dogs from your home: {dogCount}"
- quoteTotal = basePrice + (dogCount - 1) * 15
## DayPick.value == "Weekend"
- quoteTotal += 8
## WashToggle.on == true
- quoteTotal += 10

// Show the updated total and a plain breakdown.
## Always
- PriceText.text = "Estimated total: ${quoteTotal}"
## WashToggle.on == true
- BreakdownText.text = "{WalkPick.value} (${basePrice}), {dogCount} dog(s), {DayPick.value}, wash (+$10)"
## Else
- BreakdownText.text = "{WalkPick.value} (${basePrice}), {dogCount} dog(s), {DayPick.value}"

# Function UpdateSummary()

// Count upcoming bookings and total fees whenever the list changes.
- bookedCount = 0
- activeTotal = 0
## For each row in Bookings
### row.status == "Booked"
- bookedCount += 1
- activeTotal += row.total
## Always
- SummaryText.text = "{count(Bookings)} bookings total — {bookedCount} booked (${activeTotal} upcoming)"
```

**Real photos to add later:** Replace the three card drawings on the Home page with real photos of a solo neighbourhood walk, a foreshore walk, and a small group of dogs together on leads, plus a friendly portrait of the walker on the **Book a walk** page.

**Testing note:** Automated checks could not be run here, so paste the Event Text into App Builder to test the calculator and booking actions directly.
