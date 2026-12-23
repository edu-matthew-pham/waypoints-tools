**Logic overview**

- **Laps:** `SaveLapsBtn` checks the typed laps, stores them as `Laps`, then runs `ShowTotals()`, which re-works every sponsor's raised amount.
- **Adding a sponsor:** `AddBtn` needs a name and a number above zero. It then adds a row to `Sponsors` with the name, the kind (Per lap or Fixed amount) and the amount, and clears the boxes.
- **Totals:** `ShowTotals()` runs on start-up and after every laps save, add and remove. For each row it sets `raised` to amount × laps (per lap) or amount (fixed), adds it to `Raised`, and updates the summary text.
- **Removing:** tapping a card sets `SelIndex` to that position and names the sponsor. `RemoveBtn` removes only that row if one is picked; otherwise it shows a message asking for a tap first.
- **Screens:** one `Main` screen with two tabs, Add (laps, name, kind, amount) and Sponsors (cards, remove, totals). Core components only, no Embed, no pictures or sounds.

```markdown
# App Charity Walk

- size: web
- theme: light
- variable Laps = 0
- variable SelIndex = -1
- variable Raised = 0
- table Sponsors: name, kind, amount (number), raised (number)

---

# Screen Main

- Main: tabs; x: 20; y: 20; width: 760; height: 560; tabs: "Add, Sponsors"; value: "Add"; layout: "column"; gap: 10; padding: 12; scroll: yes
- AddCol: container; width: 730; height: 490; layout: "column"; gap: 6; padding: 8; scroll: yes; in: Main; tab: "Add"
- LapsLabel: text "How many laps will you walk?"; width: 714; height: 28; in: AddCol
- LapsIn: text input; width: 714; height: 42; in: AddCol
- SaveLapsBtn: button "Save laps"; width: 714; height: 42; in: AddCol
- NameLabel: text "Sponsor name"; width: 714; height: 28; in: AddCol
- NameIn: text input; width: 714; height: 42; in: AddCol
- KindLabel: text "How does this sponsor give?"; width: 714; height: 28; in: AddCol
- KindPick: dropdown; width: 714; height: 42; options: "Per lap, Fixed amount"; value: "Per lap"; in: AddCol
- AmountLabel: text "Dollars (per lap, or the set amount)"; width: 714; height: 28; in: AddCol
- AmountIn: text input; width: 714; height: 42; in: AddCol
- AddBtn: button "Add sponsor"; width: 714; height: 42; in: AddCol
- Msg: text ""; width: 714; height: 28; in: AddCol
- SponsorCol: container; width: 730; height: 490; layout: "column"; gap: 6; padding: 8; scroll: yes; in: Main; tab: "Sponsors"
- SponsorCards: cards; width: 714; height: 300; shows: Sponsors; titleField: "name"; bodyField: "raised"; layout: "stack"; in: SponsorCol
- SelLabel: text ""; width: 714; height: 28; in: SponsorCol
- RemoveBtn: button "Remove picked sponsor"; width: 714; height: 42; in: SponsorCol
- SumText: text ""; width: 714; height: 60; in: SponsorCol

// Show the totals as soon as the app opens.
## Screen starts
- ShowTotals()

// Save the laps the student plans to walk, then work out every sponsor again.
## SaveLapsBtn clicked
### LapsIn.text == "" or float(LapsIn.text) <= 0
- Msg.text = "Type how many laps you plan to walk"
### Else
- Laps = int(LapsIn.text)
- Msg.text = "Laps saved: {Laps}"
- ShowTotals()

// Add a sponsor only when they have a name and an amount above zero, then update the totals.
## AddBtn clicked
### NameIn.text == "" or float(AmountIn.text) <= 0
- Msg.text = "Type a sponsor name and an amount"
### Else
- Add row to Sponsors: name = NameIn.text, kind = KindPick.value, amount = float(AmountIn.text), raised = 0
- Msg.text = "Added {NameIn.text}"
- NameIn.text = ""
- AmountIn.text = ""
- ShowTotals()

// Tapping a sponsor card picks that sponsor, ready to remove.
## SponsorCards item clicked
- SelIndex = SponsorCards.clickedIndex
- SelLabel.text = "Picked {SponsorCards.clickedItem.name}"

// Remove only the picked sponsor, and tell the student to pick one if none is picked.
## RemoveBtn clicked
### SelIndex == -1
- SelLabel.text = "Tap a sponsor first, then remove them"
### Else
- SelLabel.text = "Removed {Sponsors[SelIndex].name}"
- Remove Sponsors[SelIndex]
- SelIndex = -1
- ShowTotals()

# Function ShowTotals()

// Every change ends here: add up the raised money again from every sponsor, so the total always matches the list.
## Always
- Raised = 0
### For each row in Sponsors
#### row.kind == "Per lap"
- Sponsors[index].raised = row.amount * Laps
- Raised += row.amount * Laps
#### Else
- Sponsors[index].raised = row.amount
- Raised += row.amount
### Always
- SumText.text = "{count(Sponsors)} sponsors raised {Raised} dollars after {Laps} laps"
```
