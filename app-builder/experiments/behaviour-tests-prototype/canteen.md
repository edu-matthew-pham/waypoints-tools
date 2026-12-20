# App Canteen Orders
- variable Total = 0
- variable NextNumber = 1 (remembered)
- variable Takings = 0 (remembered)
- table Menu: item, price (number)

  | item | price |
  |---|---|
  | Chicken wrap | 6.5 |
  | Veggie burger | 7 |
  | Fruit cup | 3 |
  | Banana bread | 3.5 |
  | Water | 2 |
  | Hot chocolate | 3 |

- table Cart: item, price (number)
- table Orders: number (number), name, items, total (number), status (remembered)

# All screens
// Every screen: the same nav bar along the top
## NavMenu clicked
- Go to Menu

## NavCart clicked
- Go to Cart

## NavKitchen clicked
- Go to Kitchen

## NavCollect clicked
- Go to Collect

# Screen Menu
- NavMenu: button "Menu"; x: 24; y: 16; width: 176; height: 40; colour: "#1f6f5c"
- NavCart: button "Cart"; x: 216; y: 16; width: 176; height: 40; colour: "#64748b"
- NavKitchen: button "Kitchen"; x: 408; y: 16; width: 176; height: 40; colour: "#64748b"
- NavCollect: button "Collect"; x: 600; y: 16; width: 176; height: 40; colour: "#64748b"
- Title: text "Today's menu"; x: 24; y: 76; width: 752; height: 36
- Hint: text "Tap an item to add it to your cart."; x: 24; y: 114; width: 752; height: 28
- MenuList: table; x: 24; y: 150; width: 752; height: 300; shows: Menu
- CartInfo: text "Cart: empty"; x: 24; y: 470; width: 480; height: 36
- ToCartBtn: button "View cart →"; x: 576; y: 466; width: 200; height: 44; colour: "#1f6f5c"

// Choosing food
## Screen starts
- CartInfo.text = "Cart: {count(Cart)} items · ${Total}"

## MenuList item clicked
- Add row to Cart: item = Menu[MenuList.clickedIndex].item, price = Menu[MenuList.clickedIndex].price
- Total = Total + Menu[MenuList.clickedIndex].price
- CartInfo.text = "Cart: {count(Cart)} items · ${Total}"

## ToCartBtn clicked
- Go to Cart

# Screen Cart
- NavMenu: button "Menu"; x: 24; y: 16; width: 176; height: 40; colour: "#64748b"
- NavCart: button "Cart"; x: 216; y: 16; width: 176; height: 40; colour: "#1f6f5c"
- NavKitchen: button "Kitchen"; x: 408; y: 16; width: 176; height: 40; colour: "#64748b"
- NavCollect: button "Collect"; x: 600; y: 16; width: 176; height: 40; colour: "#64748b"
- Title: text "Your cart"; x: 24; y: 76; width: 752; height: 36
- CartList: table; x: 24; y: 120; width: 752; height: 240; shows: Cart
- TotalText: text "Total: $0"; x: 24; y: 372; width: 300; height: 36
- NameInput: text input ""; x: 24; y: 420; width: 360; height: 44
- PlaceBtn: button "Place order"; x: 400; y: 420; width: 200; height: 44; colour: "#1f6f5c"
- CartMsg: text "Tap an item to remove it. Type your name, then place your order."; x: 24; y: 480; width: 752; height: 48

// Checking the cart
## Screen starts
- TotalText.text = "Total: ${Total}"

## CartList item clicked
- Total = Total - Cart[CartList.clickedIndex].price
- Remove Cart[CartList.clickedIndex]
- TotalText.text = "Total: ${Total}"

// Placing the order
## PlaceBtn clicked
### NameInput.text != "" and count(Cart) > 0
- Add row to Orders: number = NextNumber, name = NameInput.text, items = "{count(Cart)} items", total = Total, status = "New"
- CartMsg.text = "Order #{NextNumber} placed for {NameInput.text}."
- NextNumber = NextNumber + 1
- Clear Cart
- Total = 0
- TotalText.text = "Total: $0"
- NameInput.text = ""
### Else
- CartMsg.text = "Add something to your cart and type your name first."

# Screen Kitchen
- NavMenu: button "Menu"; x: 24; y: 16; width: 176; height: 40; colour: "#64748b"
- NavCart: button "Cart"; x: 216; y: 16; width: 176; height: 40; colour: "#64748b"
- NavKitchen: button "Kitchen"; x: 408; y: 16; width: 176; height: 40; colour: "#1f6f5c"
- NavCollect: button "Collect"; x: 600; y: 16; width: 176; height: 40; colour: "#64748b"
- Title: text "Kitchen: new orders"; x: 24; y: 76; width: 752; height: 36
- KitchenList: table; x: 24; y: 120; width: 752; height: 320; shows: Orders
- KitchenMsg: text "Tap an order when it's ready."; x: 24; y: 456; width: 752; height: 36

// Making the food
## Screen starts
- Filter KitchenList: "status" == "New"

## KitchenList item clicked
- Orders[indexOf(Orders, KitchenList.clickedItem)].status = "Ready"
- KitchenMsg.text = "Order #{KitchenList.clickedItem.number} is ready."

# Screen Collect
- NavMenu: button "Menu"; x: 24; y: 16; width: 176; height: 40; colour: "#64748b"
- NavCart: button "Cart"; x: 216; y: 16; width: 176; height: 40; colour: "#64748b"
- NavKitchen: button "Kitchen"; x: 408; y: 16; width: 176; height: 40; colour: "#64748b"
- NavCollect: button "Collect"; x: 600; y: 16; width: 176; height: 40; colour: "#1f6f5c"
- Title: text "Ready to collect"; x: 24; y: 76; width: 752; height: 36
- ReadyList: table; x: 24; y: 120; width: 752; height: 300; shows: Orders
- TakingsText: text "Takings today: $0"; x: 24; y: 436; width: 752; height: 36

// Handing food over
## Screen starts
- Filter ReadyList: "status" == "Ready"
- TakingsText.text = "Takings today: ${Takings}"

## ReadyList item clicked
- Takings = Takings + ReadyList.clickedItem.total
- Orders[indexOf(Orders, ReadyList.clickedItem)].status = "Collected"
- TakingsText.text = "Takings today: ${Takings}"
