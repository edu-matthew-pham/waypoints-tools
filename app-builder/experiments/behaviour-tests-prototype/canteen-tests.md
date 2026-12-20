# Test Place an order
## Steps
- Click MenuList row 0
- Click MenuList row 2
- Click NavCart
- Type "Ava" in NameInput
- Click PlaceBtn
## Expect
- count(Orders) == 1
- Orders[0].status == "New"
- Orders[0].total == 9.5
- Total == 0
- count(Cart) == 0

# Test Place an order with an empty cart
## Steps
- Click NavCart
- Type "Ava" in NameInput
- Click PlaceBtn
## Expect
- count(Orders) == 0
- CartMsg.text == "Add something to your cart and type your name first."

# Test Removing an item lowers the total
## Steps
- Click MenuList row 0
- Click MenuList row 4
- Click NavCart
- Click CartList row 0
## Expect
- Total == 2
- count(Cart) == 1

# Test Order from menu to collection
## Steps
- Click MenuList row 1
- Click ToCartBtn
- Type "Ben" in NameInput
- Click PlaceBtn
- Click NavKitchen
- Click KitchenList row 0
- Click NavCollect
- Click ReadyList row 0
## Expect
- Orders[0].status == "Collected"
- Takings == 7
- count(Orders) == 1
