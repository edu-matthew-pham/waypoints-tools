export default {
  id: 'toolkit',
  title: 'Calculator & Converter Toolkit',
  tier: 'common',
  blurb: 'Three live-updating mini-tools under one Tabs bar: Bill Splitter, Unit Converter, and Grade Calculator using Return functions.',
  tags: ['Tabs', 'Groups', 'Slider', 'Functions'],
  text: `# App Pocket Toolkit
- size: phone
- group BillGroup = [BillLbl, BillInput, TipLbl, TipSlider, PeopleLbl, PeopleSlider, BillOut]
- group UnitGroup = [UnitLbl, UnitInput, ModePick, UnitOut]
- group GradeGroup = [ScoreLbl, ScoreInput, OutOfLbl, OutOfInput, GradeOut]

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
- TipLbl.text = "Tip: {TipSlider.value}%"
- PeopleLbl.text = "People: {PeopleSlider.value}"
- BillOut.text = "Each person pays: \${PerPerson(float(BillInput.text), TipSlider.value, PeopleSlider.value)}"

# Function UpdateUnit()
- UnitOut.text = "{float(UnitInput.text)} ({ModePick.value}) = {ConvertUnit(float(UnitInput.text), ModePick.value)}"

# Function UpdateGrade()
## float(OutOfInput.text) > 0
- GradeOut.text = "{round((float(ScoreInput.text) / float(OutOfInput.text)) * 1000) / 10}%  ·  Grade {GradeLabel((float(ScoreInput.text) / float(OutOfInput.text)) * 100)}"
## Else
- GradeOut.text = "Enter a total greater than 0."

# Screen Tools
- Title: text "Pocket Toolkit"; x: 24; y: 18; width: 342; height: 34
- ToolTabs: tabs; x: 24; y: 60; width: 342; height: 42; tabs: "Bill split, Units, Grade"; value: "Bill split"
- BillLbl: text "Total bill ($)"; x: 24; y: 126; width: 342; height: 26
- BillInput: text input "64"; x: 24; y: 158; width: 342; height: 42
- TipLbl: text "Tip: 10%"; x: 24; y: 218; width: 342; height: 26
- TipSlider: slider; x: 24; y: 250; width: 342; height: 32; min: 0; max: 30; value: 10
- PeopleLbl: text "People: 4"; x: 24; y: 304; width: 342; height: 26
- PeopleSlider: slider; x: 24; y: 336; width: 342; height: 32; min: 1; max: 12; value: 4
- BillOut: text ""; x: 24; y: 396; width: 342; height: 64; colour: "#2f6fdd"
- UnitLbl: text "Value to convert"; x: 24; y: 126; width: 342; height: 26; hidden: yes
- UnitInput: text input "10"; x: 24; y: 158; width: 342; height: 42; hidden: yes
- ModePick: dropdown; x: 24; y: 218; width: 342; height: 42; hidden: yes; options: "km to miles, miles to km, C to F, F to C, kg to lb, lb to kg"; value: "km to miles"
- UnitOut: text ""; x: 24; y: 286; width: 342; height: 64; hidden: yes; colour: "#2f6fdd"
- ScoreLbl: text "Score achieved"; x: 24; y: 126; width: 342; height: 26; hidden: yes
- ScoreInput: text input "38"; x: 24; y: 158; width: 342; height: 42; hidden: yes
- OutOfLbl: text "Out of"; x: 24; y: 218; width: 342; height: 26; hidden: yes
- OutOfInput: text input "45"; x: 24; y: 250; width: 342; height: 42; hidden: yes
- GradeOut: text ""; x: 24; y: 318; width: 342; height: 64; hidden: yes; colour: "#2fa36b"

## Screen starts
- UpdateBill()
- UpdateUnit()
- UpdateGrade()

## ToolTabs tab changed
- Hide BillGroup
- Hide UnitGroup
- Hide GradeGroup
### ToolTabs.value == "Bill split"
- Show BillGroup
### Else if ToolTabs.value == "Units"
- Show UnitGroup
### Else
- Show GradeGroup

## BillInput.text changes
- UpdateBill()

## TipSlider moved
- UpdateBill()

## PeopleSlider moved
- UpdateBill()

## UnitInput.text changes
- UpdateUnit()

## ModePick changed
- UpdateUnit()

## ScoreInput.text changes
- UpdateGrade()

## OutOfInput.text changes
- UpdateGrade()
`,
};
