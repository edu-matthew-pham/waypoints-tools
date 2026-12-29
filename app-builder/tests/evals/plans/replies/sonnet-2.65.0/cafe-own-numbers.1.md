Your idea is clear enough to plan straight away. It does more than a spreadsheet list: it works out costs, warns you, suggests prices and shows what a price rise touches.

```text
# Plan Café costs
- For: a small café owner who wants to know which menu items aren't making enough money
## What it does for you
- Cost to make: each amount used times what that ingredient costs per gram, ml or item, added up. 20 g of beans at $40 for 1000 g is $0.80
- Share of price: cost to make divided by selling price, with a warning if over 30%. $0.80 on a $3.50 espresso is 22.9%
- Suggested price: cost to make divided by 0.30, rounded up to the next 10 cents. A cost of $1.10 gives $3.70
- Affected items: every menu item that uses the ingredient, with its new share. Beans going to $60 shows Espresso at 34.3%
## Screen Menu
- List items: name, price, share of price with any warning
- Tap an item: goes to Item
- Button New item: goes to New item
- Button Ingredients: goes to Ingredients
## Screen New item
- Box Name
- Box Price: number
- Button Save: saves to items, goes to Item
- Button Back: goes to Menu
## Screen Item
- Words Cost to make
- Words Share of price
- Words Suggested price
- List lines: ingredient, amount
- Tap a line: removes from lines
- Choice Ingredient
- Box Amount: number
- Button Add ingredient: saves to lines
- Box New selling price: number
- Button Change price: saves to items
- Button Remove item: removes from items, goes to Menu
- Button Back: goes to Menu
## Screen Ingredients
- List ingredients: name, paid, pack size, unit
- Tap an ingredient: goes to Ingredient
- Button New ingredient: goes to New ingredient
- Button Back: goes to Menu
## Screen New ingredient
- Box Ingredient name
- Choice Unit: g, ml, each
- Box Price paid: number
- Box Pack size: number
- Button Save: saves to ingredients, goes to Ingredients
- Button Back: goes to Ingredients
## Screen Ingredient
- Box New price paid: number
- Button Update price: saves to ingredients
- Words Affected items
- Button Back: goes to Ingredients
## Saved
- ingredients: name, unit, paid, pack size
  - Coffee beans, g, 40, 1000
  - Milk, ml, 3, 2000
- items: name, price
  - Espresso, 3.50
  - Glass of milk, 2.00
- lines: item, ingredient, amount
  - Espresso, Coffee beans, 20
  - Glass of milk, Milk, 300
## How people use it
- Update an ingredient price
  - Press Ingredients
  - Tap Coffee beans
  - Type 60 in New price paid
  - Press Update price
  - See Espresso in Affected items
  - Press Back
  - Press Back
  - Tap Espresso
  - See $1.20 in Cost to make
  - See 34.3% in Share of price
  - See $4.00 in Suggested price
- Cost a new menu item
  - Press New item
  - Type Flat white in Name
  - Type 3.50 in Price
  - Press Save
  - Choose Coffee beans in Ingredient
  - Type 20 in Amount
  - Press Add ingredient
  - Choose Milk in Ingredient
  - Type 200 in Amount
  - Press Add ingredient
  - See $1.10 in Cost to make
  - See 31.4% in Share of price
  - See $3.70 in Suggested price
```

Missing from App Builder: nothing.

```mermaid
flowchart LR
  Menu <--> Item
  Menu --> NewItem[New item]
  NewItem --> Item
  NewItem --> Menu
  Menu <--> Ingredients
  Ingredients <--> Ingredient
  Ingredients <--> NewIngredient[New ingredient]
```

Two things I've assumed:
- You enter each amount in the same unit as the ingredient (grams with grams, ml with ml).
- Tapping an ingredient line on an item removes it, so you can add it again with the right amount.

What would you like to change?
