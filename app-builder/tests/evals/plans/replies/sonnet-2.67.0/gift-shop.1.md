One thing shapes this plan: the app can't pass numbers you type into it from your phone to Sam's. So your stock list lives in a Google Sheet that you both change, and the app reads it, warns you and works out the orders. When you sell something or a delivery arrives, you change the number in the sheet.

```text
# Plan Gift shop stock
- For: a gift shop owner and their helper who want to know what's running low and what to order
## What it does for you
- Running low: names each item where the number you have is at or below its warning number. 3 candles with a warning at 5 gets named
- To order: full amount minus what you have, added up for one supplier. 20 candles minus 3 is 17
- Order cost: the number to order times the cost of each, added up for one supplier. 17 candles at $6 is $102
## Screen Stock
- Words Running low
- List stock: item, have, full, supplier
- Button Order: goes to Order
## Screen Order
- Choice Supplier: from stock
- List order: item, to order, cost
- Words To order
- Words Order cost
- Button Back: goes to Stock
## Saved
- stock: item, have, warn at, full, cost each, supplier
  - Candle, 3, 5, 20, 6, Glow Co
  - Mug, 12, 4, 15, 4, Clay House
## How people use it
- Check what's running low
  - See Candle in Running low
- Work out the Glow Co order
  - Press Order
  - Choose Glow Co in Supplier
  - See 17 in To order
  - See $102 in Order cost
- Work out the Clay House order
  - Press Order
  - Choose Clay House in Supplier
  - See 3 in To order
  - See $12 in Order cost
```

```mermaid
flowchart LR
  Stock -- Order --> Order
  Order -- Back --> Stock
```

- **The sheet:** "stock" is your Google Sheet, with one row for each item and those six headings. You add, change and remove items there.
- **The order:** it tops up everything below its full amount from that supplier, not only the items that are running low.

Missing from App Builder: sharing what's typed in the app between phones, so changes are made in the Google Sheet instead. It also can't keep anything secret, so assume anyone with the app or the sheet's link could see your costs and suppliers.

What would you change? For example, if you'd rather change numbers inside the app and can manage with one shared shop phone or tablet, I can plan it that way.
