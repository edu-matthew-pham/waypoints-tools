// What people send with the form on a website, in an app of the owner's own: Import form answers (the Google Form answers
// extension). The columns are named after the boxes a new Site Builder form starts with. Both people are made up.
export default {
  id: 'website-messages',
  title: 'Messages from Your Website',
  tier: 'work',
  blurb: 'See what people send with your website’s Google Form, answer them by email, and tick off the ones you’ve dealt with.',
  tags: ['Google Form', 'Cards', 'Phone'],
  text: `# App Messages from Your Website

- event text: 3
- size: phone
- theme: warm
- extension formanswers
- list views = ["To answer", "Done", "Everyone"]
- table messages: timestamp, yourName, email, message, notes, done (remembered)

  | timestamp | yourName | email | message | notes | done |
  |---|---|---|---|---|---|
  | 11/01/2027 9:12:40 | Noor (example) | noor@example.com | Do you run classes for beginners? I’ve never tried it before. | | no |
  | 12/01/2027 16:03:05 | Tam (example) | tam@example.com | Could I book a table for six people on Saturday 23 January? It’s for a birthday, so we’d love to bring our own cake if that’s all right with you. One of us uses a wheelchair, so a spot near the door would be great. | | no |

---

# Screen Messages

- Title: text "Messages"; x: 24; y: 16; width: 220; height: 36
- GetButton: button "Get new messages"; x: 24; y: 60; width: 342; height: 50
- ShowTabs: dropdown; x: 24; y: 122; width: 342; height: 44; shows: views; value: "To answer"
- MessageCards: cards; x: 24; y: 178; width: 342; height: 500; shows: messages; layout: "stack"
- WhoText: text "{row.yourName}"; x: 12; y: 10; width: 290; height: 26; in: MessageCards
- WhenText: text "{row.timestamp}"; x: 12; y: 38; width: 290; height: 24; in: MessageCards
- MessageText: text "{row.message}"; x: 12; y: 68; width: 290; height: 48; in: MessageCards
- NotesText: text "{row.notes}"; x: 12; y: 118; width: 290; height: 24; in: MessageCards
- ReplyButton: button "Reply"; x: 12; y: 148; width: 92; height: 44; in: MessageCards
- DoneButton: button "{if(row.done == "yes", "Not done", "Done")}"; x: 112; y: 148; width: 92; height: 44; in: MessageCards
- RemoveButton: button "Remove"; x: 212; y: 148; width: 92; height: 44; in: MessageCards

## Screen starts
- Filter MessageCards by "done" != "yes"

// Sign in to Google and pick your form's sheet the first time. After that it only adds what's new.
## GetButton clicked
- Import form answers to messages: extra = "notes"

## ShowTabs changed
### ShowTabs.value == "To answer"
- Filter MessageCards by "done" != "yes"

### Else if ShowTabs.value == "Done"
- Filter MessageCards by "done" == "yes"

### Else
- Filter MessageCards by "done" == ""

## ReplyButton clicked
- Open email to ReplyButton.row.email: subject = "Your message", message = "Hi {ReplyButton.row.yourName},\\n\\n"

## DoneButton clicked
- messages[DoneButton.index].done = if(DoneButton.row.done == "yes", "no", "yes")

## RemoveButton clicked
- Remove messages[RemoveButton.index]
`,
};
