**Logic overview**

- **Screen starts:** the Find tab shows "0 of 3 tools chosen" through the `ShowCount` function, and every tool card is visible.
- **Job dropdown:** choosing Wood, Garden, Bike or Kitchen filters the tool cards to that job. Choosing All clears only the job filter.
- **Search box:** typing filters the cards by name. It works together with the job filter, and an empty box shows everything.
- **Tapping a tool card:** adds its name to the Borrow list. If it is already there, a message says so. If the list already has three, a message says the limit is three and that tapping a tool on the list removes it. Otherwise the tool is added and the count updates.
- **Borrow tab:** tapping a tool in the list takes it off, and "Clear the list" empties it. Both update the count, which is kept in one place (`ShowCount`) so it is always right.

Prompt: App Builder 2.9.5

```markdown
# App Tool Library

- size: web
- theme: light
- table Tools: name, job, note

  | name | job | note |
  |---|---|---|
  | Cordless drill | Wood | Two batteries |
  | Hand saw | Wood | Fine teeth for small cuts |
  | Sanding block | Wood | Use with sandpaper |
  | Hedge trimmer | Garden | Bring gloves |
  | Wheelbarrow | Garden | Large, for soil and bark |
  | Track pump | Bike | For road tyres |
  | Tyre levers | Bike | Set of three |
  | Stand mixer | Kitchen | Bowl and whisk included |
  | Ice cream maker | Kitchen | Makes one litre |

- list Borrow = []

---

# Screen Home

- Nav: tabs; x: 16; y: 16; width: 768; height: 568; tabs: "Find, Borrow"; value: "Find"; layout: "column"; gap: 10; padding: 12; scroll: yes
- Summary: text ""; width: 744; height: 28; in: Nav; tab: "Find"
- JobLabel: text "Kind of job"; width: 744; height: 24; in: Nav; tab: "Find"
- JobPick: dropdown; width: 744; height: 42; options: "All, Wood, Garden, Bike, Kitchen"; value: "All"; in: Nav; tab: "Find"
- FindLabel: text "Find a tool by name"; width: 744; height: 24; in: Nav; tab: "Find"
- FindIn: text input; width: 744; height: 42; in: Nav; tab: "Find"
- ToolCards: cards; width: 744; height: 260; shows: Tools; titleField: "name"; bodyField: "job"; layout: "stack"; in: Nav; tab: "Find"
- BorrowLabel: text "Your borrow list (three at most). Tap a tool to take it off."; width: 744; height: 28; in: Nav; tab: "Borrow"
- BorrowList: list; width: 744; height: 380; shows: Borrow; in: Nav; tab: "Borrow"
- ClearBtn: button "Clear the list"; width: 744; height: 46; in: Nav; tab: "Borrow"

// Show the count as soon as the app opens.
## Screen starts
- ShowCount()

// Search by name as they type. It works together with the job filter, and an empty box shows everything.
## FindIn.text changes
- Filter ToolCards: "name" contains FindIn.text

// Show one kind of job, or every tool again.
## JobPick changed
### JobPick.value == "All"
- Filter ToolCards: "job" == ""
### Else
- Filter ToolCards: "job" == JobPick.value

// Tapping a tool adds its name to the borrow list: no doubles, and three at most.
## ToolCards item clicked
### Borrow contains ToolCards.clickedItem.name
- Toast "That tool is already on your list"
### Else
#### count(Borrow) >= 3
- Toast "Three tools is the most. Tap one on the list to take it off."
#### Else
- Add ToolCards.clickedItem.name to Borrow
- ShowCount()

// Tapping a tool in the borrow list takes it off again.
## BorrowList item clicked
- Remove Borrow[BorrowList.clickedIndex]
- ShowCount()

// The clear button empties the list and updates the count.
## ClearBtn clicked
- Clear Borrow
- ShowCount()

# Function ShowCount()

// One place sets the count line, so it is right after every change.
- Summary.text = "{count(Borrow)} of 3 tools chosen"
```

I have not run any tests. This chat has no code execution or browser, so the checker and the agent test route were not run. Paste the Event Text into App Builder and check it there. The app uses no extensions, no Embed and no uploaded pictures or sounds.
