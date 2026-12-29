# App Set lists

- event text: 3
- size: phone
- theme: light
- table rehearsals: id (number), day, place (remembered)

  | id | day | place |
  |---|---|---|
  | 1 | Tue 9 Feb | Music room |
  | 2 | Tue 16 Feb | School hall |

- table songs: rehearsal (number), title, key, minutes (number) (remembered)

  | rehearsal | title | key | minutes |
  |---|---|---|---|
  | 1 | River Road | G | 4 |
  | 1 | Paper Boats | D | 3 |

- variable chosen = 1

# Screen Rehearsals

- HeadingText: text "Rehearsals"; x: 24; y: 24; width: 342; height: 36
- RehearsalCards: cards; x: 24; y: 76; width: 342; height: 400; shows: rehearsals; titleField: "day"; bodyField: "place"
- NewRehearsalButton: button "New rehearsal"; x: 24; y: 490; width: 342; height: 46

// Open the rehearsal they tapped.
## RehearsalCards.item clicked
- chosen = RehearsalCards.clickedItem.id
- Go to Set list
## NewRehearsalButton clicked
- Go to New rehearsal

# Screen New rehearsal

- DayInput: text input; label: "Day"; x: 24; y: 76; width: 342; height: 66
- PlaceInput: text input; label: "Place"; x: 24; y: 156; width: 342; height: 66
- SaveRehearsalButton: button "Save rehearsal"; x: 24; y: 240; width: 342; height: 46

// Keep the rehearsal, then show them all.
## SaveRehearsalButton clicked
- Add row to rehearsals: id = count(rehearsals) + 1, day = DayInput.text, place = PlaceInput.text
- Go to Rehearsals

# Screen Set list

- BackButton: button "Back"; x: 24; y: 16; width: 90; height: 42
- SongCards: cards; x: 24; y: 76; width: 342; height: 400; shows: songs; titleField: "title"; bodyField: "key"
- RemoveButton: button "Remove"; in: SongCards; width: 120; height: 36
- TotalText: text ""; x: 24; y: 490; width: 342; height: 28
- AddSongButton: button "Add a song"; x: 24; y: 530; width: 342; height: 46

// Show only this rehearsal's songs.
## Screen starts
- Filter SongCards by "rehearsal" == chosen
- TotalText.text = "{sum(songs, "minutes")} minutes"
## BackButton clicked
- Go to Rehearsals
## RemoveButton clicked
- Remove songs[RemoveButton.index]
## AddSongButton clicked
- Go to Add a song

# Screen Add a song

- TitleInput: text input; label: "Song"; x: 24; y: 76; width: 342; height: 66
- MinutesInput: text input; label: "Minutes"; takes: "number"; x: 24; y: 156; width: 342; height: 66
- KeyPicker: dropdown; options: "C, D, E, G, A"; value: "C"; x: 24; y: 236; width: 342; height: 42
- SaveButton: button "Save song"; x: 24; y: 300; width: 342; height: 46

// Keep the song, then show the list again.
## SaveButton clicked
- Add row to songs: rehearsal = chosen, title = TitleInput.text, key = KeyPicker.value, minutes = MinutesInput.value
- Go to Set list
