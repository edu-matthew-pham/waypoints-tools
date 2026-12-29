**Logic overview**

- Opening a screen, saving, putting an ingredient in or taking one out recalculates every cost from the saved prices and amounts. The Menu cards show each item's sell price, cost, share and Over 30% or OK, and the Item figures also change as you type a sell price.
- A share over 30% shows Over 30% and a price to charge (cost divided by 0.3, rounded up to the next dollar). Otherwise it shows OK, and exactly 30% counts as OK. The two walkthroughs expect different figures for Avocado toast if run one after the other, because the first saves a $17 sell price.
- **Put in item** saves the item straight away, so it stays even if you then press Back. Putting in an ingredient that's already there replaces its amount. To take one out, tap its card and press **Take out**.
- Renaming an item or ingredient keeps its recipe lines, and two can't share a name. Deleting an item or removing an ingredient also removes its recipe lines.
- I added columns for the worked-out costs and card wording, variables for what's open and for the calculations, a list for Used in, messages, form checks and a line showing which ingredient is chosen.

Prompt: App Builder 2.67.0

```markdown
# App Cafe menu costs

- event text: 3
- variable currentItem = ""
- variable currentIngredient = ""
- variable chosenLine = -1
- variable nameTaken = false
- variable alreadyIn = false
- variable total = 0
- variable loopName = ""
- variable loopPrice = 0
- variable loopIndex = 0
- variable costCents = 0
- variable priceCents = 0
- variable tenths = 0
- variable wholePart = 0
- variable decimalPart = 0
- variable shareText = ""
- variable warningText = ""
- variable chargeText = ""
- variable removeAt = -1
- variable removeTimes = 0
- variable usedText = ""
- list usedNames = []
- table ingredients: ingredient, priceEach (number), priceText (remembered)

  | ingredient | priceEach | priceText |
  |---|---|---|
  | Avocado | 2.5 | Price each: $2.50 |
  | Bread slice | 0.5 | Price each: $0.50 |
  | Feta serve | 1.6 | Price each: $1.60 |
  | Egg | 0.6 | Price each: $0.60 |

- table items: item2, sellPrice (number), costToMake (number), summary (remembered)

  | item2 | sellPrice | costToMake | summary |
  |---|---|---|---|
  | Avocado toast | 14 | 5.1 | Sells $14.00 · Costs $5.10 · Share 36.4% · Over 30% |
  | Eggs on toast | 12 | 2.2 | Sells $12.00 · Costs $2.20 · Share 18.3% · OK |

- table recipes: item2, ingredient, howMany (number), cost (number), summary (remembered)

  | item2 | ingredient | howMany | cost | summary |
  |---|---|---|---|---|
  | Avocado toast | Avocado | 1 | 2.5 | How many: 1 · Cost: $2.50 |
  | Avocado toast | Bread slice | 2 | 1 | How many: 2 · Cost: $1.00 |
  | Avocado toast | Feta serve | 1 | 1.6 | How many: 1 · Cost: $1.60 |
  | Eggs on toast | Egg | 2 | 1.2 | How many: 2 · Cost: $1.20 |
  | Eggs on toast | Bread slice | 2 | 1 | How many: 2 · Cost: $1.00 |

---

# Function WorkOutFigures(cost, price)

// Work in whole cents so that exactly 30% is OK and whole-dollar prices stay as they are
## Always
- costCents = round(cost * 100)
- priceCents = round(price * 100)
- shareText = "-"
- warningText = "-"
- chargeText = "-"

## costCents > 0 and priceCents > 0
- tenths = round(costCents * 1000 / priceCents)
- wholePart = floor(tenths / 10)
- decimalPart = tenths - wholePart * 10
- shareText = "{wholePart}.{decimalPart}%"
- warningText = "OK"
- chargeText = "No change needed"
### costCents * 10 > priceCents * 3
- warningText = "Over 30%"
- chargeText = asMoney(ceil(costCents / 30))

# Function UpdateCosts()

// Price every recipe line from the latest ingredient prices
## For each row in ingredients
- loopName = row.ingredient
- loopPrice = row.priceEach
- ingredients[index].priceText = "Price each: {asMoney(row.priceEach)}"
### For each row in recipes where row.ingredient == loopName
- recipes[index].cost = row.howMany * loopPrice
- recipes[index].summary = "How many: {row.howMany} · Cost: {asMoney(row.howMany * loopPrice)}"

// Add up each menu item and write the words for its card
## For each row in items
- loopName = row.item2
- loopPrice = row.sellPrice
- loopIndex = index
- total = 0
### For each row in recipes where row.item2 == loopName
- total += row.cost
### Always
- WorkOutFigures(cost = total, price = loopPrice)
- items[loopIndex].costToMake = total
- items[loopIndex].summary = "Sells {asMoney(loopPrice)} · Costs {asMoney(total)} · Share {shareText} · {warningText}"

# Function ShowItemFigures()

// Work out the open item using the sell price in the box, saved or not
## Always
- total = 0

## For each row in recipes where row.item2 == currentItem
- total += row.cost

## Always
- WorkOutFigures(cost = total, price = SellPriceInput.value)
- CostToMakeText.text = "Cost to make: {asMoney(total)}"
- ShareOfPriceText.text = "Share of price: {shareText}"
- Over30Text.text = "Over 30%: {warningText}"
- PriceToChargeText.text = "Price to charge: {chargeText}"

# Function ShowItem()

// Show only the open item's ingredients; a new item has none yet
## currentItem == ""
- Hide ItemIngredientsCards

### Else
- Show ItemIngredientsCards
- Filter ItemIngredientsCards by "item2" == currentItem

## Always
- chosenLine = -1
- ChosenLineText.text = "Tap an ingredient above to take it out"
- ShowItemFigures()

# Function StoreItem(newName, newPrice)

// Save the item, refusing a name another item already has
## Always
- nameTaken = false

## For each row in items where lower(row.item2) == lower(newName) and row.item2 != currentItem
- nameTaken = true

## nameTaken == true
- Toast "There is already a menu item with that name."

## nameTaken == false and currentItem == ""
- Add row to items: item2 = newName, sellPrice = newPrice, costToMake = 0, summary = ""
- currentItem = newName

// Update the saved row, and move its recipe lines if it was renamed
## For each row in items where row.item2 == currentItem and nameTaken == false
- items[index].sellPrice = newPrice
- items[index].item2 = newName

## For each row in recipes where row.item2 == currentItem and nameTaken == false
- recipes[index].item2 = newName

## nameTaken == false
- currentItem = newName

# Function RemoveLines(itemName, ingredientName)

// Remove matching recipe lines one at a time so none are skipped
## Always
- removeTimes = count(recipes)

## Repeat removeTimes times
### Always
- removeAt = -1
### For each row in recipes where row.item2 == itemName or row.ingredient == ingredientName
- removeAt = index
### removeAt >= 0
- Remove recipes[removeAt]

---

# Screen Menu

- MenuHeading: text "Menu"; x: 120; y: 24; width: 560; height: 28
- MenuCostsText: text "menu costs"; x: 120; y: 64; width: 560; height: 28
- NewItemButton: button "New item"; x: 120; y: 104; width: 560; height: 46
- IngredientsButton: button "Ingredients"; x: 120; y: 162; width: 560; height: 46
- MenuCards: cards; x: 120; y: 220; width: 560; height: 360; shows: items; titleField: "item2"; bodyField: "summary"; layout: "stack"

// Recalculate so the list is up to date
## Screen starts
- UpdateCosts()

// Open an existing item, a new one, or the ingredients
## MenuCards.item clicked
- currentItem = MenuCards.clickedItem.item2
- Go to Item2

## NewItemButton clicked
- currentItem = ""
- Go to Item2

## IngredientsButton clicked
- Go to Ingredients

---

# Screen Item2

- height: 1190
- ItemHeading: text "Item"; x: 120; y: 24; width: 560; height: 28
- ItemFields: container; x: 120; y: 64; width: 560; height: 190; layout: "column"; gap: 24; padding: 0; align: stretch; scroll: yes
- ItemInput: text input; in: ItemFields; width: 560; height: 66; label: "Item"
  - behaviour MustBeFilledIn
- SellPriceInput: text input; in: ItemFields; width: 560; height: 66; label: "Sell price"; takes: "number"; from: 0.01
  - behaviour MustBeFilledIn
- CostToMakeText: text "Cost to make"; x: 120; y: 266; width: 560; height: 28
- ShareOfPriceText: text "Share of price"; x: 120; y: 298; width: 560; height: 28
- Over30Text: text "Over 30%"; x: 120; y: 330; width: 560; height: 28
- PriceToChargeText: text "Price to charge"; x: 120; y: 362; width: 560; height: 28
- ItemIngredientsCards: cards; x: 120; y: 400; width: 560; height: 260; shows: recipes; titleField: "ingredient"; bodyField: "summary"; layout: "stack"
- ChosenLineText: text ""; x: 120; y: 668; width: 560; height: 28
- IngredientLabel: text "Ingredient"; x: 120; y: 708; width: 560; height: 24
- IngredientPicker: dropdown; x: 120; y: 736; width: 560; height: 42; shows: ingredients; field: "ingredient"
  - behaviour MustBeFilledIn
- HowManyInput: text input; x: 120; y: 804; width: 560; height: 66; label: "How many"; takes: "number"; from: 0.01
  - behaviour MustBeFilledIn
- PutInItemButton: button "Put in item"; x: 120; y: 896; width: 560; height: 46
  - behaviour ChecksForm; within: screen
- TakeOutButton: button "Take out"; x: 120; y: 954; width: 560; height: 46
- SaveItemButton: button "Save item"; x: 120; y: 1012; width: 560; height: 46
  - behaviour ChecksForm; within: ItemFields
- DeleteItemButton: button "Delete item"; x: 120; y: 1070; width: 560; height: 46
- BackButton: button "Back"; x: 120; y: 1128; width: 560; height: 46

// Fill the boxes from the chosen item and show its figures
## Screen starts
- UpdateCosts()
### For each row in items where row.item2 == currentItem
- ItemInput.text = row.item2
- SellPriceInput.text = "{row.sellPrice}"
### Always
- ShowItem()

// Update the figures as the price is typed
## SellPriceInput.text changed
- ShowItemFigures()

// Remember which ingredient line was tapped, then take it out
## ItemIngredientsCards.item clicked
- chosenLine = indexOf(recipes, ItemIngredientsCards.clickedItem)
- ChosenLineText.text = "Chosen: {ItemIngredientsCards.clickedItem.ingredient}"

## TakeOutButton clicked
### chosenLine >= 0
- Remove recipes[chosenLine]
- UpdateCosts()
- ShowItem()
### Else
- Toast "Tap an ingredient in the list first, then press Take out."

// Save the item and add the ingredient, or change its amount
## PutInItemButton clicked
### PutInItemButton.ChecksForm.passed == true
- StoreItem(newName = ItemInput.text, newPrice = SellPriceInput.value)
#### nameTaken == false
- alreadyIn = false
##### For each row in recipes where row.item2 == currentItem and row.ingredient == IngredientPicker.value
- recipes[index].howMany = HowManyInput.value
- alreadyIn = true
##### alreadyIn == false
- Add row to recipes: item2 = currentItem, ingredient = IngredientPicker.value, howMany = HowManyInput.value, cost = 0, summary = ""
##### Always
- IngredientPicker.value = ""
- HowManyInput.text = ""
- UpdateCosts()
- ShowItem()

// Save, delete or leave the item
## SaveItemButton clicked
### SaveItemButton.ChecksForm.passed == true
- StoreItem(newName = ItemInput.text, newPrice = SellPriceInput.value)
#### nameTaken == false
- UpdateCosts()
- Go to Menu

## DeleteItemButton clicked
- RemoveLines(itemName = currentItem, ingredientName = "")
- removeAt = -1
### For each row in items where row.item2 == currentItem
- removeAt = index
### removeAt >= 0
- Remove items[removeAt]
### Always
- Go to Menu

## BackButton clicked
- Go to Menu

---

# Screen Ingredients

- IngredientsHeading: text "Ingredients"; x: 120; y: 24; width: 560; height: 28
- IngredientsCards: cards; x: 120; y: 64; width: 560; height: 260; shows: ingredients; titleField: "ingredient"; bodyField: "priceText"; layout: "stack"
- NewIngredientButton: button "New ingredient"; x: 120; y: 336; width: 560; height: 46
- BackToMenuButton: button "Back to menu"; x: 120; y: 394; width: 560; height: 46

// Show the latest prices
## Screen starts
- UpdateCosts()

// Open an existing ingredient or a new one, or go back
## IngredientsCards.item clicked
- currentIngredient = IngredientsCards.clickedItem.ingredient
- Go to Ingredient

## NewIngredientButton clicked
- currentIngredient = ""
- Go to Ingredient

## BackToMenuButton clicked
- Go to Menu

---

# Screen Ingredient

- IngredientHeading: text "Ingredient"; x: 120; y: 24; width: 560; height: 28
- IngredientNameInput: text input; x: 120; y: 64; width: 560; height: 66; label: "Ingredient name"
  - behaviour MustBeFilledIn
- PriceEachInput: text input; x: 120; y: 160; width: 560; height: 66; label: "Price each"; takes: "number"; from: 0
  - behaviour MustBeFilledIn
- UsedInText: text "Used in"; x: 120; y: 256; width: 560; height: 56
- SaveIngredientButton: button "Save ingredient"; x: 120; y: 324; width: 560; height: 46
  - behaviour ChecksForm; within: screen
- RemoveIngredientButton: button "Remove ingredient"; x: 120; y: 382; width: 560; height: 46
- CancelButton: button "Cancel"; x: 120; y: 440; width: 560; height: 46

// Fill the boxes and list the menu items that use this ingredient
## Screen starts
- Clear usedNames
### For each row in ingredients where row.ingredient == currentIngredient
- IngredientNameInput.text = row.ingredient
- PriceEachInput.text = "{row.priceEach}"
### For each row in recipes where row.ingredient == currentIngredient
- Add row.item2 to usedNames
### count(usedNames) == 0
- UsedInText.text = "Used in: nothing yet"
### Else
- usedText = join(usedNames, ", ")
- UsedInText.text = "Used in: {usedText}"

// Save under a name no other ingredient has, keeping recipes linked
## SaveIngredientButton clicked
### SaveIngredientButton.ChecksForm.passed == true
- nameTaken = false
#### For each row in ingredients where lower(row.ingredient) == lower(IngredientNameInput.text) and row.ingredient != currentIngredient
- nameTaken = true
#### nameTaken == true
- Toast "There is already an ingredient with that name."
#### Else
##### currentIngredient == ""
- Add row to ingredients: ingredient = IngredientNameInput.text, priceEach = PriceEachInput.value, priceText = ""
##### Else
###### For each row in ingredients where row.ingredient == currentIngredient
- ingredients[index].priceEach = PriceEachInput.value
- ingredients[index].ingredient = IngredientNameInput.text
###### For each row in recipes where row.ingredient == currentIngredient
- recipes[index].ingredient = IngredientNameInput.text
##### Always
- UpdateCosts()
- Go to Ingredients

// Remove the ingredient everywhere, or leave without saving
## RemoveIngredientButton clicked
- RemoveLines(itemName = "", ingredientName = currentIngredient)
- removeAt = -1
### For each row in ingredients where row.ingredient == currentIngredient
- removeAt = index
### removeAt >= 0
- Remove ingredients[removeAt]
### Always
- UpdateCosts()
- Go to Ingredients

## CancelButton clicked
- Go to Ingredients
```

Missing from App Builder:
- A way to show a fixed number of decimal places, such as 30.0%: built it from the whole and decimal digits.
- A way to show money without cents, such as $17: used the usual money format, which may show $17.00.
- An action that removes every matching row: repeated a search and removed one row each time.

