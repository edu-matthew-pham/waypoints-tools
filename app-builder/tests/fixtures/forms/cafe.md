# App Cafe menu costs

- event text: 3
- table ingredients: ingredient, priceEach (number), priceText, supplier, inStock (number) (remembered)

  | ingredient | priceEach | priceText | supplier | inStock |
  |---|---|---|---|---|
  | Avocado | 2.5 |  | Green Grocer | 20 |
  | Bread slice | 0.5 |  | Corner Bakery | 20 |
  | Feta serve | 1.6 |  |  | 20 |
  | Egg | 0.6 |  |  | 20 |

- table items: item, sellPrice (number), cost (number), sellText, costText, shareText, checkText, share (number) (remembered)

  | item | sellPrice | cost | sellText | costText | shareText | checkText | share |
  |---|---|---|---|---|---|---|---|
  | Avocado toast | 14 |  |  |  |  |  |  |
  | Eggs on toast | 12 |  |  |  |  |  |  |

- table recipes: item, ingredient, howMany (number), lineCost (number), costText, onScreen (remembered)

  | item | ingredient | howMany | lineCost | costText | onScreen |
  |---|---|---|---|---|---|
  | Avocado toast | Avocado | 1 |  |  |  |
  | Avocado toast | Bread slice | 2 |  |  |  |
  | Avocado toast | Feta serve | 1 |  |  |  |
  | Eggs on toast | Egg | 2 |  |  |  |
  | Eggs on toast | Bread slice | 2 |  |  |  |

- table sales: day, item, howMany (number) (remembered)
- table earners: item, made (number), soldText, madeText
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
- variable soldTotal = 0
- variable moneyMade = 0
- variable isStockStarted = false (remembered)
- list usedInItems = []
- list suppliers = []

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

// Total each item and check it against 28% of its sell price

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
- items[itemPlace].share = round(itemCost / itemPrice, 6)
- shareTenths = round(itemCost / itemPrice * 1000)
- items[itemPlace].shareText = "{floor(shareTenths / 10)}.{shareTenths - floor(shareTenths / 10) * 10}%"
#### round(itemCost - itemPrice * 0.28, 6) > 0
- items[itemPlace].checkText = "Over 28%"
#### Else
- items[itemPlace].checkText = "OK"
### Else
- items[itemPlace].share = -1
- items[itemPlace].shareText = "not known yet"
- items[itemPlace].checkText = "Add ingredients and a price"

// Highest share of price first, for the menu

## Always
- Sort items by share: order = "down"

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
### round(currentCost - SellPriceInput.value * 0.28, 6) > 0
- Over30Text.text = "28% check: Over 28%"
- PriceToChargeText.text = "Price to charge: {asMoney(ceil(round(currentCost / 0.28, 6)))}"
### Else
- Over30Text.text = "28% check: OK"
- PriceToChargeText.text = "Price to charge: your price is fine"

## SellPriceInput.value <= 0 or currentCost <= 0
- ShareOfPriceText.text = "Share of price: not known yet"
- Over30Text.text = "28% check: add ingredients and a price"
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
#### For each row in sales where row.item == currentItem
- sales[index].item = ItemInput.text
### Always
- currentItem = ItemInput.text
- isItemSaved = true

---

# Function ShowEarners()

// Total what each item has sold and the money it made at today's price and cost

## Always
- Clear earners

## For each row in items
- itemName = row.item
- itemPrice = row.sellPrice
- itemCost = row.cost
- soldTotal = 0
### For each row in sales where row.item == itemName
- soldTotal += row.howMany
### soldTotal > 0 and itemCost > 0
- moneyMade = round((itemPrice - itemCost) * soldTotal, 2)
- Add row to earners: item = itemName, made = moneyMade, soldText = "Sold: {soldTotal}", madeText = "Money made: {asMoney(moneyMade)}"
### soldTotal > 0 and itemCost <= 0
- Add row to earners: item = itemName, made = -1000000000, soldText = "Sold: {soldTotal}", madeText = "Money made: not known yet (add ingredients)"

// Most money first, and say so when there is nothing to show

## Always
- Sort earners by made: order = "down"
### count(earners) == 0
- NoSalesText.text = "No sales to show yet."
### Else
- NoSalesText.text = ""

---

# Screen Menu

- MenuHeading: text "Menu"; x: 120; y: 24; width: 560; height: 28
- MenuCostsCards: cards; x: 120; y: 64; width: 560; height: 282; shows: items; layout: "stack"
- MenuItemText: text "{row.item}"; x: 12; y: 12; width: 400; height: 24; in: MenuCostsCards
- MenuSellText: text "Sell price: {row.sellText}"; x: 12; y: 40; width: 400; height: 24; in: MenuCostsCards
- MenuCostText: text "Cost to make: {row.costText}"; x: 12; y: 68; width: 400; height: 24; in: MenuCostsCards
- MenuShareText: text "Share of price: {row.shareText}"; x: 12; y: 96; width: 400; height: 24; in: MenuCostsCards
- MenuCheckText: text "28% check: {row.checkText}"; x: 12; y: 124; width: 400; height: 24; in: MenuCostsCards
- NewItemButton: button "New item"; x: 120; y: 358; width: 560; height: 46
- IngredientsButton: button "Ingredients"; x: 120; y: 416; width: 560; height: 46
- SuppliersButton: button "Suppliers"; x: 120; y: 474; width: 560; height: 46
- SalesButton: button "Sales"; x: 120; y: 532; width: 560; height: 46

// Give ingredients saved before stock tracking 20 each, once, then bring costs up to date

## Screen starts
- WorkOutCosts()
### isStockStarted == false
#### For each row in ingredients
- ingredients[index].inStock = 20
#### Always
- isStockStarted = true

// Open the tapped item, or a blank one

## MenuCostsCards.item clicked
- currentItem = MenuCostsCards.clickedItem.item
- Go to Item

## NewItemButton clicked
- currentItem = ""
- Go to Item

// Manage ingredient prices and stock

## IngredientsButton clicked
- Go to Ingredients

// See what comes from each supplier

## SuppliersButton clicked
- Go to Suppliers

// Record what has sold and see the best earners

## SalesButton clicked
- Go to Sales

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
- Over30Text: text "Over 28%"; x: 120; y: 300; width: 560; height: 28
- PriceToChargeText: text "Price to charge"; x: 120; y: 340; width: 560; height: 28
- ItemIngredientsCards: cards; x: 120; y: 380; width: 560; height: 340; shows: recipes; layout: "stack"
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
- SupplierInput: text input; x: 120; y: 220; width: 560; height: 66; label: "Supplier"
- InStockInput: text input; x: 120; y: 298; width: 560; height: 66; label: "In stock"; takes: "number"; from: 0
  - behaviour MustBeFilledIn
- UsedInText: text "Used in"; x: 120; y: 376; width: 560; height: 28
- SaveIngredientButton: button "Save ingredient"; x: 120; y: 416; width: 560; height: 46
  - behaviour ChecksForm; within: screen
- RemoveIngredientButton: button "Remove ingredient"; x: 120; y: 474; width: 560; height: 46
- CancelButton: button "Cancel"; x: 120; y: 532; width: 560; height: 46

// Fill in the open ingredient and list the items that use it

## Screen starts
- Clear usedInItems
- UsedInText.text = "Used in: nothing yet"
- InStockInput.text = 20
### For each row in ingredients where row.ingredient == currentIngredient
- IngredientNameInput.text = row.ingredient
- PriceEachInput.text = row.priceEach
- SupplierInput.text = row.supplier
- InStockInput.text = row.inStock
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
- Add row to ingredients: ingredient = IngredientNameInput.text, priceEach = PriceEachInput.value, supplier = SupplierInput.text, inStock = InStockInput.value
##### Else
###### For each row in ingredients where row.ingredient == currentIngredient
- ingredients[index].priceEach = PriceEachInput.value
- ingredients[index].supplier = SupplierInput.text
- ingredients[index].inStock = InStockInput.value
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

---

# Screen Suppliers

- SuppliersHeading: text "Suppliers"; x: 120; y: 24; width: 560; height: 28
- SupplierLabel: text "Supplier"; x: 120; y: 64; width: 560; height: 24
- SupplierPicker: dropdown; x: 120; y: 92; width: 560; height: 42; shows: suppliers
- NoSupplierText: text; x: 120; y: 146; width: 560; height: 28
- SupplierIngredientsCards: cards; x: 120; y: 186; width: 560; height: 320; shows: ingredients; layout: "stack"
- SupplierIngredientText: text "{row.ingredient}"; x: 12; y: 12; width: 220; height: 24; in: SupplierIngredientsCards
- SupplierStockText: text "In stock: {row.inStock}"; x: 240; y: 12; width: 140; height: 24; in: SupplierIngredientsCards
- OrderMoreText: text "Order more"; x: 390; y: 12; width: 130; height: 24; in: SupplierIngredientsCards; hidden: row.inStock >= 10
- SupplierPriceText: text "{row.priceText}"; x: 12; y: 40; width: 220; height: 24; in: SupplierIngredientsCards
- SuppliersBackButton: button "Back"; x: 120; y: 524; width: 560; height: 46

// List each supplier once, then show what comes from the first one

## Screen starts
- WorkOutCosts()
- Clear suppliers
### For each row in ingredients where row.supplier != ""
#### not suppliers contains row.supplier
- Add row.supplier to suppliers
### count(suppliers) > 0
- Sort suppliers
- SupplierPicker.value = suppliers[0]
- Filter SupplierIngredientsCards by "supplier" == SupplierPicker.value
### Else
- Hide SupplierIngredientsCards
- NoSupplierText.text = "No suppliers yet. Add one to an ingredient."

// Show the chosen supplier's ingredients

## SupplierPicker changed
- Filter SupplierIngredientsCards by "supplier" == SupplierPicker.value

// Return to the menu

## SuppliersBackButton clicked
- Go to Menu

---

# Screen Sales

- height: 822
- SalesHeading: text "Sales"; x: 120; y: 24; width: 560; height: 28
- DayInput: text input; x: 120; y: 64; width: 560; height: 66; label: "Day"; takes: "date"
  - behaviour MustBeFilledIn
- SaleItemLabel: text "Item"; x: 120; y: 142; width: 560; height: 24
- SaleItemPicker: dropdown; x: 120; y: 170; width: 560; height: 42; shows: items; field: "item"
  - behaviour MustBeFilledIn
- HowManySoldInput: text input; x: 120; y: 224; width: 560; height: 66; label: "How many sold"; takes: "number"; from: 1
  - behaviour MustBeFilledIn
- RecordSaleButton: button "Record sale"; x: 120; y: 302; width: 560; height: 46
  - behaviour ChecksForm; within: screen
- BestEarnersHeading: text "Best earners"; x: 120; y: 364; width: 560; height: 28
- NoSalesText: text; x: 120; y: 400; width: 560; height: 28
- EarnersCards: cards; x: 120; y: 436; width: 560; height: 308; shows: earners; layout: "stack"
- EarnerItemText: text "{row.item}"; x: 12; y: 12; width: 400; height: 24; in: EarnersCards
- EarnerSoldText: text "{row.soldText}"; x: 12; y: 40; width: 400; height: 24; in: EarnersCards
- EarnerMadeText: text "{row.madeText}"; x: 12; y: 68; width: 400; height: 24; in: EarnersCards
- SalesBackButton: button "Back"; x: 120; y: 756; width: 560; height: 46

// Start on today and show the best earners with current costs

## Screen starts
- DayInput.text = today()
- WorkOutCosts()
- ShowEarners()

// Add the sale, take its ingredients off the stock, then update the totals

## RecordSaleButton clicked
### RecordSaleButton.ChecksForm.passed == true
- Add row to sales: day = DayInput.text, item = SaleItemPicker.value, howMany = HowManySoldInput.value
#### For each row in recipes where row.item == SaleItemPicker.value
- lineName = row.ingredient
- lineHowMany = row.howMany * HowManySoldInput.value
##### For each row in ingredients where row.ingredient == lineName
- ingredients[index].inStock = max(0, round(row.inStock - lineHowMany, 6))
#### Always
- HowManySoldInput.text = ""
- ShowEarners()
- Toast "Sale recorded."

// Return to the menu

## SalesBackButton clicked
- Go to Menu
