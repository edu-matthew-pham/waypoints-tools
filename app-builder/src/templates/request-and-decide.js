// Request and Decide: one person sends a request with what shows it, and an organiser accepts it, sends it back, or says no with a reason.
// The app keeps the record. A person always makes the decision, and nothing here suggests one.
// Every answer stays in the column answers, newest first, so changing one adds to the record. Nobody but an organiser can write there.
// To suit other work, change the tables kinds (what to ask for) and replies (words to start an answer from; [square brackets] become boxes).
// `rows` is what Supabase's setup window starts with for the table (templates.js), so a request locks once it's sent.
export default {
  id: 'request-and-decide',
  title: 'Request and Decide',
  tier: 'work',
  blurb: 'One person sends a request with a photo or details, and another accepts it or gives a reason. For expenses, excursions, repairs and more. People sign in with Supabase.',
  tags: ['Sign-in', 'Form', 'Photo', 'Blanks', 'Phone'],
  rows: { requests: { share: 'organiser', lock: { column: 'status', open: 'Draft', sent: 'Submitted', only: ['reason', 'answeredBy', 'answeredOn', 'answers'], back: true, all: false, remove: false } } },
  text: `# App Request and Decide

- event text: 3
- size: phone
- undo after removing: on
- extension export
- extension supabase
- variable newPhoto = ""
- variable place = -1
- variable myName = "" (remembered)
- variable changing = false
- computed waiting = sum(requests, "isWaiting")
- computed sentBack = sum(requests, "isBack")

- table kinds: kind, askFor

  | kind | askFor |
  |---|---|
  | Expense | Add a photo of the receipt or quote. |
  | Excursion | Say where, when, who is going and how you’ll get there. |
  | Repair | Say where it is, and add a photo of the problem. |
  | Something else | Add anything that helps someone decide. |

- table replies: topic, words

  | topic | words |
  |---|---|
  | Write my own |  |
  | Something is missing | Please add [what’s missing], then send it again. |
  | Change the cost | Please bring the cost down to $[amount], or say why it needs to be more. |
  | Change the date | [The date] doesn’t work because [reason]. Could it be [another date]? |
  | Yes, with something to do first | Yes. Before you start, please [what to do]. |
  | Not this time | Not this time, because [reason]. |

- table requests: what, kind, details, cost (number), neededBy, evidence, photo (picture), sentBy, sentOn, status, reason, answeredBy, answeredOn, answers, progress (computed), isWaiting (computed), isAnswered (computed), isBack (computed)
  - computed progress = if(status == "Submitted", "Waiting", if(status != "Draft" and status != "", status, if(reason != "", "Sent back", "Draft")))
  - computed isWaiting = if(status == "Submitted", 1, 0)
  - computed isAnswered = if(status == "Accepted" or status == "Not accepted", 1, 0)
  - computed isBack = if(progress == "Sent back", 1, 0)

  | what | kind | details | cost | neededBy | evidence | photo | sentBy | sentOn | status | reason | answeredBy | answeredOn | answers |
  |---|---|---|---|---|---|---|---|---|---|---|---|---|---|
  | Bus for the museum visit | Excursion | 24 people, leaving at 9 am and back by 3 pm. | 640 | 2027-03-18 | Quote from the bus company, 2 March |  | Ana (example) | 2027-03-03 | Submitted |  |  |  |  |
  | Tap in the workroom drips | Repair | It drips all day, even when it’s turned off hard. | 0 |  |  |  | Ana (example) | 2027-03-04 | Submitted |  |  |  |  |
  | First aid kit refill | Expense | The plasters and gloves ran out. | 38.5 |  |  |  | Ana (example) | 2027-03-01 | Draft | Please add the receipt, then send it again. | Lee (example) | 2027-03-02 | 2 March 2027, Lee (example): Sent back. Please add the receipt, then send it again. |
  | Paint for the open day | Expense | Two tins of white and a roller. | 72 | 2027-02-26 | Receipt, 20 February |  | Ana (example) | 2027-02-20 | Accepted |  | Lee (example) | 2027-02-21 | 21 February 2027, Lee (example): Accepted.\\n\\n20 February 2027, Lee (example): Sent back. Please add the receipt, then send it again. |
  | New chairs for the meeting room | Expense | Six chairs, to match the ones we have. | 900 |  | Shop page, printed |  | Ana (example) | 2027-02-10 | Not accepted | Not this time, because we’re buying furniture for every room in July. | Lee (example) | 2027-02-12 | 12 February 2027, Lee (example): Not accepted. Not this time, because we’re buying furniture for every room in July. |
  | Trip to the river | Excursion | Water testing with the science group. | 0 | 2027-04-20 |  |  | Ana (example) |  | Draft |  |  |  |  |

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

// Adds this answer above the ones before it, so none is lost when an answer changes.
# Function KeepAnswer(which, answer)

- requests[which].answers = "{asDate(today())}, {requests[which].answeredBy}: {answer}.{if(requests[which].reason == "", "", " {requests[which].reason}")}{if(requests[which].answers == "", "", "\\n\\n{requests[which].answers}")}"

// Fills in the Request screen, and shows only the buttons this person can use now.
# Function ShowRequest()

- place = AcceptButton.SavesForm.place
- Hide SenderPart
- Hide SentPart
- Hide DecidePart
- Hide ReopenButton
- Hide RequestPhoto
- Hide AnswerText
### place >= 0
- ProgressText.text = requests[place].progress
- RequestText.text = requests[place].what
- FactsText.text = "{requests[place].kind}{if(requests[place].cost > 0, "  ·  {asMoney(requests[place].cost)}", "")}{if(requests[place].neededBy == "", "", "  ·  needed by {asDate(requests[place].neededBy)}")}"
- SentText.text = "From {requests[place].sentBy}{if(requests[place].sentOn == "", "", ", sent {asDate(requests[place].sentOn)}")}"
- DetailText.text = if(requests[place].details == "", "No more details.", requests[place].details)
- EvidenceText.text = if(requests[place].evidence == "", "Nothing listed to show it.", "What shows it: {requests[place].evidence}")
#### requests[place].photo != ""
- RequestPhoto.picture = requests[place].photo
- Show RequestPhoto
#### requests[place].answers != ""
- AnswerText.text = requests[place].answers
- Show AnswerText
#### User.organiser == true
##### requests[place].isWaiting == 1
- Show DecidePart
##### requests[place].isAnswered == 1
- Show ReopenButton
#### Else if requests[place].isWaiting == 1
- Show SentPart
#### Else if requests[place].isAnswered == 0
- Show SenderPart

# Screen Requests

- MainMenu: menu; x: 0; y: 0; width: 390; height: 48; screens: "Requests, About"; every screen: yes
- TitleText: text "Your requests"; style: heading; x: 20; y: 58; width: 350; height: 34
- CountText: text ""; style: caption; x: 20; y: 94; width: 350; height: 24
- AddButton: button "+ Ask for something"; x: 20; y: 126; width: 350; height: 48
  - behaviour OpensForm; screen: Ask
- PrintButton: button "Print every request"; x: 20; y: 126; width: 350; height: 48; hidden: yes
- ProgressFilter: tick list; label: "Show"; look: buttons; x: 20; y: 184; width: 350; height: 106; filters: "RequestCards.progress"
- RequestCards: cards; x: 20; y: 300; width: 350; height: 380; lists: requests; layout: "stack"; search: yes
  - behaviour OpensForm; screen: Request
- CardProgress: text "{row.progress}  ·  {row.kind}"; style: caption; x: 10; y: 6; width: 296; height: 22; in: RequestCards
- CardWhat: text "{row.what}"; x: 10; y: 30; width: 296; height: 26; in: RequestCards
- CardFacts: text "{row.sentBy}{if(row.cost > 0, "  ·  {asMoney(row.cost)}", "")}{if(row.neededBy == "", "", "  ·  by {asDate(row.neededBy, "short")}")}"; style: caption; x: 10; y: 60; width: 296; height: 22; in: RequestCards

// An organiser sees everyone's requests and answers them. Anyone else sees their own, and can ask for something.
## Screen starts
### User.organiser == true
- TitleText.text = "Requests to answer"
- Hide AddButton
- Show PrintButton
#### waiting > 0
- ProgressFilter.chosen = "Waiting"

## Always
- CountText.text = if(User.organiser, "{waiting} waiting for an answer.", "{waiting} waiting for an answer. {sentBack} sent back to you.")

## PrintButton clicked
- Print requests: title = "Requests", date = "Printed {asDate(today())}", columns = "what, kind, cost, sentBy, sentOn, progress, answers", money = "cost"

# Screen Ask

- height: 1000
- WhatInput: text input; label: "What are you asking for?"; x: 20; y: 60; width: 350; height: 66; savesTo: "requests.what"
  - behaviour MustBeFilledIn
- KindPicker: dropdown; label: "What kind of request is it?"; shows: kinds; field: "kind"; x: 20; y: 136; width: 350; height: 66; savesTo: "requests.kind"
- AskForText: text "{find(kinds, "kind", KindPicker.value).askFor}"; style: caption; x: 20; y: 206; width: 350; height: 42
- DetailInput: text input; label: "Details"; takes: "long"; x: 20; y: 254; width: 350; height: 120; savesTo: "requests.details"
- CostInput: text input "0"; label: "Cost ($)"; takes: "number"; x: 20; y: 384; width: 170; height: 66; savesTo: "requests.cost"
- ByInput: text input; label: "Needed by"; takes: "date"; x: 200; y: 384; width: 170; height: 66; savesTo: "requests.neededBy"
- EvidenceInput: text input; label: "What shows it?"; x: 20; y: 460; width: 350; height: 66; savesTo: "requests.evidence"
- PhotoButton: photo; x: 20; y: 536; width: 350; height: 190
- PhotoPreview: image; x: 20; y: 536; width: 350; height: 190; hidden: yes
- NoPhotoButton: button "Take this photo off"; x: 20; y: 734; width: 350; height: 40; colour: "#5a6478"; hidden: yes
- NameInput: text input; label: "Your name"; x: 20; y: 784; width: 350; height: 66; savesTo: "requests.sentBy"
  - behaviour MustBeFilledIn
- SendButton: button "Send it"; x: 20; y: 864; width: 350; height: 50
  - behaviour ChecksForm; within: screen
  - behaviour SavesForm; table: requests; then: Requests
- KeepButton: button "Keep it as a draft"; x: 20; y: 924; width: 350; height: 46; colour: "#5a6478"
  - behaviour ChecksForm; within: screen
  - behaviour SavesForm; table: requests; then: Requests

## Screen starts
### SendButton.SavesForm.isNew == true
- NameInput.text = myName
- PutPhoto(picture = "")
### Else
- PutPhoto(picture = requests[SendButton.SavesForm.place].photo)

## PhotoButton.photo taken
- PutPhoto(picture = PhotoButton.picture)

## NoPhotoButton clicked
- PutPhoto(picture = "")

// Once it's sent it can't be changed, unless the person takes it back or an organiser sends it back.
## SendButton.SavesForm saved
- myName = NameInput.text
- requests[SendButton.SavesForm.place].photo = newPhoto
- requests[SendButton.SavesForm.place].sentOn = today()
- requests[SendButton.SavesForm.place].status = "Submitted"
- Toast "Sent"

## KeepButton.SavesForm saved
- myName = NameInput.text
- requests[KeepButton.SavesForm.place].photo = newPhoto
- requests[KeepButton.SavesForm.place].status = "Draft"
- Toast "Kept as a draft. It hasn’t been sent."

# Screen Request

- height: 1080
- RequestPart: container; x: 10; y: 56; width: 370; height: 1010; layout: "column"; scroll: yes; gap: 10; padding: 10; border: no
- ProgressText: text ""; style: caption; width: 350; height: 22; in: RequestPart
- RequestText: text ""; style: heading; width: 350; height: 34; in: RequestPart
- FactsText: text ""; width: 350; height: 26; in: RequestPart
- SentText: text ""; style: caption; width: 350; height: 22; in: RequestPart
- DetailText: text ""; width: 350; height: 26; in: RequestPart
- EvidenceText: text ""; width: 350; height: 26; in: RequestPart
- RequestPhoto: image; width: 350; height: 190; in: RequestPart; hidden: yes
- AnswerText: text ""; width: 350; height: 26; in: RequestPart; colour: "#1f5f8b"; hidden: yes
- SenderPart: container; width: 350; height: 158; layout: "column"; gap: 10; padding: 0; border: no; in: RequestPart; hidden: yes
- SendNowButton: button "Send it"; width: 350; height: 48; in: SenderPart
- ChangeButton: button "Change it"; width: 350; height: 46; colour: "#5a6478"; in: SenderPart
- RemoveButton: button "Remove it"; width: 350; height: 44; colour: "#8a2f2f"; in: SenderPart
  - behaviour RemovesRow; table: requests; then: Requests
- SentPart: container; width: 350; height: 82; layout: "column"; gap: 10; padding: 0; border: no; in: RequestPart; hidden: yes
- SentHelp: text "It can’t be changed while it waits."; style: caption; width: 350; height: 24; in: SentPart
- TakeBackButton: button "Take it back to change it"; width: 350; height: 46; colour: "#5a6478"; in: SentPart
- DecidePart: container; width: 350; height: 564; layout: "column"; gap: 10; padding: 0; border: no; in: RequestPart; hidden: yes
- DeciderInput: text input; label: "Your name"; width: 350; height: 66; in: DecidePart; savesTo: "requests.answeredBy"
  - behaviour MustBeFilledIn
- ReplyPicker: dropdown; label: "Start from"; shows: replies; field: "topic"; width: 350; height: 66; in: DecidePart; savesTo: nothing
- AnswerHelp: text ""; style: caption; width: 350; height: 44; in: DecidePart
- ReasonInput: text input; label: "Your answer"; takes: "long"; width: 350; height: 190; in: DecidePart; savesTo: "requests.reason"
  - behaviour HasBlanks; canChange: yes
- AcceptButton: button "Accept"; width: 350; height: 48; colour: "#1f7a4d"; in: DecidePart
  - behaviour ChecksForm; within: DecidePart
  - behaviour SavesForm; table: requests; then: Requests; adds: no
- SendBackButton: button "Send it back to be changed"; width: 350; height: 46; colour: "#5a6478"; in: DecidePart
  - behaviour ChecksForm; within: DecidePart
  - behaviour SavesForm; table: requests; then: Requests; adds: no
- NoButton: button "Don’t accept"; width: 350; height: 46; colour: "#8a2f2f"; in: DecidePart
  - behaviour ChecksForm; within: DecidePart
  - behaviour SavesForm; table: requests; then: Requests; adds: no
- ReopenButton: button "Change this answer"; width: 350; height: 46; colour: "#5a6478"; in: RequestPart; hidden: yes

## Screen starts
- DeciderInput.text = myName
- ReasonInput.text = ""
- changing = false
- AnswerHelp.text = "A yes doesn’t need any words. Anything else does."
- ShowRequest()

## SendNowButton clicked
- requests[place].sentOn = today()
- requests[place].status = "Submitted"
- Toast "Sent"
- Go to Requests

## ChangeButton clicked
- Go to Ask

## TakeBackButton clicked
- requests[AcceptButton.SavesForm.place].status = "Draft"
- ShowRequest()

// The answer stands until a new one is saved, so looking and leaving changes nothing.
## ReopenButton clicked
- changing = true
- Hide ReopenButton
- AnswerHelp.text = "Say why the answer is changing. The earlier one stays on record."
- Show DecidePart

## ReplyPicker changed
- ReasonInput.text = find(replies, "topic", ReplyPicker.value).words

// Sending it back, saying no, or changing an answer needs a reason. Accepting the first time doesn't.
## AcceptButton clicked
### changing == true and ReasonInput.text == ""
- AcceptButton.ChecksForm.passed = false
- Toast "Say why the answer is changing."

## SendBackButton clicked
### ReasonInput.text == ""
- SendBackButton.ChecksForm.passed = false
- Toast "Say what needs to change first."

## NoButton clicked
### ReasonInput.text == ""
- NoButton.ChecksForm.passed = false
- Toast "Give a reason first."

## AcceptButton.SavesForm saved
- myName = DeciderInput.text
- requests[AcceptButton.SavesForm.place].answeredOn = today()
- KeepAnswer(which = AcceptButton.SavesForm.place, answer = "Accepted")
- requests[AcceptButton.SavesForm.place].status = "Accepted"
- Toast "Accepted"

## SendBackButton.SavesForm saved
- myName = DeciderInput.text
- requests[SendBackButton.SavesForm.place].answeredOn = today()
- KeepAnswer(which = SendBackButton.SavesForm.place, answer = "Sent back")
- requests[SendBackButton.SavesForm.place].status = "Draft"
- Toast "Sent back"

## NoButton.SavesForm saved
- myName = DeciderInput.text
- requests[NoButton.SavesForm.place].answeredOn = today()
- KeepAnswer(which = NoButton.SavesForm.place, answer = "Not accepted")
- requests[NoButton.SavesForm.place].status = "Not accepted"
- Toast "Not accepted"

# Screen About

- AboutText: formatted text; x: 20; y: 60; width: 350; height: 560

  ~~~
  # About this app
  Ask for something, add what shows it, and send it. Someone else answers, and the answer stays with the request.

  ## What happens to a request
  1. **Draft:** you can change or remove it.
  2. **Waiting:** it’s been sent. Take it back if you need to change it.
  3. **Accepted**, **Not accepted** or **Sent back:** you can read why. If it was sent back, change it and send it again.

  Every answer stays, with its date and who gave it. Changing one needs a reason.

  ## Good to know
  - A person makes every decision. The app only keeps the record.
  - The app doesn’t send messages, so look here for the answer.

  > The example requests are made up.
  ~~~
- SetupButton: button "How to set this app up"; x: 20; y: 634; width: 350; height: 46; colour: "#5a6478"; hidden: yes

## Screen starts
### User.organiser == true
- Show SetupButton

## SetupButton clicked
- Go to Setup

# Screen Setup

- SetupText: formatted text; x: 20; y: 60; width: 350; height: 620

  ~~~
  # Set this app up
  Until you connect Supabase, this app shows made-up requests and keeps nothing.

  1. In App Builder, choose **Supabase** and connect your project.
  2. Keep the table **requests** there. Its choices are filled in for you: each person sees only their own requests, and they lock once they’re sent.
  3. Press **Check it**, then **Try to break the rules**.
  4. Add people in Supabase, then choose who answers under **Choose an organiser**.

  ## Make it suit your work
  Change the tables **kinds** and **replies**, and press Run.

  ## Before people use it
  - An organiser can’t answer their own request. Have two if they’ll both ask for things.
  ~~~
`,
};
