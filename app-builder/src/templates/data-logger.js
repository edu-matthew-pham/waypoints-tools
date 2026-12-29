export default {
  id: 'data-logger',
  title: 'Experiment & Prac Data Logger',
  tier: 'science',
  blurb: 'Record repeated science trials, auto-calculate averages with a Return function, sort rows, and plot a live Line Chart.',
  tags: ['Charts', 'Tables', 'Container', 'Functions', 'Remember'],
  text: `# App Experiment Data Logger

- event text: 3
- rearrange on phones: on
- size: wide
- extension charts
- variable meanAll = 0
- variable minAvg = 0
- variable maxAvg = 0
- table trials: label, t1 (number), t2 (number), t3 (number), avg (number) (remembered)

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
### count(trials) > 0
- minAvg = trials[0].avg
- maxAvg = trials[0].avg
#### For each row in trials
- meanAll += row.avg
- minAvg = min(minAvg, row.avg)
- maxAvg = max(maxAvg, row.avg)
#### Always
- meanAll = round((meanAll / count(trials)) * 100) / 100
- StatsText.text = "Rows: {count(trials)}  ·  Overall mean: {meanAll} s  ·  Min: {minAvg} s  ·  Max: {maxAvg} s"
### Else
- StatsText.text = "No trials recorded yet."

# Screen Lab
- Title: text "Experiment Data Logger (Ramp Height vs Roll Time)"; x: 24; y: 16; width: 760; height: 34
- StatsText: text ""; x: 24; y: 54; width: 760; height: 28; colour: "#2f6fdd"
- InputRow: container; x: 24; y: 84; width: 620; height: 62; layout: "row"; align: end; gap: 10; padding: 0; border: no
- LabelInput: text input; label: "Ramp height"; width: 150; height: 62; in: InputRow; fill: yes
- T1Input: text input; label: "Time 1 (s)"; width: 92; height: 62; in: InputRow
- T2Input: text input; label: "Time 2 (s)"; width: 92; height: 62; in: InputRow
- T3Input: text input; label: "Time 3 (s)"; width: 92; height: 62; in: InputRow
- AddButton: button "Add trial"; width: 120; height: 42; colour: "#2fa36b"; in: InputRow
- SortRow: container; x: 24; y: 158; width: 1152; height: 36; layout: "row"; gap: 12; padding: 0; align: center; border: no
- SortLabelButton: button "Sort by label"; width: 148; height: 36; in: SortRow
- SortAverageButton: button "Sort by avg"; width: 148; height: 36; in: SortRow
- HintText: text "Type a height, such as 50 cm, and three times. Click a row to take it out."; width: 820; height: 28; in: SortRow; fill: yes
- MainRow: container; x: 24; y: 206; width: 1152; height: 478; layout: "row"; gap: 24; padding: 0; border: no
- TrialsTable: table; width: 588; height: 486; shows: trials; in: MainRow; fill: yes
- ChartColumn: container; width: 540; height: 486; layout: "column"; gap: 8; padding: 0; border: no; in: MainRow
- ChartHeading: text "Average time by ramp height"; width: 540; height: 28; in: ChartColumn
- TrendChart: chart; width: 540; height: 450; shows: trials; chartType: "line"; xField: "label"; yField: "avg"; in: ChartColumn; fill: yes

## Screen starts
- RefreshStats()

## AddButton clicked
### LabelInput.text != "" and float(T1Input.text) > 0 and float(T2Input.text) > 0 and float(T3Input.text) > 0
- Add row to trials: label = LabelInput.text, t1 = float(T1Input.text), t2 = float(T2Input.text), t3 = float(T3Input.text), avg = CalcAvg(float(T1Input.text), float(T2Input.text), float(T3Input.text))
- LabelInput.text = ""
- T1Input.text = ""
- T2Input.text = ""
- T3Input.text = ""
- HintText.text = "Trial added and chart updated."
- RefreshStats()
### Else
- HintText.text = "Fill in a label and three positive numbers for Trial 1, 2 and 3."

## SortLabelButton clicked
- Sort trials by label

## SortAverageButton clicked
- Sort trials by avg

## TrialsTable.item clicked
- Remove trials[TrialsTable.clickedIndex]
- HintText.text = "Removed row."
- RefreshStats()
`,
};
