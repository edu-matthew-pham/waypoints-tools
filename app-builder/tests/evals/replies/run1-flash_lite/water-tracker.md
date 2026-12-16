```markdown
# App Water Tracker

- size: phone
- theme: dark
- variable total = 0 (remembered)
- variable goal = 2000 (remembered)
- variable reminder = false (remembered)

---

# Screen Home

- MainContainer: container; width: 358; height: 660; layout: "column"; gap: 16; padding: 16; align: "stretch"
- Title: text "Water Tracker"; width: 326; height: 32; in: MainContainer
- Status: text "0 ml / 2000 ml"; width: 326; height: 28; in: MainContainer
- AddBtn: button "+250 ml"; width: 326; height: 48; colour: "blue"; in: MainContainer
- ResetBtn: button "Reset"; width: 326; height: 48; colour: "grey"; in: MainContainer
- ReminderToggle: toggle "Daily reminder"; width: 326; height: 40; in: MainContainer
- Msg: text ""; width: 326; height: 28; in: MainContainer

## Screen starts
- ReminderToggle.on = reminder
### total >= goal
- Status.text = "Goal reached! ({total} ml / {goal} ml)"
### Else
- Status.text = "{total} ml / {goal} ml remaining"

## AddBtn clicked
- total += 250
### total >= goal
- Status.text = "Goal reached! ({total} ml / {goal} ml)"
- Msg.text = "Awesome job staying hydrated!"
### Else
- Status.text = "{total} ml / {goal} ml remaining"
- Msg.text = "Added 250 ml!"

## ResetBtn clicked
- total = 0
- Status.text = "{total} ml / {goal} ml remaining"
- Msg.text = "Tracker reset."

## ReminderToggle switched
- reminder = ReminderToggle.on
### ReminderToggle.on == true
- Toast "Daily reminder enabled"
### Else
- Toast "Daily reminder disabled"
```
