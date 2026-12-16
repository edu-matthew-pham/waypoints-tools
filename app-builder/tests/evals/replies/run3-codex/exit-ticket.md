**Logic overview**
- Submit stores the confidence choice and optional note as a row in Responses.
- The Summary tab reads the same Responses table and shows how many rows it contains.
- After saving, the app clears the note and switches to Summary so the student can see the entry.

```markdown
# App Exit Ticket
- size: phone
- table Responses: confidence, note

# Screen Home
- TicketTabs: tabs; x: 14; y: 14; width: 362; height: 660; tabs: "Submit, Summary"; layout: "column"; padding: 12; gap: 10
- Form: container; width: 328; height: 270; layout: "column"; gap: 12; in: TicketTabs; tab: "Submit"
- Heading: text "How confident do you feel?"; width: 300; height: 44; in: Form
- Confidence: dropdown; width: 300; height: 40; options: "Confident, Okay, Need help"; value: "Okay"; in: Form
- Comment: text input; width: 300; height: 44; in: Form
- SubmitBtn: button "Submit"; width: 300; height: 44; in: Form
- TotalText: text "0 responses"; width: 330; height: 42; in: TicketTabs; tab: "Summary"
- ResponseTable: table; width: 330; height: 440; shows: Responses; in: TicketTabs; tab: "Summary"; fill: yes

// Keep the response and its total tied to the same table.
## Screen starts
- TotalText.text = "{count(Responses)} responses"

## SubmitBtn clicked
- Add row to Responses: confidence = Confidence.value, note = Comment.text
- TotalText.text = "{count(Responses)} responses"
- Comment.text = ""
- TicketTabs.value = "Summary"
```
