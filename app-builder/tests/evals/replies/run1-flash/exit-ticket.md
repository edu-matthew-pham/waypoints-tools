```markdown
# App Exit Ticket

- size: phone
- theme: light
- table Responses: confidence, comment (remembered)

---

# Screen Home

- Nav: tabs; x: 16; y: 16; width: 358; height: 668; tabs: "Submit, Summary"; value: "Submit"; layout: "column"; gap: 10; padding: 12
- Form: container; width: 334; height: 420; layout: "column"; gap: 10; padding: 12; in: Nav; tab: "Submit"
- Title: text "Exit Ticket"; width: 310; height: 32; in: Form
- ConfLabel: text "Confidence"; width: 310; height: 24; in: Form
- ConfPick: dropdown; width: 310; height: 42; options: "Confident, Okay, Need help"; value: "Confident"; in: Form
- CommentLabel: text "Comment"; width: 310; height: 24; in: Form
- CommentIn: text input; width: 310; height: 42; in: Form
- SubmitBtn: button "Submit"; width: 310; height: 46; in: Form
- StatusMsg: text ""; width: 310; height: 28; in: Form
- SummaryBox: container; width: 334; height: 590; layout: "column"; gap: 10; padding: 12; in: Nav; tab: "Summary"; fill: yes
- TotalText: text "Total responses: 0"; width: 310; height: 28; in: SummaryBox
- RespTable: table; width: 310; height: 500; shows: Responses; columns: "confidence, comment"; in: SummaryBox; fill: yes

## Screen starts
- TotalText.text = "Total responses: {count(Responses)}"

## SubmitBtn clicked
- Add row to Responses: confidence = ConfPick.value, comment = CommentIn.text
- CommentIn.text = ""
- ConfPick.value = "Confident"
- StatusMsg.text = "Response submitted!"
- TotalText.text = "Total responses: {count(Responses)}"
```
