**Logic overview**

- Tapping a menu item opens it, and **New item** opens a blank one. Cost to make, share of price, the 30% warning and the price to charge are worked out from your saved ingredients and recipes, and update as you type a sell price or add and take out ingredients.
- **Put in item** saves the item and that ingredient straight away (putting the same ingredient in again changes how many). **Save item** saves the name and sell price, while **Back** leaves without saving changes to those two boxes.
- Saving an ingredient updates every item that uses it. Removing one also takes it out of those items, and renaming an item or ingredient keeps its recipe lines attached.
- Boxes are checked before saving, two items or two ingredients can't share a name, and a dash shows when there isn't a sell price or any cost yet. When an item isn't over 30%, Price to charge says "No change needed".
- I added worked-out columns for cost, share and warning, a few variables to remember what's open, and card layouts showing every detail in your plan. I checked your examples by hand but couldn't run the app.

Prompt: App Builder 2.76.0

```markdown
# App Cafe menu costs

- event text: 3
- variable maxShare = 30
- variable currentItem = ""
- variable currentIngredient = ""
- variable itemCost = 0
- variable itemShare = 0
- variable saved = false
- variable found = false
- variable usedText = ""
- list usedIn = []
- table ingredients: ingredient, priceEach (number) (remembered)

  | ingredient | priceEach |
  |---|---|
  | Avocado | 2.5 |
  | Bread slice | 0.5 |
  | Feta serve | 1.6 |
  | Egg | 0.6 |

- table items: item, sellPrice (number), cost (computed), share (computed), shareText (computed), warning (computed) (remembered)
  - computed share = SharePercent(cost, sellPrice)
  - computed shareText = ShareWords(share)
  - computed warning = WarningWords(share)

  | item | sellPrice |
  |---|---|
  | Avocado toast | 14 |
  | Eggs on toast | 12 |

- table recipes: item, ingredient, howMany (number), cost (computed) (remembered)

  | item | ingredient | howMany |
  |---|---|---|
  | Avocado toast | Avocado | 1 |
  | Avocado toast | Bread slice | 2 |
  | Avocado toast | Feta serve | 1 |
  | Eggs on toast | Egg | 2 |
  | Eggs on toast | Bread slice | 2 |

# Computed recipes.cost

- matches = filter(ingredients, "ingredient", ingredient)
- price = sum(matches, "priceEach")
- Return howMany * price

# Computed items.cost

- lines = filter(recipes, "item", item)
- total = sum(lines, "cost")
- Return round(total, 4)

---

# Function SharePercent(cost, price)

// The share of the sell price, or -1 when it can't be worked out yet
## price > 0 and cost > 0
- Return round(cost * 100 / price, 6)
## Else
- Return -1

---

# Function ShareWords(share)

// Show the share with one decimal place, such as 30.0%
## share < 0
- Return "—"
## Else
### round(share, 1) == floor(round(share, 1))
- Return "{round(share, 1)}.0%"
### Else
- Return "{round(share, 1)}%"

---

# Function WarningWords(share)

// Warn only when the share is more than the limit
## share < 0
- Return "—"
## Else
### share > maxShare
- Return "Over {maxShare}%"
### Else
- Return "OK"

---

# Function ChargeWords(cost, share)

// Suggest a whole-dollar price when the share is over the limit
## share < 0
- Return "—"
## Else
### share > maxShare
- Return join(split(asMoney(ceil(round(cost * 100 / maxShare, 6))), ".00"), "")
### Else
- Return "No change needed"

---

# Function ShowResults()

// Work out the open item from its saved ingredients and the typed sell price
## currentItem == ""
- itemCost = 0
## Else
- itemCost = sum(filter(recipes, "item", currentItem), "cost")
## Always
- itemShare = SharePercent(itemCost, SellPriceInput.value)
- CostToMakeText.text = "Cost to make: {asMoney(itemCost)}"
- ShareOfPriceText.text = "Share of price: {ShareWords(itemShare)}"
- Over30Text.text = "Over {maxShare}%: {WarningWords(itemShare)}"
- PriceToChargeText.text = "Price to charge: {ChargeWords(itemCost, itemShare)}"

---

# Function ShowRecipeLines()

// Show only the open item's ingredients, and none for a new item
## currentItem == ""
- Hide ItemIngredientsCards
## Else
- Show ItemIngredientsCards
- Filter ItemIngredientsCards by "item" == currentItem

---

# Function SaveItemDetails()

// Save the name and sell price, keeping recipe lines attached after a rename
## ItemInput.text != currentItem and count(filter(items, "item", ItemInput.text)) > 0
- saved = false
- Toast "There's already a menu item with that name."
## Else
- saved = true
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

---

# Screen Menu

- MenuHeading: text "Menu"; x: 120; y: 24; width: 560; height: 28
- MenuCostsCards: cards; x: 120; y: 64; width: 560; height: 400; shows: items; layout: "stack"
- MenuCostsName: text "{row.item}"; width: 500; height: 24; in: MenuCostsCards
- MenuCostsPrice: text "Sell price: {asMoney(row.sellPrice)}"; width: 500; height: 24; in: MenuCostsCards
- MenuCostsCost: text "Cost to make: {asMoney(row.cost)}"; width: 500; height: 24; in: MenuCostsCards
- MenuCostsShare: text "Share of price: {row.shareText}"; width: 500; height: 24; in: MenuCostsCards
- MenuCostsWarning: text "Over {maxShare}%: {row.warning}"; width: 500; height: 24; in: MenuCostsCards
- NewItemButton: button "New item"; x: 120; y: 476; width: 560; height: 46
- IngredientsButton: button "Ingredients"; x: 120; y: 534; width: 560; height: 46

// Remember which item was tapped, then open it
## MenuCostsCards.item clicked
- currentItem = MenuCostsCards.clickedItem.item
- Go to Item

// Open a blank item
## NewItemButton clicked
- currentItem = ""
- Go to Item

// See and change ingredient prices
## IngredientsButton clicked
- Go to Ingredients

---

# Screen Item

- height: 1056
- ItemHeading: text "Item"; x: 120; y: 24; width: 560; height: 28
- ItemForm: container; x: 120; y: 64; width: 560; height: 144; layout: "column"; gap: 12; padding: 0; align: stretch; scroll: yes
- ItemInput: text input; width: 560; height: 66; label: "Item"; in: ItemForm
  - behaviour MustBeFilledIn
- SellPriceInput: text input; width: 560; height: 66; label: "Sell price"; takes: "number"; from: 0.01; in: ItemForm
  - behaviour MustBeFilledIn
- CostToMakeText: text "Cost to make"; x: 120; y: 220; width: 560; height: 28
- ShareOfPriceText: text "Share of price"; x: 120; y: 260; width: 560; height: 28
- Over30Text: text "Over 30%"; x: 120; y: 300; width: 560; height: 28
- PriceToChargeText: text "Price to charge"; x: 120; y: 340; width: 560; height: 28
- ItemIngredientsCards: cards; x: 120; y: 380; width: 560; height: 260; shows: recipes; layout: "stack"
- IngredientLabel: text "Ingredient"; x: 120; y: 652; width: 560; height: 24
- IngredientPicker: dropdown; x: 120; y: 680; width: 560; height: 42; shows: ingredients; field: "ingredient"
  - behaviour MustBeFilledIn
- HowManyInput: text input; x: 120; y: 734; width: 560; height: 66; label: "How many"; takes: "number"; from: 0.01
  - behaviour MustBeFilledIn
- PutInItemButton: button "Put in item"; x: 120; y: 812; width: 560; height: 46
  - behaviour ChecksForm; within: screen
- ItemIngredientsIngredient: text "{row.ingredient}"; x: 12; y: 12; width: 220; height: 24; in: ItemIngredientsCards
- ItemIngredientsHowMany: text "How many: {row.howMany}"; x: 12; y: 44; width: 220; height: 24; in: ItemIngredientsCards
- ItemIngredientsCost: text "Cost: {asMoney(row.cost)}"; x: 12; y: 76; width: 220; height: 24; in: ItemIngredientsCards
- TakeOutButton: button "Take out"; x: 12; y: 108; width: 120; height: 36; in: ItemIngredientsCards
- SaveItemButton: button "Save item"; x: 120; y: 870; width: 560; height: 46
  - behaviour ChecksForm; within: ItemForm
- DeleteItemButton: button "Delete item"; x: 120; y: 928; width: 560; height: 46
- BackButton: button "Back"; x: 120; y: 986; width: 560; height: 46

// Fill in the open item and work out its results
## Screen starts
### For each row in items where row.item == currentItem
- ItemInput.text = row.item
- SellPriceInput.value = row.sellPrice
### Always
- ShowRecipeLines()
- ShowResults()

// Check a new price as it is typed
## SellPriceInput.text changed
- ShowResults()

// Save the item, then add the ingredient or change how many
## PutInItemButton clicked
### PutInItemButton.ChecksForm.passed == true
- SaveItemDetails()
#### saved == true
- found = false
##### For each row in recipes where row.item == currentItem and row.ingredient == IngredientPicker.value
- recipes[index].howMany = HowManyInput.value
- found = true
##### found == false
- Add row to recipes: item = currentItem, ingredient = IngredientPicker.value, howMany = HowManyInput.value
##### Always
- IngredientPicker.value = ""
- HowManyInput.text = ""
- ShowRecipeLines()
- ShowResults()

// Take one ingredient out of this item
## TakeOutButton clicked
- Remove recipes[TakeOutButton.index]
- ShowResults()

// Save the name and price, then return to the menu
## SaveItemButton clicked
### SaveItemButton.ChecksForm.passed == true
- SaveItemDetails()
#### saved == true
- Go to Menu

// Remove the item and its recipe lines
## DeleteItemButton clicked
- Remove rows from recipes where row.item == currentItem
- Remove rows from items where row.item == currentItem
- Go to Menu

// Leave without saving the boxes
## BackButton clicked
- Go to Menu

---

# Screen Ingredients

- IngredientsHeading: text "Ingredients"; x: 120; y: 24; width: 560; height: 28
- IngredientsCards: cards; x: 120; y: 64; width: 560; height: 260; shows: ingredients; layout: "stack"
- IngredientsName: text "{row.ingredient}"; width: 500; height: 24; in: IngredientsCards
- IngredientsPrice: text "Price each: {asMoney(row.priceEach)}"; width: 500; height: 24; in: IngredientsCards
- NewIngredientButton: button "New ingredient"; x: 120; y: 336; width: 560; height: 46
- BackToMenuButton: button "Back to menu"; x: 120; y: 394; width: 560; height: 46

// Remember which ingredient was tapped, then open it
## IngredientsCards.item clicked
- currentIngredient = IngredientsCards.clickedItem.ingredient
- Go to Ingredient

// Open a blank ingredient
## NewIngredientButton clicked
- currentIngredient = ""
- Go to Ingredient

// Return to the menu costs
## BackToMenuButton clicked
- Go to Menu

---

# Screen Ingredient

- IngredientHeading: text "Ingredient"; x: 120; y: 24; width: 560; height: 28
- IngredientNameInput: text input; x: 120; y: 64; width: 560; height: 66; label: "Ingredient name"
  - behaviour MustBeFilledIn
- PriceEachInput: text input; x: 120; y: 142; width: 560; height: 66; label: "Price each"; takes: "number"; from: 0
  - behaviour MustBeFilledIn
- UsedInText: text "Used in"; x: 120; y: 220; width: 560; height: 56
- SaveIngredientButton: button "Save ingredient"; x: 120; y: 288; width: 560; height: 46
  - behaviour ChecksForm; within: screen
- RemoveIngredientButton: button "Remove ingredient"; x: 120; y: 346; width: 560; height: 46
- CancelButton: button "Cancel"; x: 120; y: 404; width: 560; height: 46

// Fill in the ingredient and list the items that use it
## Screen starts
- Clear usedIn
### For each row in ingredients where row.ingredient == currentIngredient
- IngredientNameInput.text = row.ingredient
- PriceEachInput.value = row.priceEach
### For each row in recipes where row.ingredient == currentIngredient
- Add row.item to usedIn
### count(usedIn) == 0
- UsedInText.text = "Used in: nothing yet"
### Else
- usedText = join(usedIn, ", ")
- UsedInText.text = "Used in: {usedText}"

// Save the ingredient, keeping recipe lines attached after a rename
## SaveIngredientButton clicked
### SaveIngredientButton.ChecksForm.passed == true
#### IngredientNameInput.text != currentIngredient and count(filter(ingredients, "ingredient", IngredientNameInput.text)) > 0
- Toast "There's already an ingredient with that name."
#### Else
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

// Remove the ingredient from the list and from every item
## RemoveIngredientButton clicked
- Remove rows from recipes where row.ingredient == currentIngredient
- Remove rows from ingredients where row.ingredient == currentIngredient
- Go to Ingredients

// Leave without saving
## CancelButton clicked
- Go to Ingredients
```

Missing from App Builder:
- A way to always show one decimal place: added ".0" to whole percentages.
- A way to show money without cents: removed ".00" from the suggested price.

