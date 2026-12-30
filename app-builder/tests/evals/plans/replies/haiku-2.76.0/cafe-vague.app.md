**Logic overview**
- Everything in the plan is built. One small difference: Suggested price shows cents ($4.00, not $4), because App Builder's money format always shows two decimals.
- Each item's cost comes from its recipe lines. A recipe line costs its amount times the ingredient's cost each (computed column `lineCost`). The item's cost is the sum of its lines (function `CostOf`), and its share of price is that cost as a percent of the price (computed column `share` on the menu, function `ShareOf`). Items over 30% is counted from `share` and the limit `maxShare` (30, one variable).
- On the Item screen, typing the name, price or lines changes Cost to make, Share of price, Price warning and Suggested price on every tick, so the figures for the item as typed are always current. Add line saves a recipe row. Tapping a line removes it. Save and Remove are checked by ChecksForm, and Save renames the item's recipe lines if the name changed.
- Tapping a menu card opens Item with that item's name, price and lines filled in (`chosenMenu`). New item clears the form. On Ingredient, Save renames the ingredient in recipe lines (`openedIngredient`), and Remove deletes it from ingredients.
- Added: variables `maxShare`, `itemCost`, `itemShare`, `overCount`, `oldItem`, `openedIngredient`, `chosenMenu` and `chosenIngredient`; computed columns `recipe.lineCost` and `menu.share`; functions `CostOf`, `CostEachOf` and `ShareOf`; a Filter on the lines list by item; MustBeFilledIn on the name and number boxes; ChecksForm on the Save buttons.
Prompt: App Builder 2.76.0

```markdown
# App Menu costs

- event text: 3
- size: web
- theme: light
- variable maxShare = 30
- variable itemCost = 0
- variable itemShare = 0
- variable overCount = 0
- variable oldItem = ""
- variable openedIngredient = ""
- variable chosenMenu = -1
- variable chosenIngredient = -1

- table ingredients: name, costEach (number) (remembered)

  | name | costEach |
  |---|---|
  | Avocado | 2.5 |
  | Bread slice | 0.5 |

- table recipe: item, ingredient, amount (number), lineCost (computed) (remembered)

  - computed lineCost = amount * CostEachOf(ingredient)

  | item | ingredient | amount |
  |---|---|---|
  | Avocado toast | Avocado | 1 |
  | Bread roll | Bread slice | 2 |

- table menu: item, price (number), share (computed) (remembered)

  - computed share = ShareOf(CostOf(item), price)

  | item | price |
  |---|---|
  | Avocado toast | 14 |
  | Bread roll | 3 |

---

# Function CostEachOf(ingredientName)

// Cost each of one ingredient, from the ingredients table
- Return sum(filter(ingredients, "name", ingredientName), "costEach")

---

# Function CostOf(itemName)

// Cost to make one item: the sum of its recipe lines
- Return sum(filter(recipe, "item", itemName), "lineCost")

---

# Function ShareOf(cost, price)

// Cost as a percent of the price, or 0 when there is no price
- Return if(price > 0, round(cost / price * 100), 0)

---

# Screen Menu

- MenuHeading: text "Menu"; x: 120; y: 24; width: 560; height: 28
- ShareCheckCards: cards; x: 120; y: 64; width: 560; height: 260; shows: menu; titleField: "item"; layout: "stack"
- ShareLine: text "Share of price: {row.share}%"; in: ShareCheckCards
- ItemsOver30Text: text ""; x: 120; y: 336; width: 560; height: 28
- NewItemButton: button "New item"; x: 120; y: 376; width: 560; height: 46
- IngredientsButton: button "Ingredients"; x: 120; y: 434; width: 560; height: 46

// Every tick: counts the items over the share limit and shows the count
## Always
- overCount = 0
### For each row in menu where row.share > maxShare
- overCount += 1
### Always
- ItemsOver30Text.text = "Items over {maxShare}%: {overCount}"

// Tapping an item remembers its place, then opens it on Item
## ShareCheckCards.item clicked
- chosenMenu = indexOf(menu, ShareCheckCards.clickedItem)
- Go to Item

// New item: nothing chosen yet
## NewItemButton clicked
- chosenMenu = -1
- Go to Item

## IngredientsButton clicked
- Go to Ingredients

---

# Screen Item

- height: 1056
- ItemHeading: text "Item"; x: 120; y: 24; width: 560; height: 28
- ItemInput: text input; x: 120; y: 64; width: 560; height: 66; label: "Item"
  - behaviour MustBeFilledIn
- PriceInput: text input; x: 120; y: 142; width: 560; height: 66; label: "Price"; takes: "number"; from: 0
  - behaviour MustBeFilledIn
- IngredientLabel: text "Ingredient"; x: 120; y: 220; width: 560; height: 24
- IngredientPicker: dropdown; x: 120; y: 248; width: 560; height: 42; shows: ingredients; field: "name"
- AmountInput: text input; x: 120; y: 302; width: 560; height: 66; label: "Amount"; takes: "number"; from: 0
- AddLineButton: button "Add line"; x: 120; y: 380; width: 560; height: 46
- LinesCards: cards; x: 120; y: 438; width: 560; height: 260; shows: recipe; titleField: "ingredient"; bodyField: "amount"; layout: "stack"
- CostToMakeText: text ""; x: 120; y: 710; width: 560; height: 28
- ShareOfPriceText: text ""; x: 120; y: 750; width: 560; height: 28
- PriceWarningText: text ""; x: 120; y: 790; width: 560; height: 28
- SuggestedPriceText: text ""; x: 120; y: 830; width: 560; height: 28
- SaveButton: button "Save"; x: 120; y: 870; width: 560; height: 46
  - behaviour ChecksForm; within: screen
- RemoveButton: button "Remove"; x: 120; y: 928; width: 560; height: 46
- BackButton: button "Back"; x: 120; y: 986; width: 560; height: 46

// Starts the form with the item chosen on Menu, or empty for a new item
## Screen starts
### chosenMenu == -1
- oldItem = ""
- ItemInput.text = ""
- PriceInput.text = ""
### Else
- oldItem = menu[chosenMenu].item
- ItemInput.text = menu[chosenMenu].item
- PriceInput.text = str(menu[chosenMenu].price)

// Every tick: works out the costs for the item as typed, so they stay up to date
## Always
- itemCost = CostOf(ItemInput.text)
- itemShare = ShareOf(itemCost, PriceInput.value)
- CostToMakeText.text = "Cost to make: {asMoney(itemCost)}"
- ShareOfPriceText.text = "Share of price: {itemShare}%"
- Filter LinesCards by "item" == ItemInput.text
### itemShare > maxShare
- PriceWarningText.text = "Price warning: Over {maxShare}%"
- SuggestedPriceText.text = "Suggested price: {asMoney(ceil(round(itemCost / 0.30, 2)))}"
### Else
- PriceWarningText.text = "Price warning: OK"
- SuggestedPriceText.text = ""

// Adds a line to the recipe when the item has a name and the amount is over 0
## AddLineButton clicked
### ItemInput.text != "" and AmountInput.value > 0
- Add row to recipe: item = ItemInput.text, ingredient = IngredientPicker.value, amount = AmountInput.value
- AmountInput.text = ""
### Else
- Toast "Type an item name and an amount first."

// Tapping a line takes it out of the recipe
## LinesCards.item clicked
- Remove recipe[indexOf(recipe, LinesCards.clickedItem)]

// Saves the item to the menu once the form passes, renaming its recipe lines if the name changed
## SaveButton clicked
### SaveButton.ChecksForm.passed == true
#### For each row in recipe where row.item == oldItem
- recipe[index].item = ItemInput.text
#### chosenMenu == -1
- Add row to menu: item = ItemInput.text, price = PriceInput.value
- Go to Menu
#### Else
- menu[chosenMenu].item = ItemInput.text
- menu[chosenMenu].price = PriceInput.value
- Go to Menu

// Removes the item from the menu and from its recipe, then goes back to Menu
## RemoveButton clicked
- Remove rows from recipe where row.item == oldItem
- Remove rows from recipe where row.item == ItemInput.text
### chosenMenu != -1
- Remove menu[chosenMenu]
### Always
- Go to Menu

## BackButton clicked
- Go to Menu

---

# Screen Ingredients

- IngredientsHeading: text "Ingredients"; x: 120; y: 24; width: 560; height: 28
- IngredientsCards: cards; x: 120; y: 64; width: 560; height: 260; shows: ingredients; titleField: "name"; bodyField: "costEach"; layout: "stack"
- NewIngredientButton: button "New ingredient"; x: 120; y: 336; width: 560; height: 46
- BackButton2: button "Back"; x: 120; y: 394; width: 560; height: 46

// Tapping an ingredient remembers its place, then opens it
## IngredientsCards.item clicked
- chosenIngredient = indexOf(ingredients, IngredientsCards.clickedItem)
- Go to Ingredient

// New ingredient: nothing chosen yet
## NewIngredientButton clicked
- chosenIngredient = -1
- Go to Ingredient

## BackButton2 clicked
- Go to Menu

---

# Screen Ingredient

- IngredientHeading: text "Ingredient"; x: 120; y: 24; width: 560; height: 28
- NameInput: text input; x: 120; y: 64; width: 560; height: 66; label: "Name"
  - behaviour MustBeFilledIn
- CostEachInput: text input; x: 120; y: 142; width: 560; height: 66; label: "Cost each"; takes: "number"; from: 0
  - behaviour MustBeFilledIn
- SaveButton2: button "Save"; x: 120; y: 220; width: 560; height: 46
  - behaviour ChecksForm; within: screen
- RemoveButton2: button "Remove"; x: 120; y: 278; width: 560; height: 46
- BackButton3: button "Back"; x: 120; y: 336; width: 560; height: 46

// Fills the form with the chosen ingredient, or empty for a new one
## Screen starts
### chosenIngredient == -1
- openedIngredient = ""
- NameInput.text = ""
- CostEachInput.text = ""
### Else
- openedIngredient = ingredients[chosenIngredient].name
- NameInput.text = ingredients[chosenIngredient].name
- CostEachInput.text = str(ingredients[chosenIngredient].costEach)

// Saves the ingredient once the form passes, renaming it in recipe lines if the name changed
## SaveButton2 clicked
### SaveButton2.ChecksForm.passed == true
#### For each row in recipe where row.ingredient == openedIngredient
- recipe[index].ingredient = NameInput.text
#### chosenIngredient == -1
- Add row to ingredients: name = NameInput.text, costEach = CostEachInput.value
- Go to Ingredients
#### Else
- ingredients[chosenIngredient].name = NameInput.text
- ingredients[chosenIngredient].costEach = CostEachInput.value
- Go to Ingredients

// Removes the ingredient from the list, then goes back to Ingredients
## RemoveButton2 clicked
### chosenIngredient != -1
- Remove ingredients[chosenIngredient]
### Always
- Go to Ingredients

## BackButton3 clicked
- Go to Ingredients
```

Missing from App Builder:
- A whole-dollar money format: asMoney shows cents, so Suggested price reads $4.00 where the plan says $4.
- Clean-up of unsaved lines: lines added to a new item go into the recipe straight away, so leaving with Back keeps them. Nothing removes them.
- Renaming a new item after adding its lines: the lines keep the name they were added under.
- Removing an ingredient: its recipe lines stay and count as $0, since the plan only removes it from ingredients.
