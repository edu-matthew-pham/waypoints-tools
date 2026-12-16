**Logic overview**
- Start allows the timer to tick, Pause holds the current value, and Reset returns to 60.
- Each one-second timer event subtracts only while the countdown is running.
- Reaching zero stops the countdown and sounds one note.

```markdown
# App Classroom Countdown
- theme: warm
- extension synth
- variable Seconds = 60
- variable Running = false

# Screen Home
- Panel: container; x: 24; y: 24; width: 500; height: 340; layout: "column"; gap: 12; padding: 18
- Readout: text "60 seconds"; width: 452; height: 60; in: Panel
- StartBtn: button "Start"; width: 452; height: 44; in: Panel
- PauseBtn: button "Pause"; width: 452; height: 44; in: Panel
- ResetBtn: button "Reset"; width: 452; height: 44; in: Panel

// Pause leaves the remaining time intact so the countdown can resume.
## StartBtn clicked
### Seconds > 0
- Running = true

## PauseBtn clicked
- Running = false

## ResetBtn clicked
- Running = false
- Seconds = 60
- Readout.text = "60 seconds"

// Stop at zero so the last note sounds once and the displayed time stays at zero.
## Every 1 seconds and Running == true
- Seconds -= 1
- Readout.text = "{Seconds} seconds"
### Seconds == 0
- Running = false
- Play note 60 for 0.4
```
