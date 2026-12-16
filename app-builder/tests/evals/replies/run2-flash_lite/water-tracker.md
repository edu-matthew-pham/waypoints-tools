```markdown
# App WaterTracker

- size: phone
- theme: dark
- variable total = 0 (remembered)
- variable goal = 2000 (remembered)

---

# Screen Home

- MainLayout: container; width: 390; height: 700; layout: "column"; gap: 16; padding: 24; align: center; justify: center
- Title: text "Water Tracker"; width: 340; height: 36; in: MainLayout
- StatusText: text "Goal reached!"; width: 340; height: 32; in: MainLayout
- TotalText: text "0 ml / 2000 ml"; width: 340; height: 48; in: MainLayout
- AddBtn: button "+250 ml"; width: 340; height: 50; in: MainLayout
- ResetBtn: button "Reset"; width: 340; height: 50; in: MainLayout
- ReminderToggle: toggle "Daily reminder"; width: 340; height: 40; in: MainLayout

## Screen starts
- TotalText.text = "{total} ml / {goal} ml"
### total >= goal
- StatusText.text = "Goal reached!"
### Else
- StatusText.text = "{goal - total} ml remaining"

## AddBtn clicked
- total += 250
- TotalText.text = "{total} ml / {goal} ml"
### total >= goal
- StatusText.text = "Goal reached!"
### Else
- StatusText.text = "{goal - total} ml remaining"

## ResetBtn clicked
- total = 0
- TotalText.text = "{total} ml / {goal} ml"
- StatusText.text = "{goal - total} ml remaining"

## ReminderToggle switched
### ReminderToggle.on == true
- Toast "Daily reminder enabled"
### Else
- Toast "Daily reminder disabled"
```
