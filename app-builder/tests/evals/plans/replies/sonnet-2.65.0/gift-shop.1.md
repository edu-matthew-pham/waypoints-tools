One thing first: **the app can't keep two phones showing the same numbers.** The closest thing that works is one shop phone or tablet, kept by the till, that you and Sam both use. I've planned it that way.

```text
# Plan Gift shop stock
- For: a small gift shop owner and a helper who need to know what's running low and what to reorder
## What it does for you
- Running low: counts the items at or below their warning number. Candle has 3 and warns at 5 so it counts
- To order: the full amount minus how many you have. 20 minus 3 candles is 17
- Order total: adds up To order times cost for one supplier. 17 candles at $6 is $102
## Screen Stock
- Words Running low
- List low: item, count
- List stock: item, count, supplier
- Tap an item: goes to Item
- Button New item: goes to New item
- Button Order: goes to Order
## Screen Item
- Words In stock
- Words To order
- Box How many: number
- Button Sold: saves to stock
- Button Delivered: saves to stock
- Button Remove item: removes from stock, goes to Stock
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
## Screen Order
- Choice Supplier
- List order: item, to order, cost
- Words Order total
- Button Back: goes to Stock
## Saved
- stock: item, count, warn at, full amount, cost each, supplier
  - Candle, 3, 5, 20, 6, Glow Co
  - Mug, 8, 4, 12, 5, Clay House
## How people use it
- Sell something
  - Tap Candle
  - Type 1 in How many
  - Press Sold
  - See 2 in In stock
  - See 18 in To order
  - Press Back
  - See 1 in Running low
- Take in a delivery
  - Tap Candle
  - Type 17 in How many
  - Press Delivered
  - See 20 in In stock
  - See 0 in To order
  - Press Back
  - See 0 in Running low
- Work out an order
  - Press Order
  - Choose Glow Co in Supplier
  - See $102 in Order total
```

Missing from App Builder: sharing between your phone and Sam's (one shop device instead). It also can't warn you while it's closed or send an order by itself, so you check Running low when you open it and pass the order to your supplier yourself.

How the screens join up:

```text
              ┌──> Item      (sold, delivered, remove)
   Stock ─────┼──> New item  (add something you sell)
              └──> Order     (pick a supplier)

   Each one has a Back button to Stock.
```

The order includes everything from that supplier that's below its full amount, not only the items running low, so one delivery fills the shelves.

What would you change?
