Here's a plan. I've assumed each ingredient has one unit (litres, grams, and so on) and you type each amount in that unit, so the sums stay simple. Tell me if you'd rather it did the unit conversions.

```text
# Plan Café menu costs
- For: a café owner who wants to see which menu items don't make enough money
## What it does for you
- Cost to make: each ingredient's amount times its price per unit, added up. 0.2 litres of milk at $2.50 a litre is $0.50, plus 20 grams of beans at $0.03 a gram is $0.60, so $1.10
- Share of price: cost to make divided by the price. A $1.10 cost on a $5 price is 22%
- Suggested price: cost to make divided by 0.30, to the cent. A $1.80 cost gives $6.00
- Items over 30%: how many items have a share of price over 30%. 2 of 6 items is 2
## Screen Menu
- Words Items over 30%
- List items: name, price, share
- Tap an item: goes to Item
- Button New item: goes to Item
- Button Ingredients: goes to Ingredients
## Screen Item
- Box Name
- Box Price: number
- Words Cost to make
- Words Share of price
- Words Suggested price
- List Uses: ingredient, amount
- Choice Ingredient
- Box Amount: number
- Button Add ingredient: saves to uses
- Button Save: saves to items, goes to Menu
- Button Back: goes to Menu
## Screen Ingredients
- List ingredients: name, unit, price
- Tap an ingredient: goes to Ingredient
- Button New ingredient: goes to Ingredient
- Button Back: goes to Menu
## Screen Ingredient
- Box Name
- Box Unit
- Box Price per unit: number
- List Affected items: item, amount
- Button Save: saves to ingredients, goes to Ingredients
- Button Back: goes to Ingredients
## Saved
- ingredients: name, unit, price
  - Milk, litre, 2.50
  - Coffee beans, gram, 0.03
- items: name, price
  - Flat white, 5
  - Banana bread, 4.50
- uses: item, ingredient, amount
  - Flat white, Milk, 0.2
  - Flat white, Coffee beans, 20
## How people use it
- Check a menu item's cost
  - Tap Flat white
  - See $1.10 in Cost to make
  - See 22% in Share of price
- Add a new drink
  - Press New item
  - Type Chai latte in Name
  - Type 5.50 in Price
  - Choose Milk in Ingredient
  - Type 0.2 in Amount
  - Press Add ingredient
  - See $0.50 in Cost to make
  - Press Save
- Change an ingredient's price
  - Press Ingredients
  - Tap Milk
  - Type 3.00 in Price per unit
  - Press Save
  - Tap Flat white
  - See $1.20 in Cost to make
  - See 24% in Share of price
```

Screens: Menu is the start. Menu goes to Item and Ingredients. Ingredients goes to Ingredient. Every screen has a Back or Save that returns to where it came from.

Missing from App Builder: the Affected items list updates when you press Save on an ingredient, not while you type a new price. Everything else in your idea should work as described.

What would you change?
