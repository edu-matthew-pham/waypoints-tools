// A comment bank for a business: HasBlanks turns [square brackets] into boxes to fill in, and ChecksForm won't save while one is empty.
// All the words are made up.
export default {
  id: 'write-a-reply',
  title: 'Write a Reply',
  tier: 'common',
  blurb: 'Choose a reply, fill in its blanks and email it. Change the replies to suit your work.',
  tags: ['Business', 'Blanks', 'Phone'],
  text: `# App Write a Reply

- event text: 3
- size: phone
- table replies: topic, words (remembered)

  | topic | words |
  |---|---|
  | More information | Thanks for your quote. Before we decide, please send [what’s missing] by [date]. If we don’t have it by [date], we’ll go ahead without it. |
  | Yes to a quote | We’re happy with your quote of $[amount] for [the job]. Could you start on [start date]? |
  | No to a quote | Thanks for quoting on [the job]. We’ve chosen someone else this time, because [reason]. |
  | Running late | Sorry, [the job] is running late because [reason]. We now expect to finish on [new date]. |

- table sent: who, words, date (remembered)

  | who | words | date |
  |---|---|---|
  | Ash Joinery (example) | We’re happy with your quote of $480 for the front door. Could you start on Monday? | 2027-01-01 |

- variable draft = ""
- variable draftWho = ""

---

# Screen Write

- Title: text "Write a Reply"; x: 24; y: 16; width: 342; height: 36
- TopicPicker: dropdown; label: "Kind of reply"; x: 24; y: 60; width: 342; height: 68; shows: replies; field: "topic"
- WhoInput: text input; label: "Who it’s for"; x: 24; y: 140; width: 342; height: 68
  - behaviour MustBeFilledIn
- WordsInput: text input; label: "Your reply"; takes: "long"; x: 24; y: 236; width: 342; height: 262
  - behaviour HasBlanks; canChange: yes
  - behaviour MustBeFilledIn
- BlanksText: text "{if(WordsInput.HasBlanks.blanksLeft == 0, "No blanks left. Read it once more.", "Blanks left: {WordsInput.HasBlanks.blanksLeft}")}"; x: 24; y: 526; width: 342; height: 24
- SaveButton: button "Save reply"; x: 24; y: 562; width: 342; height: 46
  - behaviour ChecksForm; within: screen
- SavedButton: button "Saved replies"; x: 24; y: 622; width: 165; height: 46
- EditButton: button "Change the replies"; x: 201; y: 622; width: 165; height: 46

// Puts the chosen words in the box. HasBlanks turns the [square brackets] into boxes to fill in.
// What was being written comes back after a look at another screen.
## Screen starts
- WhoInput.text = draftWho
- WordsInput.text = if(draft == "", find(replies, "topic", TopicPicker.value).words, draft)

## TopicPicker changed
- WordsInput.text = find(replies, "topic", TopicPicker.value).words

// The form only passes when no blanks are left.
## SaveButton clicked
### SaveButton.ChecksForm.passed == true
- Add row to sent: who = WhoInput.text, words = WordsInput.text, date = today()
- Toast "Saved"
- WhoInput.text = ""
- WordsInput.text = find(replies, "topic", TopicPicker.value).words

## SavedButton clicked
- draft = WordsInput.text
- draftWho = WhoInput.text
- Go to Saved

## EditButton clicked
- draft = WordsInput.text
- draftWho = WhoInput.text
- Go to Replies

---

# Screen Saved

- SavedTitle: text "Saved replies"; x: 24; y: 16; width: 200; height: 36
- SavedBack: button "Back"; x: 266; y: 14; width: 100; height: 44
- SavedCards: cards; x: 24; y: 72; width: 342; height: 590; shows: sent; layout: "stack"
- SavedWho: text "{row.who}, {asDate(row.date, "short")}"; x: 12; y: 10; width: 300; height: 26; in: SavedCards
- SavedWords: text "{row.words}"; x: 12; y: 40; width: 300; height: 48; in: SavedCards
- EmailButton: button "Email"; x: 12; y: 98; width: 100; height: 44; in: SavedCards
- RemoveButton: button "Remove"; x: 124; y: 98; width: 100; height: 44; in: SavedCards

## SavedBack clicked
- Go to Write

// Opens their email app with the words in it. Nothing is sent until they press Send there.
## EmailButton clicked
- Open email to "": subject = "Our reply", message = EmailButton.row.words

## RemoveButton clicked
- Remove sent[RemoveButton.index]

---

# Screen Replies

- CommentsTitle: text "Replies"; x: 24; y: 16; width: 200; height: 36
- CommentsBack: button "Back"; x: 266; y: 14; width: 100; height: 44
- CommentsHelp: text "Tap one to change it. Put [square brackets] around anything to fill in."; x: 24; y: 66; width: 342; height: 44
- CommentList: table; x: 24; y: 122; width: 342; height: 470; shows: replies
  - behaviour OpensForm; screen: Reply
- NewButton: button "New reply"; x: 24; y: 612; width: 342; height: 46
  - behaviour OpensForm; screen: Reply

## CommentsBack clicked
- Go to Write

---

# Screen Reply

- CommentTitle: text "One reply"; x: 24; y: 16; width: 200; height: 36
- CommentBack: button "Back"; x: 266; y: 14; width: 100; height: 44
- TopicInput: text input; label: "Topic"; savesTo: "replies.topic"; x: 24; y: 76; width: 342; height: 68
  - behaviour MustBeFilledIn
- CommentInput: text input; label: "Words, with [blanks]"; takes: "long"; savesTo: "replies.words"; x: 24; y: 170; width: 342; height: 220
  - behaviour MustBeFilledIn
- KeepButton: button "Save"; x: 24; y: 422; width: 342; height: 46
  - behaviour ChecksForm; within: screen
  - behaviour SavesForm; table: replies; then: Replies; adds: yes
- DropButton: button "Remove"; x: 24; y: 482; width: 342; height: 46
  - behaviour RemovesRow; table: replies; then: Replies

## CommentBack clicked
- Go to Replies
`,
};
