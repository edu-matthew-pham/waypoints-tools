**Logic overview**

- Choosing a kind of job in the dropdown (All, Fix, Build, Garden) filters the tool cards to that job. "All" shows every tool again.
- Tapping a tool card adds its name to the Borrow list. If the tool is already on the list, a toast says so. If the list already has three tools, a toast says to take one off the List tab first.
- Tapping a row in the List tab removes that tool from the Borrow list.
- The count line ("N of 3 tools chosen") is set when the app opens and after every add or removal, through the ShowCount function, so it is always right.
- The app has two tabs, Find (job dropdown, tool cards, hint) and List (borrow list, count). It uses only Core components, no Embed, no extensions and no uploaded pictures or sounds.

```markdown
# App Tool Library

- size: web
- theme: light
- table Tools: name, job

  | name | job |
  |---|---|
  | Bike pump | Fix |
  | Tyre levers | Fix |
  | Socket set | Fix |
  | Drill | Build |
  | Saw | Build |
  | Spirit level | Build |
  | Spade | Garden |
  | Hedge trimmer | Garden |
  | Wheelbarrow | Garden |

- list Borrow = []

---

# Screen Home

- Nav: tabs; x: 16; y: 16; width: 768; height: 568; tabs: "Find, List"; value: "Find"; layout: "column"; gap: 10; padding: 12; scroll: yes
- JobLabel: text "Kind of job"; width: 744; height: 24; in: Nav; tab: "Find"
- JobPick: dropdown; width: 744; height: 42; options: "All, Fix, Build, Garden"; value: "All"; in: Nav; tab: "Find"
- ToolCards: cards; width: 744; height: 300; shows: Tools; titleField: "name"; bodyField: "job"; layout: "stack"; in: Nav; tab: "Find"
- Hint: text "Tap a tool to add it to your list (three at most)."; width: 744; height: 28; in: Nav; tab: "Find"
- ListLabel: text "Your borrow list (tap a tool to take it off)"; width: 744; height: 24; in: Nav; tab: "List"
- BorrowList: list; width: 744; height: 380; shows: Borrow; in: Nav; tab: "List"
- CountText: text ""; width: 744; height: 28; in: Nav; tab: "List"

// Show how many tools are chosen as soon as the app opens.
## Screen starts
- ShowCount()

// Show one kind of job at a time, or every tool again.
## JobPick changed
### JobPick.value == "All"
- Filter ToolCards: "job" == ""
### Else
- Filter ToolCards: "job" == JobPick.value

// Tap a tool to add it: no doubles, and three tools at most.
## ToolCards item clicked
### Borrow contains ToolCards.clickedItem.name
- Toast "You already have that one on your list"
### Else
#### count(Borrow) >= 3
- Toast "Three tools is the most. Take one off the List tab first."
#### Else
- Add ToolCards.clickedItem.name to Borrow
- ShowCount()

// Tapping a tool in the borrow list takes it off again.
## BorrowList item clicked
- Remove Borrow[BorrowList.clickedIndex]
- ShowCount()

# Function ShowCount()

// Every change to the borrow list ends here, so the count is always right.
- CountText.text = "{count(Borrow)} of 3 tools chosen"
```
