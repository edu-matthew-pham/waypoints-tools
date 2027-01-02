# 100 App Builder briefs

Each line gives the core task and one acceptance check. Use fictional data. See [the audit plan](README.md) for scoring and assignments.

## A · Hospitality and retail

### Café
- A01 Cost a recipe by quantity. Raising milk prices flags only affected items above 30% and suggests a corrected price.
- A02 Plan prep from orders. Cancelling a dozen rolls reduces the flour total once.
- A03 Record fridge temperatures. A missed check appears separately from an out-of-range reading.
- A04 Print kitchen tickets by station. An amended order clearly replaces its previous ticket.
- A05 Share a table waitlist across two hosts. Simultaneous seating attempts allocate the last table once.

### Retail
- A06 Scan stock receipts and sales. An unknown barcode prompts for a product.
- A07 Transfer stock between branches. A failed transfer leaves both balances unchanged.
- A08 Process partial returns. Reject a second return exceeding the original sale.
- A09 Compare weekly sales by category. Selecting a total reveals the transactions behind it.
- A10 Draft supplier orders at reorder levels. Outstanding orders count towards stock due.

## B · Appointments and hire

### Personal services
- B01 Offer public appointment slots. Two clients choosing the last slot get only one confirmation.
- B02 Book weekly lessons. Move one occurrence without moving the series.
- B03 Allocate a qualified worker and room. Include clean-up time in clash checks.
- B04 Fill cancellations from a waitlist. An expired offer passes to the next person while the app is closed.
- B05 Record prepaid visits. Reversing a mistaken check-in restores one credit.

### Equipment hire
- B06 Reserve quantities for date ranges. Reject a request exceeding remaining units on any day.
- B07 Check out individual tools by QR code. A duplicate scan cannot issue a tool twice.
- B08 Record damage with photos. Restore a backup and reopen the right photos against each item.
- B09 Calculate late charges. A partial return stops charges on returned items only.
- B10 Schedule maintenance. A machine under repair disappears from bookable stock.

## C · Trades and property

### Trades
- C01 Quote labour and materials. Changing the rate leaves accepted quotes unchanged.
- C02 Move jobs through a work board. Block completion while a required check is open.
- C03 Allocate site visits. A technician sees only assigned jobs after signing in.
- C04 Capture job notes offline. Reconnecting twice saves a single copy.
- C05 Convert accepted work to an invoice. A partial payment reduces the balance on the next statement.

### Property
- C06 Compare inspections room by room. Print matching before and after photos.
- C07 Pin faults on a floor plan. Selecting a pin opens the linked repair history.
- C08 Collect repair requests. A tenant cannot read another tenant's request.
- C09 Track document expiry. Prepare one reminder per owner listing all expiring documents.
- C10 Arrange key handovers. Record who accepted each key and when it came back.

## D · Professional services and events

### Professional services
- D01 Track enquiries by stage. A follow-up due on a closed day moves to the next working day.
- D02 Log billable time. Exclude entries already invoiced when preparing the next bill.
- D03 Collect documents from client teams. Colleagues share a checklist but other clients cannot see it.
- D04 Review expenses. A submitter cannot approve their own claim or edit it after submission.
- D05 Import a corrected spreadsheet. Match existing clients by ID and preview changes before saving.

### Events
- D06 Publish registration through a site. A submitted registration reaches a private organiser list.
- D07 Check tickets at two gates. A repeated ticket is flagged at either gate.
- D08 Sell workshop places via hosted checkout. Only confirmed payment secures a place.
- D09 Generate name badges. Print one sheet for selected attendees without duplicates.
- D10 Compare attendance by session. Count a returning participant once in the event total.

## E · Fieldwork and production

### Agriculture
- E01 Map field observations. A photo stays linked to its coordinates after reopening.
- E02 Record harvest weights. Convert grams and kilograms before totalling each plot.
- E03 Plan recurring irrigation checks. Record a skipped check without losing the next date.
- E04 Import sensor readings. Flag missing intervals separately from zero readings.
- E05 Track produce deliveries. A lot number finds every recipient of that lot.

### Manufacturing
- E06 Plan a production run. Changing batch size recalculates all component quantities.
- E07 Assemble kits. An insufficient component prevents all stock deductions.
- E08 Log quality samples. A failed check holds the batch until a supervisor releases it.
- E09 Track machine downtime. Split an overnight stop across daily totals.
- E10 Compare planned and actual costs. Drill from the largest variance to its source entries.

## F · Community and creative work

### Volunteer organisations
- F01 Roster volunteers. Flag a shift without its required qualified leader.
- F02 Swap duties. Both rosters update only after the replacement accepts.
- F03 Track grants by milestone. Show overdue evidence separately from rejected evidence.
- F04 Record donations. Export one annual total per donor despite repeated gifts.
- F05 Send membership reminders automatically while closed. A renewal cancels the pending reminder.

### Music and creative services
- F06 Plan a gig set list. Reordering songs preserves keys and recalculates break times.
- F07 Transpose a chord chart. Slash chords change key while lyrics stay unchanged.
- F08 Find rehearsal dates. Count each musician's latest availability once.
- F09 Collect client feedback on artwork. A comment stays attached to the reviewed version.
- F10 Budget a production. Compare two fee scenarios without changing the saved budget.

## G · Assessment and learning activities

### Teacher assessment
- G01 Record rubric judgements. A teacher can override the suggested overall level and explain why.
- G02 Annotate sample PDFs. Resizing an answer box keeps it aligned when zooming.
- G03 Prepare feedback sheets. Print only the selected learners, each on a separate page.
- G04 Moderate fictional work. Two reviewers record independent judgements before either sees the other.
- G05 Analyse item responses. Exclude missing answers from the attempted-answer success rate.

### Independent practice
- G06 Draw a random quiz by topic. Never repeat a question within an attempt.
- G07 Branch to a hint after an incorrect answer. A retry returns to the same question.
- G08 Schedule flashcards locally. A difficult card returns sooner after reopening.
- G09 Provide a worked example in stages. Reset hides all revealed steps.
- G10 Distribute an activity template. Two learners can edit separate copies without changing the original.

## H · Classroom and school operations

### Classroom organisation
- H01 Make balanced groups. An absent participant is excluded and group sizes differ by at most one.
- H02 Arrange seating. Moving a desk preserves its assigned place after reopening.
- H03 Run timed rotations. Pausing and resuming preserves the remaining time.
- H04 Lend robotics kits. A missing component prevents marking the kit complete.
- H05 Prepare relief lesson packs. Print activities and resources in timetable order.

### School coordination
- H06 Allocate interview slots. Simultaneous requests cannot reserve the same teacher twice.
- H07 Book specialist rooms. A room closure identifies existing bookings needing relocation.
- H08 Plan excursions. Changing group size updates coach capacity and per-person costs.
- H09 Assign playground duty. Part-time availability constrains the generated roster.
- H10 Review purchase requests. A returned request can be revised while the original remains available.

## I · STEM and humanities

### Science and technology
- I01 Graph experimental readings. Excluding an outlier recalculates the mean while retaining the raw value.
- I02 Simulate population growth. Changing the rate overlays a second run for comparison.
- I03 Stream sensor data from a microcontroller. Disconnection leaves existing readings exportable.
- I04 Teach code tracing. A learner steps through a loop and inspects the current variable.
- I05 Compare prototype tolerances. A changed dimension updates the list of compatible parts.

### Humanities and languages
- I06 Build a source timeline. Filter by perspective while retaining chronological order.
- I07 Map a field survey. Select a region to summarise only its observations.
- I08 Practise vocabulary with recorded prompts. Replay audio without advancing the card.
- I09 Compare household budgets. Changing a price updates two scenarios side by side.
- I10 Link claims to evidence. Removing a source flags claims left unsupported.

## J · Projects and learner support

### Project learning
- J01 Plan design milestones. Moving a prerequisite flags dependent deadlines at risk.
- J02 Keep a local evidence portfolio. Export only learner-selected artefacts with captions.
- J03 Review a prototype against criteria. Link each observation to the version tested.
- J04 Run a team task board. Concurrent edits to the same task surface a conflict.
- J05 Prepare a showcase site. Visitors can try the embedded app without changing the author's copy.

### Tutoring and coaching
- J06 Plan revision around available days. Reschedule unfinished topics after a missed session.
- J07 Keep a private learning check-in. A learner can revisit and remove an entry locally.
- J08 Build a reading log. Repeated sessions on one title count as one book.
- J09 Prepare differentiated practice. A teacher can change one group's tasks without affecting another.
- J10 Track lesson credits. A cancelled session restores a credit without erasing attendance history.
