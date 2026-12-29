export default {
  id: 'logbook',
  title: 'Personal Logbook & Journal',
  tier: 'common',
  blurb: 'Auto-stamped logbook with today() and time(), category tags, live search filter, and remembered browser storage.',
  tags: ['Tables', 'Container', 'Filter', 'today()', 'Remember'],
  text: `# App Personal Logbook

- event text: 3
- rearrange on phones: on
- theme: warm
- variable selectedIdx = -1
- table entries: date, time, tag, note (remembered)

  | date | time | tag | note |
  |---|---|---|---|
  | 2026-12-14 | 16:30 | Reading | Finished chapter 4 of the science fiction novel. |
  | 2026-12-15 | 17:15 | Exercise | 25 minute brisk walk around the park loop. |
  | 2026-12-16 | 08:40 | Study | Reviewed flashcards before class — 8 out of 8! |

# Function AddEntry()
## NoteInput.text != ""
- Add row to entries: date = today(), time = time(), tag = TagPicker.value, note = NoteInput.text
- NoteInput.text = ""
- CountText.text = "{count(entries)} entries"
- PreviewText.text = "Saved at {time()}."

# Screen Logbook
- HeaderRow: container; x: 24; y: 18; width: 752; height: 36; layout: "row"; gap: 16; padding: 0; align: center; border: no
- Title: text "Personal Logbook"; width: 340; height: 34; in: HeaderRow; fill: yes
- CountText: text "3 entries"; width: 200; height: 28; in: HeaderRow
- AddBar: container; x: 24; y: 58; width: 752; height: 62; layout: "row"; align: end; gap: 10; padding: 0; border: no
- TagPicker: dropdown; width: 150; height: 42; options: "Reading, Study, Exercise, Idea, General"; value: "Study"; in: AddBar
- NoteInput: text input; label: "What happened?"; width: 454; height: 62; in: AddBar; fill: yes
- SaveButton: button "Add entry"; width: 128; height: 42; colour: "#2f6fdd"; in: AddBar
- FilterBar: container; x: 24; y: 126; width: 752; height: 62; layout: "row"; align: end; gap: 12; padding: 0; border: no
- SearchInput: text input; label: "Search"; width: 420; height: 62; in: FilterBar; fill: yes
- TagFilter: dropdown; width: 200; height: 40; options: "All, Reading, Study, Exercise, Idea, General"; value: "All"; in: FilterBar
- DeleteButton: button "Delete selected"; width: 148; height: 40; colour: "#e5484d"; in: FilterBar
- LogView: table; x: 24; y: 200; width: 752; height: 270; shows: entries
- PreviewPanel: container; x: 24; y: 484; width: 752; height: 92; layout: "column"; gap: 6; padding: 14; colour: "#fff7ed"
- PreviewText: text "Click any entry above to read it here. New entries get today’s date and the time."; width: 720; height: 64; in: PreviewPanel; fill: yes

## Screen starts
- CountText.text = "{count(entries)} entries"

## SaveButton clicked
- AddEntry()

## NoteInput submitted
- AddEntry()

## SearchInput.text changed
- Filter LogView by "any" contains SearchInput.text

## TagFilter changed
### TagFilter.value == "All"
- Filter LogView by "tag" == ""
### Else
- Filter LogView by "tag" == TagFilter.value

## LogView.item clicked
- selectedIdx = indexOf(entries, LogView.clickedItem)
- PreviewText.text = "[{LogView.clickedItem.tag}] {LogView.clickedItem.date} {LogView.clickedItem.time} — {LogView.clickedItem.note}"

## DeleteButton clicked
### selectedIdx >= 0 and selectedIdx < count(entries)
- Remove entries[selectedIdx]
- selectedIdx = -1
- PreviewText.text = "Entry deleted."
- CountText.text = "{count(entries)} entries"
`,
};
