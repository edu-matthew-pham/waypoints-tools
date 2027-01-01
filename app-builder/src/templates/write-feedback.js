// A comment bank for a teacher, or sentence starters for a class: HasBlanks turns [square brackets] into boxes to fill in.
// All the words are made up.
export default {
  id: 'write-feedback',
  title: 'Write Feedback',
  tier: 'common',
  blurb: 'Start from a comment, fill in its blanks and save it for each student. Change the comments to suit your class.',
  tags: ['Teaching', 'Blanks', 'Phone'],
  text: `# App Write Feedback

- event text: 3
- size: phone
- theme: warm
- table comments: topic, words (remembered)

  | topic | words |
  |---|---|
  | A strong point | Your strongest point is [the point], because [reason]. Next, try [one thing to change] in [which part]. |
  | Needs evidence | You say that [their claim]. What did you see or read that shows it? Add [kind of evidence] after [which sentence]. |
  | Good improvement | Since your last draft, you’ve improved [what’s better]. It works because [reason]. |
  | Claim, evidence, reasoning | I think [claim]. My evidence is [what you saw or measured]. It supports my claim because [reason]. |

- table feedback: who, words, date (remembered)

  | who | words | date |
  |---|---|---|
  | Sam (example) | Your strongest point is the soil test, because you measured it twice. Next, try a shorter opening in your report. | 2027-01-01 |

- variable draft = ""
- variable draftWho = ""

---

# Screen Write

- Title: text "Write Feedback"; x: 24; y: 16; width: 342; height: 36
- TopicPicker: dropdown; label: "Comment"; x: 24; y: 60; width: 342; height: 68; shows: comments; field: "topic"
- WhoInput: text input; label: "Who it’s for"; x: 24; y: 140; width: 342; height: 68
  - behaviour MustBeFilledIn
- WordsInput: text input; label: "Your words"; takes: "long"; x: 24; y: 236; width: 342; height: 262
  - behaviour HasBlanks; canChange: yes
  - behaviour MustBeFilledIn
- BlanksText: text "{if(WordsInput.HasBlanks.blanksLeft == 0, "No blanks left. Read it once more.", "Blanks left: {WordsInput.HasBlanks.blanksLeft}")}"; x: 24; y: 526; width: 342; height: 24
- SaveButton: button "Save feedback"; x: 24; y: 562; width: 342; height: 46
  - behaviour ChecksForm; within: screen
- SavedButton: button "Saved feedback"; x: 24; y: 622; width: 165; height: 46
- EditButton: button "Change the comments"; x: 201; y: 622; width: 165; height: 46

// Puts the chosen words in the box. HasBlanks turns the [square brackets] into boxes to fill in.
// What was being written comes back after a look at another screen.
## Screen starts
- WhoInput.text = draftWho
- WordsInput.text = if(draft == "", find(comments, "topic", TopicPicker.value).words, draft)

## TopicPicker changed
- WordsInput.text = find(comments, "topic", TopicPicker.value).words

// The form only passes when no blanks are left.
## SaveButton clicked
### SaveButton.ChecksForm.passed == true
- Add row to feedback: who = WhoInput.text, words = WordsInput.text, date = today()
- Toast "Saved"
- WhoInput.text = ""
- WordsInput.text = find(comments, "topic", TopicPicker.value).words

## SavedButton clicked
- draft = WordsInput.text
- draftWho = WhoInput.text
- Go to Saved

## EditButton clicked
- draft = WordsInput.text
- draftWho = WhoInput.text
- Go to Comments

---

# Screen Saved

- SavedTitle: text "Saved feedback"; x: 24; y: 16; width: 200; height: 36
- SavedBack: button "Back"; x: 266; y: 14; width: 100; height: 44
- SavedCards: cards; x: 24; y: 72; width: 342; height: 590; shows: feedback; layout: "stack"
- SavedWho: text "{row.who}, {asDate(row.date, "short")}"; x: 12; y: 10; width: 300; height: 26; in: SavedCards
- SavedWords: text "{row.words}"; x: 12; y: 40; width: 300; height: 48; in: SavedCards
- RemoveButton: button "Remove"; x: 12; y: 98; width: 100; height: 44; in: SavedCards

## SavedBack clicked
- Go to Write

## RemoveButton clicked
- Remove feedback[RemoveButton.index]

---

# Screen Comments

- CommentsTitle: text "Comments"; x: 24; y: 16; width: 200; height: 36
- CommentsBack: button "Back"; x: 266; y: 14; width: 100; height: 44
- CommentsHelp: text "Tap one to change it. Put [square brackets] around anything to fill in."; x: 24; y: 66; width: 342; height: 44
- CommentList: table; x: 24; y: 122; width: 342; height: 470; shows: comments
  - behaviour OpensForm; screen: Comment
- NewButton: button "New comment"; x: 24; y: 612; width: 342; height: 46
  - behaviour OpensForm; screen: Comment

## CommentsBack clicked
- Go to Write

---

# Screen Comment

- CommentTitle: text "One comment"; x: 24; y: 16; width: 200; height: 36
- CommentBack: button "Back"; x: 266; y: 14; width: 100; height: 44
- TopicInput: text input; label: "Topic"; savesTo: "comments.topic"; x: 24; y: 76; width: 342; height: 68
  - behaviour MustBeFilledIn
- CommentInput: text input; label: "Words, with [blanks]"; takes: "long"; savesTo: "comments.words"; x: 24; y: 170; width: 342; height: 220
  - behaviour MustBeFilledIn
- KeepButton: button "Save"; x: 24; y: 422; width: 342; height: 46
  - behaviour ChecksForm; within: screen
  - behaviour SavesForm; table: comments; then: Comments; adds: yes
- DropButton: button "Remove"; x: 24; y: 482; width: 342; height: 46
  - behaviour RemovesRow; table: comments; then: Comments

## CommentBack clicked
- Go to Comments
`,
};
