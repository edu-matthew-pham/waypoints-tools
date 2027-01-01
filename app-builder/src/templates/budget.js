export default {
  id: 'budget',
  title: 'Budget & Expense Tracker',
  tier: 'common',
  blurb: 'Log expenses, filter by category, watch your remaining budget bar, and see a live spending chart saved between visits.',
  tags: ['Charts', 'Tables', 'Container', 'Filter', 'Remember'],
  text: `# App Budget & Expense Tracker

- event text: 3
- rearrange on phones: on
- theme: warm
- extension charts
- variable budget = 100 (remembered)
- variable spent = 0
- list filterChoices = []
- table expenses: item, category (links to categoryTotals), amount (number) (remembered)

  | item | category | amount |
  |---|---|---|
  | Lunch wrap | Food | 9.5 |
  | Bus pass | Transport | 15 |
  | Cinema ticket | Fun | 18 |
  | Notebook | Study | 6.5 |

- table categoryTotals: category, total (number)

  | category | total |
  |---|---|
  | Food | 0 |
  | Transport | 0 |
  | Fun | 0 |
  | Study | 0 |
  | Other | 0 |

# Function RefreshTotals()
- spent = sum(expenses, "amount")
## For each row in categoryTotals
- categoryTotals[index].total = sum(filter(expenses, "category", row.category), "amount")
## Always
- SummaryText.text = "Spent {asMoney(spent)} of {asMoney(budget)}  ·  Left: {asMoney(budget - spent)}"
- ProgressFill.width = min(352, max(0, round((spent / max(budget, 1)) * 352)))
- ProgressFill.colour = if(spent > budget, "#e5484d", "#2fa36b")

# Screen Tracker
- MainRow: container; x: 24; y: 16; width: 752; height: 556; layout: "row"; gap: 24; padding: 0; border: no
- LeftColumn: container; width: 352; height: 556; layout: "column"; gap: 10; padding: 0; border: no; in: MainRow
- Title: text "Budget tracker"; width: 352; height: 34; in: LeftColumn
- SummaryText: text "Spent $0 of $100"; width: 352; height: 28; in: LeftColumn
- ProgressWrap: container; width: 352; height: 14; layout: "free"; padding: 0; border: no; in: LeftColumn
- ProgressBackground: box; x: 0; y: 0; width: 352; height: 14; colour: "#e2ddd5"; in: ProgressWrap
- ProgressFill: box; x: 0; y: 0; width: 0; height: 14; colour: "#2fa36b"; in: ProgressWrap
- InputRow: container; width: 352; height: 62; layout: "row"; align: end; gap: 8; padding: 0; border: no; in: LeftColumn
- ItemInput: text input; label: "Item"; width: 170; height: 62; in: InputRow; fill: yes
- CategoryPicker: dropdown; width: 100; height: 42; shows: categoryTotals; field: "category"; in: InputRow
- AmountInput: text input; label: "Cost ($)"; width: 78; height: 62; in: InputRow
- AddButton: button "Add expense"; width: 352; height: 42; colour: "#2f6fdd"; in: LeftColumn
- FilterRow: container; width: 352; height: 38; layout: "row"; gap: 8; padding: 0; align: center; border: no; in: LeftColumn
- FilterLabel: text "Filter:"; width: 56; height: 30; in: FilterRow
- FilterPicker: dropdown; width: 288; height: 38; shows: filterChoices; in: FilterRow; fill: yes
- ExpensesView: table; width: 352; height: 286; shows: expenses; money: "amount"; in: LeftColumn; fill: yes
- RightColumn: container; width: 376; height: 556; layout: "column"; gap: 12; padding: 0; border: no; in: MainRow; fill: yes
- ChartTitle: text "Spending by category"; width: 376; height: 30; in: RightColumn
- SpendChart: chart; width: 376; height: 310; shows: categoryTotals; chartType: "bar"; xField: "category"; yField: "total"; in: RightColumn
- StatusMessage: text "Type an item and amount (e.g. 12.50), then press Add expense."; width: 376; height: 64; in: RightColumn
- TipText: text "Click a row to delete it. To change your $100 budget, change the budget variable."; width: 376; height: 64; in: RightColumn

// The categories come from the categoryTotals table, so change their names there
## Screen starts
- RefreshTotals()
- Add "All" to filterChoices
### For each row in categoryTotals
- Add row.category to filterChoices
### Always
- CategoryPicker.value = categoryTotals[0].category
- FilterPicker.value = "All"

## AddButton clicked
### ItemInput.text != "" and float(AmountInput.text) > 0
- Add row to expenses: item = ItemInput.text, category = CategoryPicker.value, amount = float(AmountInput.text)
- ItemInput.text = ""
- AmountInput.text = ""
- StatusMessage.text = "Added! Saved in this browser."
- RefreshTotals()
### Else
- StatusMessage.text = "Enter an item name and an amount above 0."

## FilterPicker changed
### FilterPicker.value == "All"
- Filter ExpensesView by "category" == ""
### Else
- Filter ExpensesView by "category" == FilterPicker.value

## ExpensesView.item clicked
- Remove expenses[indexOf(expenses, ExpensesView.clickedItem)]
- StatusMessage.text = "Removed entry."
- RefreshTotals()
`,
};
