**Logic overview**

- Opening the app runs `ShowTotal`, which writes the week total and the number of days into the bar at the bottom of the screen.
- **Save today's rain** (Measure tab) checks the two boxes first. A blank day or amount shows a message, and a negative amount is refused. Otherwise the day and millimetres are added to the `Rain` table, which is remembered between visits, both boxes are cleared, and `ShowTotal` runs again.
- The List tab and the Chart tab both read `Rain` directly, so they update by themselves. The chart draws one bar per day, so the wettest days show as the tallest bars.
- The week total is the sum of every saved row. "The week" therefore means every day entered; I did not add a reset button, since you did not ask for one.
- Only the `charts` extension is used, for the bar chart. There is no Embed and no picture or sound, so the app stays fully editable and shareable as a `#play=` link.

Prompt: App Builder 2.9.5

```markdown
# App Rain Log

- size: web
- theme: light
- extension charts
- table Rain: day, mm (number) (remembered)

---

# Screen Home

- Nav: tabs; x: 16; y: 16; width: 768; height: 540; tabs: "Measure, List, Chart"; value: "Measure"; layout: "column"; gap: 10; padding: 12; scroll: yes
- DayLabel: text "Day (for example Mon)"; width: 744; height: 24; in: Nav; tab: "Measure"
- DayIn: text input; width: 744; height: 42; in: Nav; tab: "Measure"
- MmLabel: text "Rain today (mm)"; width: 744; height: 24; in: Nav; tab: "Measure"
- MmIn: text input; width: 744; height: 42; in: Nav; tab: "Measure"
- SaveBtn: button "Save today's rain"; width: 744; height: 46; in: Nav; tab: "Measure"
- Msg: text ""; width: 744; height: 28; in: Nav; tab: "Measure"
- RainTable: table; width: 744; height: 470; shows: Rain; columns: "day, mm"; in: Nav; tab: "List"
- RainChart: chart; width: 744; height: 470; shows: Rain; chartType: "bar"; xField: "day"; yField: "mm"; in: Nav; tab: "Chart"
- Summary: text ""; x: 16; y: 566; width: 768; height: 28

// Show the week total as soon as the app opens.
## Screen starts
- ShowTotal()

// Save one day's rain. It needs a day name and an amount of zero or more.
## SaveBtn clicked
### DayIn.text == "" or MmIn.text == ""
- Msg.text = "Type the day and how many millimetres fell"
### Else
#### float(MmIn.text) < 0
- Msg.text = "Millimetres cannot be less than 0"
#### Else
- Add row to Rain: day = DayIn.text, mm = float(MmIn.text)
- Msg.text = "Saved {DayIn.text}"
- DayIn.text = ""
- MmIn.text = ""
- ShowTotal()

# Function ShowTotal()

// Every change to the rain list ends here, so the week total stays right.
- Summary.text = "Week total: {sum(Rain, "mm")} mm from {count(Rain)} days"
```

Tests: I did not run any. This chat has no browser JavaScript and no Node checker, so the Event Text is for manual import. To check it in App Builder, type `Mon` and `4.5`, press Save, then look at the List and Chart tabs. Then try a blank day and a value of `-1`, both of which should show a message and save nothing.
