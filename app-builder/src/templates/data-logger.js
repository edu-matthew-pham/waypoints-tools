export default {
  id: 'data-logger',
  title: 'Experiment & Prac Data Logger',
  tier: 'data',
  blurb: 'Record repeated science trials, auto-calculate averages with a Return function, sort rows, and plot a live Line Chart.',
  tags: ['Charts', 'Tables', 'Functions', 'Remember'],
  text: `# App Experiment Data Logger
- size: wide
- extension charts
- variable meanAll = 0
- variable minAvg = 0
- variable maxAvg = 0
- table Trials: label, t1 (number), t2 (number), t3 (number), avg (number) (remembered)

  | label | t1 | t2 | t3 | avg |
  |---|---|---|---|---|
  | 10 cm | 1.92 | 1.88 | 1.95 | 1.92 |
  | 20 cm | 1.38 | 1.41 | 1.35 | 1.38 |
  | 30 cm | 1.12 | 1.09 | 1.15 | 1.12 |
  | 40 cm | 0.96 | 0.94 | 0.99 | 0.96 |

# Function CalcAvg(a, b, c)
- Return round(((a + b + c) / 3) * 100) / 100

# Function RefreshStats()
- meanAll = 0
### count(Trials) > 0
- minAvg = Trials[0].avg
- maxAvg = Trials[0].avg
#### For each row in Trials
- meanAll += row.avg
- minAvg = min(minAvg, row.avg)
- maxAvg = max(maxAvg, row.avg)
#### Always
- meanAll = round((meanAll / count(Trials)) * 100) / 100
- StatsText.text = "Rows: {count(Trials)}  ·  Overall mean: {meanAll} s  ·  Min: {minAvg} s  ·  Max: {maxAvg} s"
### Else
- StatsText.text = "No trials recorded yet."

# Screen Lab
- Title: text "Experiment Data Logger (Ramp Height vs Roll Time)"; x: 24; y: 16; width: 760; height: 34
- StatsText: text ""; x: 24; y: 54; width: 760; height: 28; colour: "#2f6fdd"
- LabelInput: text input ""; x: 24; y: 94; width: 150; height: 42
- T1Input: text input ""; x: 184; y: 94; width: 92; height: 42
- T2Input: text input ""; x: 286; y: 94; width: 92; height: 42
- T3Input: text input ""; x: 388; y: 94; width: 92; height: 42
- AddBtn: button "Add trial"; x: 492; y: 94; width: 120; height: 42; colour: "#2fa36b"
- SortLabelBtn: button "Sort by label"; x: 24; y: 150; width: 148; height: 36
- SortAvgBtn: button "Sort by avg"; x: 184; y: 150; width: 148; height: 36
- HintText: text "Enter label + 3 readings (e.g. 50 cm, 0.85, 0.82, 0.86). Click a row to delete an outlier."; x: 344; y: 156; width: 832; height: 28
- TrialsTable: table; x: 24; y: 198; width: 588; height: 486; shows: Trials
- ChartHead: text "Average time by ramp height"; x: 636; y: 198; width: 540; height: 30
- TrendChart: chart; x: 636; y: 234; width: 540; height: 450; shows: Trials; chartType: "line"; xField: "label"; yField: "avg"

## Screen starts
- RefreshStats()

## AddBtn clicked
### LabelInput.text != "" and float(T1Input.text) > 0 and float(T2Input.text) > 0 and float(T3Input.text) > 0
- Add row to Trials: label = LabelInput.text, t1 = float(T1Input.text), t2 = float(T2Input.text), t3 = float(T3Input.text), avg = CalcAvg(float(T1Input.text), float(T2Input.text), float(T3Input.text))
- LabelInput.text = ""
- T1Input.text = ""
- T2Input.text = ""
- T3Input.text = ""
- HintText.text = "Trial added and chart updated."
- RefreshStats()
### Else
- HintText.text = "Fill in a label and three positive numbers for Trial 1, 2 and 3."

## SortLabelBtn clicked
- Sort Trials by label

## SortAvgBtn clicked
- Sort Trials by avg

## TrialsTable item clicked
- Remove Trials[TrialsTable.clickedIndex]
- HintText.text = "Removed row."
- RefreshStats()
`,
};
