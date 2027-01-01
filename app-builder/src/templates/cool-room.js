// A cool room's temperature, from a micro:bit on a USB cable: what it is now, a record every minute, and what to do when
// it's too warm. Shows the micro:bit object. A pretend one stands in until a real one is plugged in.
export default {
  id: 'cool-room',
  title: 'Cool Room Log',
  tier: 'work',
  also: 'science',
  blurb: 'A micro:bit watches the temperature of a fridge or cool room. The app writes it down, and says when it’s too warm.',
  tags: ['micro:bit', 'Sensors', 'Chart', 'Records'],
  text: `# App Cool Room Log

- event text: 3
- size: phone
- extension charts
- extension export
- extension sensors
- variable limit = 5 (remembered)
- variable gap = 60 (remembered)
- variable adjust = 0 (remembered)
- variable degrees = 0
- table readings: day, time, degrees (number), note (remembered)

---

# Function WriteDown(words)

- degrees = RoomBit.temperature + adjust
- Add row to readings: day = today(), time = time(), degrees = degrees, note = words

---

# All screens

## Every 1 seconds
### RoomBit.ready == true
- degrees = RoomBit.temperature + adjust
- RoomBit.icon = if(degrees > limit, "no", "yes")

## Every gap seconds
### RoomBit.ready == true
- WriteDown(words = if(RoomBit.temperature + adjust > limit, "Too warm", ""))

## RoomBit pressed
### RoomBit.button == "A"
- WriteDown(words = "Checked by someone")
- Toast "Written down"

## RoomBit shaken
- WriteDown(words = "It was moved")

---

# Screen Now

- MainMenu: menu; x: 0; y: 0; width: 390; height: 48; screens: "Now, Records, Settings"; every screen: yes
- RoomBit: micro:bit; x: 16; y: 446; width: 358; height: 250; every screen: yes
- NowText: formatted text "# –"; x: 16; y: 64; width: 358; height: 72
- StateText: text ""; x: 16; y: 146; width: 358; height: 52
- CheckButton: button "I checked it"; x: 16; y: 206; width: 358; height: 48
- HowText: text "Button A on the micro:bit does the same."; x: 16; y: 260; width: 358; height: 30

## Every 1 seconds
### RoomBit.ready == false
- StateText.colour = "grey"
- StateText.text = "Connect the micro:bit below, or pretend one."
### Else if RoomBit.temperature + adjust > limit
- NowText.text = "# {RoomBit.temperature + adjust}°C"
- StateText.colour = "#b42318"
- StateText.text = "Too warm. Shut the door, then check again."
### Else
- NowText.text = "# {RoomBit.temperature + adjust}°C"
- StateText.colour = "#1f7a4d"
- StateText.text = "Good. It should be {limit}°C or less."

## CheckButton clicked
- WriteDown(words = "Checked by someone")
- Toast "Written down"

---

# Screen Records

- ReadingsChart: chart; x: 16; y: 60; width: 358; height: 170; shows: readings; chartType: "line"; xField: "time"; yField: "degrees"
- ReadingsTable: table; x: 16; y: 240; width: 358; height: 148; shows: readings
- SaveFileButton: button "Save as a spreadsheet"; x: 16; y: 396; width: 358; height: 42

## SaveFileButton clicked
- Export CSV readings

---

# Screen Settings

- LimitInput: text input; label: "Too warm above (°C)"; takes: "number"; x: 16; y: 70; width: 358; height: 66
- GapInput: text input; label: "Write it down every (seconds)"; takes: "number"; x: 16; y: 150; width: 358; height: 66
- AdjustInput: text input; label: "Add to every reading (°C)"; takes: "number"; x: 16; y: 230; width: 358; height: 66
- AdjustText: text "A micro:bit measures its own chip, so it reads a little high. Check it against a thermometer, then write the difference here, such as -3."; x: 16; y: 302; width: 358; height: 80
- SaveButton: button "Save"; x: 16; y: 390; width: 358; height: 46

## Screen starts
- LimitInput.text = limit
- GapInput.text = gap
- AdjustInput.text = adjust

## SaveButton clicked
- limit = float(LimitInput.text)
- gap = max(5, float(GapInput.text))
- adjust = float(AdjustInput.text)
- Toast "Saved"
`,
};
