**Logic overview**
- Each award button calls AwardPoints with its own value.
- AwardPoints updates the stored points and the visible total together.
- Reset sets the stored points to zero and calls the same function to refresh the label.

```markdown
# App Class Points
- variable points = 0

# Function AwardPoints(amount)
// Award buttons share the same update so the label always matches the total.
- points += amount
- Display.text = "{points} points"

# Screen Home
- Controls: container; x: 140; y: 65; width: 520; height: 420; layout: "column"; padding: 18; gap: 16
- Title: text "CLASS POINTS"; width: 480; height: 38; in: Controls
- Display: text "0 points"; width: 480; height: 80; in: Controls
- OneBtn: button "Award One"; width: 480; height: 50; in: Controls
- FiveBtn: button "Award Five"; width: 480; height: 50; in: Controls
- ResetBtn: button "Reset"; width: 480; height: 50; in: Controls

// Keep each button event small and share the score-display update.
## OneBtn clicked
- AwardPoints(amount = 1)

## FiveBtn clicked
- AwardPoints(amount = 5)

## ResetBtn clicked
- points = 0
- AwardPoints(amount = 0)
```

**Testing:** The bundled Node checker ran Award One and Award Five (6 points, matching label) and a separate Award Five then Reset sequence (0 points, matching label). Both passed.
