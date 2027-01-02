// Development Record: the professional learning someone does, what they took from it, and whether it helped. For a teacher, an engineer, a
// nurse, a lawyer. It adds up hours and prints a log. It never says whether someone has met a rule: bodies differ, and their rules change.
// To suit other work, change the tables kinds and standards. The example rows are made when it first opens, so their dates are never old.
export default {
  id: 'development-record',
  title: 'Development Record',
  tier: 'work',
  blurb: 'Log courses, reading and other professional learning, with hours, what you learned and whether it helped. See your totals, and print a log for the dates you choose.',
  tags: ['Form', 'Totals', 'Links', 'Print', 'Phone'],
  text: `# App Development Record

- event text: 3
- size: phone
- undo after removing: on
- extension export
- variable started = false (remembered)
- variable myName = "" (remembered)
- variable myNumber = "" (remembered)
- variable goal = 20 (remembered)
- variable unit = "hours" (remembered)
- variable periodStart = "" (remembered)
- variable periodEnd = "" (remembered)
- variable lastCopy = "" (remembered)
- variable oldName = ""
- variable added = 0
- variable newName = ""
- list parts = []
- computed oneUnit = if(unit == "hours", "hour", if(unit == "units", "unit", "point"))
- computed total = round(sum(activities, "counted"), 2)
- computed toWrite = count(filter(activities, "progress", "To write up"))
- computed toTry = count(filter(activities, "progress", "How did it go?"))

- table activities: date, title, hours (number), kind, provider, standards, learned, next, result, link, inPeriod (computed), isDone (computed), counted (computed), progress (computed), what (computed), story (computed) (remembered)
  - computed inPeriod = if(periodStart != "" and date < periodStart, 0, if(periodEnd != "" and date > periodEnd, 0, 1))
  - computed isDone = if(inPeriod == 1 and date <= today(), 1, 0)
  - computed counted = if(isDone == 1, hours, 0)
  - computed progress = if(date > today(), "Coming up", if(learned == "", "To write up", if(next != "" and result == "", "How did it go?", "Written up")))
  - computed what = "{title}{if(provider == "", "", " ({provider})")}"
  - computed story = "{learned}{if(next == "", "", "\\nTo try: {next}")}{if(result == "", "", "\\nHow it went: {result}")}"

- table kinds: kind, atLeast (number), done (computed), doneWords (computed) (remembered)
  - computed done = round(sum(filter(activities, "kind", kind), "counted"), 2)
  - computed doneWords = "{done}{if(atLeast > 0, " of {atLeast}", "")}"

  | kind | atLeast |
  |---|---|
  | Course or workshop | 5 |
  | Reading or watching | 0 |
  | Learning with colleagues | 5 |
  | Trying something at work | 0 |

- table standards: standard, times (number) (remembered)

  | standard | times |
  |---|---|
  | Know your field | 0 |
  | Plan and do the work well | 0 |
  | Check it and improve it | 0 |
  | Work with other people | 0 |

# Function HasStandard(name)

- found = false
## For each row in standards where row.standard == name
- found = true
## Always
- Return found

# Function TimesUsed(name, all)

// How many activities in the dates link to this standard.
- used = 0
## For each row in activities where all == true or row.isDone == 1
### indexOf(split(row.standards, ", "), name) >= 0
- used = used + 1
## Always
- Return used

# Function WithoutCommas(name)

// A tick list keeps its answers with commas between them, so a name can't have one in it.
- Return join(split(name, ", "), " / ")

# Function Renamed(words, old, new)

// The same standards, with one of them under its new name.
- out = ""
- parts = split(words, ", ")
## For each item in parts
- out = "{out}{if(out == "", "", ", ")}{if(item == old, new, item)}"
## Always
- Return out

# Screen Record

- MainMenu: menu; x: 0; y: 0; width: 390; height: 48; screens: "Record, Report, Set up, About"; every screen: yes
- TitleText: text "{total} of {goal} {unit}"; style: heading; x: 20; y: 58; width: 350; height: 34
- HoursBar: progress bar; x: 20; y: 96; width: 350; height: 30; value: 0; max: 100; says: "percent"
- PeriodText: text "{if(periodStart == "", "Any date", asDate(periodStart))} to {if(periodEnd == "", "today", asDate(periodEnd))}"; style: caption; x: 20; y: 130; width: 350; height: 22
- AddButton: button "+ Add an activity"; x: 20; y: 160; width: 350; height: 48
  - behaviour OpensForm; screen: Activity
- ProgressFilter: tick list; label: "Show"; look: buttons; x: 20; y: 218; width: 350; height: 106; filters: "ActivityCards.progress"
- ActivityCards: cards; x: 20; y: 334; width: 350; height: 320; lists: activities; layout: "stack"; search: yes
  - behaviour OpensForm; screen: Activity
- CardProgress: text "{row.progress}  ·  {asDate(row.date)}"; style: caption; x: 10; y: 6; width: 296; height: 22; in: ActivityCards
- CardTitle: text "{row.title}"; x: 10; y: 30; width: 296; height: 26; in: ActivityCards
- CardFacts: text "{row.hours} {if(row.hours == 1, oneUnit, unit)}{if(row.kind == "", "", "  ·  {row.kind}")}{if(row.inPeriod == 1, "", "  ·  not in these dates")}"; style: caption; x: 10; y: 60; width: 296; height: 22; in: ActivityCards
- CopyText: text "{if(count(activities) == 0, "", if(lastCopy == "", "No copy saved yet. You can save one in Set up.", "Last copy saved {asDate(lastCopy)}."))}"; style: caption; x: 20; y: 662; width: 350; height: 24

## Screen starts
### started == false
- started = true
- periodStart = daysAgo(200)
- periodEnd = daysAgo(-165)
- Add row to activities: date = daysAgo(-12), title = "First aid refresher (example)", hours = 3, kind = "Course or workshop", provider = "Example Training"
- Add row to activities: date = daysAgo(2), title = "Talk on giving clear feedback (example)", hours = 1.5, kind = "Course or workshop", provider = "Example Association", standards = "Work with other people"
- Add row to activities: date = daysAgo(24), title = "Watched a colleague run a meeting (example)", hours = 1, kind = "Learning with colleagues", standards = "Plan and do the work well, Work with other people", learned = "They sent the questions the day before, so people came ready.", next = "Send questions before my next two meetings."
- Add row to activities: date = daysAgo(61), title = "Book on checklists (example)", hours = 4, kind = "Reading or watching", standards = "Check it and improve it", learned = "Short lists get used. Long ones get skipped.", next = "Cut our handover list to one page.", result = "People use it now. Two steps had to go back in.", link = "https://example.com/my-notes"
### Always
- Sort activities by date: order = "down"
- HoursBar.value = if(goal > 0, min(100, total / goal * 100), 0)

# Screen Activity

- height: 1360
- ActivityPart: container; x: 10; y: 56; width: 370; height: 1290; layout: "column"; gap: 10; padding: 10; border: no
- TitleInput: text input; label: "What did you do?"; width: 350; height: 66; in: ActivityPart; savesTo: "activities.title"
  - behaviour MustBeFilledIn
- DateInput: text input; label: "When?"; takes: "date"; width: 350; height: 66; in: ActivityPart; savesTo: "activities.date"
  - behaviour MustBeFilledIn
- HoursInput: text input; label: "How many hours or units?"; takes: "number"; from: 0; width: 350; height: 66; in: ActivityPart; savesTo: "activities.hours"
  - behaviour MustBeFilledIn
- KindPicker: dropdown; label: "What kind?"; shows: kinds; field: "kind"; width: 350; height: 66; in: ActivityPart; savesTo: "activities.kind"
- ProviderInput: text input; label: "Who ran it, if anyone?"; width: 350; height: 66; in: ActivityPart; savesTo: "activities.provider"
- StandardTicks: tick list; label: "Which standards or goals?"; shows: standards; field: "standard"; width: 350; height: 192; in: ActivityPart; savesTo: "activities.standards"
- LearnedInput: text input; label: "What did you learn?"; takes: "long"; width: 350; height: 120; in: ActivityPart; savesTo: "activities.learned"
- NextInput: text input; label: "What will you try because of it?"; takes: "long"; width: 350; height: 100; in: ActivityPart; savesTo: "activities.next"
- ResultInput: text input; label: "Later: how did it go?"; takes: "long"; width: 350; height: 100; in: ActivityPart; savesTo: "activities.result"
- PrivateText: text "Leave out the names of students, patients and clients."; style: caption; width: 350; height: 24; in: ActivityPart
- LinkInput: text input; label: "Link to your certificate or notes"; width: 350; height: 66; in: ActivityPart; savesTo: "activities.link"
- OpenButton: button "Open the link"; width: 350; height: 44; colour: "#5a6478"; in: ActivityPart; hidden: yes
- SaveButton: button "Save"; width: 350; height: 48; in: ActivityPart
  - behaviour ChecksForm; within: screen
  - behaviour SavesForm; table: activities; then: Record
- RemoveButton: button "Remove it"; width: 350; height: 44; colour: "#8a2f2f"; in: ActivityPart
  - behaviour RemovesRow; table: activities; then: Record

## Screen starts
- Hide OpenButton
### SaveButton.SavesForm.isNew == true
- DateInput.text = today()
### Else if activities[SaveButton.SavesForm.place].link != ""
- Show OpenButton

## OpenButton clicked
- Open activities[SaveButton.SavesForm.place].link

// A link has to be a web address, as a file's place on one computer opens nowhere else.
## SaveButton clicked
- parts = split("{LinkInput.text}://", "://")
### LinkInput.text != "" and parts[0] != "https"
- SaveButton.ChecksForm.passed = false
- Toast "That isn’t a web link. In your drive, press Share and copy the link. It starts with https://"

## SaveButton.SavesForm saved
- activities[SaveButton.SavesForm.place].standards = join(StandardTicks.chosen, ", ")

# Function CountStandards()

## For each row in standards
- standards[index].times = TimesUsed(row.standard, false)

# Screen Report

- height: 1060
- ReportTitle: text "{total} of {goal} {unit}"; style: heading; x: 20; y: 58; width: 350; height: 34
- FromInput: text input; label: "From"; takes: "date"; x: 20; y: 98; width: 170; height: 66
- ToInput: text input; label: "To"; takes: "date"; x: 200; y: 98; width: 170; height: 66
- KindTotals: table; x: 20; y: 176; width: 350; height: 190; lists: kinds; columns: "kind, doneWords"; headings: "kind: Kind, doneWords: So far"
- StandardTotals: table; x: 20; y: 378; width: 350; height: 190; lists: standards; columns: "standard, times"; headings: "standard: Standard or goal, times: Activities"
- PrintLogButton: button "Print the log"; x: 20; y: 582; width: 350; height: 48
- PrintAllButton: button "Print it with what I learned"; x: 20; y: 640; width: 350; height: 48
- PrintHelp: text "To keep it as a file, choose Save as PDF when it prints."; style: caption; x: 20; y: 694; width: 350; height: 24
- SheetButton: button "Save as a spreadsheet"; x: 20; y: 726; width: 350; height: 46; colour: "#5a6478"
- ReportPage: container; x: 20; y: 790; width: 350; height: 250; layout: "column"; gap: 10; padding: 10; border: no; hidden: yes
  - behaviour PrintedPage; title: "Professional development record"; date: "Printed {asDate(today())}"; from: "{myName}{if(myNumber == "", "", "\\nRegistration number: {myNumber}")}"; note: "This is the person’s own record."
- DatesLine: text "{if(periodStart == "", "Up to", "{asDate(periodStart)} to")} {if(periodEnd == "", asDate(today()), asDate(periodEnd))}"; width: 330; height: 24; in: ReportPage
- TotalLine: text "Total: {total} {unit}"; width: 330; height: 24; in: ReportPage
- KindPage: table; width: 330; height: 120; in: ReportPage; lists: kinds where row.done > 0; columns: "kind, done"; headings: "kind: Kind, done: Total"
- LogTitle: text "Activities"; style: heading; width: 330; height: 30; in: ReportPage
- LogPage: table; width: 330; height: 200; in: ReportPage; lists: activities where row.isDone == 1; columns: "date, what, kind, standards, hours"; headings: "date: Date, what: Activity, kind: Kind, standards: Standards or goals, hours: Time"; dates: "words"
- LearnedTitle: text "What I learned"; style: heading; width: 330; height: 30; in: ReportPage
- LearnedPage: table; width: 330; height: 200; in: ReportPage; lists: activities where row.isDone == 1 and row.learned != ""; columns: "title, story"; headings: "title: Activity, story: What came of it"

## Screen starts
- FromInput.text = periodStart
- ToInput.text = periodEnd
- CountStandards()

## FromInput.text changed
- periodStart = FromInput.text
- CountStandards()

## ToInput.text changed
- periodEnd = ToInput.text
- CountStandards()

## PrintLogButton clicked
- Sort activities by date
- Hide LearnedTitle
- Hide LearnedPage
- Print ReportPage

## PrintAllButton clicked
- Sort activities by date
- Show LearnedTitle
- Show LearnedPage
- Print ReportPage

## SheetButton clicked
- Export CSV activities

# Screen Set up

- height: 940
- NameInput: text input; label: "Your name"; x: 20; y: 60; width: 350; height: 66
- NumberInput: text input; label: "Registration number, if you have one"; x: 20; y: 136; width: 350; height: 66
- StartInput: text input; label: "Count from"; takes: "date"; x: 20; y: 212; width: 170; height: 66
- EndInput: text input; label: "Count to"; takes: "date"; x: 200; y: 212; width: 170; height: 66
- GoalInput: text input; label: "How much to aim for"; takes: "number"; from: 0; x: 20; y: 288; width: 170; height: 66
- UnitPicker: dropdown; label: "Counted in"; options: "hours, units, points"; x: 200; y: 288; width: 170; height: 66
- GoalHelp: text "Your registration body sets how much you need, and what counts. Check with them, as it changes."; style: caption; x: 20; y: 358; width: 350; height: 44
- KindsButton: button "Change the kinds"; x: 20; y: 412; width: 350; height: 46
- StandardsButton: button "Change the standards or goals"; x: 20; y: 468; width: 350; height: 46
- BackupButton: button "Save a copy"; x: 20; y: 534; width: 170; height: 46; colour: "#5a6478"
- RestoreButton: button "Open a copy"; x: 200; y: 534; width: 170; height: 46; colour: "#5a6478"
- BackupText: text "{if(lastCopy == "", "No copy saved yet.", "Last copy saved {asDate(lastCopy)}.")} A record like this lasts for years, and a browser may not. Save a copy each time you add to it."; style: caption; x: 20; y: 588; width: 350; height: 64
- ClearButton: button "Clear the example and start mine"; x: 20; y: 664; width: 350; height: 46; colour: "#8a2f2f"

## Screen starts
- NameInput.text = myName
- NumberInput.text = myNumber
- StartInput.text = periodStart
- EndInput.text = periodEnd
- GoalInput.text = goal
- UnitPicker.value = unit

## NameInput.text changed
- myName = NameInput.text

## NumberInput.text changed
- myNumber = NumberInput.text

## StartInput.text changed
- periodStart = StartInput.text

## EndInput.text changed
- periodEnd = EndInput.text

## GoalInput.text changed
### GoalInput.value >= 0
- goal = GoalInput.value

## UnitPicker changed
- unit = UnitPicker.value

## KindsButton clicked
- Go to Kinds

## StandardsButton clicked
- Go to Standards

// The date goes in first, so the copy has it too.
## BackupButton clicked
- lastCopy = today()
- Export backup

## RestoreButton clicked
- Import backup

## Backup restored
- Go to Record

## ClearButton clicked
- Confirm "clear": message = "Remove every activity? Your kinds and standards stay."

## Dialog "clear" confirmed
- Clear activities
- lastCopy = ""
- Go to Record

# Screen Kinds

- KindsTitle: text "Kinds of learning"; style: heading; x: 20; y: 58; width: 350; height: 34
- KindsHelp: text "Tap one to rename it or set a minimum."; style: caption; x: 20; y: 94; width: 350; height: 24
- NewKindButton: button "+ Add a kind"; x: 20; y: 126; width: 350; height: 48
  - behaviour OpensForm; screen: Kind
- KindTable: table; x: 20; y: 186; width: 350; height: 440; lists: kinds; columns: "kind, atLeast"; headings: "kind: Kind, atLeast: At least"
  - behaviour OpensForm; screen: Kind
- KindsBack: button "Back to Set up"; x: 20; y: 636; width: 350; height: 46; colour: "#5a6478"

## KindsBack clicked
- Go to Set up

# Screen Kind

- KindInput: text input; label: "What kind of learning?"; x: 20; y: 60; width: 350; height: 66; savesTo: "kinds.kind"
  - behaviour MustBeFilledIn
- LeastInput: text input; label: "At least how much? Leave it at 0 for no limit"; takes: "number"; from: 0; x: 20; y: 136; width: 350; height: 66; savesTo: "kinds.atLeast"
- KeepKindButton: button "Save"; x: 20; y: 218; width: 350; height: 48
  - behaviour ChecksForm; within: screen
  - behaviour SavesForm; table: kinds; then: Kinds
- DropKindButton: button "Remove it"; x: 20; y: 276; width: 350; height: 44; colour: "#8a2f2f"; hidden: yes

## Screen starts
- oldName = ""
- Hide DropKindButton
### KeepKindButton.SavesForm.isNew == false
- oldName = kinds[KeepKindButton.SavesForm.place].kind
- Show DropKindButton

## KeepKindButton clicked
### KindInput.text != oldName and count(filter(kinds, "kind", KindInput.text)) > 0
- KeepKindButton.ChecksForm.passed = false
- Toast "That one’s on the list already."

// What's logged under the old name goes with it.
## KeepKindButton.SavesForm saved
### For each row in activities where oldName != "" and row.kind == oldName
- activities[index].kind = KindInput.text

## DropKindButton clicked
### count(filter(activities, "kind", oldName)) > 0
- Toast "Some activities are this kind. Change those first."
### Else
- Remove rows from kinds where row.kind == oldName
- Go to Kinds

# Screen Standards

- StandardsTitle: text "Standards or goals"; style: heading; x: 20; y: 58; width: 350; height: 34
- StandardsHelp: text "Use your profession’s standards, your own goals, or both. Tap one to change it."; style: caption; x: 20; y: 94; width: 350; height: 44
- StandardTable: table; x: 20; y: 146; width: 350; height: 260; lists: standards; columns: "standard"; headings: "standard: Standard or goal"
- PasteInput: text input; label: "Add some, one on each line"; takes: "long"; x: 20; y: 418; width: 350; height: 150
- AddStandardsButton: button "Add these"; x: 20; y: 578; width: 350; height: 48
- StandardsBack: button "Back to Set up"; x: 20; y: 636; width: 350; height: 46; colour: "#5a6478"

## StandardTable.item clicked
- oldName = StandardTable.clickedItem.standard
- Go to Standard

## AddStandardsButton clicked
- added = 0
- parts = split(PasteInput.text, "\\n")
### For each item in parts where item != ""
#### HasStandard(WithoutCommas(item)) == false
- Add row to standards: standard = WithoutCommas(item), times = 0
- added += 1
### Always
- PasteInput.text = ""
- Toast if(added == 0, "Nothing new to add.", "Added {added}")

## StandardsBack clicked
- Go to Set up

# Screen Standard

- StandardInput: text input; label: "Standard or goal"; takes: "long"; x: 20; y: 60; width: 350; height: 120
- KeepStandardButton: button "Save"; x: 20; y: 194; width: 350; height: 48
- DropStandardButton: button "Remove it"; x: 20; y: 252; width: 350; height: 44; colour: "#8a2f2f"

## Screen starts
- StandardInput.text = oldName

## KeepStandardButton clicked
- newName = WithoutCommas(StandardInput.text)
### newName == ""
- Toast "Type its name first."
### Else if newName != oldName and HasStandard(newName) == true
- Toast "That one’s on the list already."
### Else
#### For each row in activities
- activities[index].standards = Renamed(row.standards, oldName, newName)
#### For each row in standards where row.standard == oldName
- standards[index].standard = newName
#### Always
- Go to Standards

## DropStandardButton clicked
### TimesUsed(oldName, true) > 0
- Toast "Some activities link to it. Untick it in those first."
### Else
- Remove rows from standards where row.standard == oldName
- Go to Standards

# Screen About

- AboutText: formatted text; x: 20; y: 60; width: 350; height: 620

  ~~~
  # About this app
  It keeps the professional learning you do, what you took from it, and whether it helped.

  ## How to use it
  1. In **Set up**, clear the example. Add your name, your dates and how much to aim for.
  2. Put in your own kinds and standards.
  3. Add each activity when you do it. Write what you learned while it’s fresh.
  4. Come back later and say how it went.
  5. In **Report**, print the log for your dates.

  ## It doesn’t
  - know the rules of your registration body. Check those with them
  - say whether you’ve done enough, or whether an activity counts
  - send anything to anyone

  ## Where it’s kept
  Only in this browser, on this device. Clearing the browser’s data removes it, so **save a copy**. Certificates stay in your own drive, and this app keeps only a link.

  > The example activities, kinds and standards are made up.
  ~~~
`,
};
