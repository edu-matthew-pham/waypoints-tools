export default {
  id: 'toolkit',
  title: 'Calculator & Converter Toolkit',
  tier: 'common',
  blurb: 'Three live-updating mini-tools inside state-preserving Tabs panels: Bill Splitter, Unit Converter, and Grade Calculator using Return functions.',
  tags: ['Tabs', 'Slider', 'Functions'],
  text: `# App Pocket Toolkit

- event text: 3
- size: phone

# Function PerPerson(total, tipPct, people)
- Return round(((total * (1 + tipPct / 100)) / max(1, people)) * 100) / 100

# Function ConvertUnit(val, mode)
## mode == "km to miles"
- Return round(val * 0.621371 * 100) / 100
## Else if mode == "miles to km"
- Return round(val * 1.60934 * 100) / 100
## Else if mode == "C to F"
- Return round((val * 9 / 5 + 32) * 10) / 10
## Else if mode == "F to C"
- Return round(((val - 32) * 5 / 9) * 10) / 10
## Else if mode == "kg to lb"
- Return round(val * 2.20462 * 100) / 100
## Else
- Return round(val * 0.453592 * 100) / 100

# Function GradeLabel(pct)
## pct >= 85
- Return "A"
## Else if pct >= 70
- Return "B"
## Else if pct >= 55
- Return "C"
## Else if pct >= 40
- Return "D"
## Else
- Return "E"

# Function UpdateBill()
- TipLabel.text = "Tip: {TipSlider.value}%"
- PeopleLabel.text = "People: {PeopleSlider.value}"
- BillResult.text = "Each person pays: {asMoney(PerPerson(float(BillInput.text), TipSlider.value, PeopleSlider.value))}"

# Function UpdateUnit()
- UnitResult.text = "{float(UnitInput.text)} ({ModePicker.value}) = {ConvertUnit(float(UnitInput.text), ModePicker.value)}"

# Function UpdateGrade()
## float(OutOfInput.text) > 0
- GradeResult.text = "{round((float(ScoreInput.text) / float(OutOfInput.text)) * 1000) / 10}%  ·  Grade {GradeLabel((float(ScoreInput.text) / float(OutOfInput.text)) * 100)}"
## Else
- GradeResult.text = "Enter a total greater than 0."

# Screen Tools
- Title: text "Pocket Toolkit"; x: 24; y: 18; width: 342; height: 34
- ToolTabs: tabs; x: 24; y: 60; width: 342; height: 520; tabs: "Bill split, Units, Grade"; value: "Bill split"; layout: "column"; gap: 12; padding: 16
- BillLabel: text "Total bill ($)"; width: 310; height: 24; in: ToolTabs; tab: "Bill split"
- BillInput: text input "64"; width: 310; height: 42; in: ToolTabs; tab: "Bill split"
- TipLabel: text "Tip: 10%"; width: 310; height: 24; in: ToolTabs; tab: "Bill split"
- TipSlider: slider; width: 310; height: 32; min: 0; max: 30; value: 10; in: ToolTabs; tab: "Bill split"
- PeopleLabel: text "People: 4"; width: 310; height: 24; in: ToolTabs; tab: "Bill split"
- PeopleSlider: slider; width: 310; height: 32; min: 1; max: 12; value: 4; in: ToolTabs; tab: "Bill split"
- BillResult: text ""; width: 310; height: 64; colour: "#2f6fdd"; in: ToolTabs; tab: "Bill split"
- UnitLabel: text "Value to convert"; width: 310; height: 24; in: ToolTabs; tab: "Units"
- UnitInput: text input "10"; width: 310; height: 42; in: ToolTabs; tab: "Units"
- ModePicker: dropdown; width: 310; height: 42; options: "km to miles, miles to km, C to F, F to C, kg to lb, lb to kg"; value: "km to miles"; in: ToolTabs; tab: "Units"
- UnitResult: text ""; width: 310; height: 64; colour: "#2f6fdd"; in: ToolTabs; tab: "Units"
- ScoreLabel: text "Score achieved"; width: 310; height: 24; in: ToolTabs; tab: "Grade"
- ScoreInput: text input "38"; width: 310; height: 42; in: ToolTabs; tab: "Grade"
- OutOfLabel: text "Out of"; width: 310; height: 24; in: ToolTabs; tab: "Grade"
- OutOfInput: text input "45"; width: 310; height: 42; in: ToolTabs; tab: "Grade"
- GradeResult: text ""; width: 310; height: 64; colour: "#2fa36b"; in: ToolTabs; tab: "Grade"

## Screen starts
- UpdateBill()
- UpdateUnit()
- UpdateGrade()

## BillInput.text changed
- UpdateBill()

## TipSlider moved
- UpdateBill()

## PeopleSlider moved
- UpdateBill()

## UnitInput.text changed
- UpdateUnit()

## ModePicker changed
- UpdateUnit()

## ScoreInput.text changed
- UpdateGrade()

## OutOfInput.text changed
- UpdateGrade()
`,
};
