**Logic overview**

- Everything in the plan works. One workaround: asMoney adds cents, so Suggested price is written as whole dollars with a literal $ sign.
- Opening the Menu works out every recipe line (amount times the ingredient's cost each), then each item's cost to make, share of price and price warning, and counts the items over 30%. Tapping an item, or New item, opens Item. Ingredient changes show up the next time Menu opens.
- On Item, typing the name or price, adding a line, or tapping a line updates Cost to make, Share of price, Price warning and Suggested price at once. Suggested price appears only with the warning. Save checks that Item and Price are filled in, then adds the item or updates it and renames its recipe lines. Remove takes it out of the menu and recipe. Ingredient Save and Remove work the same way, with Save checking Name and Cost each.
- Added to make this work: a lineCost column on recipe, and costToMake, shareText and priceWarning columns on menu, which are refreshed when Menu opens. Also the variables openItem, openIngredient, lineItem, itemCost, shareOfPrice, warningWord, suggestedPrice and overCount, and a function ShowItemDetails. Each "How people use it" run starts from the starter data, so the add run leaves Bread roll over 30%.

Prompt: App Builder 2.70.0

```markdown
# App Menu costs

- event text: 3
- size: web
- theme: light
- variable openItem = ""
- variable openIngredient = ""
- variable lineItem = ""
- variable itemCost = 0
- variable shareOfPrice = 0
- variable warningWord = ""
- variable suggestedPrice = 0
- variable overCount = 0
- table ingredients: name, costEach (number) (remembered)

  | name | costEach |
  |---|---|
  | Avocado | 2.5 |
  | Bread slice | 0.5 |

- table recipe: item, ingredient, amount (number), lineCost (number) (remembered)

  | item | ingredient | amount | lineCost |
  |---|---|---|---|
  | Avocado toast | Avocado | 1 | 2.5 |
  | Bread roll | Bread slice | 2 | 1 |

- table menu: item, price (number), costToMake (number), shareText, priceWarning (remembered)

  | item | price | costToMake | shareText | priceWarning |
  |---|---|---|---|---|
  | Avocado toast | 14 | 2.5 | 18% | OK |
  | Bread roll | 3 | 1 | 33% | Over 30% |

---

# Screen Menu

- MenuHeading: text "Menu"; x: 120; y: 24; width: 560; height: 28
- ShareCheckCards: cards; x: 120; y: 64; width: 560; height: 260; shows: menu; titleField: "item"; bodyField: "shareText"; layout: "stack"
- ItemsOver30Text: text "Items over 30%"; x: 120; y: 336; width: 560; height: 28
- NewItemButton: button "New item"; x: 120; y: 376; width: 560; height: 46
- IngredientsButton: button "Ingredients"; x: 120; y: 434; width: 560; height: 46

// Runs each time Menu opens: works out each line's cost, then each item's cost, share and warning, so ingredient price changes show here
## Screen starts
### For each row in recipe
- recipe[index].lineCost = row.amount * sum(filter(ingredients, "name", row.ingredient), "costEach")
### For each row in menu
- menu[index].costToMake = sum(filter(recipe, "item", row.item), "lineCost")
### For each row in menu
- menu[index].shareText = "{if(row.price > 0, round(menu[index].costToMake / row.price * 100), 0)}%"
- menu[index].priceWarning = if(menu[index].costToMake > row.price * 0.3, "Over 30%", "OK")
### Always
- overCount = count(filter(menu, "priceWarning", "Over 30%"))
- ItemsOver30Text.text = "Items over 30%: {overCount}"

// Tapping an item opens it on Item; New item opens a blank one
## ShareCheckCards.item clicked
- openItem = ShareCheckCards.clickedItem.item
- Go to Item

## NewItemButton clicked
- openItem = ""
- Go to Item

// Opens the ingredients list
## IngredientsButton clicked
- Go to Ingredients

---

# Screen Item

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

// Opening Item fills in the chosen item (or a blank one) and its price, then works out its costs
## Screen starts
- ItemInput.text = openItem
- PriceInput.text = ""
### For each row in menu where row.item == openItem
- PriceInput.value = row.price
### Always
- ShowItemDetails()

// Typing a name or price, or changing the lines, works the costs out again at once
## ItemInput.text changed
- ShowItemDetails()

## PriceInput.text changed
- ShowItemDetails()

// Add line puts the chosen ingredient and amount into this item's recipe
## AddLineButton clicked
### ItemInput.text != "" and AmountInput.value > 0
- Add row to recipe: item = ItemInput.text, ingredient = IngredientPicker.value, amount = AmountInput.value, lineCost = AmountInput.value * sum(filter(ingredients, "name", IngredientPicker.value), "costEach")
- AmountInput.text = ""
- ShowItemDetails()
### Else
- Toast "Type an item name and an amount first"

// Tapping a line takes it out of the recipe
## LinesCards.item clicked
- Remove recipe[indexOf(recipe, LinesCards.clickedItem)]
- ShowItemDetails()

// Save, once the name and price are filled in, adds the item to the menu, or updates it and renames its recipe lines
## SaveButton clicked
### SaveButton.ChecksForm.passed == true
#### openItem == ""
- Add row to menu: item = ItemInput.text, price = PriceInput.value, costToMake = 0, shareText = "", priceWarning = "OK"
- Go to Menu
#### Else
##### For each row in menu where row.item == openItem
- menu[index].item = ItemInput.text
- menu[index].price = PriceInput.value
##### For each row in recipe where row.item == openItem
- recipe[index].item = ItemInput.text
##### Always
- Go to Menu

// Remove takes the item out of the menu and its lines out of the recipe
## RemoveButton clicked
- Remove rows from menu where row.item == openItem
- Remove rows from recipe where row.item == openItem
- Go to Menu

// Back leaves without saving
## BackButton clicked
- Go to Menu

---

# Screen Ingredients

- IngredientsHeading: text "Ingredients"; x: 120; y: 24; width: 560; height: 28
- IngredientsCards: cards; x: 120; y: 64; width: 560; height: 260; shows: ingredients; titleField: "name"; bodyField: "costEach"; layout: "stack"
- NewIngredientButton: button "New ingredient"; x: 120; y: 336; width: 560; height: 46
- BackButton2: button "Back"; x: 120; y: 394; width: 560; height: 46

// Tapping an ingredient opens it; New ingredient opens a blank one
## IngredientsCards.item clicked
- openIngredient = IngredientsCards.clickedItem.name
- Go to Ingredient

## NewIngredientButton clicked
- openIngredient = ""
- Go to Ingredient

// Back returns to Menu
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

// Opening Ingredient fills in the chosen ingredient, or a blank one
## Screen starts
- NameInput.text = openIngredient
- CostEachInput.text = ""
### For each row in ingredients where row.name == openIngredient
- CostEachInput.value = row.costEach

// Save, once the name and cost are filled in, adds the ingredient, or updates it and the recipe lines that use it
## SaveButton2 clicked
### SaveButton2.ChecksForm.passed == true
#### openIngredient == ""
- Add row to ingredients: name = NameInput.text, costEach = CostEachInput.value
- Go to Ingredients
#### Else
##### For each row in ingredients where row.name == openIngredient
- ingredients[index].name = NameInput.text
- ingredients[index].costEach = CostEachInput.value
##### For each row in recipe where row.ingredient == openIngredient
- recipe[index].ingredient = NameInput.text
##### Always
- Go to Ingredients

// Remove takes the ingredient off the list
## RemoveButton2 clicked
- Remove rows from ingredients where row.name == openIngredient
- Go to Ingredients

// Back returns to Ingredients without saving
## BackButton3 clicked
- Go to Ingredients

---

// Works out the costs for the item on Item (its lines, cost to make, share of price, warning and suggested price) and shows the lines for it
# Function ShowItemDetails()
- lineItem = if(ItemInput.text == "", "(no item yet)", ItemInput.text)
- Filter LinesCards by "item" == lineItem
- itemCost = sum(filter(recipe, "item", lineItem), "lineCost")
- shareOfPrice = if(PriceInput.value > 0, round(itemCost / PriceInput.value * 100), 0)
- warningWord = if(itemCost > PriceInput.value * 0.3, "Over 30%", "OK")
- suggestedPrice = ceil(itemCost / 0.3)
- CostToMakeText.text = "Cost to make: {asMoney(itemCost)}"
- ShareOfPriceText.text = "Share of price: {shareOfPrice}%"
- PriceWarningText.text = "Price warning: {warningWord}"
- SuggestedPriceText.text = if(warningWord == "Over 30%", "Suggested price: ${suggestedPrice}", "")
```

Missing from App Builder:
- Money in whole dollars: asMoney adds cents, so Suggested price is typed as a literal $ followed by the rounded number.
- Recipe lines typed for a new item stay in the recipe if you press Back or Remove before Save, because nothing in these instructions clears rows for an unsaved item. I left them.
- Removing an ingredient does not remove the recipe lines that use it, since the plan names only the ingredients list, so those lines cost $0 until they are fixed.
