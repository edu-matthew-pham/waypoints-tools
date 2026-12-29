**Logic overview**

- Opening Menu, Item or Ingredients, and changing a recipe, works out every cost again from the saved prices and amounts. Typing in Sell price updates the share, the 30% check and the price to charge straight away.
- Tapping an item or ingredient opens it, and the New buttons open blank boxes. Put in item saves the item and then the ingredient. Putting in an ingredient that is already there replaces its amount.
- Saving needs a name that isn't already used and a price above 0. Renaming carries through to recipes, and Delete item or Remove ingredient also removes the matching recipe rows.
- I added columns for worked-out costs and the words shown, variables for what is open, a cost line on each ingredient card, and short messages. A sell price that is OK shows "your price is fine" as the price to charge.
- Your two price walk-throughs each start from a $14 sell price. If you save $17 in the first and then do the second, Avocado toast shows 32.9% instead of 40.0% (still over 30%, still $19 to charge).

Prompt: App Builder 2.70.0

```markdown
# App Cafe menu costs

- event text: 3
- table ingredients: ingredient, priceEach (number), priceText (remembered)

  | ingredient | priceEach | priceText |
  |---|---|---|
  | Avocado | 2.5 | |
  | Bread slice | 0.5 | |
  | Feta serve | 1.6 | |
  | Egg | 0.6 | |

- table items: item, sellPrice (number), cost (number), sellText, costText, shareText, checkText (remembered)

  | item | sellPrice | cost | sellText | costText | shareText | checkText |
  |---|---|---|---|---|---|---|
  | Avocado toast | 14 | | | | | |
  | Eggs on toast | 12 | | | | | |

- table recipes: item, ingredient, howMany (number), lineCost (number), costText, onScreen (remembered)

  | item | ingredient | howMany | lineCost | costText | onScreen |
  |---|---|---|---|---|---|
  | Avocado toast | Avocado | 1 | | | |
  | Avocado toast | Bread slice | 2 | | | |
  | Avocado toast | Feta serve | 1 | | | |
  | Eggs on toast | Egg | 2 | | | |
  | Eggs on toast | Bread slice | 2 | | | |

- variable currentItem = ""
- variable currentIngredient = ""
- variable currentCost = 0
- variable itemPlace = 0
- variable itemName = ""
- variable itemPrice = 0
- variable itemCost = 0
- variable linePlace = 0
- variable lineName = ""
- variable lineHowMany = 0
- variable shareTenths = 0
- variable isNameTaken = false
- variable isItemSaved = false
- variable isInRecipe = false
- variable usedInWords = ""
- list usedInItems = []

---

# Function WorkOutCosts()

// Price words for the ingredient cards
## For each row in ingredients
- ingredients[index].priceText = "{asMoney(row.priceEach)} each"

// Cost of each recipe line: price each times how many
## For each row in recipes
- linePlace = index
- lineName = row.ingredient
- lineHowMany = row.howMany

### For each row in ingredients where row.ingredient == lineName
- recipes[linePlace].lineCost = lineHowMany * row.priceEach
- recipes[linePlace].costText = asMoney(lineHowMany * row.priceEach)

// Total each item and check it against 30% of its sell price
## For each row in items
- itemPlace = index
- itemName = row.item
- itemPrice = row.sellPrice
- itemCost = 0

### For each row in recipes where row.item == itemName
- itemCost += row.lineCost

### Always
- items[itemPlace].cost = itemCost
- items[itemPlace].sellText = asMoney(itemPrice)
- items[itemPlace].costText = asMoney(itemCost)

### itemCost > 0 and itemPrice > 0
- shareTenths = round(itemCost / itemPrice * 1000)
- items[itemPlace].shareText = "{floor(shareTenths / 10)}.{shareTenths - floor(shareTenths / 10) * 10}%"

#### round(itemCost - itemPrice * 0.3, 6) > 0
- items[itemPlace].checkText = "Over 30%"

#### Else
- items[itemPlace].checkText = "OK"

### Else
- items[itemPlace].shareText = "not known yet"
- items[itemPlace].checkText = "Add ingredients and a price"

---

# Function ShowItem()

// Mark which recipe lines belong to the open item, and add them up
## Always
- currentCost = 0

## For each row in recipes
- recipes[index].onScreen = if(row.item == currentItem, "yes", "no")

## For each row in recipes where row.item == currentItem
- currentCost += row.lineCost

## Always
- CostToMakeText.text = "Cost to make: {asMoney(currentCost)}"

// Answers use the sell price in the box, even before it is saved
## SellPriceInput.value > 0 and currentCost > 0
- shareTenths = round(currentCost / SellPriceInput.value * 1000)
- ShareOfPriceText.text = "Share of price: {floor(shareTenths / 10)}.{shareTenths - floor(shareTenths / 10) * 10}%"

### round(currentCost - SellPriceInput.value * 0.3, 6) > 0
- Over30Text.text = "30% check: Over 30%"
- PriceToChargeText.text = "Price to charge: {asMoney(ceil(round(currentCost / 0.3, 6)))}"

### Else
- Over30Text.text = "30% check: OK"
- PriceToChargeText.text = "Price to charge: your price is fine"

## SellPriceInput.value <= 0 or currentCost <= 0
- ShareOfPriceText.text = "Share of price: not known yet"
- Over30Text.text = "30% check: add ingredients and a price"
- PriceToChargeText.text = "Price to charge: not known yet"

---

# Function SaveCurrentItem()

// Save the open item only if its name is free and its price makes sense
## Always
- isItemSaved = false
- isNameTaken = false

## For each row in items where lower(row.item) == lower(ItemInput.text)
### row.item != currentItem
- isNameTaken = true

## isNameTaken == true
- Toast "There is already an item with that name."

## SellPriceInput.value <= 0
- Toast "Enter a sell price above 0."

## isNameTaken == false and SellPriceInput.value > 0
### currentItem == ""
- Add row to items: item = ItemInput.text, sellPrice = SellPriceInput.value

### Else
#### For each row in items where row.item == currentItem
- items[index].sellPrice = SellPriceInput.value
- items[index].item = ItemInput.text

#### For each row in recipes where row.item == currentItem
- recipes[index].item = ItemInput.text

### Always
- currentItem = ItemInput.text
- isItemSaved = true

---

# Screen Menu

- MenuHeading: text "Menu"; x: 120; y: 24; width: 560; height: 28
- MenuCostsCards: cards; x: 120; y: 64; width: 560; height: 340; shows: items; layout: "stack"
- MenuItemText: text "{row.item}"; x: 12; y: 12; width: 400; height: 24; in: MenuCostsCards
- MenuSellText: text "Sell price: {row.sellText}"; x: 12; y: 40; width: 400; height: 24; in: MenuCostsCards
- MenuCostText: text "Cost to make: {row.costText}"; x: 12; y: 68; width: 400; height: 24; in: MenuCostsCards
- MenuShareText: text "Share of price: {row.shareText}"; x: 12; y: 96; width: 400; height: 24; in: MenuCostsCards
- MenuCheckText: text "30% check: {row.checkText}"; x: 12; y: 124; width: 400; height: 24; in: MenuCostsCards
- NewItemButton: button "New item"; x: 120; y: 416; width: 560; height: 46
- IngredientsButton: button "Ingredients"; x: 120; y: 474; width: 560; height: 46

// Bring every cost up to date
## Screen starts
- WorkOutCosts()

// Open the tapped item, or a blank one
## MenuCostsCards.item clicked
- currentItem = MenuCostsCards.clickedItem.item
- Go to Item

## NewItemButton clicked
- currentItem = ""
- Go to Item

// Manage ingredient prices
## IngredientsButton clicked
- Go to Ingredients

---

# Screen Item

- height: 1136
- ItemHeading: text "Item"; x: 120; y: 24; width: 560; height: 28
- ItemInput: text input; x: 120; y: 64; width: 560; height: 66; label: "Item"
  - behaviour MustBeFilledIn
- SellPriceInput: text input; x: 120; y: 142; width: 560; height: 66; label: "Sell price"; takes: "number"
  - behaviour MustBeFilledIn
- CostToMakeText: text "Cost to make"; x: 120; y: 220; width: 560; height: 28
- ShareOfPriceText: text "Share of price"; x: 120; y: 260; width: 560; height: 28
- Over30Text: text "Over 30%"; x: 120; y: 300; width: 560; height: 28
- PriceToChargeText: text "Price to charge"; x: 120; y: 340; width: 560; height: 28
- ItemIngredientsCards: cards; x: 120; y: 380; width: 560; height: 340; shows: recipes; titleField: "ingredient"; bodyField: "howMany"; layout: "stack"
- IngredientLabel: text "Ingredient"; x: 120; y: 732; width: 560; height: 24
- IngredientPicker: dropdown; x: 120; y: 760; width: 560; height: 42; shows: ingredients; field: "ingredient"
- HowManyInput: text input; x: 120; y: 814; width: 560; height: 66; label: "How many"; takes: "number"
- PutInItemButton: button "Put in item"; x: 120; y: 892; width: 560; height: 46
  - behaviour ChecksForm; within: screen
- ItemIngredientsIngredient: text "{row.ingredient}"; x: 12; y: 12; width: 220; height: 24; in: ItemIngredientsCards
- ItemIngredientsHowMany: text "How many: {row.howMany}"; x: 12; y: 44; width: 220; height: 24; in: ItemIngredientsCards
- ItemIngredientsCost: text "Cost: {row.costText}"; x: 12; y: 76; width: 220; height: 24; in: ItemIngredientsCards
- TakeOutButton: button "Take out"; x: 12; y: 108; width: 120; height: 36; in: ItemIngredientsCards
- SaveItemButton: button "Save item"; x: 120; y: 950; width: 560; height: 46
  - behaviour ChecksForm; within: screen
- DeleteItemButton: button "Delete item"; x: 120; y: 1008; width: 560; height: 46
- BackButton: button "Back"; x: 120; y: 1066; width: 560; height: 46

// Fill in the open item and show only its ingredients
## Screen starts
- WorkOutCosts()

### For each row in items where row.item == currentItem
- ItemInput.text = row.item
- SellPriceInput.text = row.sellPrice

### Always
- ShowItem()
- Filter ItemIngredientsCards by "onScreen" == "yes"

// Recheck the answers as the price is typed
## SellPriceInput.text changed
- ShowItem()

// Save the item, then add the ingredient or change its amount
## PutInItemButton clicked
### PutInItemButton.ChecksForm.passed == true
#### HowManyInput.value <= 0 or IngredientPicker.value == ""
- Toast "Choose an ingredient and enter how many, above 0."

#### Else
- SaveCurrentItem()

##### isItemSaved == true
- isInRecipe = false

###### For each row in recipes where row.item == currentItem and row.ingredient == IngredientPicker.value
- recipes[index].howMany = HowManyInput.value
- isInRecipe = true

###### isInRecipe == false
- Add row to recipes: item = currentItem, ingredient = IngredientPicker.value, howMany = HowManyInput.value

###### Always
- WorkOutCosts()
- ShowItem()
- HowManyInput.text = ""

// Take one ingredient out of this item
## TakeOutButton clicked
- Remove recipes[TakeOutButton.index]
- WorkOutCosts()
- ShowItem()

// Save and return to the menu
## SaveItemButton clicked
### SaveItemButton.ChecksForm.passed == true
- SaveCurrentItem()

#### isItemSaved == true
- Go to Menu

// Delete the item and its recipe
## DeleteItemButton clicked
- Remove rows from items where row.item == currentItem
- Remove rows from recipes where row.item == currentItem
- Go to Menu

// Return without saving what is in the boxes
## BackButton clicked
- Go to Menu

---

# Screen Ingredients

- IngredientsHeading: text "Ingredients"; x: 120; y: 24; width: 560; height: 28
- IngredientsCards: cards; x: 120; y: 64; width: 560; height: 260; shows: ingredients; titleField: "ingredient"; bodyField: "priceText"; layout: "stack"
- NewIngredientButton: button "New ingredient"; x: 120; y: 336; width: 560; height: 46
- BackToMenuButton: button "Back to menu"; x: 120; y: 394; width: 560; height: 46

// Show current prices
## Screen starts
- WorkOutCosts()

// Open the tapped ingredient, or a blank one
## IngredientsCards.item clicked
- currentIngredient = IngredientsCards.clickedItem.ingredient
- Go to Ingredient

## NewIngredientButton clicked
- currentIngredient = ""
- Go to Ingredient

// Return to the menu
## BackToMenuButton clicked
- Go to Menu

---

# Screen Ingredient

- IngredientHeading: text "Ingredient"; x: 120; y: 24; width: 560; height: 28
- IngredientNameInput: text input; x: 120; y: 64; width: 560; height: 66; label: "Ingredient name"
  - behaviour MustBeFilledIn
- PriceEachInput: text input; x: 120; y: 142; width: 560; height: 66; label: "Price each"; takes: "number"
  - behaviour MustBeFilledIn
- UsedInText: text "Used in"; x: 120; y: 220; width: 560; height: 28
- SaveIngredientButton: button "Save ingredient"; x: 120; y: 260; width: 560; height: 46
  - behaviour ChecksForm; within: screen
- RemoveIngredientButton: button "Remove ingredient"; x: 120; y: 318; width: 560; height: 46
- CancelButton: button "Cancel"; x: 120; y: 376; width: 560; height: 46

// Fill in the open ingredient and list the items that use it
## Screen starts
- Clear usedInItems
- UsedInText.text = "Used in: nothing yet"

### For each row in ingredients where row.ingredient == currentIngredient
- IngredientNameInput.text = row.ingredient
- PriceEachInput.text = row.priceEach

### For each row in recipes where row.ingredient == currentIngredient
- Add row.item to usedInItems

### count(usedInItems) > 0
- usedInWords = join(usedInItems, ", ")
- UsedInText.text = "Used in: {usedInWords}"

// Save only a free name and a price above 0, and carry a rename into recipes
## SaveIngredientButton clicked
### SaveIngredientButton.ChecksForm.passed == true
- isNameTaken = false

#### For each row in ingredients where lower(row.ingredient) == lower(IngredientNameInput.text)
##### row.ingredient != currentIngredient
- isNameTaken = true

#### isNameTaken == true
- Toast "There is already an ingredient with that name."

#### PriceEachInput.value <= 0
- Toast "Enter a price above 0."

#### isNameTaken == false and PriceEachInput.value > 0
##### currentIngredient == ""
- Add row to ingredients: ingredient = IngredientNameInput.text, priceEach = PriceEachInput.value

##### Else
###### For each row in ingredients where row.ingredient == currentIngredient
- ingredients[index].priceEach = PriceEachInput.value
- ingredients[index].ingredient = IngredientNameInput.text

###### For each row in recipes where row.ingredient == currentIngredient
- recipes[index].ingredient = IngredientNameInput.text

##### Always
- Go to Ingredients

// Remove the ingredient everywhere
## RemoveIngredientButton clicked
- Remove rows from ingredients where row.ingredient == currentIngredient
- Remove rows from recipes where row.ingredient == currentIngredient
- Go to Ingredients

// Leave without saving
## CancelButton clicked
- Go to Ingredients
```

Missing from App Builder:

- Showing a number with a fixed one decimal place (such as 30.0%): I built the words from whole tenths.

