```markdown
# App Classroom Timer

- size: web
- theme: warm
- extension synth
- variable seconds = 60
- variable running = false

---

# Screen Home

- Main: container; x: 180; y: 120; width: 440; height: 340; layout: "column"; gap: 16; padding: 24; align: stretch
- Title: text "Classroom Countdown"; width: 392; height: 36; in: Main
- TimeDisplay: text "60s"; width: 392; height: 80; in: Main
- StatusText: text "Ready"; width: 392; height: 32; in: Main
- Controls: container; width: 392; height: 68; layout: "row"; gap: 12; padding: 8; in: Main
- StartBtn: button "Start"; width: 117; height: 50; in: Controls; fill: yes
- PauseBtn: button "Pause"; width: 117; height: 50; in: Controls; fill: yes
- ResetBtn: button "Reset"; width: 117; height: 50; in: Controls; fill: yes

## Screen starts
- TimeDisplay.text = "{seconds}s"
- StatusText.text = "Ready"

## StartBtn clicked
### seconds == 0
- seconds = 60
### running == false
- running = true
- TimeDisplay.text = "{seconds}s"
- StatusText.text = "Running"

## PauseBtn clicked
### running == true
- running = false
- StatusText.text = "Paused"

## ResetBtn clicked
- running = false
- seconds = 60
- TimeDisplay.text = "{seconds}s"
- StatusText.text = "Ready"

## Every 1 seconds
### running == true
- seconds -= 1
- TimeDisplay.text = "{seconds}s"
#### seconds == 0
- running = false
- StatusText.text = "Time's up!"
- Play note "C5" for 0.5
```
