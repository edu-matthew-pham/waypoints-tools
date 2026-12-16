```markdown
# App Classroom Countdown Timer

- size: web
- theme: warm
- extension synth
- variable seconds = 60
- variable running = 0

---

# Screen Timer

- MainContainer: container; x: 200; y: 150; width: 400; height: 300; layout: "column"; gap: 16; padding: 20; align: "center"; justify: "center"
- TimeDisplay: text "60"; width: 300; height: 80; colour: "#333333"
- BtnContainer: container; width: 360; height: 60; layout: "row"; gap: 10; align: "center"; justify: "center"; in: MainContainer
- StartBtn: button "Start"; width: 100; height: 46; in: BtnContainer
- PauseBtn: button "Pause"; width: 100; height: 46; in: BtnContainer
- ResetBtn: button "Reset"; width: 100; height: 46; in: BtnContainer

## Screen starts
- seconds = 60
- running = 0
- TimeDisplay.text = "{seconds}"

## StartBtn clicked
- running = 1

## PauseBtn clicked
- running = 0

## ResetBtn clicked
- running = 0
- seconds = 60
- TimeDisplay.text = "{seconds}"

## Every 1 seconds
### running == 1
### seconds > 0
- seconds -= 1
- TimeDisplay.text = "{seconds}"
### seconds == 0
- running = 0
- Play note "C5" for 0.5
```
