```
# Plan Café Profit Checker
- For: a small café owner who wants to know which menu items make enough money and what prices to charge.

## What it does for you
- Making cost: adds up the cost of every ingredient used in a menu item. 200 g of flour at $2 per kg costs $0.40.
- Cost percentage: divides making cost by selling price and multiplies by 100. A $4.00 item costing $1.40 to make is 35%.
- Suggested price: divides making cost by 0.30 to find the price needed to reach 30%. A $1.40 item needs to sell for $4.67.
- Affected menu items: finds every menu item using an ingredient whose price has changed, so you don't have to check recipes yourself.

## Screen Dashboard
- Words Total menu items
- Words Items over 30%
- Words Items needing attention
- List Menu items: name, selling price, cost percentage
- Tap a menu item: goes to Menu item
- Button New menu item: goes to New menu item
- Button Ingredients: goes to Ingredients
- Button Price history: goes to Price history

## Screen Ingredients
- Words Total ingredients
- List Ingredients: name, purchase price, purchase amount, unit
- Tap an ingredient: goes to Ingredient
- Button New ingredient: goes to New ingredient
- Button Back: goes to Dashboard

## Screen New ingredient
- Box Ingredient name
- Box Purchase price: number
- Box Purchase amount: number
- Choice Purchase unit: grams, kilograms, millilitres, litres, each
- Button Save: saves to ingredients
- Button Back: goes to Ingredients

## Screen Ingredient
- Words Ingredient name
- Words Current purchase price
- Words Purchase amount and unit
- Words Used in menu items
- List Affected menu items: name, cost percentage
- Tap a menu item: goes to Menu item
- Button Change price: goes to Change price
- Button Back: goes to Ingredients

## Screen Change price
- Words Ingredient name
- Words Previous price
- Box New purchase price: number
- Box New purchase amount: number
- Choice New purchase unit: grams, kilograms, millilitres, litres, each
- Words Price change
- Button Save: saves to price history
- Button Back: goes to Ingredient

## Screen Price history
- List Price changes: ingredient, previous price, new price, date
- Tap a price change: goes to Price change
- Button Back: goes to Dashboard

## Screen Price change
- Words Ingredient name
- Words Previous price
- Words New price
- Words Date changed
- List Affected menu items
- Button Back: goes to Price history

## Screen New menu item
- Box Menu item name
- Box Selling price: number
- List Selected ingredients and amounts
- Choice Ingredient
- Box Amount used: number
- Choice Recipe unit: grams, kilograms, millilitres, litres, each
- Button Add ingredient: saves to recipe ingredients
- Words Making cost
- Words Cost percentage
- Words Suggested price
- Button Save: saves to menu items
- Button Back: goes to Dashboard

## Screen Menu item
- Words Menu item name
- Words Selling price
- Words Making cost
- Words Cost percentage
- Words Suggested price
- Words Warning: over 30% or within target
- List Recipe ingredients: ingredient, amount, unit, cost
- Button Edit item: goes to Edit menu item
- Button Back: goes to Dashboard

## Screen Edit menu item
- Box Menu item name
- Box Selling price: number
- List Recipe ingredients
- Choice Ingredient
- Box Amount used: number
- Choice Recipe unit: grams, kilograms, millilitres, litres, each
- Button Save: saves to menu items
- Button Back: goes to Menu item

## Saved
- ingredients: name, purchase price, purchase amount, purchase unit
  - Plain flour, 2, 1, kg
  - Full cream milk, 3.20, 2, litres

- price history: ingredient, previous price, new price, date
  - Plain flour, 2, 2.40, 2026-12-01
  - Full cream milk, 3.20, 3.60, 2026-12-10

- menu items: name, selling price
  - Cappuccino, 4.50
  - Blueberry muffin, 5.50

- recipe ingredients: menu item, ingredient, amount used, recipe unit
  - Cappuccino, Full cream milk, 200, ml
  - Blueberry muffin, Plain flour, 200, g

## How people use it

- Add an ingredient
  - Press Ingredients
  - Press New ingredient
  - Type Plain flour in Ingredient name
  - Type 2 in Purchase price
  - Type 1 in Purchase amount
  - Choose kg in Purchase unit
  - Press Save
  - See Plain flour in Ingredients

- Create a menu item
  - Press New menu item
  - Type Cappuccino in Menu item name
  - Type 4.50 in Selling price
  - Choose Full cream milk in Ingredient
  - Type 200 in Amount used
  - Choose ml in Recipe unit
  - Press Add ingredient
  - See Making cost of $0.36
  - See Cost percentage of 8%
  - See Suggested price of $1.20
  - Press Save
  - See Cappuccino in Dashboard

- Change an ingredient price
  - Press Ingredients
  - Tap Plain flour
  - Press Change price
  - Type 2.40 in New purchase price
  - Type 1 in New purchase amount
  - Choose kg in New purchase unit
  - Press Save
  - See new price in Ingredient
  - See affected menu items
  - Press Price history
  - See the recorded price change
```

Missing from App Builder:

* Sharing and automatic syncing between devices aren't available. Keep a local backup and transfer it manually when needed.
* Automatic background monitoring isn't available. Ingredient changes will recalculate affected menu items whenever you open or update them.

One important detail: The example cappuccino uses 200 ml of milk at $3.20 per 2 litres, which costs $0.32, not $0.36. Its cost percentage is 7.1%, and its suggested price is $1.07. These are the figures the finished app should calculate.
What would you change about this plan before we settle on it?
