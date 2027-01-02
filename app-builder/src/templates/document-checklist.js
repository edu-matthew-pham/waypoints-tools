// Document Checklist: which documents people still owe you, and who checked each one that came. For an accountant, a broker, an office.
// The files stay in the person's own drive. The app keeps a link to each, and never opens, reads or judges one: a person does that.
// To suit other work, change the table usual (the documents each job needs). The example rows are made when it first opens, so their dates are never old.
export default {
  id: 'document-checklist',
  title: 'Document Checklist',
  tier: 'work',
  blurb: 'Track the documents people still owe you, who to ask today, and who checked each one. It writes the messages for you to send. The files stay in your own drive.',
  tags: ['Form', 'Links', 'Email', 'Print', 'Phone'],
  text: `# App Document Checklist

- event text: 3
- size: phone
- undo after removing: on
- extension export
- variable started = false (remembered)
- variable myName = "" (remembered)
- variable howToSend = "Please put them in the folder we share, not in an email." (remembered)
- variable place = -1
- variable askWho = ""
- variable added = 0
- computed missing = sum(documents, "isMissing")
- computed late = sum(documents, "isLate")
- computed toCheck = sum(documents, "isToCheck")
- computed toAsk = sum(people, "toAskNow")
- variable nudgeDays = 7 (remembered)

- table usual: job, what (remembered)

  | job | what |
  |---|---|
  | Tax return | Income statement |
  | Tax return | Bank interest for the year |
  | Tax return | Receipts for work costs |
  | Home loan | Last three payslips |
  | Home loan | Bank statements, last three months |
  | Home loan | Photo ID |
  | New staff member | Signed contract |
  | New staff member | Bank details form |

- table documents: what, who, job, details, due, link, askedOn, arrivedOn, problem, checkedBy, checkedOn, progress (computed), isMissing (computed), isLate (computed), isToCheck (computed) (remembered)
  - computed isMissing = if(arrivedOn == "", 1, 0)
  - computed isLate = if(arrivedOn == "" and due != "" and due < today(), 1, 0)
  - computed isToCheck = if(arrivedOn != "" and checkedOn == "", 1, 0)
  - computed progress = if(isLate == 1, "Late", if(isMissing == 1, "Still to come", if(isToCheck == 1, "To check", "Checked")))

- table people: who, folder, askedOn, missing (computed), late (computed), toAskNow (computed), state (computed) (remembered)
  - computed missing = sum(filter(documents, "who", who), "isMissing")
  - computed late = sum(filter(documents, "who", who), "isLate")
  - computed toAskNow = if(missing > 0 and (askedOn == "" or askedOn <= daysAgo(nudgeDays)), 1, 0)
  - computed state = if(missing == 0, "Nothing to come", if(toAskNow == 1, "Ask now", "Asked lately"))

# Function KeepPerson(name)

- known = false
## For each row in people where row.who == name
- known = true
## known == false
- Add row to people: who = name

# Function IsListed(person, name)

- found = false
## For each row in documents where row.who == person and row.what == name
- found = true
## Always
- Return found

// Fills in the Document screen, and shows only what can be done now.
# Function ShowDocument()

- place = CheckedButton.SavesForm.place
- Hide ProblemText
- Hide CheckedText
- Hide LinkInput
- Hide OpenButton
- Hide ComingPart
- Hide CheckPart
- Hide EditPart
- Hide AgainButton
### place >= 0
- ProgressText.text = documents[place].progress
- WhatText.text = documents[place].what
- FactsText.text = "From {documents[place].who}{if(documents[place].job == "", "", "  ·  {documents[place].job}")}{if(documents[place].due == "", "", "  ·  due {asDate(documents[place].due, "short")}")}"
- DetailText.text = if(documents[place].details == "", "No notes.", documents[place].details)
- DatesText.text = "{if(documents[place].askedOn == "", "Not asked for yet.", "Asked {asDate(documents[place].askedOn)}.")}{if(documents[place].arrivedOn == "", "", " Arrived {asDate(documents[place].arrivedOn)}.")}"
- AskButton.text = "Ask {documents[place].who} for what’s missing"
#### documents[place].problem != ""
- ProblemText.text = "Needs another one: {documents[place].problem}"
- Show ProblemText
#### documents[place].link != ""
- Show OpenButton
#### documents[place].checkedOn != ""
- CheckedText.text = "Checked by {documents[place].checkedBy} on {asDate(documents[place].checkedOn)}."
- Show CheckedText
- Show AgainButton
#### Else
- Show LinkInput
- Show EditPart
##### documents[place].arrivedOn == ""
- Show ComingPart
##### Else
- Show CheckPart

// A link has to be a web address, as a file's place on one computer opens nowhere else. A blank is fine, such as for paper.
# Function LinkIsFine()

- parts = split("{LinkInput.text}://", "://")
### LinkInput.text == ""
- Return true
### Else if contains(LinkInput.text, "https://") == true and parts[0] == "https"
- Return true
### Else
- Toast "That isn’t a web link. In your drive, press Share and copy the link. It starts with https://"
- Return false

# Screen Documents

- MainMenu: menu; x: 0; y: 0; width: 390; height: 48; screens: "Documents, Ask, Set up, About"; every screen: yes
- TitleText: text "Documents"; style: heading; x: 20; y: 58; width: 350; height: 34
- CountText: text "{missing} still to come, {late} of them late. {toCheck} to check."; style: caption; x: 20; y: 94; width: 350; height: 24
- AddUsualButton: button "+ A usual list"; x: 20; y: 126; width: 170; height: 48
- AddButton: button "+ One document"; x: 200; y: 126; width: 170; height: 48
  - behaviour OpensForm; screen: Details
- ProgressFilter: tick list; label: "Show"; look: buttons; x: 20; y: 184; width: 350; height: 106; filters: "DocumentCards.progress"
- DocumentCards: cards; x: 20; y: 300; width: 350; height: 350; lists: documents; layout: "stack"; search: yes
  - behaviour OpensForm; screen: Document
- CardProgress: text "{row.progress}{if(row.due == "" or row.isMissing == 0, "", "  ·  due {asDate(row.due, "short")}")}"; style: caption; x: 10; y: 6; width: 296; height: 22; in: DocumentCards
- CardWhat: text "{row.what}"; x: 10; y: 30; width: 296; height: 26; in: DocumentCards
- CardWho: text "{row.who}{if(row.problem == "", "", "  ·  needs another one")}"; style: caption; x: 10; y: 60; width: 296; height: 22; in: DocumentCards
- PrintButton: button "Print the ones shown"; x: 20; y: 660; width: 350; height: 44; colour: "#5a6478"

## Screen starts
### started == false
- started = true
- Add row to people: who = "Ana (example)", folder = "https://example.com/ana-uploads", askedOn = daysAgo(17)
- Add row to people: who = "Ben (example)", askedOn = daysAgo(4)
- Add row to documents: what = "Income statement", who = "Ana (example)", job = "Tax return", due = daysAgo(3), askedOn = daysAgo(17)
- Add row to documents: what = "Receipts for work costs", who = "Ana (example)", job = "Tax return", details = "Tools and travel", due = daysAgo(-7), askedOn = daysAgo(17)
- Add row to documents: what = "Bank interest for the year", who = "Ana (example)", job = "Tax return", due = daysAgo(3), link = "https://example.com/ana-bank-interest", askedOn = daysAgo(17), arrivedOn = daysAgo(1)
- Add row to documents: what = "Photo ID", who = "Ben (example)", job = "Home loan", due = daysAgo(-10), askedOn = daysAgo(4), problem = "The photo is too blurry to read."
- Add row to documents: what = "Last three payslips", who = "Ben (example)", job = "Home loan", due = daysAgo(-10), link = "https://example.com/ben-payslips", askedOn = daysAgo(4), arrivedOn = daysAgo(2), checkedBy = "Lee (example)", checkedOn = daysAgo(1)

## AddUsualButton clicked
- Go to AddList

// Links are left out, as a printed page gets passed around.
## PrintButton clicked
- Print DocumentCards: title = "Documents", date = "Printed {asDate(today())}", columns = "who, what, job, due, askedOn, arrivedOn, problem, checkedBy, checkedOn", note = "Checked means a person opened the document and looked at it."

# Screen AddList

- ListTitle: text "Add a usual list"; style: heading; x: 20; y: 58; width: 350; height: 34
- WhoForInput: text input; label: "Who are they from?"; x: 20; y: 100; width: 350; height: 66
  - behaviour MustBeFilledIn
- ListDue: text input; label: "Needed by"; takes: "date"; x: 20; y: 176; width: 350; height: 66
- JobTicks: tick list; label: "Which lists?"; look: buttons; x: 20; y: 252; width: 350; height: 120; filters: "ListCards.job"
  - behaviour MustBeFilledIn
- AddAllButton: button "Add these"; x: 20; y: 382; width: 350; height: 48
  - behaviour ChecksForm; within: screen
- ListCards: cards; x: 20; y: 444; width: 350; height: 240; lists: usual; layout: "stack"
- ListWhat: text "{row.what}"; x: 10; y: 6; width: 296; height: 26; in: ListCards
- ListJob: text "{row.job}"; style: caption; x: 10; y: 32; width: 296; height: 22; in: ListCards

// One that's on the list already for this person isn't added twice.
## AddAllButton clicked
### AddAllButton.ChecksForm.passed == true
- added = 0
#### For each row in usual where JobTicks.chosen contains row.job
##### IsListed(WhoForInput.text, row.what) == false
- Add row to documents: what = row.what, who = WhoForInput.text, job = row.job, due = ListDue.text
- added += 1
#### Always
- KeepPerson(name = WhoForInput.text)
- Toast if(added == 0, "They’re all on the list already.", "Added {added}")
- Go to Documents

# Screen Details

- WhatInput: text input; label: "Which document?"; x: 20; y: 60; width: 350; height: 66; savesTo: "documents.what"
  - behaviour MustBeFilledIn
- WhoInput: text input; label: "Who is it from?"; x: 20; y: 136; width: 350; height: 66; savesTo: "documents.who"
  - behaviour MustBeFilledIn
- JobInput: text input; label: "What is it for?"; x: 20; y: 212; width: 350; height: 66; savesTo: "documents.job"
- DueInput: text input; label: "Needed by"; takes: "date"; x: 20; y: 288; width: 350; height: 66; savesTo: "documents.due"
- DetailInput: text input; label: "Notes, such as which pages"; takes: "long"; x: 20; y: 364; width: 350; height: 120; savesTo: "documents.details"
- SaveButton: button "Save"; x: 20; y: 500; width: 350; height: 48
  - behaviour ChecksForm; within: screen
  - behaviour SavesForm; table: documents; then: Documents

## SaveButton.SavesForm saved
- KeepPerson(name = documents[SaveButton.SavesForm.place].who)

# Screen Document

- height: 1000
- DocumentPart: container; x: 10; y: 56; width: 370; height: 930; layout: "column"; gap: 10; padding: 10; border: no
- ProgressText: text ""; style: caption; width: 350; height: 22; in: DocumentPart
- WhatText: text ""; style: heading; width: 350; height: 34; in: DocumentPart
- FactsText: text ""; width: 350; height: 26; in: DocumentPart
- DatesText: text ""; style: caption; width: 350; height: 22; in: DocumentPart
- DetailText: text ""; width: 350; height: 26; in: DocumentPart
- ProblemText: text ""; width: 350; height: 26; in: DocumentPart; colour: "#8a2f2f"; hidden: yes
- CheckedText: text ""; width: 350; height: 26; in: DocumentPart; colour: "#1f5f8b"; hidden: yes
- LinkInput: text input; label: "Link to the file, if you want one"; width: 350; height: 66; in: DocumentPart; savesTo: "documents.link"; hidden: yes
- OpenButton: button "Open the file"; width: 350; height: 46; in: DocumentPart; hidden: yes
- ComingPart: container; width: 350; height: 106; layout: "column"; gap: 10; padding: 0; border: no; in: DocumentPart; hidden: yes
- ArrivedButton: button "It’s arrived"; width: 350; height: 48; colour: "#1f7a4d"; in: ComingPart
- AskButton: button "Ask for what’s missing"; width: 350; height: 46; in: ComingPart
- CheckPart: container; width: 350; height: 322; layout: "column"; gap: 10; padding: 0; border: no; in: DocumentPart; hidden: yes
- NameInput: text input; label: "Who checked it?"; width: 350; height: 66; in: CheckPart; savesTo: "documents.checkedBy"
  - behaviour MustBeFilledIn
- CheckedButton: button "I’ve opened it and checked it"; width: 350; height: 48; colour: "#1f7a4d"; in: CheckPart
  - behaviour ChecksForm; within: CheckPart
  - behaviour SavesForm; table: documents; then: Documents; adds: no
- ProblemInput: text input; label: "Or what’s wrong with it?"; width: 350; height: 66; in: CheckPart; savesTo: nothing
- AnotherButton: button "Ask for another one"; width: 350; height: 46; colour: "#5a6478"; in: CheckPart
- NotHereButton: button "It hasn’t arrived after all"; width: 350; height: 46; colour: "#5a6478"; in: CheckPart
- EditPart: container; width: 350; height: 100; layout: "column"; gap: 10; padding: 0; border: no; in: DocumentPart; hidden: yes
- ChangeButton: button "Change the details"; width: 350; height: 46; colour: "#5a6478"; in: EditPart
- RemoveButton: button "Remove it"; width: 350; height: 44; colour: "#8a2f2f"; in: EditPart
  - behaviour RemovesRow; table: documents; then: Documents
- AgainButton: button "Check it again"; width: 350; height: 46; colour: "#5a6478"; in: DocumentPart; hidden: yes

## Screen starts
- NameInput.text = myName
- ProblemInput.text = ""
- ShowDocument()

## OpenButton clicked
- Open documents[place].link

## ArrivedButton clicked
### LinkIsFine() == true
- documents[place].link = LinkInput.text
- documents[place].arrivedOn = today()
- documents[place].problem = ""
- Toast "Now it needs checking"
- ShowDocument()

## AskButton clicked
- askWho = documents[place].who
- Go to Message

## CheckedButton clicked
### LinkIsFine() == false
- CheckedButton.ChecksForm.passed = false

## CheckedButton.SavesForm saved
- myName = NameInput.text
- documents[CheckedButton.SavesForm.place].checkedOn = today()
- Toast "Checked"

// The old link goes, so nobody opens the wrong one later.
## AnotherButton clicked
### ProblemInput.text == ""
- Toast "Say what’s wrong with it first."
### Else
- documents[place].problem = ProblemInput.text
- documents[place].arrivedOn = ""
- documents[place].link = ""
- askWho = documents[place].who
- Go to Message

## NotHereButton clicked
- documents[place].arrivedOn = ""
- ShowDocument()

## ChangeButton clicked
- Go to Details

## AgainButton clicked
- documents[place].checkedOn = ""
- documents[place].checkedBy = ""
- ShowDocument()

# Screen Ask

- ChaseTitle: text "Who to ask"; style: heading; x: 20; y: 58; width: 350; height: 34
- ChaseText: text "{if(toAsk == 0, "Nobody to ask today.", "{toAsk} to ask today.")} Tap one to write to them."; style: caption; x: 20; y: 94; width: 350; height: 24
- StateFilter: tick list; label: "Show"; look: buttons; x: 20; y: 126; width: 350; height: 106; filters: "PersonCards.state"
- PersonCards: cards; x: 20; y: 242; width: 350; height: 440; lists: people; layout: "stack"; search: yes
- PersonName: text "{row.who}"; x: 10; y: 6; width: 296; height: 26; in: PersonCards
- PersonFacts: text "{row.missing} still to come{if(row.late > 0, ", {row.late} late", "")}"; style: caption; x: 10; y: 34; width: 296; height: 22; in: PersonCards
- PersonAsked: text "{if(row.askedOn == "", "Not asked yet", "Last asked {asDate(row.askedOn)}")}"; style: caption; x: 10; y: 58; width: 296; height: 22; in: PersonCards

## Screen starts
- StateFilter.chosen = if(toAsk > 0, "Ask now", "")

## PersonCards.item clicked
- askWho = PersonCards.clickedItem.who
- Go to Message

// Writes the message from what's still to come, so it's never a list from last time.
# Function WriteMessage()

- AskInput.text = "Hi {askWho},\\n\\nCould you please send these?\\n"
### For each row in documents where row.who == askWho and row.arrivedOn == ""
- AskInput.text = "{AskInput.text}\\n- {row.what}{if(row.details == "", "", " ({row.details})")}{if(row.due == "", "", ", by {asDate(row.due)}")}{if(row.problem == "", "", ". We need another one: {row.problem}")}"
### Always
- AskInput.text = "{AskInput.text}\\n\\n{howToSend}{if(FolderInput.text == "", "", "\\n{FolderInput.text}")}\\n\\nThank you{if(myName == "", "", "\\n{myName}")}"

# Screen Message

- height: 860
- AskTitle: text "Ask {askWho}"; style: heading; x: 20; y: 58; width: 350; height: 34
- FolderInput: text input; label: "Link to their own folder, if they have one"; x: 20; y: 100; width: 350; height: 66
- FolderHelp: text "Use a folder or upload link just for them, so nobody sees another person’s files."; style: caption; x: 20; y: 170; width: 350; height: 44
- AskInput: text input; label: "Your message. Change it to suit."; takes: "long"; x: 20; y: 222; width: 350; height: 300
- EmailButton: button "Open it in my email"; x: 20; y: 538; width: 350; height: 48
- AskHelp: text "You choose who it goes to, and press send yourself."; style: caption; x: 20; y: 592; width: 350; height: 24
- SentButton: button "I’ve sent it"; x: 20; y: 626; width: 350; height: 46; colour: "#1f7a4d"
- LaterButton: button "Not now"; x: 20; y: 682; width: 350; height: 46; colour: "#5a6478"

## Screen starts
- FolderInput.text = find(people, "who", askWho).folder
- WriteMessage()

## FolderInput.text changed
- WriteMessage()

## EmailButton clicked
- Open email to "": subject = "Documents we still need", message = AskInput.text

// The app can't tell whether an email was sent, so the person says so.
## SentButton clicked
### For each row in documents where row.who == askWho and row.arrivedOn == ""
- documents[index].askedOn = today()
### For each row in people where row.who == askWho
- people[index].askedOn = today()
- people[index].folder = FolderInput.text
### Always
- Toast "Noted as asked today"
- Go to Ask

## LaterButton clicked
- Go to Ask

# Screen Lists

- UsualTitle: text "Usual lists"; style: heading; x: 20; y: 58; width: 350; height: 34
- UsualHelp: text "The documents each job needs. Tap one to change it."; style: caption; x: 20; y: 94; width: 350; height: 24
- NewUsualButton: button "+ Add to a list"; x: 20; y: 126; width: 350; height: 48
  - behaviour OpensForm; screen: Usual
- UsualTable: table; x: 20; y: 186; width: 350; height: 490; shows: usual
  - behaviour OpensForm; screen: Usual

# Screen Usual

- UsualJob: text input; label: "What is it for?"; x: 20; y: 60; width: 350; height: 66; savesTo: "usual.job"
  - behaviour MustBeFilledIn
- UsualWhat: text input; label: "Which document?"; x: 20; y: 136; width: 350; height: 66; savesTo: "usual.what"
  - behaviour MustBeFilledIn
- KeepButton: button "Save"; x: 20; y: 218; width: 350; height: 48
  - behaviour ChecksForm; within: screen
  - behaviour SavesForm; table: usual; then: Lists
- DropButton: button "Remove it"; x: 20; y: 276; width: 350; height: 44; colour: "#8a2f2f"
  - behaviour RemovesRow; table: usual; then: Lists

# Screen Set up

- MyNameInput: text input; label: "Your name"; x: 20; y: 60; width: 350; height: 66
- HowInput: text input; label: "How should people send documents?"; takes: "long"; x: 20; y: 136; width: 350; height: 120
- HowHelp: text "This goes at the end of each message you write."; style: caption; x: 20; y: 260; width: 350; height: 24
- NudgeInput: text input; label: "Ask again after how many days?"; takes: "number"; from: 1; x: 20; y: 292; width: 350; height: 66
- ListsButton: button "Change the usual lists"; x: 20; y: 372; width: 350; height: 46
- BackupButton: button "Save a copy"; x: 20; y: 434; width: 170; height: 46; colour: "#5a6478"
- RestoreButton: button "Open a copy"; x: 200; y: 434; width: 170; height: 46; colour: "#5a6478"
- BackupText: text "A copy is a file with your lists and links in it. It doesn’t have the documents."; x: 20; y: 488; width: 350; height: 44; style: caption
- ClearButton: button "Clear the example and start mine"; x: 20; y: 550; width: 350; height: 46; colour: "#8a2f2f"

## Screen starts
- MyNameInput.text = myName
- HowInput.text = howToSend
- NudgeInput.text = nudgeDays

## MyNameInput.text changed
- myName = MyNameInput.text

## HowInput.text changed
- howToSend = HowInput.text

## NudgeInput.text changed
### NudgeInput.value >= 1
- nudgeDays = NudgeInput.value

## ListsButton clicked
- Go to Lists

## BackupButton clicked
- Export backup

## RestoreButton clicked
- Import backup

## ClearButton clicked
- Confirm "clear": message = "Remove every document from the list? Your usual lists stay."

## Dialog "clear" confirmed
- Clear documents
- Clear people
- Go to Documents

# Screen About

- AboutText: formatted text; x: 20; y: 60; width: 350; height: 620

  ~~~
  # About this app
  It keeps track of which documents people still owe you, which have arrived, and who checked each one.

  ## Where the files are
  In your own drive, such as Google Drive or OneDrive. This app keeps only a link to each one, and the drive decides who can open it. It can’t tell if a file is later moved or deleted.

  ## It doesn’t
  - open, read or check a document. A person does that
  - say which documents the law or a lender needs
  - send anything to anyone

  ## Reminders
  It doesn’t send any. **Ask** shows who to ask today, and writes each message for you to send.

  ## Where the list is kept
  Only in this browser, on this device. Clearing the browser’s data removes it, so save a copy.

  > The people, links and usual lists are made up. Change the lists to your own.
  ~~~
`,
};
