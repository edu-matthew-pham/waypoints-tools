```text
# Site Forest School Charity Walk
- style: Clean
- colours: Forest

# Every page
- Navbar: Forest School Charity Walk
- Footer
  - Paragraph: Thank you for supporting our school charity walk. Every lap and every donation makes a difference.

# Page Home
- title: Forest School Charity Walk
- Hero
  - Heading 1: Every lap makes a difference
  - Paragraph: Join our school charity walk! Students walk laps of the oval while family and friends sponsor their efforts. Together, we can raise funds for a good cause.
  - Button to sponsorship-calculator.html: Calculate your sponsorship
  - Image: hills: Green hills under a morning sun
- Heading 2, id how-it-works: How the charity walk works
- Paragraph: Students collect sponsorship from family, friends and other supporters before the walk. Sponsors can pledge an amount for every lap completed or offer a single set donation.
- List, numbers
  - Ask people to sponsor your walk.
  - Record each sponsor's name and donation amount.
  - Walk as many laps of the school oval as you can.
  - Count your completed laps.
  - Work out the total sponsorship and collect the donations.
- Heading 2, id sponsorship-calculator: Work out your sponsorship
- Paragraph: Enter your laps and sponsors in our calculator. It will work out the amount you could raise and keep a list of your sponsors.
- App sponsorship-calculator: Calculate potential fundraising from your laps and sponsors
- Heading 2, id support: Every contribution counts
- Paragraph: Whether someone sponsors one lap or makes a fixed donation, their support helps make the charity walk a success.
- Footer
  - Paragraph: Walk together, make a difference and thank your sponsors!

# Page Sponsorship Calculator
- title: Sponsorship and Walk Information
- Hero
  - Heading 1: Get ready for the walk
  - Paragraph: A little preparation makes it easier to enjoy the walk, keep track of your laps and collect sponsorship.
  - Button to #what-to-bring: What to bring
- Heading 2, id what-to-bring: What to bring
- List
  - Comfortable walking shoes.
  - A water bottle.
  - A hat and sunscreen.
  - Comfortable clothes suitable for walking.
  - Your sponsorship record.
- Image forest: Fir trees in the mist
- Heading 2, id collect: Organising and collecting sponsorship
- Heading 3: Before the walk
- Paragraph: Ask family and friends if they would like to sponsor you. Agree whether they will donate a fixed amount or pledge an amount for each lap. Record their names and promises accurately.
- Heading 3: After the walk
- Paragraph: Count your completed laps and calculate each sponsor's contribution. For a per-lap pledge, multiply the amount by your completed laps. A fixed donation stays the same regardless of the number of laps.
- Heading 3: Collecting donations
- Paragraph: Thank each sponsor and let them know how many laps you completed and how much they pledged. Follow the school's instructions for handing in collected donations.
- Heading 2, id reminders: A few helpful reminders
- List
  - Only record sponsorship amounts agreed to by your sponsors.
  - Keep your sponsor details somewhere safe.
  - Ask a teacher if you need help.
  - Walk at a comfortable pace and enjoy taking part.
- Footer
  - Paragraph: Thanks for being part of the Forest School Charity Walk!
```

```markdown
# App Sponsorship calculator

- size: web
- theme: light
- variable laps = 0
- variable sponsorName = ""
- variable sponsorAmount = 0
- variable total = 0
- variable sponsorTotal = 0
- variable sponsorType = "Per lap"
- table Sponsors: name, type, amount (number), contribution (number)

  | name | type | amount | contribution |
  |---|---|---:|---:|

---

# Screen Calculator

- Main: container; x: 16; y: 12; width: 768; height: 576; layout: "column"; gap: 10; padding: 12; colour: "#F1F6F0"
- LapLabel: text "Number of completed laps"; width: 720; height: 24; in: Main
- LapInput: text input; width: 720; height: 38; in: Main
- SponsorLabel: text "Add a sponsor"; width: 720; height: 24; in: Main
- SponsorForm: container; width: 720; height: 92; layout: "row"; gap: 8; in: Main
- NameInput: text input; width: 220; height: 40; in: SponsorForm
- TypePick: dropdown; width: 150; height: 40; options: "Per lap,Fixed amount"; value: "Per lap"; in: SponsorForm
- AmountInput: text input; width: 130; height: 40; in: SponsorForm
- AddButton: button "Add sponsor"; width: 160; height: 40; colour: "#245C3A"; in: SponsorForm
- HelpText: text "Enter a sponsor name and a positive dollar amount."; width: 720; height: 24; in: Main
- Message: text ""; width: 720; height: 26; in: Main
- TotalText: text "Potential fundraising total: $0.00"; width: 720; height: 34; colour: "#245C3A"; in: Main
- SponsorCount: text "Sponsors: 0"; width: 720; height: 24; in: Main
- SponsorTable: table; width: 720; height: 190; shows: Sponsors; columns: "name,type,amount,contribution"; in: Main
- RemoveLabel: text "Select a sponsor above and use Remove selected."; width: 720; height: 22; in: Main
- RemoveButton: button "Remove selected sponsor"; width: 240; height: 38; colour: "#8A3B32"; in: Main
- SelectedIndex: text ""; width: 1; height: 1; hidden: yes; in: Main

// Start with an empty sponsor list and a zero fundraising total.
## Screen starts
- total = 0
- SponsorCount.text = "Sponsors: 0"
- TotalText.text = "Potential fundraising total: $0.00"
- Message.text = "Enter your completed laps to begin."

// Keep the lap count valid and recalculate every sponsor's contribution.
## LapInput.text changes
- laps = round(LapInput.text)
### LapInput.text == ""
- laps = 0
### Else if laps < 0
- laps = 0
- LapInput.text = "0"
- Message.text = "Please enter zero or more laps."
### Else
- Message.text = "Lap count updated."
- For each row in Sponsors
  - Sponsors[indexOf(Sponsors, row)].contribution = if(row.type == "Per lap", row.amount * laps, row.amount)
- total = sum(Sponsors, "contribution")
- TotalText.text = "Potential fundraising total: $" + round(total * 100) / 100

// Add a sponsor using the selected donation type and current lap count.
## AddButton clicked
### NameInput.text == ""
- Message.text = "Please enter the sponsor's name."
### Else if AmountInput.text == ""
- Message.text = "Please enter a sponsorship amount."
### Else if round(AmountInput.text) <= 0
- Message.text = "Enter an amount greater than zero."
### Else
- Add row to Sponsors: name = NameInput.text, type = TypePick.value, amount = round(AmountInput.text * 100) / 100, contribution = if(TypePick.value == "Per lap", round(AmountInput.text * 100) / 100 * laps, round(AmountInput.text * 100) / 100)
- NameInput.text = ""
- AmountInput.text = ""
- total = sum(Sponsors, "contribution")
- SponsorCount.text = "Sponsors: " + count(Sponsors)
- TotalText.text = "Potential fundraising total: $" + round(total * 100) / 100
- Message.text = "Sponsor added."

// Select a sponsor row so it can be removed.
## SponsorTable item clicked
- SelectedIndex.text = "{SponsorTable.clickedIndex}"
- Message.text = "Selected sponsor: " + SponsorTable.clickedItem.name

// Remove the selected sponsor and update the total.
## RemoveButton clicked
### SelectedIndex.text == ""
- Message.text = "Select a sponsor in the table first."
### Else
- Remove Sponsors[round(SelectedIndex.text)]
- SelectedIndex.text = ""
- total = sum(Sponsors, "contribution")
- SponsorCount.text = "Sponsors: " + count(Sponsors)
- TotalText.text = "Potential fundraising total: $" + round(total * 100) / 100
- Message.text = "Sponsor removed."
```
