# App Rainfall This Week

- event text: 3
- size: phone
- variable measured = 0
- table Rain: day, mm (number)

  | day | mm |
  |---|---|
  | Monday | 4.5 |
  | Tuesday | 12 |
  | Wednesday |  |
  | Thursday | 0 |
  | Friday |  |
  | Saturday |  |
  | Sunday |  |

# Function ShowResults()
- measured = 0
### For each row in Rain where row.mm != ""
- measured += 1
### measured > 0
- Wettest.text = "Most rain: {max(Rain, "mm")} mm"
- Driest.text = "Least rain: {min(Rain, "mm")} mm"
- Average.text = "Average: {round(average(Rain, "mm"), 1)} mm, from {measured} days"
### Else
- Wettest.text = "Nothing measured yet."
- Driest.text = ""
- Average.text = ""

# Function SaveRain()
## For each row in Rain where row.day == Day.value
- Rain[index].mm = RainInput.text
## Always
- RainInput.text = ""
- Hint.text = "Saved {Day.value}."
- ShowResults()

# Screen Home
- Title: text "Rainfall this week"; x: 24; y: 16; width: 342; height: 36
- RainTable: table; x: 24; y: 56; width: 342; height: 312; shows: Rain
- Wettest: text ""; x: 24; y: 380; width: 342; height: 30
- Driest: text ""; x: 24; y: 412; width: 342; height: 30
- Average: text ""; x: 24; y: 444; width: 342; height: 30; colour: "#2f6fdd"
- DayLabel: text "Day"; x: 24; y: 484; width: 190; height: 26
- RainLabel: text "Rain (mm)"; x: 226; y: 484; width: 140; height: 26
- Day: dropdown; x: 24; y: 512; width: 190; height: 44; shows: Rain; field: "day"
- RainInput: text input ""; x: 226; y: 512; width: 140; height: 44
- SaveBtn: button "Save"; x: 24; y: 570; width: 342; height: 48
- Hint: text "Leave the rain empty if nobody measured it."; x: 24; y: 630; width: 342; height: 50

## Screen starts
- ShowResults()

## SaveBtn clicked
### find(Rain, "day", Day.value).mm == ""
- SaveRain()
### Else
- Confirm "replace": message = "{Day.value} already has {find(Rain, "day", Day.value).mm} mm. Replace it?"

## Dialog "replace" confirmed
- SaveRain()
