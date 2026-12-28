// A stocktake that works out what to order, with one function written in Python (the Code extension). Everything else is
// ordinary events: they give the function the stock table, and put the rows it gives back in another table.
export default {
  id: 'cafe-stocktake',
  title: 'Café Stocktake',
  tier: 'data',
  blurb: 'Count what’s left, choose how many weeks to order for, and get an order in whole boxes. The sum is one Python function that you can change.',
  tags: ['Python', 'Tables', 'Phone'],
  text: `# App Café Stocktake

- event text: 3
- size: phone
- extension code
- variable picked = 0
- table stock: item, left (number), sold (number), box (number) (remembered)

  | item | left | sold | box |
  |---|---|---|---|
  | Flour | 4 | 9 | 6 |
  | Sugar | 30 | 5 | 10 |
  | Coffee | 6 | 14 | 8 |
  | Milk | 12 | 20 | 12 |

- table orders: item, boxes (number)

# Code OrderList

~~~python
def OrderList(stock, weeks):
    orders = []
    for row in stock:
        need = row["sold"] * weeks - row["left"]
        if need > 0:
            boxes = -(-need // row["box"])  # round up to whole boxes
            orders.append({"item": row["item"], "boxes": boxes})
    orders.sort(key=lambda order: -order["boxes"])
    return orders
~~~

# Screen Stock

- Title: text "Café stocktake"; x: 20; y: 16; width: 350; height: 40
- StockTable: table; x: 20; y: 64; width: 350; height: 210; shows: stock; columns: "item, left, sold, box"
- PickedText: text "Tap a row to change its count."; x: 20; y: 286; width: 350; height: 30
- LeftInput: text input; label: "How many are left?"; takes: "number"; from: 0; x: 20; y: 320; width: 220; height: 66
- SaveButton: button "Save"; x: 250; y: 342; width: 120; height: 44; colour: "#5a6478"
- WeeksText: text "Order enough for 3 weeks"; x: 20; y: 406; width: 350; height: 28
- WeeksSlider: slider; min: 1; max: 12; value: 3; x: 20; y: 438; width: 350; height: 40
- OrderButton: button "Work out the order"; x: 20; y: 492; width: 350; height: 50

## Screen starts
- SaveButton.enabled = false

## StockTable.item clicked
- picked = StockTable.clickedIndex
- PickedText.text = "{StockTable.clickedItem.item}: {StockTable.clickedItem.sold} sold a week, {StockTable.clickedItem.box} in a box"
- LeftInput.text = StockTable.clickedItem.left
- SaveButton.enabled = true

## SaveButton clicked
### LeftInput.text != ""
- stock[picked].left = LeftInput.value
- Toast "Saved"
### Else
- Toast "Type how many are left."

## WeeksSlider moved
- WeeksText.text = "Order enough for {WeeksSlider.value} week(s)"

## OrderButton clicked
- OrderButton.enabled = false
- OrderList(stock = stock, weeks = WeeksSlider.value)

## OrderList finished
- OrderButton.enabled = true
- Clear orders
- Go to Order
### For each row in OrderList.result
- Add row to orders: item = row.item, boxes = row.boxes

## OrderList failed
- OrderButton.enabled = true
- Toast "The order couldn’t be worked out: {OrderList.problem}"

# Screen Order

- OrderTitle: text "What to order"; x: 20; y: 16; width: 350; height: 40
- OrderText: text ""; x: 20; y: 60; width: 350; height: 30
- OrderTable: table; x: 20; y: 100; width: 350; height: 300; shows: orders; columns: "item, boxes"
- BackButton: button "Back to the stock"; x: 20; y: 420; width: 350; height: 48; colour: "#5a6478"

## Every tick
- OrderText.text = "{count(orders)} thing(s) to order, most boxes first"

## BackButton clicked
- Go to Stock
`,
};
