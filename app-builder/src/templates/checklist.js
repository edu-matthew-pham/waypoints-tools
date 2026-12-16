export default {
  id: 'checklist',
  title: 'Checklist & Habit Tracker',
  tier: 'common',
  blurb: 'Tap habits to tick them off with today() stamps, watch your daily progress bar fill, and keep your list between visits.',
  tags: ['Tables', 'today()', 'Sound', 'Remember'],
  text: `# App Checklist & Habit Tracker
- size: phone
- variable doneCount = 0
- table Habits: status, task, lastDone (remembered)

  | status | task | lastDone |
  |---|---|---|
  | ☐ | Drink 8 glasses of water | |
  | ☐ | Read for 15 minutes | |
  | ☐ | Tidy workspace | |
  | ☐ | Stretch or walk outside | |

# Function RefreshProgress()
- doneCount = 0
### For each row in Habits
#### row.status == "☑"
- doneCount += 1
### Always
- ProgressText.text = "{doneCount} of {count(Habits)} done  ·  {today()}"
- BarFill.width = if(count(Habits) > 0, round((doneCount / count(Habits)) * 342), 0)
- BarFill.colour = if(count(Habits) > 0 and doneCount == count(Habits), "#2fa36b", "#2f6fdd")

# Screen Today
- Title: text "Daily Checklist"; x: 24; y: 18; width: 342; height: 34
- ProgressText: text "0 of 4 done"; x: 24; y: 56; width: 342; height: 26
- BarBg: box; x: 24; y: 90; width: 342; height: 14; colour: "#e2e8f0"
- BarFill: box; x: 24; y: 90; width: 0; height: 14; colour: "#2f6fdd"
- NewInput: text input ""; x: 24; y: 120; width: 236; height: 42
- AddBtn: button "Add"; x: 270; y: 120; width: 96; height: 42; colour: "#2f6fdd"
- HabitTable: table; x: 24; y: 176; width: 342; height: 390; shows: Habits
- ResetBtn: button "Reset day"; x: 24; y: 582; width: 164; height: 44
- RemoveLastBtn: button "Remove last"; x: 202; y: 582; width: 164; height: 44
- TipText: text "Tap any row to tick or untick it."; x: 24; y: 640; width: 342; height: 36
- Sfx: sound; x: 24; y: 640; width: 140; height: 40; hidden: yes; sound: Sounds.chime; player: no

## Screen starts
- RefreshProgress()

## AddBtn clicked
### NewInput.text != ""
- Add row to Habits: status = "☐", task = NewInput.text, lastDone = ""
- NewInput.text = ""
- RefreshProgress()

## Enter in NewInput
### NewInput.text != ""
- Add row to Habits: status = "☐", task = NewInput.text, lastDone = ""
- NewInput.text = ""
- RefreshProgress()

## HabitTable item clicked
### Habits[HabitTable.clickedIndex].status == "☐"
- Habits[HabitTable.clickedIndex].status = "☑"
- Habits[HabitTable.clickedIndex].lastDone = today()
- Sfx.sound = Sounds.chime
- Play Sfx
### Else
- Habits[HabitTable.clickedIndex].status = "☐"
### Always
- RefreshProgress()
#### count(Habits) > 0 and doneCount == count(Habits)
- Sfx.sound = Sounds.win
- Play Sfx
- TipText.text = "All done for {today()}!"

## ResetBtn clicked
### For each row in Habits
- Habits[index].status = "☐"
### Always
- TipText.text = "Fresh day — tap any row to tick it off."
- RefreshProgress()

## RemoveLastBtn clicked
### count(Habits) > 0
- Remove Habits[count(Habits) - 1]
- RefreshProgress()
`,
};
