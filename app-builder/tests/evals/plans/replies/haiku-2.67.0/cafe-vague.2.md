Here is the plan. The saved examples are made up, two per list, as the layout asks. Once you add feta to the ingredients and give avocado toast its three lines, the Item screen should show $5.10, a 36% share, and $17 suggested.

```text
# Plan Menu costs
- For: a cafe owner, on one computer, who wants to know what each menu item costs to make and whether its price is too low
## What it does for you
- Cost to make: adds up each ingredient's cost times the amount the item uses. Bread roll: 2 bread slices at $0.50 each is $1.00
- Share of price: the cost to make as a percent of the price. $1.00 out of $3 is 33%
- Price warning: says Over 30% when the share is over 30%. A share of 33% gets the warning
- Suggested price: the cost to make divided by 0.30, rounded up to the nearest dollar, shown only with the warning. $1.00 divided by 0.30 is $3.33, so $4
## Screen Menu
- List Share check: item, share
- Words Items over 30%
- Tap an item: goes to Item
- Button New item: goes to Item
- Button Ingredients: goes to Ingredients
## Screen Item
- Box Item
- Box Price: number
- Choice Ingredient: from ingredients
- Box Amount: number
- Button Add line: saves to recipe
- List Lines: ingredient, amount
- Tap a line: removes from recipe
- Words Cost to make
- Words Share of price
- Words Price warning
- Words Suggested price
- Button Save: saves to menu, goes to Menu
- Button Remove: removes from menu and recipe, goes to Menu
- Button Back: goes to Menu
## Screen Ingredients
- List Ingredients: name, cost each
- Tap an ingredient: goes to Ingredient
- Button New ingredient: goes to Ingredient
- Button Back: goes to Menu
## Screen Ingredient
- Box Name
- Box Cost each: number
- Button Save: saves to ingredients, goes to Ingredients
- Button Remove: removes from ingredients, goes to Ingredients
- Button Back: goes to Ingredients
## Saved
- ingredients: name, cost each
  - Avocado, 2.50
  - Bread slice, 0.50
- recipe: item, ingredient, amount
  - Avocado toast, Avocado, 1
  - Bread roll, Bread slice, 2
- menu: item, price
  - Avocado toast, 14
  - Bread roll, 3
## How people use it
- Fix an item that is over 30%
  - See 1 in Items over 30%
  - Tap Bread roll
  - See $1.00 in Cost to make
  - See 33% in Share of price
  - See Over 30% in Price warning
  - See $4 in Suggested price
  - Type 4 in Price
  - See 25% in Share of price
  - See OK in Price warning
  - Press Save
  - See 0 in Items over 30%
- Add a new item
  - Press New item
  - Type Double avocado toast in Item
  - Choose Avocado in Ingredient
  - Type 2 in Amount
  - Press Add line
  - See $5.00 in Cost to make
  - Type 14 in Price
  - See 36% in Share of price
  - See Over 30% in Price warning
  - See $17 in Suggested price
  - Press Save
  - See 2 in Items over 30%
- Check an item that is fine
  - Tap Avocado toast
  - See $2.50 in Cost to make
  - See 18% in Share of price
  - See OK in Price warning
```

Missing from App Builder:
Nothing. Every item's ingredients are a list you add to, and the sums read it.

What would you change?
