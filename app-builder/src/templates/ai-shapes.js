export default {
  id: 'ai-shapes',
  title: 'AI Shape Classifier (Pattern Trainer)',
  tier: 'advanced',
  blurb: 'Draw a Circle, Square or Triangle to classify it with a pre-trained AI model — or swap in your own Pattern Trainer model in 3 clicks.',
  tags: ['Pattern Trainer AI', 'Charts', 'Drawing', 'Tabs'],
  modelUrl: 'templates/shapes-model.json',
  modelName: 'shapes-model',
  text: `# App AI Shape Classifier
- extension charts
- extension model
- group TryGroup = [Pad, ClassifyBtn, UndoBtn, ClearBtn, ResultText, ConfChart, HistoryView]
- group GuideGroup = [GuideTitle, Step1, Step2, Step3, Step4, OpenTrainerBtn]
- table ScoreRows: label, score (number)

  | label | score |
  |---|---|
  | Circle | 0 |
  | Square | 0 |
  | Triangle | 0 |

- table History: prediction, confidence (number)

# Screen Classifier
- Title: text "AI Shape Classifier"; x: 24; y: 18; width: 320; height: 34
- ModeTabs: tabs; x: 360; y: 14; width: 416; height: 42; tabs: "Try it, Use your own model"; value: "Try it"
- Pad: drawing; x: 24; y: 74; width: 280; height: 280; pen size: 6
- ClassifyBtn: button "Classify drawing"; x: 24; y: 368; width: 280; height: 46; colour: "#2f6fdd"
- UndoBtn: button "Undo"; x: 24; y: 424; width: 134; height: 40
- ClearBtn: button "Clear"; x: 170; y: 424; width: 134; height: 40
- ResultText: text "Draw a Circle, Square or Triangle, then click Classify."; x: 330; y: 74; width: 446; height: 48
- ConfChart: chart; x: 330; y: 132; width: 446; height: 230; shows: ScoreRows; chartType: "bar"; xField: "label"; yField: "score"
- HistoryView: table; x: 330; y: 374; width: 446; height: 196; shows: History
- GuideTitle: text "Swap in your own Pattern Trainer model"; x: 24; y: 86; width: 752; height: 36; hidden: yes
- Step1: text "1. Open Pattern Trainer (Images or Body poses) and train 2+ classes of your own."; x: 24; y: 140; width: 752; height: 40; hidden: yes
- Step2: text "2. Click Export model (.json) in Pattern Trainer to download my_model.json."; x: 24; y: 192; width: 752; height: 40; hidden: yes
- Step3: text "3. Back here, open the left sidebar under Pattern Trainer model and click Replace model (.json)."; x: 24; y: 244; width: 752; height: 48; hidden: yes
- Step4: text "4. Switch back to Try it — the chart and labels automatically adapt to your new classes!"; x: 24; y: 304; width: 752; height: 48; hidden: yes
- OpenTrainerBtn: button "Open Pattern Trainer ↗"; x: 24; y: 376; width: 260; height: 48; hidden: yes; colour: "#7c3aed"

## ModeTabs tab changed
### ModeTabs.value == "Try it"
- Show TryGroup
- Hide GuideGroup
### Else
- Hide TryGroup
- Show GuideGroup

## ClassifyBtn clicked
### Pad.lines > 0
- ResultText.text = "Classifying..."
- Classify Pad.picture
### Else
- ResultText.text = "Draw a shape on the pad first!"

## UndoBtn clicked
- Undo Pad

## ClearBtn clicked
- Clear Pad
- ResultText.text = "Draw a Circle, Square or Triangle, then click Classify."

## Model predicts
- ResultText.text = "Looks like: {Model.label} ({Model.confidence}%)"
- Clear ScoreRows
### Repeat count(Model.classes) times
- Add row to ScoreRows: label = Model.classes[index], score = Model.probs[index]
### Always
- Add row to History: prediction = Model.label, confidence = Model.confidence

## OpenTrainerBtn clicked
- Open "https://tools.learningwaypoints.com/trainer/"
`,
};
