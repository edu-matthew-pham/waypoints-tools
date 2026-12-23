**Logic overview**

- Opening the app runs `ShowTotals()`, so the Summary tab's text shows the response count as soon as the app starts.
- Tapping **Submit** adds one row to `Responses` with the chosen confidence and the comment, clears the comment box, shows a thank-you message, and refreshes the total.
- The **Summary** tab's table shows every row in `Responses` automatically, and its text shows how many responses there are.
- The `Nav` tabs switch between **Submit** and **Summary** only; the chosen confidence and comment never change screens.
- The comment is optional: an empty comment is still saved as a row.

```markdown
# App Exit Ticket

- size: phone
- theme: light
- table Responses: confidence, comment

---

# Screen Main

- Nav: tabs; x: 16; y: 16; width: 358; height: 660; tabs: "Submit, Summary"; value: "Submit"; layout: "column"; gap: 10; padding: 12; scroll: yes
- Form: container; width: 330; height: 580; layout: "column"; gap: 10; padding: 12; scroll: yes; in: Nav; tab: "Submit"
- ConfidenceLabel: text "How confident do you feel about today's lesson?"; width: 306; height: 40; in: Form
- ConfidenceDrop: dropdown; width: 306; height: 42; options: "Confident, Okay, Need help"; value: "Confident"; in: Form
- CommentLabel: text "Comment (optional)"; width: 306; height: 28; in: Form
- CommentIn: text input; width: 306; height: 42; in: Form
- SubmitBtn: button "Submit"; width: 306; height: 46; in: Form
- Msg: text ""; width: 306; height: 28; in: Form
- TotalText: text ""; width: 330; height: 28; in: Nav; tab: "Summary"
- ResponsesTable: table; shows: Responses; width: 330; height: 560; in: Nav; tab: "Summary"

// Show the total as soon as the app opens.
## Screen starts
- ShowTotals()

// Save one response, clear the comment box, and update the total.
## SubmitBtn clicked
- Add row to Responses: confidence = ConfidenceDrop.value, comment = CommentIn.text
- CommentIn.text = ""
- Msg.text = "Saved. Thank you!"
- ShowTotals()

# Function ShowTotals()

// Every new response ends here, so the total is always right.
- TotalText.text = "{count(Responses)} responses"
```
