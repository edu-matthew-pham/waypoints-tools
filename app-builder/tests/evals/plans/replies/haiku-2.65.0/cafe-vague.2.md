Here's a first plan. It works out what each dish costs you in ingredients, warns you when a dish is too expensive for its price, and suggests a price, which a spreadsheet would need more set-up to do. Avocado toast is the first dish.

```text
# Plan Cafe menu cost
- For: one cafe owner, on one computer, who wants to know what each dish costs to make and which dishes are priced too low
## What it does for you
- Cost to make: adds up the price each times the amount for every ingredient in one dish. $2.50 + $1.00 + $1.60 is $5.10 for avocado toast
- Share of price: the cost to make as a percent of the price sold. $5.10 out of $14 is 36%
- Warning: says Too high when the share of price is over 30%, otherwise OK. Avocado toast at 36% says Too high
- Suggested price: the cost to make divided by 0.30, rounded up to the nearest dollar. $5.10 divided by 0.30 is $17
## Screen Menu
- List dishes: dish, price sold
- Tap a dish: goes to Dish
- Button New dish: goes to New dish
## Screen Dish
- Words Cost to make
- Words Share of price
- Words Warning
- Words Suggested price
- List ingredients: ingredient, price each, amount
- Button Add ingredient: goes to Add ingredient
- Button Back: goes to Menu
## Screen New dish
- Box Dish
- Box Price sold: number
- Button Save: saves to dishes, goes to Menu
- Button Back: goes to Menu
## Screen Add ingredient
- Choice Dish
- Box Ingredient
- Box Price each: number
- Box Amount: number
- Button Save: saves to ingredients, goes to Dish
- Button Back: goes to Dish
## Saved
- dishes: dish, price sold
  - Avocado toast, 14
  - Banana bread, 6
- ingredients: dish, ingredient, price each, amount
  - Avocado toast, Avocado, 2.50, 1
  - Avocado toast, Bread, 0.50, 2
## How people use it
- Work out what a dish costs
  - Tap Avocado toast
  - Press Add ingredient
  - Choose Avocado toast in Dish
  - Type Feta in Ingredient
  - Type 1.60 in Price each
  - Type 1 in Amount
  - Press Save
  - See $5.10 in Cost to make
  - See 36% in Share of price
  - See Too high in Warning
  - See $17 in Suggested price
- Add a new dish
  - Press New dish
  - Type Banana bread in Dish
  - Type 6 in Price sold
  - Press Save
```

Missing from App Builder: nothing big. Add ingredient asks you to pick the dish again, because the plan doesn't pass it across from the Dish screen.

What would you change?
