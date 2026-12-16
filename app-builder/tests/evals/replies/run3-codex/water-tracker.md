**Logic overview**
- Add 250 increases the remembered total and Reset restores zero.
- The status shows the remaining amount until the total reaches the goal.
- The reminder switch keeps a preference in the app.

```markdown
# App Water Today
- size: phone
- theme: dark
- variable Total = 0 (remembered)
- variable Goal = 2000
- variable ReminderOn = false (remembered)

# Screen Home
- Panel: container; x: 16; y: 16; width: 358; height: 500; layout: "column"; padding: 16; gap: 14
- Title: text "Water today"; width: 310; height: 48; in: Panel
- Status: text "2000 ml remaining"; width: 310; height: 65; in: Panel
- AddCup: button "+250 ml"; width: 310; height: 44; in: Panel
- Reset: button "Reset"; width: 310; height: 44; in: Panel
- ReminderLabel: text "Daily reminder"; width: 310; height: 36; in: Panel
- Reminder: toggle; width: 310; height: 44; in: Panel

// Restore the saved preference when the tracker opens.
## Screen starts
### ReminderOn == true
- Reminder.on = true

## Reminder switched
- ReminderOn = Reminder.on

// Both buttons use the same total, so the display can derive the status in one place.
## AddCup clicked
- Total += 250

## Reset clicked
- Total = 0

## Total >= Goal
- Status.text = "Goal reached!"
## Else
- Status.text = "{Goal - Total} ml remaining"
```
