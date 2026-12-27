# App Rainfall This Week

- event text: 3
- size: phone
- table Rain: day, mm (number)

  | day | mm |
  |---|---|
  | Monday | 4.5 |
  | Tuesday | 12 |
  | Wednesday | 0 |
  | Thursday | 7.2 |

# Function ShowResults()
## count(Rain) > 0
- Wettest.text = "Most rain: {max(Rain, "mm")} mm"
- Driest.text = "Least rain: {min(Rain, "mm")} mm"
- Average.text = "Average: {round(average(Rain, "mm"), 1)} mm"
## Else
- Wettest.text = "Add a day to start."
- Driest.text = ""
- Average.text = ""

# Screen Home
- Title: text "Rainfall this week"; x: 24; y: 24; width: 342; height: 40
- RainTable: table; x: 24; y: 76; width: 342; height: 260; shows: Rain
- Wettest: text ""; x: 24; y: 352; width: 342; height: 32
- Driest: text ""; x: 24; y: 388; width: 342; height: 32
- Average: text ""; x: 24; y: 424; width: 342; height: 32; colour: "#2f6fdd"
- DayLabel: text "Day"; x: 24; y: 468; width: 200; height: 28
- RainLabel: text "Rain (mm)"; x: 236; y: 468; width: 130; height: 28
- DayInput: text input ""; x: 24; y: 498; width: 200; height: 44
- RainInput: text input ""; x: 236; y: 498; width: 130; height: 44
- AddBtn: button "Add day"; x: 24; y: 556; width: 342; height: 48
- Hint: text "Tap a day in the table to remove it."; x: 24; y: 616; width: 342; height: 32

## Screen starts
- ShowResults()

## AddBtn clicked
### DayInput.text != "" and RainInput.text != ""
- Add row to Rain: day = DayInput.text, mm = float(RainInput.text)
- DayInput.text = ""
- RainInput.text = ""
- ShowResults()
### Else
- Hint.text = "Type a day and how much rain fell."

## RainTable.item clicked
- Remove Rain[RainTable.clickedIndex]
- ShowResults()
