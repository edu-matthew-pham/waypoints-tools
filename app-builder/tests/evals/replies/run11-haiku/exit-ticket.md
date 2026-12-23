**Logic overview**

- Opening the app runs `ShowTotal()`, so the Summary text starts at the right count (0 at first).
- Pressing **Submit** adds one row to `Responses` with the chosen confidence and whatever is in the comment box, clears the comment box, shows a thank-you message, and updates the total.
- Nothing else changes data: the dropdown and comment box only hold what the student picks or types until Submit is pressed.
- The **Summary** tab shows every response in a table, and its text line reads "N total responses".
- No extensions and no Embed are used, so the app is a plain light phone screen with two tabs.

Prompt: App Builder 2.9.5

```markdown
# App Exit Ticket

- size: phone
- theme: light
- table Responses: confidence, comment

---

# Screen Home

- Nav: tabs; x: 16; y: 16; width: 358; height: 660; tabs: "Submit, Summary"; value: "Submit"; layout: "column"; gap: 10; padding: 12; scroll: yes
- ConfLabel: text "How confident do you feel today?"; width: 330; height: 24; in: Nav; tab: "Submit"
- ConfPick: dropdown; width: 330; height: 42; options: "Confident, Okay, Need help"; value: "Confident"; in: Nav; tab: "Submit"
- CommentLabel: text "Comment (optional)"; width: 330; height: 24; in: Nav; tab: "Submit"
- CommentIn: text input; width: 330; height: 42; in: Nav; tab: "Submit"
- SubmitBtn: button "Submit"; width: 330; height: 46; in: Nav; tab: "Submit"
- Msg: text ""; width: 330; height: 28; in: Nav; tab: "Submit"
- TotalText: text ""; width: 330; height: 28; in: Nav; tab: "Summary"
- ResponsesTable: table; width: 330; height: 480; shows: Responses; in: Nav; tab: "Summary"

// Show the total as soon as the app opens.
## Screen starts
- ShowTotal()

// Save one response each time Submit is pressed. The comment is optional, so nothing is checked first.
## SubmitBtn clicked
- Add row to Responses: confidence = ConfPick.value, comment = CommentIn.text
- CommentIn.text = ""
- Msg.text = "Thanks, your response is in"
- ShowTotal()

# Function ShowTotal()

// Every new response ends here, so the total text is always right.
- TotalText.text = "{count(Responses)} total responses"
```

I did not run any tests. This chat has no code execution or browser, so I could not use the checker or the agent API. Paste the block into App Builder and press Run to check it.

Choices you may want to change:
- The table is not `(remembered)`, so responses clear when the page is reloaded. Add `(remembered)` after the table line if they should stay on that device.
- The Submit button is not checked for an empty comment, because the comment is optional.
- The Summary table has no column list, so it shows every field in `Responses`.
