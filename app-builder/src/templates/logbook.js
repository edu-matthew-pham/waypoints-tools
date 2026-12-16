export default {
  id: 'logbook',
  title: 'Personal Logbook & Journal',
  tier: 'common',
  blurb: 'Auto-stamped logbook with today() and time(), category tags, live search filter, and remembered browser storage.',
  tags: ['Tables', 'Filter', 'today()', 'time()', 'Remember'],
  text: `# App Personal Logbook
- theme: warm
- variable selectedNote = ""
- table Entries: date, time, tag, note (remembered)

  | date | time | tag | note |
  |---|---|---|---|
  | 2026-12-14 | 16:30 | Reading | Finished chapter 4 of the science fiction novel. |
  | 2026-12-15 | 17:15 | Exercise | 25 minute brisk walk around the park loop. |
  | 2026-12-16 | 08:40 | Study | Reviewed flashcards before class — 8 out of 8! |

# Screen Logbook
- Title: text "Personal Logbook"; x: 24; y: 18; width: 340; height: 34
- CountText: text "3 entries"; x: 560; y: 22; width: 216; height: 28
- TagPick: dropdown; x: 24; y: 68; width: 150; height: 42; options: "Reading, Study, Exercise, Idea, General"; value: "Study"
- NoteInput: text input ""; x: 184; y: 68; width: 454; height: 42
- SaveBtn: button "Add entry"; x: 648; y: 68; width: 128; height: 42; colour: "#2f6fdd"
- SearchInput: text input ""; x: 24; y: 126; width: 420; height: 40
- FilterTag: dropdown; x: 456; y: 126; width: 200; height: 40; options: "All, Reading, Study, Exercise, Idea, General"; value: "All"
- DeleteBtn: button "Delete selected"; x: 668; y: 126; width: 108; height: 40; colour: "#e5484d"
- LogView: table; x: 24; y: 180; width: 752; height: 290; shows: Entries
- PreviewBox: box; x: 24; y: 484; width: 752; height: 92; colour: "#fff7ed"
- PreviewText: text "Click any entry above to read it here. New entries are stamped with today() and time()."; x: 40; y: 496; width: 720; height: 68

## Screen starts
- CountText.text = "{count(Entries)} entries"

## SaveBtn clicked
### NoteInput.text != ""
- Add row to Entries: date = today(), time = time(), tag = TagPick.value, note = NoteInput.text
- NoteInput.text = ""
- CountText.text = "{count(Entries)} entries"
- PreviewText.text = "Saved at {today()} {time()}."

## Enter in NoteInput
### NoteInput.text != ""
- Add row to Entries: date = today(), time = time(), tag = TagPick.value, note = NoteInput.text
- NoteInput.text = ""
- CountText.text = "{count(Entries)} entries"
- PreviewText.text = "Saved at {today()} {time()}."

## SearchInput.text changes
- Filter LogView: "any" contains SearchInput.text

## FilterTag changed
### FilterTag.value == "All"
- Filter LogView: "tag" == ""
### Else
- Filter LogView: "tag" == FilterTag.value

## LogView item clicked
- selectedNote = LogView.clickedItem.note
- PreviewText.text = "[{LogView.clickedItem.tag}] {LogView.clickedItem.date} {LogView.clickedItem.time} — {LogView.clickedItem.note}"

## DeleteBtn clicked
### selectedNote != ""
#### For each row in Entries
##### row.note == selectedNote
- Remove Entries[index]
- selectedNote = ""
- PreviewText.text = "Entry deleted."
#### Always
- CountText.text = "{count(Entries)} entries"
`,
};
