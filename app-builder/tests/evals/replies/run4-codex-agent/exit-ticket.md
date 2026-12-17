**Logic overview**
- Submit adds the selected confidence and the comment to a response table.
- The Summary tab shows that table and a count derived from its rows.
- After submission the comment clears and the app opens Summary.

```markdown
# App Lesson Exit Ticket
- size: phone
- table Responses: confidence, comment

# Screen Home
- Sections: tabs; x: 12; y: 12; width: 366; height: 674; tabs: "Submit, Summary"; value: "Submit"; layout: "column"; gap: 12; padding: 14
- Question: text "How did today's lesson go?"; width: 330; height: 50; in: Sections; tab: "Submit"
- Confidence: dropdown; width: 330; height: 42; options: "Confident, Okay, Need help"; value: "Okay"; in: Sections; tab: "Submit"
- CommentInput: text input; width: 330; height: 48; in: Sections; tab: "Submit"
- SaveBtn: button "Submit response"; width: 330; height: 50; in: Sections; tab: "Submit"
- CountLabel: text "Responses: 0"; width: 330; height: 40; in: Sections; tab: "Summary"
- ResponsesView: table; width: 330; height: 470; shows: Responses; in: Sections; tab: "Summary"; fill: yes

// Derive the response count from the table so the numbers cannot drift.
## Screen starts
- CountLabel.text = "Responses: {count(Responses)}"

## SaveBtn clicked
- Add row to Responses: confidence = Confidence.value, comment = CommentInput.text
- CountLabel.text = "Responses: {count(Responses)}"
- CommentInput.text = ""
- Sections.value = "Summary"
```

**Testing:** Browser API validation passed. A first submission test revealed a missing initial Tabs value; fixed it and retested. Entering a comment, choosing Need help and submitting stored the correct row, changed the count to 1 and opened Summary.
