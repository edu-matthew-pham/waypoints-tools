**Logic overview**
- Start allows the countdown to advance, while Pause stops it without changing the remaining time.
- Reset restores 60 seconds and stops the countdown.
- When the timer reaches zero it stops and plays a single synth note.

```markdown
# App Focus Timer
- theme: warm
- extension synth
- variable seconds = 60
- variable running = false

# Screen Home
- TimerPanel: container; x: 125; y: 70; width: 550; height: 390; layout: "column"; padding: 16; gap: 14
- TimeText: text "60 seconds"; width: 510; height: 90; in: TimerPanel
- Start: button "Start"; width: 510; height: 48; in: TimerPanel
- Pause: button "Pause"; width: 510; height: 48; in: TimerPanel
- Reset: button "Reset"; width: 510; height: 48; in: TimerPanel

// Allow resuming from a pause, but not from an expired countdown.
## Start clicked
### seconds > 0
- running = true

## Pause clicked
- running = false

## Reset clicked
- running = false
- seconds = 60
- TimeText.text = "60 seconds"

// Stop the countdown before playing its finish sound so it cannot ring twice.
## Every 1 seconds and running == true
- seconds -= 1
- TimeText.text = "{seconds} seconds"
### seconds == 0
- running = false
- Play note 60 for 0.5
```

**Testing:** Browser API tests verified pause at 58 seconds, resume to 57, stop at zero and reset to 60. Used repeated small time advances because a very large advance can skip timer events. Actual synth playback was not tested.
