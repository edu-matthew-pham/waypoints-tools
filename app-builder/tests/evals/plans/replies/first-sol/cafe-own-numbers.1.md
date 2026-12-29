```
# Plan Café Menu Costing
- For: a small café owner who wants to keep ingredient costs within 30% of menu prices

## What it does for you
- Item cost: adds up the cost of all ingredients used. Coffee costing $0.54 and milk costing $0.40 makes an item cost $0.94
- Food cost share: divides the item cost by the selling price and multiplies by 100. $0.94 out of $4.00 is 23.5%. Warns when this is over 30%
- Suggested price: divides the item cost by 0.30 and rounds up to the nearest cent. An item costing $1.44 needs a selling price of at least $4.80
- Affected items: finds every menu item using an ingredient and previews its new cost and food cost share when the ingredient price changes. Coffee increasing from $30 to $40 per kg raises the cost of an espresso using 18 g from $0.54 to $0.72

## Screen Overview
- Words Menu costing
- List menu items: name, selling price, item cost, food cost share, warning, highest food cost share first
- Tap a menu item: goes to Menu item
- Button New menu item: goes to Menu item
- List ingredients: name, pack amount, unit, pack price
- Tap an ingredient: goes to Ingredient
- Button New ingredient: goes to Ingredient

## Screen Ingredient
- Box Name
- Choice Unit: g, ml, each
- Box Pack amount: number
- Box Pack price: number
- Words Affected items
- List affected menu items: name, previous cost, new cost, food cost share, warning
- Button Save: saves to ingredients, goes to Overview
- Button Back: goes to Overview

## Screen Menu item
- Box Name
- Box Selling price: number
- List recipe ingredients: name, amount, unit, cost
- Tap a recipe ingredient: goes to Recipe ingredient
- Button Add recipe ingredient: saves to menu items, goes to Recipe ingredient
- Words Item cost
- Words Food cost share
- Words Suggested price
- Button Save: saves to menu items, goes to Overview
- Button Back: goes to Overview

## Screen Recipe ingredient
- Choice Ingredient: from ingredients
- Words Unit
- Box Amount: number
- Button Save: saves to recipes, goes to Menu item
- Button Remove: removes from recipes, goes to Menu item
- Button Back: goes to Menu item

## Saved
- ingredients: id, name, unit, pack amount, pack price
  - I1, Coffee beans, g, 1000, 30
  - I2, Milk, ml, 2000, 4
- menu items: id, name, selling price
  - M1, Espresso, 3.00
  - M2, Double espresso, 3.60
- recipes: menu item id, ingredient id, amount
  - M1, I1, 18
  - M2, I1, 36

## How people use it
- Cost a new menu item
  - Press New menu item
  - Type Flat white in Name
  - Type 4.00 in Selling price
  - Press Add recipe ingredient
  - Choose Coffee beans in Ingredient
  - Type 18 in Amount
  - Press Save
  - Press Add recipe ingredient
  - Choose Milk in Ingredient
  - Type 200 in Amount
  - Press Save
  - See $0.94 in Item cost
  - See 23.5% in Food cost share
  - See No price change needed in Suggested price
  - Press Save

- Update an ingredient price
  - Tap Coffee beans
  - Type 40 in Pack price
  - See Espresso, Double espresso and Flat white in Affected items
  - See Espresso change from $0.54 to $0.72 in Affected items
  - See Double espresso change from $1.08 to $1.44 in Affected items
  - See Flat white change from $0.94 to $1.12 in Affected items
  - Press Save

- Fix a menu item costing too much
  - Tap Double espresso
  - See $1.44 in Item cost
  - See 40% and a warning in Food cost share
  - See $4.80 in Suggested price
  - Type 4.80 in Selling price
  - See 30% in Food cost share
  - See No price change needed in Suggested price
  - Press Save
```


One design decision: the app measures ingredient costs rather than overall profit. Wages, rent, electricity and other operating expenses are not included.

Missing from App Builder:

Nothing. All calculations can happen locally, with ingredient prices updated manually.
