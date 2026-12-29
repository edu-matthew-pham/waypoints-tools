That's all I need. You enter each ingredient's price once (one avocado, one slice of bread, one serve of feta), then say how many of each go into an item. The app works out the rest.

```text
# Plan Cafe menu costs
- For: a one-person cafe that wants to know what each item costs to make and which prices are too low
## What it does for you
- Cost to make: each ingredient's price for one times how many, added up. 1 avocado at $2.50 and 2 bread at $0.50 and 1 feta at $1.60 is $5.10
- Share of price: cost to make divided by the selling price. $5.10 of $14 is 36.4%
- Price to fix it: if the share is over 30% then cost divided by 0.30 and rounded up to the next dollar. $5.10 gives $17. Otherwise it says Price is fine
- Items over 30%: counts the items that need a new price. Shares of 25% and 32% make 1
## Screen Menu
- Words Items over 30%
- List items: item, price, cost, share, warning
- Tap an item: goes to Item
- Button New item: goes to New item
- Button Ingredients: goes to Ingredients
## Screen New item
- Box Item name
- Box Price: number
- Button Save: saves to items, goes to Item
- Button Back: goes to Menu
## Screen Item
- Words Item name
- Words Cost to make
- Words Share of price
- Words Price to fix it
- List uses: ingredient, how many, cost
- Tap a use: removes from uses
- Choice Ingredient
- Box How many: number
- Button Add: saves to uses
- Box New price: number
- Button Change price: saves to items
- Button Delete item: removes from items, removes from uses, goes to Menu
- Button Back: goes to Menu
## Screen Ingredients
- List ingredients: ingredient, price for one
- Tap an ingredient: goes to Ingredient
- Box Ingredient name
- Box Price for one: number
- Button Save ingredient: saves to ingredients
- Button Back: goes to Menu
## Screen Ingredient
- Words Ingredient name
- Words Used in
- Box New price for one: number
- Button Save price: saves to ingredients, goes to Ingredients
- Button Delete: removes from ingredients, goes to Ingredients
- Button Back: goes to Ingredients
## Saved
- items: item, price
  - Toast, 4
  - Feta bowl, 5
- uses: item, ingredient, how many
  - Toast, Bread slice, 2
  - Feta bowl, Feta serve, 1
- ingredients: ingredient, price for one
  - Bread slice, 0.50
  - Feta serve, 1.60
## How people use it
- Cost a new item
  - Press Ingredients
  - Type Avocado in Ingredient name
  - Type 2.50 in Price for one
  - Press Save ingredient
  - Press Back
  - Press New item
  - Type Avocado toast in Item name
  - Type 14 in Price
  - Press Save
  - Choose Avocado in Ingredient
  - Type 1 in How many
  - Press Add
  - Choose Bread slice in Ingredient
  - Type 2 in How many
  - Press Add
  - Choose Feta serve in Ingredient
  - Type 1 in How many
  - Press Add
  - See $5.10 in Cost to make
  - See 36.4% in Share of price
  - See $17 in Price to fix it
  - Type 17 in New price
  - Press Change price
  - See 30.0% in Share of price
  - See Price is fine in Price to fix it
- Update what you pay
  - Press Ingredients
  - Tap Feta serve
  - Type 1.20 in New price for one
  - Press Save price
  - Press Back
  - See 0 in Items over 30%
```

Missing from App Builder: nothing.

```mermaid
flowchart LR
  Menu <--> New[New item]
  New -- Save --> Item
  Menu <--> Item
  Menu <--> Ingredients
  Ingredients <--> Ingredient
```

What would you change?
