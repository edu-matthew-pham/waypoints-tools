```markdown
# App Charity Walk Fundraiser

- size: web
- theme: light

- variable Laps = 5
- variable SelectedSponsorName = ""
- variable TotalRaised = 0
- variable RemoveIndex = -1
- variable RemoveFound = false

- table Sponsors: name, type, amount (number), contribution (number)

---

# Screen Fundraiser

- Main: container; x: 20; y: 20; width: 760; height: 560; layout: "column"; gap: 12; padding: 16; align: stretch; colour: "#F5F8FC"
- Header: text "CHARITY WALK FUNDRAISER"; width: 728; height: 40; in: Main
- Intro: text "Plan your walk, add your sponsors and see how much you could raise!"; width: 728; height: 30; in: Main
- Nav: tabs; width: 728; height: 470; tabs: "Walk Setup, Add Sponsor, Fundraising Summary"; value: "Walk Setup"; layout: "column"; gap: 10; padding: 12; in: Main

- SetupTitle: text "Your Charity Walk"; width: 680; height: 32; in: Nav; tab: "Walk Setup"
- SetupInfo: text "How many laps are you planning to walk?"; width: 680; height: 28; in: Nav; tab: "Walk Setup"
- LapsLabel: text "Number of laps"; width: 680; height: 24; in: Nav; tab: "Walk Setup"
- LapsInput: text input; width: 240; height: 42; in: Nav; tab: "Walk Setup"
- SaveLapsBtn: button "Save number of laps"; width: 240; height: 42; colour: "#2563EB"; in: Nav; tab: "Walk Setup"
- LapsStatus: text "Current planned laps: 5"; width: 680; height: 30; in: Nav; tab: "Walk Setup"
- SetupTip: text "Sponsors can pledge an amount for every lap or make a one-off donation."; width: 680; height: 48; in: Nav; tab: "Walk Setup"

- AddTitle: text "Add a Sponsor"; width: 680; height: 32; in: Nav; tab: "Add Sponsor"
- SponsorNameLabel: text "Sponsor name"; width: 680; height: 24; in: Nav; tab: "Add Sponsor"
- SponsorNameInput: text input; width: 400; height: 40; in: Nav; tab: "Add Sponsor"
- TypeLabel: text "Contribution type"; width: 680; height: 24; in: Nav; tab: "Add Sponsor"
- SponsorType: dropdown; width: 400; height: 40; options: "Per lap, Fixed amount"; value: "Per lap"; in: Nav; tab: "Add Sponsor"
- AmountLabel: text "Sponsorship amount ($)"; width: 680; height: 24; in: Nav; tab: "Add Sponsor"
- AmountInput: text input; width: 400; height: 40; in: Nav; tab: "Add Sponsor"
- ContributionPreview: text "Enter the sponsor details to calculate their contribution."; width: 680; height: 30; in: Nav; tab: "Add Sponsor"
- AddSponsorBtn: button "Add sponsor"; width: 240; height: 44; colour: "#16A34A"; in: Nav; tab: "Add Sponsor"
- AddStatus: text ""; width: 680; height: 32; in: Nav; tab: "Add Sponsor"

- SummaryTitle: text "Your Fundraising Summary"; width: 680; height: 32; in: Nav; tab: "Fundraising Summary"
- SummaryLaps: text "Planned laps: 5"; width: 680; height: 28; in: Nav; tab: "Fundraising Summary"
- TotalLabel: text "TOTAL POTENTIAL FUNDRAISING"; width: 680; height: 26; in: Nav; tab: "Fundraising Summary"
- TotalDisplay: text "$0.00"; width: 680; height: 52; colour: "#15803D"; in: Nav; tab: "Fundraising Summary"
- SponsorCount: text "Sponsors added: 0"; width: 680; height: 26; in: Nav; tab: "Fundraising Summary"
- SponsorInstructions: text "Select a sponsor row before removing it."; width: 680; height: 26; in: Nav; tab: "Fundraising Summary"
- SponsorTable: table; width: 680; height: 190; shows: Sponsors; columns: "name, type, amount, contribution"; in: Nav; tab: "Fundraising Summary"
- RemoveSponsorBtn: button "Remove selected sponsor"; width: 240; height: 42; colour: "#DC2626"; in: Nav; tab: "Fundraising Summary"
- RemoveStatus: text "Select a sponsor row before removing it."; width: 680; height: 28; in: Nav; tab: "Fundraising Summary"

// Set up the initial fundraising totals and screen messages.
## Screen starts
- ShowTotals()
- LapsStatus.text = "Current planned laps: {Laps}"
- SummaryLaps.text = "Planned laps: {Laps}"

// Save a valid number of laps for the fundraising calculation.
## SaveLapsBtn clicked
### LapsInput.text == "" or float(LapsInput.text) <= 0
- Toast "Please enter a number of laps greater than zero."
### Else
- Laps = int(LapsInput.text)
- LapsStatus.text = "Current planned laps: {Laps}"
- SummaryLaps.text = "Planned laps: {Laps}"
- Toast "Your planned laps have been saved."
- ShowTotals()

// Preview the contribution based on the selected sponsorship type.
## AmountInput.text changes
### AmountInput.text == "" or float(AmountInput.text) <= 0
- ContributionPreview.text = "Enter a positive sponsorship amount."
### Else
### SponsorType.value == "Per lap"
- ContributionPreview.text = "Potential contribution: ${round(float(AmountInput.text) * Laps * 100) / 100}"
### Else
- ContributionPreview.text = "Potential contribution: ${round(float(AmountInput.text) * 100) / 100}"

// Update the preview when the sponsorship type changes.
## SponsorType changed
### AmountInput.text == "" or float(AmountInput.text) <= 0
- ContributionPreview.text = "Enter a positive sponsorship amount."
### Else
### SponsorType.value == "Per lap"
- ContributionPreview.text = "Potential contribution: ${round(float(AmountInput.text) * Laps * 100) / 100}"
### Else
- ContributionPreview.text = "Potential contribution: ${round(float(AmountInput.text) * 100) / 100}"

// Only add sponsors with a name and a positive contribution.
## AddSponsorBtn clicked
### SponsorNameInput.text == "" or AmountInput.text == "" or float(AmountInput.text) <= 0
- AddStatus.text = "Please enter a sponsor name and an amount greater than zero."
### Else
### SponsorType.value == "Per lap"
- Add row to Sponsors: name = SponsorNameInput.text, type = SponsorType.value, amount = float(AmountInput.text), contribution = round(float(AmountInput.text) * Laps * 100) / 100
- AddStatus.text = "Added {SponsorNameInput.text} successfully."
- SponsorNameInput.text = ""
- AmountInput.text = ""
- ContributionPreview.text = "Enter the sponsor details to calculate their contribution."
- SelectedSponsorName = ""
- ShowTotals()
### Else
- Add row to Sponsors: name = SponsorNameInput.text, type = SponsorType.value, amount = float(AmountInput.text), contribution = round(float(AmountInput.text) * 100) / 100
- AddStatus.text = "Added {SponsorNameInput.text} successfully."
- SponsorNameInput.text = ""
- AmountInput.text = ""
- ContributionPreview.text = "Enter the sponsor details to calculate their contribution."
- SelectedSponsorName = ""
- ShowTotals()

// Store the selected sponsor's name without using index outside a loop.
## SponsorTable item clicked
- SelectedSponsorName = SponsorTable.clickedItem.name
- RemoveStatus.text = "Selected sponsor: {SelectedSponsorName}"

// Find the selected sponsor safely, then remove its row.
## RemoveSponsorBtn clicked
### SelectedSponsorName == ""
- RemoveStatus.text = "Select a sponsor row before removing it."
### Else
- RemoveIndex = -1
- RemoveFound = false
### For each row in Sponsors
#### row.name == SelectedSponsorName and RemoveFound == false
- RemoveIndex = index
- RemoveFound = true
### Always
### RemoveFound == true
- Remove Sponsors[RemoveIndex]
- RemoveStatus.text = "Sponsor removed successfully."
- SelectedSponsorName = ""
- ShowTotals()
### Else
- RemoveStatus.text = "The selected sponsor could not be found. Please select a sponsor again."
- SelectedSponsorName = ""

// Refresh the summary whenever its tab is opened.
## Nav tab changed
### Nav.value == "Fundraising Summary"
- ShowTotals()

# Function ShowTotals()

// Recalculate the potential fundraising amount from all sponsor contributions.
- TotalRaised = sum(Sponsors, "contribution")
- TotalDisplay.text = "${round(TotalRaised * 100) / 100}"
- SponsorCount.text = "Sponsors added: {count(Sponsors)}"
- SummaryLaps.text = "Planned laps: {Laps}"
```
