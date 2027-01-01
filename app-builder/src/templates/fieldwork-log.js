// A log for work outside: each find is a pin on a map. Shows Maps & location, Speech, Data from websites, and CSV files in
// and out. The finds are made up, round a public lake.
export default {
  id: 'fieldwork-log',
  title: 'Fieldwork Log',
  tier: 'data',
  also: 'science',
  blurb: 'Log what you find outside, where you are or where you tap the map. Say your notes, get the forecast, and compare with what others have seen nearby.',
  tags: ['Maps', 'Speech', 'Data from websites', 'Phone'],
  text: `# App Fieldwork Log

- event text: 3
- size: phone
- extension export
- extension maps
- extension speech
- extension webdata
- variable placeLat = 0
- variable placeLon = 0
- variable placed = false
- table finds: what, kind, notes, date, lat (number), lon (number) (remembered)

  | what | kind | notes | date | lat | lon |
  |---|---|---|---|---|---|
  | Black swan | Bird | Two adults and four grey cygnets near the reeds. | 2027-03-02 | -37.5478 | 143.8262 |
  | River red gum | Plant | Old tree with a hollow about 6 metres up. | 2027-03-02 | -37.5512 | 143.8339 |
  | Water test 1 | Water | 17 degrees, pH 7.6. A little cloudy. | 2027-03-02 | -37.5441 | 143.8351 |
  | Rakali | Mammal | Swimming close to the bank. White tip on its tail. | 2027-03-09 | -37.5529 | 143.8275 |

- table forecast: date, low (number), high (number), rain (number), sky
- table seen: name, kind, date, lat (number), lon (number)

# Function PlaceFind(lat, lon)

// Where the new find goes. A place on the map, or where this phone is.
- placeLat = lat
- placeLon = lon
- placed = true
- PlaceText.text = "At {round(lat, 4)}, {round(lon, 4)}"

# Screen Map

- MainMenu: menu; x: 0; y: 0; width: 390; height: 48; every screen: yes
- FindsMap: map; x: 0; y: 48; width: 390; height: 340; shows: finds; titleField: "what"
- FindTitle: text "Tap a pin"; x: 20; y: 400; width: 350; height: 32
- FindText: text ""; x: 20; y: 434; width: 350; height: 88
- ReadButton: button "Read it aloud"; x: 20; y: 530; width: 170; height: 46
- WhereButton: button "Where am I?"; x: 200; y: 530; width: 170; height: 46; colour: "#5a6478"
- OpenButton: button "Open a CSV"; x: 20; y: 586; width: 170; height: 46; colour: "#5a6478"
- SaveButton: button "Download CSV"; x: 200; y: 586; width: 170; height: 46; colour: "#5a6478"

## Screen starts
- ReadButton.enabled = false

## FindsMap.item clicked
- FindTitle.text = FindsMap.clickedItem.what
- FindText.text = "{FindsMap.clickedItem.kind}, {FindsMap.clickedItem.date}. {FindsMap.clickedItem.notes}"
- ReadButton.enabled = true
### Location.lat != ""
- FindTitle.text = "{FindsMap.clickedItem.what}, {round(distance(Location.lat, Location.lon, FindsMap.clickedItem.lat, FindsMap.clickedItem.lon), 1)} km away"

## ReadButton clicked
- Stop speech
- Say "{FindTitle.text}. {FindText.text}": controls = true

## WhereButton clicked
- Find location

## Location found
- Centre FindsMap: lat = Location.lat, lon = Location.lon, zoom = 15

## OpenButton clicked
- Import CSV to finds

## finds imported
- Centre FindsMap

## SaveButton clicked
- Export CSV finds

# Screen Add

- WhatInput: text input; label: "What did you find?"; x: 20; y: 60; width: 350; height: 66
  - behaviour MustBeFilledIn
- KindInput: dropdown; x: 20; y: 136; width: 350; height: 42; options: "Bird, Mammal, Reptile, Insect, Plant, Water, Other"; value: "Bird"
- NotesInput: text input; label: "Notes"; takes: "long"; x: 20; y: 188; width: 350; height: 104
- SpeakButton: button "Say your notes"; x: 20; y: 300; width: 350; height: 40; colour: "#5a6478"
- PlaceText: text "Tap the map where it was"; x: 20; y: 350; width: 210; height: 40
- HereButton: button "I'm there"; x: 240; y: 350; width: 130; height: 40; colour: "#5a6478"
- PlaceMap: map; x: 20; y: 398; width: 350; height: 190; shows: finds; titleField: "what"
- AddButton: button "Add this find"; x: 20; y: 600; width: 350; height: 48
  - behaviour ChecksForm; within: screen

## Screen starts
- placed = false

## SpeakButton clicked
- Listen for NotesInput

## PlaceMap clicked
- PlaceFind(lat = PlaceMap.clickedLat, lon = PlaceMap.clickedLon)

## HereButton clicked
- Find location

## Location found
- PlaceFind(lat = Location.lat, lon = Location.lon)
- Centre PlaceMap: lat = Location.lat, lon = Location.lon, zoom = 16

## AddButton clicked
### AddButton.ChecksForm.passed == true
#### placed == false
- Toast "Tap the map to say where it was."
#### Else
- Add row to finds: what = WhatInput.text, kind = KindInput.value, notes = NotesInput.text, date = today(), lat = placeLat, lon = placeLon
- WhatInput.text = ""
- NotesInput.text = ""
- PlaceText.text = "Tap the map where it was"
- placed = false
- Go to Map

# Screen Nearby

- TownInput: text input "Ballarat"; label: "Town or city"; x: 20; y: 60; width: 230; height: 66
- GoButton: button "Get data"; x: 260; y: 82; width: 110; height: 44
- ForecastTable: table; x: 20; y: 138; width: 350; height: 200; shows: forecast; columns: "date, low, high, rain, sky"
- SeenTitle: text "What others have seen within 10 km"; x: 20; y: 348; width: 350; height: 30
- SeenMap: map; x: 20; y: 380; width: 350; height: 220; shows: seen; titleField: "name"
- SeenText: text "Choose a town, then Get data."; x: 20; y: 608; width: 350; height: 44

## GoButton clicked
- Import data to forecast: from = "weather", place = TownInput.text, days = 5
- Import data to seen: from = "wildlife", place = TownInput.text

## seen imported
- SeenText.text = "{count(seen)} sightings, newest first. Tap a pin."

## SeenMap.item clicked
- SeenText.text = "{SeenMap.clickedItem.name} ({SeenMap.clickedItem.kind}), {SeenMap.clickedItem.date}"
`,
};
