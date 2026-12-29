Your idea is clear enough to plan straight away. It does a job a notes app wouldn't: change one ingredient price and every dish using it is worked out again, with warnings and a new price to charge.

```text
# Plan Café costs
- For: a small café owner who wants to know which menu items cost too much to make for their selling price
## What it does for you
- Cost to make: for each ingredient, price paid divided by amount bought, times amount used, all added up. 18 g of beans at $30 for 1000 g is $0.54
- Share of price: cost to make divided by selling price, as a whole percent, marked Too high when over 30%. $0.70 on a $2.00 price is 35% Too high
- Price to charge: when a dish is over 30%, cost to make divided by 0.3, rounded up to the next 10 cents. $0.70 gives $2.40. Otherwise it says Price is fine
- Dishes over 30%: counts the dishes marked Too high. Espresso at 18% and Hot milk at 35% makes 1
## Screen Menu
- Words Dishes over 30%
- List dishes: name, price, share of price
- Tap a dish: goes to Dish
- Button New dish: goes to Dish
- Button Ingredients: goes to Ingredients
## Screen Dish
- Box Dish name
- Box Selling price: number
- Words Cost to make
- Words Share of price
- Words Price to charge
- List this dish's lines: ingredient, amount, unit
- Tap a line: goes to Recipe line
- Button Add ingredient: saves to dishes, goes to Recipe line
- Button Save: saves to dishes, goes to Menu
- Button Remove dish: removes from dishes, removes from recipe lines, goes to Menu
- Button Back: goes to Menu
## Screen Recipe line
- Choice Ingredient: from ingredients
- Words Measured in
- Box Amount used: number
- Button Save line: saves to recipe lines, goes to Dish
- Button Remove line: removes from recipe lines, goes to Dish
- Button Back: goes to Dish
## Screen Ingredients
- List ingredients: name, price paid, amount bought, unit
- Tap an ingredient: goes to Ingredient
- Button New ingredient: goes to Ingredient
- Button Back: goes to Menu
## Screen Ingredient
- Box Ingredient name
- Box Price paid: number
- Box Amount bought: number
- Choice Unit: g, ml, each
- List affected dishes: dish, share of price
- Words Before removing: take this ingredient out of every dish listed here first
- Button Save: saves to ingredients, goes to Ingredient
- Button Remove: removes from ingredients, goes to Ingredients
- Button Back: goes to Ingredients
## Saved
- ingredients: name, price paid, amount bought, unit
  - Coffee beans, 30, 1000, g
  - Milk, 2, 1000, ml
- dishes: name, price
  - Espresso, 3.00
  - Hot milk, 2.00
- recipe lines: dish, ingredient, amount
  - Espresso, Coffee beans, 18
  - Hot milk, Milk, 350
## How people use it
- Update an ingredient price
  - Press Ingredients
  - Tap Coffee beans
  - Type 57 in Price paid
  - Press Save
  - Press Back
  - Press Back
  - See 2 in Dishes over 30%
  - Tap Espresso
  - See $1.03 in Cost to make
  - See 34% Too high in Share of price
  - See $3.50 in Price to charge
- Fix a dish that costs too much
  - Tap Hot milk
  - See $0.70 in Cost to make
  - See 35% Too high in Share of price
  - See $2.40 in Price to charge
  - Type 2.40 in Selling price
  - See 29% in Share of price
  - See Price is fine in Price to charge
  - Press Save
  - See 0 in Dishes over 30%
- Add a new dish
  - Press New dish
  - Type Flat white in Dish name
  - Type 5 in Selling price
  - Press Add ingredient
  - Choose Coffee beans in Ingredient
  - Type 18 in Amount used
  - Press Save line
  - Press Add ingredient
  - Choose Milk in Ingredient
  - Type 200 in Amount used
  - Press Save line
  - See $0.94 in Cost to make
  - See 19% in Share of price
  - Press Save
  - See 1 in Dishes over 30%
```

Missing from App Builder: nothing.

Here is how the screens join up:

```mermaid
flowchart LR
  Menu <--> Dish
  Dish <--> Line[Recipe line]
  Menu <--> Ingredients
  Ingredients <--> Ingredient
```

What would you change? For example, do you buy or measure anything in a way that g, ml or "each" doesn't cover?
