Thanks. Your idea was clear enough to go straight to a plan. The one thing I can't fully solve is Sam seeing the same numbers, so I've picked the closest option below.

```text
# Plan Gift shop stock
- For: a small gift shop that wants to know what is on the shelf, what is running low, and what to order from each supplier
## What it does for you
- Running low: counts the items at or below their warn level. 3 candles with a warn level of 5 count as 1 item running low
- Order for this item: the full amount minus the count, times the cost each. 20 minus 3 is 17, and 17 times $6 is $102
- Total to order: adds up the order for every item below its full amount. $102 and $9 is $111
## Screen Stock
- Words Running low
- Words Total to order
- List stock: item, count, supplier
- Tap a stock item: goes to Item
- Button Add item: goes to New item
- Button Orders: goes to Orders
## Screen Item
- Words Order for this item
- Box Count: number
- Button Save count: saves to stock, goes to Stock
- Button Delete item: removes from stock, goes to Stock
- Button Back: goes to Stock
## Screen New item
- Box Item
- Box Supplier
- Box Count: number
- Box Warn at: number
- Box Full amount: number
- Box Cost each: number
- Button Save: saves to stock, goes to Stock
- Button Back: goes to Stock
## Screen Orders
- Words Total to order
- List to order: supplier, item, to order, cost
- Button Back: goes to Stock
## Saved
- stock: item, count, warn at, full amount, cost each, supplier
  - Candles, 3, 5, 20, 6, Glow Co
  - Soap, 12, 4, 15, 3, Bubble Ltd
## How people use it
- Check what to order
  - Press Orders
  - See $111 in Total to order
  - Press Back
- Sell a candle
  - Tap Candles
  - Type 2 in Count
  - See $108 in Order for this item
  - Press Save count
  - See 1 in Running low
- Get a delivery in
  - Tap Candles
  - Type 20 in Count
  - Press Save count
  - See $9 in Total to order
```

Missing from App Builder: Sam seeing the same numbers on their own phone. App Builder can't share records between devices. The closest thing is saving the stock file to a shared drive you both can open, so you both work from one copy. Or only one of you keeps it and sends Sam the Orders list by hand. Warnings only show while the app is open, not when it's closed.

What would you change? Two things to decide: should Sam be able to change counts, or only look? And would you like the Orders list grouped by supplier, with a total under each one?
