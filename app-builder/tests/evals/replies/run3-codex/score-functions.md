**Logic overview**
- The two Award buttons pass their point values to AwardPoints.
- AwardPoints changes the stored total and updates the label together.
- Reset clears the total and uses the same update path to redraw the label.

```markdown
# App Classroom Points
- variable Points = 0

# Function AwardPoints(amount)
// Keep the stored score and its displayed value in sync from every button.
- Points += amount
- ScoreLabel.text = "{Points} points"

# Screen Home
- Panel: container; x: 24; y: 24; width: 480; height: 360; layout: "column"; gap: 12; padding: 16
- ScoreLabel: text "0 points"; width: 438; height: 60; in: Panel
- AwardOne: button "Award One"; width: 438; height: 44; in: Panel
- AwardFive: button "Award Five"; width: 438; height: 44; in: Panel
- ResetBtn: button "Reset"; width: 438; height: 44; in: Panel

// Keep button events small so adding another award size needs one call.
## AwardOne clicked
- AwardPoints(amount = 1)

## AwardFive clicked
- AwardPoints(amount = 5)

## ResetBtn clicked
- Points = 0
- AwardPoints(amount = 0)
```
