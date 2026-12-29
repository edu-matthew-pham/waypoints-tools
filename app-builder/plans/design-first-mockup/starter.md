# App Set lists

- event text: 3
- size: phone
- table rehearsals: day, place (remembered)

  | day | place |
  | --- | --- |
  | Tue 9 Feb | Music room |
  | Tue 16 Feb | School hall |

- table songs: title, key, minutes (remembered)

  | title | key | minutes |
  | --- | --- | --- |
  | River Road | G | 4 |
  | Paper Boats | D | 3 |


# Screen Rehearsals

- RehearsalsCards: cards; shows: rehearsals; titleField: "day"; bodyField: "place"; x: 24; y: 24; width: 342; height: 200
- NewRehearsalButton: button "New rehearsal"; x: 24; y: 234; width: 342; height: 46

## RehearsalsCards.item clicked
- Go to Set list
## NewRehearsalButton clicked
- Go to New rehearsal

# Screen New rehearsal

- DayInput: text input; label: "Day"; x: 24; y: 24; width: 342; height: 66
- PlaceInput: text input; label: "Place"; x: 24; y: 100; width: 342; height: 66
- SaveRehearsalButton: button "Save rehearsal"; x: 24; y: 176; width: 342; height: 46

## SaveRehearsalButton clicked
- Go to Rehearsals

# Screen Set list

- SongsCards: cards; shows: songs; titleField: "title"; bodyField: "key"; x: 24; y: 24; width: 342; height: 200
- TotalMinutesText: text "Total minutes"; x: 24; y: 234; width: 342; height: 28
- RemoveButton: button "Remove"; x: 24; y: 272; width: 342; height: 46
- AddASongButton: button "Add a song"; x: 24; y: 328; width: 342; height: 46
- BackButton: button "Back"; x: 24; y: 384; width: 342; height: 46

## AddASongButton clicked
- Go to Add a song
## BackButton clicked
- Go to Rehearsals

# Screen Add a song

- SongInput: text input; label: "Song"; x: 24; y: 24; width: 342; height: 66
- KeyPicker: dropdown; options: "One, Two"; value: "One"; x: 24; y: 100; width: 342; height: 42
- MinutesInput: text input; label: "Minutes"; x: 24; y: 152; width: 342; height: 66
- SaveSongButton: button "Save song"; x: 24; y: 228; width: 342; height: 46

## SaveSongButton clicked
- Go to Set list
