export default {
  id: 'checklist',
  title: 'Checklist & Habit Tracker',
  tier: 'common',
  blurb: 'Tap habits to tick them off with today() stamps, watch your daily progress bar fill, and keep your list between visits.',
  tags: ['Tables', 'Container', 'today()', 'Remember'],
  text: `# App Checklist & Habit Tracker

- event text: 3
- size: phone
- variable doneCount = 0
- table habits: status, task, lastDone (remembered)

  | status | task | lastDone |
  |---|---|---|
  | ☐ | Drink 8 glasses of water | |
  | ☐ | Read for 15 minutes | |
  | ☐ | Tidy workspace | |
  | ☐ | Stretch or walk outside | |

# Function RefreshProgress()
- doneCount = count(filter(habits, "status", "☑"))
- ProgressText.text = "{doneCount} of {count(habits)} done  ·  {asDate(today())}"
- BarFill.width = if(count(habits) > 0, round((doneCount / count(habits)) * 342), 0)
- BarFill.colour = if(count(habits) > 0 and doneCount == count(habits), "#2fa36b", "#2f6fdd")

# Function AddHabit()
## NewInput.text != ""
- Add row to habits: status = "☐", task = NewInput.text, lastDone = ""
- NewInput.text = ""
- RefreshProgress()

# Screen Today
- Title: text "Daily Checklist"; x: 24; y: 18; width: 342; height: 34
- ProgressText: text "0 of 4 done"; x: 24; y: 56; width: 342; height: 26
- BarBackground: box; x: 24; y: 90; width: 342; height: 14; colour: "#e2e8f0"
- BarFill: box; x: 24; y: 90; width: 0; height: 14; colour: "#2f6fdd"
- AddRow: container; x: 24; y: 114; width: 342; height: 62; layout: "row"; align: end; gap: 10; padding: 0; border: no
- NewInput: text input; label: "New habit"; width: 236; height: 62; in: AddRow; fill: yes
- AddButton: button "Add"; width: 96; height: 42; colour: "#2f6fdd"; in: AddRow
- HabitTable: table; x: 24; y: 188; width: 342; height: 378; shows: habits; columns: "status, task"
- ActionRow: container; x: 24; y: 582; width: 342; height: 44; layout: "row"; gap: 12; padding: 0; border: no
- ResetButton: button "Reset day"; width: 164; height: 44; in: ActionRow; fill: yes
- RemoveLastButton: button "Remove last"; width: 164; height: 44; in: ActionRow; fill: yes
- TipText: text "Tap any row to tick or untick it."; x: 24; y: 640; width: 342; height: 36
- EffectSound: sound; x: 24; y: 640; width: 140; height: 40; hidden: yes; sound: Sounds.chime; player: no

## Screen starts
- RefreshProgress()

## AddButton clicked
- AddHabit()

## NewInput submitted
- AddHabit()

## HabitTable.item clicked
### habits[HabitTable.clickedIndex].status == "☐"
- habits[HabitTable.clickedIndex].status = "☑"
- habits[HabitTable.clickedIndex].lastDone = today()
- EffectSound.sound = Sounds.chime
- Play EffectSound
### Else
- habits[HabitTable.clickedIndex].status = "☐"
### Always
- RefreshProgress()
#### count(habits) > 0 and doneCount == count(habits)
- EffectSound.sound = Sounds.win
- Play EffectSound
- TipText.text = "All done for today!"

## ResetButton clicked
### For each row in habits
- habits[index].status = "☐"
### Always
- TipText.text = "Fresh day — tap any row to tick it off."
- RefreshProgress()

## RemoveLastButton clicked
### count(habits) > 0
- Remove habits[count(habits) - 1]
- RefreshProgress()
`,
};
