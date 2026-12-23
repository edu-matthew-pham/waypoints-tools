**Logic overview**
- Typing the laps and pressing **Set laps** checks that it is a whole number above 0, saves it in `laps`, and recalculates the totals.
- **Add sponsor** checks that there is a name and an amount above 0, then adds a row to `Sponsors` with a mode of "Per lap" or "Set amount".
- `ShowTotals` is the one place totals are worked out: a per-lap sponsor gets amount × laps, a set amount stays as typed. It runs after every change and updates the Summary (sponsors, laps and total raised).
- Tapping a sponsor card saves its row in `pickedRow`. **Remove selected sponsor** deletes that row and recalculates, or asks the student to tap a sponsor first if none is chosen.
- The three tabs (Laps, Add sponsor, Sponsors) only change which controls are visible; the data stays the same when switching.

Prompt: App Builder 2.9.5

```markdown
# App Charity Walk

- size: web
- theme: light
- table Sponsors: name, mode, amount (number), raised (number)
- variable laps = 0
- variable picked = 0
- variable pickedRow = 0

---

# Screen Home

- Nav: tabs; x: 16; y: 16; width: 768; height: 568; tabs: "Laps, Add sponsor, Sponsors"; value: "Laps"; layout: "column"; gap: 10; padding: 12; scroll: yes
- LapsLabel: text "How many laps will you walk?"; width: 744; height: 24; in: Nav; tab: "Laps"
- LapsIn: text input; width: 744; height: 42; in: Nav; tab: "Laps"
- SetLapsBtn: button "Set laps"; width: 744; height: 46; in: Nav; tab: "Laps"
- LapsMsg: text ""; width: 744; height: 28; in: Nav; tab: "Laps"
- NameLabel: text "Sponsor's name"; width: 744; height: 24; in: Nav; tab: "Add sponsor"
- NameIn: text input; width: 744; height: 42; in: Nav; tab: "Add sponsor"
- ModeLabel: text "Type of sponsorship"; width: 744; height: 24; in: Nav; tab: "Add sponsor"
- ModePick: dropdown; width: 744; height: 42; options: "Per lap, Set amount"; value: "Per lap"; in: Nav; tab: "Add sponsor"
- AmountLabel: text "Amount ($): per lap, or the total"; width: 744; height: 24; in: Nav; tab: "Add sponsor"
- AmountIn: text input; width: 744; height: 42; in: Nav; tab: "Add sponsor"
- AddBtn: button "Add sponsor"; width: 744; height: 46; in: Nav; tab: "Add sponsor"
- AddMsg: text ""; width: 744; height: 28; in: Nav; tab: "Add sponsor"
- Summary: text ""; width: 744; height: 28; in: Nav; tab: "Sponsors"
- SponsorHint: text "Tap a sponsor to choose them, then press Remove"; width: 744; height: 24; in: Nav; tab: "Sponsors"
- SponsorCards: cards; width: 744; height: 340; shows: Sponsors; titleField: "name"; bodyField: "raised"; layout: "stack"; in: Nav; tab: "Sponsors"
- RemoveMsg: text ""; width: 744; height: 28; in: Nav; tab: "Sponsors"
- RemoveBtn: button "Remove selected sponsor"; width: 744; height: 46; in: Nav; tab: "Sponsors"

// Show the totals as soon as the app opens.
## Screen starts
- ShowTotals()

// Save the number of laps, then recalculate every total, since per-lap sponsors depend on it.
## SetLapsBtn clicked
### LapsIn.text == "" or int(LapsIn.text) <= 0
- LapsMsg.text = "Type a whole number of laps, more than 0"
### Else
- laps = int(LapsIn.text)
- LapsMsg.text = "Laps set to {laps}"
- ShowTotals()

// Add a sponsor only when there is a name and an amount above zero.
## AddBtn clicked
### NameIn.text == "" or AmountIn.text == ""
- AddMsg.text = "Type a name and an amount"
### Else if float(AmountIn.text) <= 0
- AddMsg.text = "The amount must be more than 0"
### Else
- Add row to Sponsors: name = NameIn.text, mode = ModePick.value, amount = float(AmountIn.text), raised = 0
- AddMsg.text = "Added {NameIn.text}"
- NameIn.text = ""
- AmountIn.text = ""
- ShowTotals()

// Remember which sponsor was tapped, so Remove knows which row to delete.
## SponsorCards item clicked
- pickedRow = indexOf(Sponsors, SponsorCards.clickedItem)
- picked = 1
- RemoveMsg.text = "Selected {SponsorCards.clickedItem.name}. Press Remove to delete them."

// Remove the chosen sponsor, then recalculate the total.
## RemoveBtn clicked
### picked == 0
- RemoveMsg.text = "Tap a sponsor in the list first"
### Else
- Remove Sponsors[pickedRow]
- picked = 0
- RemoveMsg.text = "Sponsor removed"
- ShowTotals()

# Function ShowTotals()

// Every change ends here: each total is worked out from the laps, then the summary is updated.
## For each row in Sponsors
- Sponsors[index].raised = if(row.mode == "Per lap", row.amount * laps, row.amount)
## Always
- Summary.text = "{count(Sponsors)} sponsors, {laps} laps, {sum(Sponsors, "raised")} raised in total"
```

I could not run this. This chat has no code execution or browser, so I did not use the App Builder agent API or `checker.mjs`, and nothing here has been tested. Paste it into App Builder and run the checker or try it by hand before relying on it.

Notes on the choices:
- No extensions and no Embed. Every object is built in.
- The table starts empty, and nothing is remembered between visits (no `(remembered)`). Add that to the table line if you want the sponsors kept.
- The `Laps or int(...) <= 0` check copies the pattern from the short example. If App Builder reports an error on a blank laps box, split that check into two headings.
