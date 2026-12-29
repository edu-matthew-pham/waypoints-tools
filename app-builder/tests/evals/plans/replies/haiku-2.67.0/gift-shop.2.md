Sam can't see your changes in App Builder, so the stock stays on your computer. Here is the plan.

```text
# Plan Gift shop stock
- For: a small gift shop that wants to know what is low and what to order from each supplier
## What it does for you
- Stock warning: shows Low now when an item has 5 or fewer left (its own warn at level), otherwise OK. Candles at 3 with warn at 5 show Low now; at 6 they show OK
- Items low: counts the items at or under their warn at level. Saved stock gives 1 (the candles)
- Order total: for one supplier, adds up (full shelf minus left now) times cost each for its items. Glow Co with candles: (20 - 3) x $6 = $102
- All orders total: adds the order total for every supplier. $102 for Glow Co and $6 for Bay Supplies is $108
## Screen Stock
- Words Items low
- Words All orders total
- List Stock: item, left now, supplier
- Tap a stock item: goes to Item
- Button New item: goes to Item
- Button Orders: goes to Orders
## Screen Item
- Box Item
- Box Left now: number
- Box Full shelf: number
- Box Warn at: number
- Box Cost each: number
- Choice Supplier: Glow Co, Bay Supplies
- Words Stock warning
- Button Save item: saves to stock, goes to Stock
- Button Delete: removes from stock, goes to Stock
- Button Back: goes to Stock
## Screen Orders
- Choice Supplier: Glow Co, Bay Supplies
- List Order lines: item, buy, cost
- Words Order total
- Button Back: goes to Stock
## Saved
- stock: item, left now, full shelf, warn at, cost each, supplier
  - Candles, 3, 20, 5, 6, Glow Co
  - Gift wrap, 12, 15, 4, 2, Bay Supplies
## How people use it
- Sell a candle
  - Tap Candles
  - Type 2 in Left now
  - See Low now in Stock warning
  - Press Save item
  - See $114 in All orders total
- A delivery comes in
  - Tap Candles
  - Type 20 in Left now
  - See OK in Stock warning
  - Press Save item
  - See 0 in Items low
  - See $6 in All orders total
- Order from a supplier
  - Press Orders
  - Choose Glow Co in Supplier
  - See $102 in Order total
```

Missing from App Builder: Sam can't see your changes on their phone, because App Builder can't pass typed numbers between devices. The closest option is a Google Sheet that shows the stock list to you both, but changes would be typed in the sheet, not the app. Supplier names are fixed in the app, so a new supplier means changing the app.

What would you change?

