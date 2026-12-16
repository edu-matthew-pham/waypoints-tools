```markdown
# App Water Tracker

- size: phone
- theme: dark
- variable total = 0 (remembered)
- variable goal = 2000
- variable reminderOn = false (remembered)

---

# Screen Home

- Main: container; x: 16; y: 16; width: 358; height: 668; layout: "column"; gap: 14; padding: 16; colour: "#0f172a"
- Title: text "Water Tracker"; width: 326; height: 34; colour: "#f8fafc"; in: Main
- SummaryCard: container; width: 326; height: 150; layout: "column"; gap: 10; padding: 16; colour: "#1e293b"; in: Main
- TotalText: text "0 / 2000 ml"; width: 294; height: 40; colour: "#f8fafc"; in: SummaryCard
- StatusText: text "2000 ml remaining"; width: 294; height: 28; colour: "#94a3b8"; in: SummaryCard
- ProgressTrack: container; width: 294; height: 18; layout: "row"; padding: 0; colour: "#334155"; in: SummaryCard
- ProgressFill: box; width: 0; height: 18; colour: "#38bdf8"; in: ProgressTrack
- ActionsRow: container; width: 326; height: 64; layout: "row"; gap: 12; padding: 0; in: Main
- AddBtn: button "+250 ml"; width: 157; height: 56; colour: "#0284c7"; in: ActionsRow; fill: yes
- ResetBtn: button "Reset"; width: 157; height: 56; colour: "#334155"; in: ActionsRow; fill: yes
- ReminderCard: container; width: 326; height: 74; layout: "column"; gap: 6; padding: 14; colour: "#1e293b"; in: Main
- ReminderToggle: toggle "Daily reminder"; width: 298; height: 46; on: no; in: ReminderCard

## Screen starts
- TotalText.text = "{total} / {goal} ml"
- ProgressFill.width = if(total >= goal, 294, round((total / goal) * 294))
### total >= goal
- StatusText.text = "Goal reached!"
- StatusText.colour = "#4ade80"
- ProgressFill.colour = "#22c55e"
### Else
- StatusText.text = "{goal - total} ml remaining"
- StatusText.colour = "#94a3b8"
- ProgressFill.colour = "#38bdf8"
### reminderOn == true
- ReminderToggle.on = true
### Else
- ReminderToggle.on = false

## AddBtn clicked
- total += 250
- TotalText.text = "{total} / {goal} ml"
- ProgressFill.width = if(total >= goal, 294, round((total / goal) * 294))
### total >= goal
- StatusText.text = "Goal reached!"
- StatusText.colour = "#4ade80"
- ProgressFill.colour = "#22c55e"
### Else
- StatusText.text = "{goal - total} ml remaining"
- StatusText.colour = "#94a3b8"
- ProgressFill.colour = "#38bdf8"

## ResetBtn clicked
- total = 0
- TotalText.text = "{total} / {goal} ml"
- ProgressFill.width = 0
- ProgressFill.colour = "#38bdf8"
- StatusText.text = "{goal - total} ml remaining"
- StatusText.colour = "#94a3b8"

## ReminderToggle switched
### ReminderToggle.on == true
- reminderOn = true
- Toast "Daily reminder on"
### Else
- reminderOn = false
- Toast "Daily reminder off"
```

Note: The `Daily reminder` toggle remembers your on/off preference in localStorage and confirms changes with a toast, while sending real scheduled OS/background notifications when the app is closed cannot be done with Core components alone (even a custom HTML/JS Embed would be limited to browser notification APIs while open).
