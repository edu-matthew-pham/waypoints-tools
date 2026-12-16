```markdown
# App Classroom Timer

- size: web
- theme: warm
- extension synth
- variable seconds = 60
- variable running = false

---

# Screen Timer

- Main: container; x: 180; y: 120; width: 440; height: 340; layout: "column"; gap: 16; padding: 24; align: "stretch"; border: yes
- Title: text "Classroom Timer"; width: 392; height: 36; in: Main
- TimeText: text "60s"; width: 392; height: 80; in: Main
- StatusText: text "Ready"; width: 392; height: 32; in: Main
- Controls: container; width: 392; height: 60; layout: "row"; gap: 12; padding: 0; in: Main
- StartBtn: button "Start"; width: 120; height: 52; in: Controls; fill: yes
- PauseBtn: button "Pause"; width: 120; height: 52; in: Controls; fill: yes
- ResetBtn: button "Reset"; width: 120; height: 52; in: Controls; fill: yes

## Screen starts
- TimeText.text = "{seconds}s"
- StatusText.text = "Ready"

## StartBtn clicked
### seconds == 0
- seconds = 60
- TimeText.text = "{seconds}s"
- running = true
- StatusText.text = "Running"
### Else
- running = true
- StatusText.text = "Running"

## PauseBtn clicked
- running = false
### seconds == 0
- StatusText.text = "Time's up!"
### Else
- StatusText.text = "Paused"

## ResetBtn clicked
- running = false
- seconds = 60
- TimeText.text = "{seconds}s"
- StatusText.text = "Ready"

## Every 1 seconds and running == true
### seconds == 0
- running = false
- StatusText.text = "Time's up!"
### Else
- seconds -= 1
- TimeText.text = "{seconds}s"
#### seconds == 0
- running = false
- StatusText.text = "Time's up!"
- Play note 72 for 0.6
```
