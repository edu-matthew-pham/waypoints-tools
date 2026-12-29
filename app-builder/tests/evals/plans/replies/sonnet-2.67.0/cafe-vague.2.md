That's clear, so here's the plan. Your avocado toast costs $5.10 to make, which is 36.4% of $14, so it gets the warning. At $17 it's exactly 30%.

```text
# Plan Cafe menu costs
- For: a cafe owner who wants to know what each item costs to make and whether it's priced high enough
## What it does for you
- Cost to make: each ingredient's price times how many, added up. 1 avocado at $2.50, 2 bread slices at $0.50 and 1 feta serve at $1.60 is $5.10
- Share of price: cost to make divided by sell price. $5.10 of $14 is 36.4%
- Over 30%: a warning when the share is more than 30%, otherwise OK. 36.4% gets Over 30% and exactly 30% is OK
- Price to charge: when over 30%, cost divided by 0.3 and rounded up to the next dollar (a whole-dollar answer stays as it is). $5.10 gives $17
## Screen Menu
- List menu costs: item, sell price, cost to make, share of price, over 30%
- Tap an item: goes to Item
- Button New item: goes to Item
- Button Ingredients: goes to Ingredients
## Screen Item
- Box Item
- Box Sell price: number
- Words Cost to make
- Words Share of price
- Words Over 30%
- Words Price to charge
- List item ingredients: ingredient, how many, cost
- Choice Ingredient: from ingredients
- Box How many: number
- Button Put in item: saves to items, saves to recipes
- Button Take out: removes from recipes
- Button Save item: saves to items, goes to Menu
- Button Delete item: removes from items, removes from recipes, goes to Menu
- Button Back: goes to Menu
## Screen Ingredients
- List ingredients: ingredient, price each
- Tap an ingredient: goes to Ingredient
- Button New ingredient: goes to Ingredient
- Button Back to menu: goes to Menu
## Screen Ingredient
- Box Ingredient name
- Box Price each: number
- Words Used in
- Button Save ingredient: saves to ingredients, goes to Ingredients
- Button Remove ingredient: removes from ingredients, removes from recipes, goes to Ingredients
- Button Cancel: goes to Ingredients
## Saved
- ingredients: ingredient, price each
  - Avocado, 2.50
  - Bread slice, 0.50
  - Feta serve, 1.60
  - Egg, 0.60
- items: item, sell price
  - Avocado toast, 14
  - Eggs on toast, 12
- recipes: item, ingredient, how many
  - Avocado toast, Avocado, 1
  - Avocado toast, Bread slice, 2
  - Avocado toast, Feta serve, 1
  - Eggs on toast, Egg, 2
  - Eggs on toast, Bread slice, 2
## How people use it
- Check an item and fix its price
  - Tap Avocado toast
  - See $5.10 in Cost to make
  - See 36.4% in Share of price
  - See Over 30% in Over 30%
  - See $17 in Price to charge
  - Type 17 in Sell price
  - See 30.0% in Share of price
  - See OK in Over 30%
  - Press Save item
- An ingredient goes up in price
  - Press Ingredients
  - Tap Avocado
  - See Avocado toast in Used in
  - Type 3 in Price each
  - Press Save ingredient
  - Press Back to menu
  - Tap Avocado toast
  - See $5.60 in Cost to make
  - See 40.0% in Share of price
  - See Over 30% in Over 30%
  - See $19 in Price to charge
- Add a new menu item
  - Press New item
  - Type Feta toast in Item
  - Type 8 in Sell price
  - Choose Bread slice in Ingredient
  - Type 2 in How many
  - Press Put in item
  - Choose Feta serve in Ingredient
  - Type 1 in How many
  - Press Put in item
  - See $2.60 in Cost to make
  - See 32.5% in Share of price
  - See Over 30% in Over 30%
  - See $9 in Price to charge
  - Press Save item
```

Missing from App Builder: nothing.

How the screens join up:

```mermaid
flowchart LR
  Menu <--> Item
  Menu <--> Ingredients
  Ingredients <--> Ingredient
```

To change how much of an ingredient an item uses, choose it, type the new number and press Put in item. It replaces the old amount rather than adding a second line.

One thing you might want to add: if working out the price of one slice or one serve is a nuisance, you could type what you pay for the whole packet and how many serves it makes, and the app would do the division.

What would you change?
