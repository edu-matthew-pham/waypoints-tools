// Changes Log: case-timeline.js for building and engineering jobs, with cost, days and who agreed. It records; it never checks a design
// or says who should pay. A fix to one usually belongs in both.
export default {
  id: 'changes-log',
  title: 'Changes Log',
  tier: 'work',
  blurb: 'For building and engineering jobs: what changed or was assumed, why, the extra cost and days, and who agreed. Print it for the client.',
  tags: ['Form', 'Photo', 'Print', 'Money'],
  text: `# App Changes Log

- event text: 3
- size: phone
- undo after removing: on
- extension export
- variable newPhoto = ""
- variable personName = "Example Engineering" (remembered)
- variable caseName = "Shed slab, 12 Sample Road" (remembered)
- variable reference = "" (remembered)
- computed gaps = sum(entries, "gap")
- computed photos = sum(entries, "hasPhoto")
- variable maxPhotos = 8
- computed agreedTotal = sum(entries, "agreedCost")
- computed openTotal = sum(entries, "cost") - agreedTotal
- table entries: date, whatChanged, why, kind, cost (number), days (number), agreedBy, evidence, photo (picture), gap (computed), hasPhoto (computed), agreedCost (computed) (remembered)
  - computed gap = if(evidence == "", 1, 0)
  - computed hasPhoto = if(photo == "", 0, 1)
  - computed agreedCost = if(agreedBy == "", 0, cost)

  | date | whatChanged | why | kind | cost | days | agreedBy | evidence | photo |
  |---|---|---|---|---|---|---|---|---|
  | 2026-10-05 | Assumed the soil report from 2024 still applies | No new report was supplied with the brief. | Assumption | 0 | 0 | Dana (client) | Email to client, 5 October |  |
  | 2026-10-19 | Slab made 2 m longer | The client wants room for a workbench. | Client request | 1800 | 2 | Dana (client) | Marked-up drawing, 19 October |  |
  | 2026-11-02 | Old pipe found under the slab | It is not on any drawing we were given. | Site condition | 950 | 1 |  |  |  |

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

# Screen Changes

- MainMenu: menu; x: 0; y: 0; width: 390; height: 48; screens: "Changes, Print, About"; every screen: yes
- TitleText: text ""; style: heading; x: 20; y: 58; width: 350; height: 34
- CountText: text ""; style: caption; x: 20; y: 92; width: 350; height: 44
- AddButton: button "+ Add a change or assumption"; x: 20; y: 142; width: 350; height: 48
  - behaviour OpensForm; screen: Change
- EntryCards: cards; x: 20; y: 200; width: 350; height: 480; lists: entries; layout: "stack"; search: yes
  - behaviour OpensForm; screen: Change
- CardDate: text "{asDate(row.date)}  ·  {row.kind}"; style: caption; x: 10; y: 6; width: 296; height: 22; in: EntryCards
- CardWhat: text "{row.whatChanged}"; x: 10; y: 30; width: 216; height: 46; in: EntryCards
- CardCost: text "{asMoney(row.cost)}  ·  {if(row.days == 1, \\"1 day\\", \\"{row.days} days\\")}  ·  {if(row.agreedBy == \\"\\", \\"Not agreed yet\\", \\"Agreed by {row.agreedBy}\\")}"; x: 10; y: 78; width: 222; height: 28; style: caption; in: EntryCards
- CardEvidence: text "{if(row.evidence == \\"\\", \\"No evidence listed yet\\", row.evidence)}"; style: caption; x: 10; y: 108; width: 216; height: 22; in: EntryCards; colour: "#5a4a00"
- CardPhoto: image; picture: row.photo; x: 236; y: 30; width: 70; height: 70; in: EntryCards; hidden: row.photo == ""

## Screen starts
- Sort entries by date
- TitleText.text = if(caseName == "", "Changes and assumptions", caseName)

## Always
- CountText.text = "Agreed {asMoney(agreedTotal)}. Not agreed yet {asMoney(openTotal)}.\\n{gaps} with no evidence listed."

# Screen Change

- height: 1110
- DateInput: text input; label: "When did it come up?"; takes: "date"; x: 20; y: 60; width: 350; height: 66; savesTo: "entries.date"
  - behaviour MustBeFilledIn
- WhatInput: text input; label: "What changed, or what are you assuming?"; x: 20; y: 136; width: 350; height: 66; savesTo: "entries.whatChanged"
  - behaviour MustBeFilledIn
- DetailInput: text input; label: "Why?"; takes: "long"; x: 20; y: 212; width: 350; height: 130; savesTo: "entries.why"
- KindPicker: dropdown; label: "What kind is it?"; options: "Client request, Assumption, Site condition, Drawing update, Other"; value: "Client request"; x: 20; y: 352; width: 350; height: 66; savesTo: "entries.kind"
- CostInput: text input "0"; label: "Extra cost ($, 0 if none)"; takes: "number"; x: 20; y: 428; width: 350; height: 66; savesTo: "entries.cost"
- DaysInput: text input "0"; label: "Extra days (0 if none)"; takes: "number"; x: 20; y: 504; width: 350; height: 66; savesTo: "entries.days"
- AgreedInput: text input; label: "Who agreed, if anyone yet?"; x: 20; y: 580; width: 350; height: 66; savesTo: "entries.agreedBy"
- EvidenceInput: text input; label: "What shows it, such as an email?"; x: 20; y: 656; width: 350; height: 66; savesTo: "entries.evidence"
- PhotoButton: photo; x: 20; y: 732; width: 350; height: 190
- PhotoPreview: image; x: 20; y: 732; width: 350; height: 190; hidden: yes
- NoPhotoButton: button "Take this photo off"; x: 20; y: 932; width: 350; height: 40; colour: "#5a6478"; hidden: yes
- SaveButton: button "Save"; x: 20; y: 982; width: 350; height: 48
  - behaviour ChecksForm; within: screen
  - behaviour SavesForm; table: entries; then: Changes
- RemoveButton: button "Remove this entry"; x: 20; y: 1040; width: 350; height: 44; colour: "#8a2f2f"
  - behaviour RemovesRow; table: entries; then: Changes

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
- CaseInput: text input; label: "Job"; x: 20; y: 136; width: 350; height: 66
- ReferenceInput: text input; label: "Job number"; x: 20; y: 212; width: 350; height: 66
- PrintButton: button "Print the log"; x: 20; y: 294; width: 350; height: 48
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
- Print entries: title = "Changes and assumptions", from = "{personName}", to = "{caseName}\\n{reference}", date = "Printed {asDate(today())}", columns = "date, whatChanged, why, cost, days, agreedBy, evidence, photo", money = "cost", totals = "Not agreed yet: {asMoney(openTotal)}\\nAgreed: {asMoney(agreedTotal)}", note = "In date order, as recorded on the job."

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
- Go to Changes

# Screen About

- AboutText: formatted text; x: 20; y: 60; width: 350; height: 620

  ~~~
  # About this app
  It keeps what was assumed, what changed, and why, and prints it in date order.

  ## It doesn't
  - check a design or a calculation
  - say who should pay
  - send anything to anyone

  Your contract may say how and when to give notice of a change. Check it.

  ## Where it's kept
  Only in this browser, on this device. Clearing the browser's data removes it, so save a copy. There's room for 8 photos.

  > The example is made up. The words are samples, not legal advice.
  ~~~
`,
};
