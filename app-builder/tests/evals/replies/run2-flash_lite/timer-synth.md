```markdown
# App Timer

- size: web
- theme: warm
- extension synth
- variable seconds = 60
- variable running = false

---

# Screen Home

- MainBox: container; width: 400; height: 300; x: 200; y: 150; layout: "column"; gap: 15; padding: 20; align: center
- Title: text "Classroom Timer"; width: 300; height: 30; in: MainBox
- TimeDisplay: text "{seconds}s"; width: 300; height: 60; in: MainBox
- BtnRow: container; width: 300; height: 50; layout: "row"; gap: 10; in: MainBox
- StartBtn: button "Start"; width: 90; height: 40; in: BtnRow
- PauseBtn: button "Pause"; width: 90; height: 40; in: BtnRow
- ResetBtn: button "Reset"; width: 90; height: 40; in: BtnRow

## StartBtn clicked
- running = true

## PauseBtn clicked
- running = false

## ResetBtn clicked
- running = false
- seconds = 60
- TimeDisplay.text = "{seconds}s"

## Every 1 seconds
### running == true
### seconds > 0
- seconds -= 1
- TimeDisplay.text = "{seconds}s"
### Else if seconds == 0
- running = false
- Play note 60 for 1
- Toast "Time's up!"
```
