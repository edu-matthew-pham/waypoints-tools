```markdown
# App ExitTicket

- size: phone
- theme: light
- table Responses: confidence, comment (remembered)

  | confidence | comment |
  |---|---|
  | Confident | Clear lesson today! |

---

# Screen Home

- Nav: tabs; x: 16; y: 16; width: 358; height: 660; tabs: "Submit, Summary"; layout: "column"; gap: 10; padding: 12
- Form: container; width: 330; height: 500; layout: "column"; gap: 10; padding: 12; in: Nav; tab: "Submit"
- ConfLabel: text "How confident do you feel?"; width: 300; height: 28; in: Form
- ConfDrop: dropdown; width: 300; height: 42; options: "Confident, Okay, Need help"; value: "Confident"; in: Form
- CommentLabel: text "Any comments or questions?"; width: 300; height: 28; in: Form
- CommentIn: text input; width: 300; height: 80; in: Form
- SubmitBtn: button "Submit"; width: 300; height: 46; in: Form
- Msg: text ""; width: 300; height: 28; in: Form
- SummaryCont: container; width: 330; height: 500; layout: "column"; gap: 10; padding: 12; in: Nav; tab: "Summary"
- TotalText: text "Total responses: 1"; width: 300; height: 28; in: SummaryCont
- RespTable: table; width: 300; height: 400; shows: Responses; columns: "confidence, comment"; in: SummaryCont

## Screen starts
- TotalText.text = "Total responses: {count(Responses)}"

## SubmitBtn clicked
- Add row to Responses: confidence = ConfDrop.value, comment = CommentIn.text
- CommentIn.text = ""
- Msg.text = "Submitted successfully!"
- TotalText.text = "Total responses: {count(Responses)}"
- Nav.value = "Summary"
```
