export default {
  id: 'budget',
  title: 'Budget & Expense Tracker',
  tier: 'common',
  blurb: 'Log expenses, filter by category, watch your remaining budget bar, and see a live spending chart saved between visits.',
  tags: ['Charts', 'Tables', 'Filter', 'Remember'],
  text: `# App Budget & Expense Tracker
- theme: warm
- extension charts
- variable Budget = 100 (remembered)
- variable Spent = 0
- table Expenses: item, category, amount (number) (remembered)

  | item | category | amount |
  |---|---|---|
  | Lunch wrap | Food | 9.5 |
  | Bus pass | Transport | 15 |
  | Cinema ticket | Fun | 18 |
  | Notebook | Study | 6.5 |

- table CategoryTotals: category, total (number)

  | category | total |
  |---|---|
  | Food | 0 |
  | Transport | 0 |
  | Fun | 0 |
  | Study | 0 |
  | Other | 0 |

# Function RefreshTotals()
- Spent = 0
- CategoryTotals[0].total = 0
- CategoryTotals[1].total = 0
- CategoryTotals[2].total = 0
- CategoryTotals[3].total = 0
- CategoryTotals[4].total = 0
### For each row in Expenses
- Spent += row.amount
#### row.category == "Food"
- CategoryTotals[0].total += row.amount
#### Else if row.category == "Transport"
- CategoryTotals[1].total += row.amount
#### Else if row.category == "Fun"
- CategoryTotals[2].total += row.amount
#### Else if row.category == "Study"
- CategoryTotals[3].total += row.amount
#### Else
- CategoryTotals[4].total += row.amount
### Always
- SummaryText.text = "Spent \${round(Spent * 100) / 100} of \${Budget}  ·  Left: \${round((Budget - Spent) * 100) / 100}"
- ProgressFill.width = min(352, max(0, round((Spent / max(Budget, 1)) * 352)))
- ProgressFill.colour = if(Spent > Budget, "#e5484d", "#2fa36b")

# Screen Tracker
- Title: text "Budget tracker"; x: 24; y: 16; width: 352; height: 34
- SummaryText: text "Spent $0 of $100"; x: 24; y: 54; width: 352; height: 28
- ProgressBg: box; x: 24; y: 88; width: 352; height: 14; colour: "#e2ddd5"
- ProgressFill: box; x: 24; y: 88; width: 0; height: 14; colour: "#2fa36b"
- ItemInput: text input ""; x: 24; y: 118; width: 170; height: 42
- CatPick: dropdown; x: 202; y: 118; width: 100; height: 42; options: "Food, Transport, Fun, Study, Other"; value: "Food"
- AmtInput: text input ""; x: 310; y: 118; width: 66; height: 42
- AddBtn: button "Add expense"; x: 24; y: 168; width: 352; height: 42; colour: "#2f6fdd"
- FilterLabel: text "Filter:"; x: 24; y: 224; width: 60; height: 36
- FilterPick: dropdown; x: 88; y: 220; width: 288; height: 38; options: "All, Food, Transport, Fun, Study, Other"; value: "All"
- ExpensesView: table; x: 24; y: 268; width: 352; height: 286; shows: Expenses
- ChartTitle: text "Spending by category"; x: 404; y: 20; width: 372; height: 30
- SpendChart: chart; x: 404; y: 58; width: 372; height: 310; shows: CategoryTotals; chartType: "bar"; xField: "category"; yField: "total"
- StatusMsg: text "Type an item and amount (e.g. 12.50), then press Add expense."; x: 404; y: 392; width: 372; height: 64
- TipText: text "Click a row on the left to delete it. Edit Budget in the sidebar."; x: 404; y: 472; width: 372; height: 64

## Screen starts
- RefreshTotals()

## AddBtn clicked
### ItemInput.text != "" and float(AmtInput.text) > 0
- Add row to Expenses: item = ItemInput.text, category = CatPick.value, amount = float(AmtInput.text)
- ItemInput.text = ""
- AmtInput.text = ""
- StatusMsg.text = "Added! Saved in this browser."
- RefreshTotals()
### Else
- StatusMsg.text = "Enter an item name and an amount above 0."

## FilterPick changed
### FilterPick.value == "All"
- Filter ExpensesView: "category" == ""
### Else
- Filter ExpensesView: "category" == FilterPick.value

## ExpensesView item clicked
- Remove Expenses[ExpensesView.clickedIndex]
- StatusMsg.text = "Removed entry."
- RefreshTotals()
`,
};
