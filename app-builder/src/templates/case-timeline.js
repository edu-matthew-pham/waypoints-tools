// My Case Timeline: a dated record with the evidence for each entry, printed for someone else. It records; it never advises or works out
// deadlines. changes-log.js is the same app for jobs, with cost, days and who agreed, so a fix to one usually belongs in both.
export default {
  id: 'case-timeline',
  title: 'My Case Timeline',
  tier: 'work',
  blurb: 'Write down what happened, when, and what shows it, with a photo if you have one. Then print it in date order for someone else to read.',
  tags: ['Form', 'Photo', 'Print', 'Backup'],
  text: `# App My Case Timeline

- event text: 3
- size: phone
- undo after removing: on
- extension export
- variable newPhoto = ""
- variable personName = "Sam Example" (remembered)
- variable caseName = "Bond for 4 Example Street" (remembered)
- variable reference = "" (remembered)
- computed gaps = sum(entries, "gap")
- computed photos = sum(entries, "hasPhoto")
- variable maxPhotos = 8
- table entries: date, whatHappened, details, kind, evidence, photo (picture), gap (computed), hasPhoto (computed) (remembered)
  - computed gap = if(evidence == "", 1, 0)
  - computed hasPhoto = if(photo == "", 0, 1)

  | date | whatHappened | details | kind | evidence | photo |
  |---|---|---|---|---|---|
  | 2026-02-03 | Moved in | There was already a stain on the bedroom carpet, beside the window. | Event | Condition report, page 3 |  |
  | 2026-02-10 | Emailed the agent about the stain | Asked for it to be added to the condition report. | Message | Email, 10 February |  |
  | 2026-02-12 | The agent replied | They said they would note it on the file. | Message | Email, 12 February |  |
  | 2026-08-20 | Moved out | Cleaned the unit and returned the keys at 3 pm. | Event | Key receipt |  |
  | 2026-08-27 | The agent claimed $400 from the bond | The claim is for the bedroom carpet. | Letter |  |  |

# Function PutPhoto(picture)

- newPhoto = picture
### picture == ""
- Hide PhotoPreview
- Hide NoPhotoButton
- Show PhotoButton
### Else
- PhotoPreview.picture = picture
- Show PhotoPreview
- Show NoPhotoButton
- Hide PhotoButton

# Screen Timeline

- MainMenu: menu; x: 0; y: 0; width: 390; height: 48; screens: "Timeline, Print, About"; every screen: yes
- TitleText: text ""; style: heading; x: 20; y: 58; width: 350; height: 34
- CountText: text ""; style: caption; x: 20; y: 92; width: 350; height: 24
- AddButton: button "+ Add something that happened"; x: 20; y: 122; width: 350; height: 48
  - behaviour OpensForm; screen: Entry
- EntryCards: cards; x: 20; y: 180; width: 350; height: 500; lists: entries; layout: "stack"; search: yes
  - behaviour OpensForm; screen: Entry
- CardDate: text "{asDate(row.date)}  ·  {row.kind}"; style: caption; x: 10; y: 6; width: 296; height: 22; in: EntryCards
- CardWhat: text "{row.whatHappened}"; x: 10; y: 30; width: 216; height: 46; in: EntryCards
- CardEvidence: text "{if(row.evidence == \\"\\", \\"No evidence listed yet\\", row.evidence)}"; style: caption; x: 10; y: 80; width: 216; height: 22; in: EntryCards; colour: "#5a4a00"
- CardPhoto: image; picture: row.photo; x: 236; y: 30; width: 70; height: 70; in: EntryCards; hidden: row.photo == ""

## Screen starts
- Sort entries by date
- TitleText.text = if(caseName == "", "Timeline of events", caseName)

## Always
- CountText.text = "{count(entries)} entries. {gaps} with no evidence listed."

# Screen Entry

- height: 880
- DateInput: text input; label: "When did it happen?"; takes: "date"; x: 20; y: 60; width: 350; height: 66; savesTo: "entries.date"
  - behaviour MustBeFilledIn
- WhatInput: text input; label: "What happened?"; x: 20; y: 136; width: 350; height: 66; savesTo: "entries.whatHappened"
  - behaviour MustBeFilledIn
- DetailInput: text input; label: "More details"; takes: "long"; x: 20; y: 212; width: 350; height: 130; savesTo: "entries.details"
- KindPicker: dropdown; label: "What kind of thing is it?"; options: "Event, Message, Letter, Payment, Phone call, Other"; value: "Event"; x: 20; y: 352; width: 350; height: 66; savesTo: "entries.kind"
- EvidenceInput: text input; label: "What shows it, such as an email?"; x: 20; y: 428; width: 350; height: 66; savesTo: "entries.evidence"
- PhotoButton: photo; x: 20; y: 504; width: 350; height: 190
- PhotoPreview: image; x: 20; y: 504; width: 350; height: 190; hidden: yes
- NoPhotoButton: button "Take this photo off"; x: 20; y: 704; width: 350; height: 40; colour: "#5a6478"; hidden: yes
- SaveButton: button "Save"; x: 20; y: 754; width: 350; height: 48
  - behaviour ChecksForm; within: screen
  - behaviour SavesForm; table: entries; then: Timeline
- RemoveButton: button "Remove this entry"; x: 20; y: 812; width: 350; height: 44; colour: "#8a2f2f"
  - behaviour RemovesRow; table: entries; then: Timeline

## Screen starts
### SaveButton.SavesForm.isNew == true
- DateInput.text = today()
- PutPhoto(picture = "")
### Else
- PutPhoto(picture = entries[SaveButton.SavesForm.place].photo)

## PhotoButton.photo taken
### photos >= maxPhotos
- Toast "This browser has room for {maxPhotos} photos here. List the photo by name in the box above instead."
### Else
- PutPhoto(picture = PhotoButton.picture)

## NoPhotoButton clicked
- PutPhoto(picture = "")

## SaveButton.SavesForm saved
- entries[SaveButton.SavesForm.place].photo = newPhoto

# Screen Print

- NameInput: text input; label: "Your name"; x: 20; y: 60; width: 350; height: 66
- CaseInput: text input; label: "What is it about?"; x: 20; y: 136; width: 350; height: 66
- ReferenceInput: text input; label: "Case number"; x: 20; y: 212; width: 350; height: 66
- PrintButton: button "Print my timeline"; x: 20; y: 294; width: 350; height: 48
- GapText: text ""; x: 20; y: 350; width: 350; height: 48; style: caption
- BackupButton: button "Save a copy"; x: 20; y: 410; width: 170; height: 46; colour: "#5a6478"
- RestoreButton: button "Open a copy"; x: 200; y: 410; width: 170; height: 46; colour: "#5a6478"
- BackupText: text "A copy is a file with everything in it. Keep your original photos too."; x: 20; y: 464; width: 350; height: 44; style: caption
- ClearButton: button "Clear the example and start mine"; x: 20; y: 530; width: 350; height: 46; colour: "#8a2f2f"

## Screen starts
- NameInput.text = personName
- CaseInput.text = caseName
- ReferenceInput.text = reference
- GapText.text = "Every entry lists its evidence."
### gaps > 0
- GapText.text = "{gaps} with no evidence listed. You can still print."

## NameInput.text changed
- personName = NameInput.text

## CaseInput.text changed
- caseName = CaseInput.text

## ReferenceInput.text changed
- reference = ReferenceInput.text

## PrintButton clicked
- Sort entries by date
- Print entries: title = "Timeline of events", from = "{personName}", to = "{caseName}\\n{reference}", date = "Printed {asDate(today())}", columns = "date, whatHappened, details, evidence, photo", note = "Events are in date order. This is my own account."

## BackupButton clicked
- Export backup

## RestoreButton clicked
- Import backup

## ClearButton clicked
- Confirm "clear": message = "Remove every entry and start again?"

## Dialog "clear" confirmed
- Clear entries
- personName = ""
- caseName = ""
- reference = ""
- Go to Timeline

# Screen About

- AboutText: formatted text; x: 20; y: 60; width: 350; height: 620

  ~~~
  # About this app
  It keeps what happened, when, and what shows it, and prints it in date order.

  ## It doesn't
  - say whether you have a good case
  - work out deadlines
  - send anything to anyone

  Ask your tribunal what it needs, and when. A community legal centre can help with advice.

  ## Where it's kept
  Only in this browser, on this device. Clearing the browser's data removes it, so save a copy. There's room for 8 photos.

  > The example is made up. The words are samples, not legal advice.
  ~~~
`,
};
