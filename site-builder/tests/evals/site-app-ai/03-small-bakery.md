- **First impression:** Visitors land on a warm Editorial hero introducing Hearth & Crumb, with direct buttons to jump straight to what is baked each day or open the weekend pre-order calculator.
- **Pages:** **Home** covers the daily bake schedule (everyday loaves, midweek specials and weekend bakes with prices), opening hours and where to find the shop. **Pre-order** embeds the interactive Order Calculator alongside short expandable notes on payment, allergens and slicing.
- **How the app works:** Tapping a card in `MenuCards` adds that loaf or bake to the `Order` table; tapping an item in `OrderCards` removes it, and `Clear order` empties `Order`. The category dropdown and search box filter `MenuCards` together. After every change (and when the screen starts), `UpdateTotals()` updates `itemCount`, `orderTotal`, the displayed item count and total price, and switches the helper text depending on whether `itemCount` is `0`.
- **Made-up details to check:** Street address (`42 Wattle Street, Northcote VIC 3070`), email (`hello@hearthandcrumb.example`), opening hours (Wed–Fri 7:00 am–2:30 pm, Sat–Sun 7:30 am–1:30 pm, closed Mon–Tue), Thursday 5:00 pm pre-order cut-off, 9:00 am slicing time, and all menu items and prices ($6–$12).

Prompt: App Builder 2.10.0

```text
# Site Hearth & Crumb
- style: Editorial
- colours: Solarized

# Every page
- Navbar, site name first
- Footer
  - Paragraph: Hearth & Crumb — 42 Wattle Street, Northcote VIC 3070. Open Wednesday to Sunday. Email [hello@hearthandcrumb.example](mailto:hello@hearthandcrumb.example).

# Page Home
- title: Hearth & Crumb — Neighbourhood Sourdough Bakery
- Hero
  - Heading 1: Slow-fermented sourdough, baked before dawn
  - Paragraph: We bake naturally leavened loaves and weekend pastries in small batches for our neighbourhood. Drop in early for warm bread, or plan a weekend pre-order.
  - Button to #loaves: See what we bake
  - Link to pre-order.html: Work out a weekend pre-order
- Heading 2, id loaves: What we bake each day
- Paragraph: Every loaf starts with Australian stone-milled flour, water, sea salt and our house starter. Prices below are for whole loaves unless noted.
- Card row
  - Card
    - Heading 3: Everyday loaves
    - List
      - **Country White ($9)** — crisp crust, open crumb, 24-hour ferment
      - **Seeded Wholemeal ($10)** — toasted sunflower, sesame and linseed
      - **Dark Rye Tin ($10)** — dense, malty and made for thick toast
      - **Spiced Fruit Loaf ($10)** — soaked sultanas, orange peel and cinnamon
  - Card
    - Heading 3: Midweek specials (Wed to Fri)
    - List
      - **Olive & Rosemary Fougasse ($8)** — Kalamata olives and flaky sea salt
      - **Roast Garlic & Cheddar Batard ($11)** — baked Wednesday and Friday
  - Card
    - Heading 3: Weekend bakes (Sat & Sun)
    - List
      - **Rosemary Sea Salt Focaccia ($9)** — thick slab with cold-pressed olive oil
      - **Cardamom Morning Bun ($6)** — flaky sourdough pastry, baked warm
      - **Walnut & Fig Sourdough ($12)** — weekend only, limited batch
- Row, id visit
  - Column
    - Heading 2: Opening hours
    - List
      - **Wednesday to Friday:** 7:00 am to 2:30 pm
      - **Saturday and Sunday:** 7:30 am to 1:30 pm (or until sold out)
      - **Monday and Tuesday:** Closed while we refresh the starter
  - Column
    - Heading 2: Where to find us
    - Paragraph: Find us at **42 Wattle Street, Northcote VIC 3070**, two doors down from the corner newsagent, with bike racks out front.
    - Paragraph: Ordering for a weekend gathering? Email [hello@hearthandcrumb.example](mailto:hello@hearthandcrumb.example) or estimate your total first.
    - Button to pre-order.html: Plan a weekend pre-order

# Page Pre-order
- title: Weekend Pre-order — Hearth & Crumb
- Hero
  - Heading 1: Weekend pre-order calculator
  - Paragraph: Pick your loaves and weekend bakes below to work out your total. Pre-orders close Thursday at 5:00 pm for Saturday or Sunday pickup.
- App order-calculator: Work out the cost of a weekend pre-order
- Heading 2: Before you order
- Show more: How do I place and pay for my pre-order?
  - Paragraph: Once you are happy with your total, email your list and preferred pickup day to [hello@hearthandcrumb.example](mailto:hello@hearthandcrumb.example) by Thursday 5:00 pm. Payment is at the counter when you collect your bread.
- Show more: Allergens and slicing
  - List
    - All loaves contain wheat gluten; Seeded Wholemeal contains sesame and Walnut & Fig Sourdough contains tree nuts.
    - Happy to slice cooled loaves on request from 9:00 am — just mention it in your email.
```

```markdown
# App Order Calculator

- size: web
- theme: warm
- table Menu: name, category, priceText, price (number)

  | name | category | priceText | price |
  |---|---|---|---|
  | Country White | Everyday Loaves | $9 | 9 |
  | Seeded Wholemeal | Everyday Loaves | $10 | 10 |
  | Dark Rye Tin | Everyday Loaves | $10 | 10 |
  | Spiced Fruit Loaf | Everyday Loaves | $10 | 10 |
  | Rosemary Sea Salt Focaccia | Weekend Bakes | $9 | 9 |
  | Cardamom Morning Bun | Weekend Bakes | $6 | 6 |
  | Walnut & Fig Sourdough | Weekend Bakes | $12 | 12 |

- table Order: name, priceText, price (number)
- variable itemCount = 0
- variable orderTotal = 0

---

# Screen Home

- MainRow: container; x: 16; y: 16; width: 768; height: 568; layout: "row"; gap: 16; padding: 12; align: stretch
- MenuCol: container; width: 390; height: 544; layout: "column"; gap: 10; padding: 12; align: stretch; scroll: yes; border: yes; in: MainRow
- MenuHeading: text "Weekend menu — tap an item to add"; width: 366; height: 28; in: MenuCol
- FilterLabel: text "Filter by section"; width: 366; height: 24; in: MenuCol
- CategoryPick: dropdown; width: 366; height: 40; options: "All, Everyday Loaves, Weekend Bakes"; value: "All"; in: MenuCol
- SearchLabel: text "Search the menu"; width: 366; height: 24; in: MenuCol
- SearchIn: text input; width: 366; height: 40; in: MenuCol
- MenuCards: cards; width: 366; height: 300; shows: Menu; titleField: "name"; bodyField: "priceText"; layout: "stack"; in: MenuCol
- OrderCol: container; width: 338; height: 544; layout: "column"; gap: 10; padding: 12; align: stretch; scroll: yes; border: yes; in: MainRow
- OrderHeading: text "Your pre-order — tap an item to remove"; width: 314; height: 28; in: OrderCol
- CountText: text "Items: 0"; width: 314; height: 28; in: OrderCol
- TotalText: text "Total: $0"; width: 314; height: 32; in: OrderCol
- StatusText: text "Tap anything on the menu to start your order."; width: 314; height: 36; in: OrderCol
- OrderCards: cards; width: 314; height: 290; shows: Order; titleField: "name"; bodyField: "priceText"; layout: "stack"; in: OrderCol
- ClearBtn: button "Clear order"; width: 314; height: 42; in: OrderCol

// Show the starting item count and total as soon as the calculator opens.
## Screen starts
- UpdateTotals()

// Filter the menu by section, or clear the section filter when All is picked.
## CategoryPick changed
### CategoryPick.value == "All"
- Filter MenuCards: "category" == ""
### Else
- Filter MenuCards: "category" == CategoryPick.value

// Narrow the menu by item name as the customer types.
## SearchIn.text changes
- Filter MenuCards: "name" contains SearchIn.text

// Add the tapped menu item to the order and refresh the count and total.
## MenuCards item clicked
- Add row to Order: name = MenuCards.clickedItem.name, priceText = MenuCards.clickedItem.priceText, price = MenuCards.clickedItem.price
- UpdateTotals()
- Toast "Added {MenuCards.clickedItem.name}"

// Remove a tapped item from the order if the customer changes their mind.
## OrderCards item clicked
- Remove Order[indexOf(Order, OrderCards.clickedItem)]
- UpdateTotals()

// Empty the whole order when the customer wants to start again.
## ClearBtn clicked
### count(Order) == 0
- Toast "Your order is already empty"
### Else
- Clear Order
- UpdateTotals()
- Toast "Order cleared"

# Function UpdateTotals()

// Keep the item count, total price and helper message in sync after every change.
- itemCount = count(Order)
- orderTotal = sum(Order, "price")
- CountText.text = "Items: {itemCount}"
- TotalText.text = "Total: ${orderTotal}"
## itemCount == 0
- StatusText.text = "Tap anything on the menu to start your order."
## Else
- StatusText.text = "Tap any item in your order to remove it."
```

**Photos worth adding:** None of the built-in drawings suit a sourdough bakery, so the site is cleaner without them for now. Adding three real photos later would make a big difference: a hero photo of freshly baked sourdough loaves on a cooling rack, a close-up of a sliced Country White or Seeded Wholemeal loaf, and a warm shot of the shopfront or weekend pastries.

**Testing note:** Automated validation and runtime tests could not be run from this chat, so please paste the Event Text into App Builder to verify it imports and runs as expected.
