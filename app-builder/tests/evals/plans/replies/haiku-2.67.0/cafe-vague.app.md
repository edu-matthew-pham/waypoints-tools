**Logic overview**

- Everything in the plan is built, so nothing was left out. The data stays in this one browser.
- Opening Menu, and coming back to it, works out each recipe line's cost (amount times the ingredient's cost each, kept in a new `lineCost` column), then each item's share of its price. It fills Share check and the "Items over 30%" count. Tapping a share row opens that item on Item.
- On Item, the Cost to make, Share of price, Price warning and Suggested price lines are recalculated every tick, so typing a price, adding or tapping a line, or changing the name updates them at once. Suggested price shows only when the share is over 30%. Save (after its boxes are checked) updates the price or adds the item to the menu. Remove takes out the item, its recipe lines and its menu row.
- On Ingredients, Save updates the cost of an existing name or adds a new one. Remove is refused, with a message, while a recipe still uses that ingredient.
- Added beyond the plan: the `lineCost` column on recipe; two temporary tables, `shares` (for Share check) and `keptLines` (to rebuild the recipe when a line set is removed); and variables `editItem`, `editIngredient`, `costToMake`, `sharePct`, `overCount`, `itemFound`, `nameFound` and `lineNo`. Share check is a table, so it can show both item and share.

Prompt: App Builder 2.67.0

```markdown
# App Menu costs

- event text: 3
- size: web
- theme: light
- variable editItem = ""
- variable editIngredient = ""
- variable costToMake = 0
- variable sharePct = 0
- variable overCount = 0
- variable itemFound = false
- variable nameFound = false
- variable lineNo = 0
- table ingredients: name, costEach (number) (remembered)

  | name | costEach |
  |---|---|
  | Avocado | 2.5 |
  | Bread slice | 0.5 |

- table recipe: item2, ingredient, amount (number), lineCost (number) (remembered)

  | item2 | ingredient | amount | lineCost |
  |---|---|---|---|
  | Avocado toast | Avocado | 1 | 2.5 |
  | Bread roll | Bread slice | 2 | 1 |

- table menu: item2, price (number) (remembered)

  | item2 | price |
  |---|---|
  | Avocado toast | 14 |
  | Bread roll | 3 |

- table shares: item2, percent (number), share
- table keptLines: item2, ingredient, amount (number)

---

# Screen Menu

- MenuHeading: text "Menu"; x: 120; y: 24; width: 560; height: 28
- ShareCheckText: text "Share check"; x: 120; y: 64; width: 560; height: 28
- ItemsOver30Text: text "Items over 30%"; x: 120; y: 104; width: 560; height: 28
- ShareCheckTable: table; x: 120; y: 144; width: 560; height: 200; shows: shares; columns: "item2, share"
- NewItemButton: button "New item"; x: 120; y: 352; width: 560; height: 46
- IngredientsButton: button "Ingredients"; x: 120; y: 410; width: 560; height: 46

// Work out each line's cost, then each item's share and the over-30% count, whenever the menu opens
## Screen starts
### For each row in recipe
- recipe[index].lineCost = row.amount * sum(filter(ingredients, "name", row.ingredient), "costEach")
### Always
- Clear shares
- overCount = 0
### For each row in menu
- Add row to shares: item2 = row.item2, percent = if(row.price > 0, sum(filter(recipe, "item2", row.item2), "lineCost") * 100 / row.price, 0)
### For each row in shares
- shares[index].share = "{round(row.percent)}%"
#### row.percent > 30
- overCount += 1
### Always
- ItemsOver30Text.text = "Items over 30%: {overCount}"

// Tapping a share row opens that item on the Item screen
## ShareCheckTable clicked
- editItem = ShareCheckTable.clickedItem.item2
- Go to Item2

// New item opens an empty Item screen
## NewItemButton clicked
- editItem = ""
- Go to Item2

## IngredientsButton clicked
- Go to Ingredients

---

# Screen Item2

- height: 1056
- ItemHeading: text "Item"; x: 120; y: 24; width: 560; height: 28
- ItemInput: text input; x: 120; y: 64; width: 560; height: 66; label: "Item"
  - behaviour MustBeFilledIn
- PriceInput: text input; x: 120; y: 142; width: 560; height: 66; label: "Price"; takes: "number"
  - behaviour MustBeFilledIn
- IngredientLabel: text "Ingredient"; x: 120; y: 220; width: 560; height: 24
- IngredientPicker: dropdown; x: 120; y: 248; width: 560; height: 42; shows: ingredients; field: "name"
- AmountInput: text input; x: 120; y: 302; width: 560; height: 66; label: "Amount"; takes: "number"
- AddLineButton: button "Add line"; x: 120; y: 380; width: 560; height: 46
- LinesCards: cards; x: 120; y: 438; width: 560; height: 260; shows: recipe; titleField: "ingredient"; bodyField: "amount"; layout: "stack"
- CostToMakeText: text "Cost to make"; x: 120; y: 710; width: 560; height: 28
- ShareOfPriceText: text "Share of price"; x: 120; y: 750; width: 560; height: 28
- PriceWarningText: text "Price warning"; x: 120; y: 790; width: 560; height: 28
- SuggestedPriceText: text "Suggested price"; x: 120; y: 830; width: 560; height: 28
- SaveButton: button "Save"; x: 120; y: 870; width: 560; height: 46
  - behaviour ChecksForm; within: screen
- RemoveButton: button "Remove"; x: 120; y: 928; width: 560; height: 46
- BackButton: button "Back"; x: 120; y: 986; width: 560; height: 46

// Start with the chosen item in the boxes, and show only its lines
## Screen starts
- ItemInput.text = editItem
- PriceInput.text = ""
- Filter LinesCards by "item2" == ItemInput.text
### For each row in menu where row.item2 == editItem
- PriceInput.text = str(row.price)

// Keep the costs and warning up to date on every tick
## Always
### For each row in recipe
- recipe[index].lineCost = row.amount * sum(filter(ingredients, "name", row.ingredient), "costEach")
### Always
- costToMake = sum(filter(recipe, "item2", ItemInput.text), "lineCost")
- sharePct = if(PriceInput.value > 0, costToMake * 100 / PriceInput.value, 0)
- CostToMakeText.text = "Cost to make: {asMoney(costToMake)}"
- ShareOfPriceText.text = "Share of price: {round(sharePct)}%"
- PriceWarningText.text = "Price warning: OK"
- Hide SuggestedPriceText
### sharePct > 30
- PriceWarningText.text = "Price warning: Over 30%"
- SuggestedPriceText.text = "Suggested price: {asMoney(ceil(costToMake / 0.3))}"
- Show SuggestedPriceText

// Typing a different item name shows that item's lines
## ItemInput.text changed
- Filter LinesCards by "item2" == ItemInput.text

// Add a line to the recipe, or say what is missing
## AddLineButton clicked
### ItemInput.text != "" and AmountInput.value > 0
- Add row to recipe: item2 = ItemInput.text, ingredient = IngredientPicker.value, amount = AmountInput.value
- AmountInput.text = ""
### Else
- Toast "Type an item name and an amount first."

// Tapping a line takes it out of the recipe
## LinesCards.item clicked
- lineNo = indexOf(recipe, LinesCards.clickedItem)
- Remove recipe[lineNo]

// Save the item and its price to the menu, once the boxes are checked
## SaveButton clicked
### SaveButton.ChecksForm.passed == true
- itemFound = false
#### For each row in menu where row.item2 == ItemInput.text
- menu[index].price = PriceInput.value
- itemFound = true
#### itemFound == false
- Add row to menu: item2 = ItemInput.text, price = PriceInput.value
#### Always
- Go to Menu

// Remove the item, its recipe lines and its menu row, then go back to the menu
## RemoveButton clicked
- Clear keptLines
### For each row in recipe where row.item2 != ItemInput.text
- Add row to keptLines: item2 = row.item2, ingredient = row.ingredient, amount = row.amount
### Always
- Clear recipe
### For each row in keptLines
- Add row to recipe: item2 = row.item2, ingredient = row.ingredient, amount = row.amount
### For each row in menu where row.item2 == ItemInput.text
- Remove menu[index]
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

// Open an ingredient for editing, or a new one
## IngredientsCards.item clicked
- editIngredient = IngredientsCards.clickedItem.name
- Go to Ingredient

## NewIngredientButton clicked
- editIngredient = ""
- Go to Ingredient

## BackButton2 clicked
- Go to Menu

---

# Screen Ingredient

- IngredientHeading: text "Ingredient"; x: 120; y: 24; width: 560; height: 28
- NameInput: text input; x: 120; y: 64; width: 560; height: 66; label: "Name"
  - behaviour MustBeFilledIn
- CostEachInput: text input; x: 120; y: 142; width: 560; height: 66; label: "Cost each"; takes: "number"
  - behaviour MustBeFilledIn
- SaveButton2: button "Save"; x: 120; y: 220; width: 560; height: 46
  - behaviour ChecksForm; within: screen
- RemoveButton2: button "Remove"; x: 120; y: 278; width: 560; height: 46
- BackButton3: button "Back"; x: 120; y: 336; width: 560; height: 46

// Fill the boxes with the ingredient being edited
## Screen starts
- NameInput.text = editIngredient
- CostEachInput.text = ""
### For each row in ingredients where row.name == editIngredient
- CostEachInput.text = str(row.costEach)

// Save the ingredient: change the cost if the name is there, otherwise add it
## SaveButton2 clicked
### SaveButton2.ChecksForm.passed == true
- nameFound = false
#### For each row in ingredients where row.name == NameInput.text
- ingredients[index].costEach = CostEachInput.value
- nameFound = true
#### nameFound == false
- Add row to ingredients: name = NameInput.text, costEach = CostEachInput.value
#### Always
- Go to Ingredients

// Remove the ingredient if no recipe uses it, otherwise say why not
## RemoveButton2 clicked
### count(filter(recipe, "ingredient", NameInput.text)) == 0
#### For each row in ingredients where row.name == NameInput.text
- Remove ingredients[index]
#### Always
- Go to Ingredients
### Else
- Toast "Remove it from the recipes first."

## BackButton3 clicked
- Go to Ingredients
```

Missing from App Builder:
- A bulk remove of every matching row: there is none, so I copy the rows to keep into keptLines, clear recipe and refill it.
- Looking up one value from another table: there is none, so I sum a filtered table (sum of filter, with the cost field) to get an ingredient's cost.
- A list shows only one field, so Share check is a table showing item and share.
- Money always shows cents, so Suggested price reads $4.00 rather than $4.
- Renaming an item or ingredient is not handled: its name is its key, so a renamed one is added as new and the old one stays.
