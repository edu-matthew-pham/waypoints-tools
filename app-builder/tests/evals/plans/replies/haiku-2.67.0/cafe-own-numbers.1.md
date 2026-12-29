Here's the plan. I've counted only ingredients in the cost to make (not wages, rent or packaging), and each amount is in the same unit as its ingredient.

```text
# Plan Café margins
- For: a café owner who wants to see which menu items don't make enough money
## What it does for you
- Share of price: the cost to make (each ingredient's amount times its price per unit, added up) divided by the sell price. Butter roll: $1.20 of $3.50 is 34%
- Warning: "Over 30%" when an item's share is over 30%. Butter roll gets it; Flat white ($0.60 of $4.50 is 13%) does not
- Lowest price for 30%: the cost to make divided by 0.30. Butter roll: $1.20 divided by 0.30 is $4.00
- Price change check: when an ingredient's price is saved, lists the items that use it, with their share. Bread roll at $1.50 puts Butter roll at 43%
## Screen Menu
- Words Items over 30%
- List Menu costs: item, share, biggest share first
- Tap an item: goes to Item
- Button New item: goes to Item
- Button Ingredients: goes to Ingredients
## Screen Item
- Box Item
- Box Sell price: number
- Choice Ingredient: from ingredients
- Box Amount: number
- Button Add ingredient: saves to uses
- List Uses here: ingredient, amount
- Tap a line in Uses here: removes from uses
- Words Cost to make
- Words Share of price
- Words Warning
- Words Lowest price for 30%
- Button Save: saves to items, goes to Menu
- Button Delete item: removes from items and uses, goes to Menu
- Button Back: goes to Menu
## Screen Ingredients
- List Ingredients: name, unit, price per unit
- Tap an ingredient: goes to Ingredient
- Button New ingredient: goes to Ingredient
- Button Back: goes to Menu
## Screen Ingredient
- Box Ingredient
- Box Unit
- Box Price per unit: number
- Words Items affected
- Words Highest share now
- List Items using this: item, share
- Button Save: saves to ingredients
- Button Delete: removes from ingredients, goes to Ingredients
- Button Back: goes to Ingredients
## Saved
- ingredients: name, unit, price per unit
  - Milk, 100 ml, 0.30
  - Bread roll, each, 1.20
- items: name, sell price
  - Flat white, 4.50
  - Butter roll, 3.50
- uses: item, ingredient, amount
  - Flat white, Milk, 2
  - Butter roll, Bread roll, 1
## How people use it
- Check a menu item
  - Tap Butter roll
  - See $1.20 in Cost to make
  - See 34% in Share of price
  - See Over 30% in Warning
  - See $4.00 in Lowest price for 30%
- Raise an ingredient's price
  - Tap Bread roll
  - Type 1.50 in Price per unit
  - Press Save
  - See 43% in Highest share now
  - See 1 in Items affected
  - Press Back
- Add a new menu item
  - Press New item
  - Type Hot chocolate in Item
  - Type 4.50 in Sell price
  - Choose Milk in Ingredient
  - Type 3 in Amount
  - Press Add ingredient
  - See $0.90 in Cost to make
  - See 20% in Share of price
  - See OK in Warning
  - Press Save
  - See 1 in Items over 30%
```

Missing from App Builder: sharing one price list between several people or devices, and anything happening while the app is closed. The prices stay on this device. The nearest thing is to back up the app's data now and then and copy it to your other device by hand.

What would you change?
