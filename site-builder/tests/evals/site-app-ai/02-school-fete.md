- **What visitors see first:** The home page opens with the fete date (Saturday 15 November), opening hours, free entry, and quick buttons to jump straight to the Stall Finder or to parking and times—so busy families get the essentials in seconds.
- **What each page is for:** **Home** covers highlights (food, games, books and crafts), the stage timetable, parking and transport, and common FAQs; **Stalls** holds the interactive Stall Finder app plus a few practical tips for the day.
- **How the Stall Finder app works:** Typing in the search box or picking a category filters the `Stalls` cards live; tapping a card stores its row index in `selectedIndex` and displays its location, price range, and details; tapping **Save to favourites** checks that a stall is selected and not already saved before adding it to the remembered `Favourites` list (updating the heading count via `UpdateFavCount()`); tapping a saved stall removes it, and **Clear all favourites** empties the list if it isn't already empty.
- **Everything made up (please check and replace):** School name (**Banksia Creek Primary School**), address (**42 Creek Road, Banksia Creek**), bus route (**Bus 304**), times (**10 am to 3 pm** and the stage schedule), contact email (**fete@banksiacreekps.example**), and all **10 sample stalls**, their locations around the school, and their price ranges.

Prompt: App Builder 2.10.0

```text
# Site Banksia Creek Primary School Fete
- style: Playful
- colours: Ocean

# Every page
- Navbar, site name first
- Footer
  - Paragraph: Hosted by the Banksia Creek Primary School P&C. Questions or volunteer offers? Email [fete@banksiacreekps.example](mailto:fete@banksiacreekps.example).

# Page Home
- title: Banksia Creek Primary School Fete
- Hero
  - Heading 1: Banksia Creek Primary School Fete
  - Paragraph: Join us on **Saturday 15 November, 10 am to 3 pm** for food, games, crafts, pre-loved books and live student performances. Free entry for everyone.
  - Row
    - Button to stalls.html: Find a stall
    - Button to #getting-here: Times and parking
- Card row
  - Card
    - Image bowl: A bowl of rice, vegetables and egg, with chopsticks beside it
    - Heading 2: Food and treats
    - Paragraph: Grab a snag from the P&C sausage sizzle, pick up homemade slices at the cake stall, or grab a coffee from the courtyard cart.
  - Card
    - Image court: A basketball on an indoor court, seen from above
    - Heading 2: Games and activities
    - Paragraph: Try Dunk the Principal on the top oval, win a prize at the lucky dip and hoopla, or stop by the face painting tent.
  - Card
    - Image book: An open book
    - Heading 2: Books, plants and crafts
    - Paragraph: Browse hundreds of pre-loved books in the library, handmade gifts on the art deck, and seedlings grown by students.
- Row
  - Column
    - Heading 2: Times and stage schedule
    - List
      - **10:00 am** — Gates and all stalls open
      - **11:00 am** — School choir and junior band on the courtyard stage
      - **12:30 pm** — Family tug-of-war on the main oval
      - **2:00 pm** — Major raffle draw at the stage
      - **3:00 pm** — Fete closes
  - Column
    - Heading 2, id getting-here: Parking and getting here
    - List
      - **Address:** 42 Creek Road, Banksia Creek
      - **Parking:** Free parking on the top oval via North Gate (enter from Creek Road)
      - **Accessible parking:** Reserved bays beside the front office on Creek Road
      - **Public transport:** Bus 304 stops right outside the main gate
      - **Bikes and prams:** Bike racks are near the library, and all main paths are step-free
- Heading 2: Helpful information
- Show more: Is there EFTPOS or should we bring cash?
  - Paragraph: Most food, craft and book stalls accept EFTPOS. Bringing a few gold coins is handy for the lucky dip, hoopla and cake stall.
- Show more: What happens if it rains?
  - Paragraph: The fete goes ahead rain or shine. Outdoor stalls move under the covered outdoor learning area and into the school hall.
- Show more: Can we bring our dog?
  - Paragraph: Only assistance dogs are permitted on school grounds.

# Page Stalls
- title: Stalls — Banksia Creek Primary School Fete
- Hero
  - Heading 1: Find a stall
  - Paragraph: Search stalls by name, filter by category, tap any stall to see where it is and what it costs, and save your favourites for the day.
- App stall-finder: Find fete stalls and save favourites
- Heading 2: Good to know
- List
  - Every dollar raised goes towards our new school library garden.
  - Bring a reusable shopping bag for books, crafts and plants.
  - Ingredient and allergen lists are displayed at every food stall.
- Link to index.html#getting-here: Check parking and fete times
```

```markdown
# App Stall finder

- size: web
- theme: light
- table Stalls: name, category, location, price, details

  | name | category | location | price | details |
  |---|---|---|---|---|
  | P&C Sausage Sizzle | Food | Main Oval BBQ | $3 to $5 | Beef and veggie sausages with onions and sauce |
  | Home Bake Cake Stall | Food | School Hall Verandah | $2 to $15 | Slices, cupcakes, scones and whole cakes |
  | Creek Coffee Cart | Food | Front Courtyard | $4 to $6 | Espresso, hot chocolate and babycinos |
  | Dunk the Principal | Games | Top Oval | $2 per throw | Three beanbags for $5, towels provided |
  | Lucky Dip & Hoopla | Games | Junior Playground | $1 to $3 | Every go wins a small prize |
  | Face Painting | Games | Library Lawn | $4 to $6 | Butterflies, tigers, stars and glitter |
  | Handmade Crafts & Jewellery | Crafts | Art Room Deck | $3 to $20 | Beaded bracelets, sewn bags and cards |
  | School Garden Plants | Crafts | Courtyard Pergola | $2 to $12 | Succulents, herbs and native seedlings |
  | Pre-Loved Book Barn | Books | School Library | $1 to $5 | Picture books, novels, comics and puzzles |
  | Zine & Bookmark Bar | Books | Library Verandah | $1 to $4 | Student-made comics and painted bookmarks |

- list Favourites = [] (remembered)
- variable selectedIndex = -1

---

# Screen Home

- MainRow: container; x: 12; y: 12; width: 776; height: 576; layout: "row"; gap: 12; padding: 8
- BrowseCol: container; width: 450; height: 560; layout: "column"; gap: 8; padding: 8; scroll: yes; border: yes; in: MainRow
- SearchLabel: text "Search stalls by name"; width: 420; height: 22; in: BrowseCol
- SearchIn: text input; width: 420; height: 38; in: BrowseCol
- CatLabel: text "Filter by category"; width: 420; height: 22; in: BrowseCol
- CatPick: dropdown; width: 420; height: 38; options: "All, Food, Games, Crafts, Books"; value: "All"; in: BrowseCol
- BrowseHint: text "Tap a stall to see its location and price range"; width: 420; height: 22; in: BrowseCol
- StallCards: cards; width: 420; height: 360; shows: Stalls; titleField: "name"; bodyField: "category"; layout: "stack"; in: BrowseCol
- SideCol: container; width: 298; height: 560; layout: "column"; gap: 8; padding: 8; scroll: yes; border: yes; in: MainRow
- DetailHeading: text "Stall details"; width: 274; height: 26; in: SideCol
- DetailName: text "Select a stall on the left"; width: 274; height: 28; in: SideCol
- DetailCategory: text "Category: -"; width: 274; height: 22; in: SideCol
- DetailLocation: text "Location: -"; width: 274; height: 22; in: SideCol
- DetailPrice: text "Price range: -"; width: 274; height: 22; in: SideCol
- DetailInfo: text "Tap any stall card to view what it offers."; width: 274; height: 48; in: SideCol
- SaveBtn: button "Save to favourites"; width: 274; height: 40; in: SideCol
- FavHeading: text "My favourites (0)"; width: 274; height: 26; in: SideCol
- FavHint: text "Tap a saved stall below to remove it"; width: 274; height: 22; in: SideCol
- FavList: list; width: 274; height: 170; shows: Favourites; in: SideCol
- ClearFavBtn: button "Clear all favourites"; width: 274; height: 36; in: SideCol

// Show the saved favourites count as soon as the app opens.
## Screen starts
- UpdateFavCount()

// Filter stalls by name as the visitor types; an empty box shows all stalls.
## SearchIn.text changes
- Filter StallCards: "name" contains SearchIn.text

// Filter stalls by category, or clear the category filter when All is chosen.
## CatPick changed
### CatPick.value == "All"
- Filter StallCards: "category" == ""
### Else
- Filter StallCards: "category" == CatPick.value

// Remember the clicked stall's real table row and show its details on the right.
## StallCards item clicked
- selectedIndex = indexOf(Stalls, StallCards.clickedItem)
- DetailName.text = StallCards.clickedItem.name
- DetailCategory.text = "Category: {StallCards.clickedItem.category}"
- DetailLocation.text = "Location: {StallCards.clickedItem.location}"
- DetailPrice.text = "Price range: {StallCards.clickedItem.price}"
- DetailInfo.text = StallCards.clickedItem.details

// Save the selected stall to favourites, preventing empty saves and duplicates.
## SaveBtn clicked
### selectedIndex < 0
- Toast "Tap a stall first to save it"
### Else
#### Favourites contains Stalls[selectedIndex].name
- Toast "{Stalls[selectedIndex].name} is already in your favourites"
#### Else
- Add Stalls[selectedIndex].name to Favourites
- UpdateFavCount()
- Toast "Saved {Stalls[selectedIndex].name}"

// Remove a favourite when the visitor taps it in their saved list.
## FavList item clicked
- Toast "Removed {FavList.clickedItem}"
- Remove Favourites[FavList.clickedIndex]
- UpdateFavCount()

// Let visitors clear their whole favourites list in one tap.
## ClearFavBtn clicked
### count(Favourites) == 0
- Toast "Your favourites list is already empty"
### Else
- Clear Favourites
- UpdateFavCount()
- Toast "Cleared all favourites"

# Function UpdateFavCount()

// Keep the favourites heading count in sync whenever the list loads or changes.
## Always
- FavHeading.text = "My favourites ({count(Favourites)})"
```

**Photos that would help:** If you add your own photos later, replace the three placeholder drawings on the Home page with real shots from a past fete (or the school grounds): the cake stall or BBQ, a game on the oval, and the book or plant stall—plus a simple map of the school showing North Gate parking and stall areas.

**Testing note:** I could not run automated App Builder tests in this chat, so please paste the site into Site Builder and the app into App Builder to test searching, filtering, saving, and removing favourites.
