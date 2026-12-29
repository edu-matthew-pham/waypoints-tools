export default {
  id: 'ai-shapes',
  title: 'AI Shape Classifier (Pattern Trainer)',
  tier: 'science',
  blurb: 'Draw a Circle, Square or Triangle to classify it with a pre-trained AI model — or swap in your own Pattern Trainer model in 3 clicks.',
  tags: ['Pattern Trainer AI', 'Charts', 'Drawing', 'Tabs'],
  modelUrl: 'templates/shapes-model.json',
  modelName: 'shapes-model',
  text: `# App AI Shape Classifier

- event text: 3
- rearrange on phones: on
- extension charts
- extension model
- table scoreRows: label, score (number)

  | label | score |
  |---|---|
  | Circle | 0 |
  | Square | 0 |
  | Triangle | 0 |

- table history: prediction, confidence (number)

# Screen Classifier
- Title: text "AI Shape Classifier"; x: 24; y: 14; width: 420; height: 34
- ModeTabs: tabs; x: 24; y: 54; width: 752; height: 526; tabs: "Try it, Use your own model"; value: "Try it"; layout: "column"; gap: 12; padding: 14
- TryRow: container; width: 724; height: 450; layout: "row"; gap: 18; padding: 0; border: no; in: ModeTabs; tab: "Try it"; fill: yes
- DrawColumn: container; width: 280; height: 450; layout: "column"; gap: 10; padding: 0; border: no; in: TryRow
- Pad: drawing; width: 280; height: 280; pen size: 6; in: DrawColumn
- ClassifyButton: button "Classify drawing"; width: 280; height: 46; colour: "#2f6fdd"; in: DrawColumn
- PadButtons: container; width: 280; height: 40; layout: "row"; gap: 10; padding: 0; border: no; in: DrawColumn
- UndoButton: button "Undo"; width: 135; height: 40; in: PadButtons; fill: yes
- ClearButton: button "Clear"; width: 135; height: 40; in: PadButtons; fill: yes
- RightColumn: container; width: 426; height: 450; layout: "column"; gap: 10; padding: 0; border: no; in: TryRow; fill: yes
- ResultText: text "Draw a Circle, Square or Triangle, then click Classify."; width: 426; height: 44; in: RightColumn
- ConfidenceChart: chart; width: 426; height: 210; shows: scoreRows; chartType: "bar"; xField: "label"; yField: "score"; in: RightColumn
- HistoryView: table; width: 426; height: 170; shows: history; in: RightColumn; fill: yes
- GuideTitle: text "Swap in your own Pattern Trainer model"; width: 724; height: 34; in: ModeTabs; tab: "Use your own model"
- Step1: text "1. Open Pattern Trainer (Images or Body poses) and train 2+ classes of your own."; width: 724; height: 38; in: ModeTabs; tab: "Use your own model"
- Step2: text "2. Click Export model (.json) in Pattern Trainer to download my_model.json."; width: 724; height: 38; in: ModeTabs; tab: "Use your own model"
- Step3: text "3. Back here, open the left sidebar under Pattern Trainer model and click Replace model (.json)."; width: 724; height: 46; in: ModeTabs; tab: "Use your own model"
- Step4: text "4. Switch back to Try it — the chart and labels automatically adapt to your new classes!"; width: 724; height: 46; in: ModeTabs; tab: "Use your own model"
- OpenTrainerButton: button "Open Pattern Trainer ↗"; width: 260; height: 48; colour: "#7c3aed"; in: ModeTabs; tab: "Use your own model"

## ClassifyButton clicked
### Pad.lines > 0
- ResultText.text = "Classifying..."
- Classify Pad.picture
### Else
- ResultText.text = "Draw a shape on the pad first!"

## UndoButton clicked
- Undo Pad

## ClearButton clicked
- Clear Pad
- ResultText.text = "Draw a Circle, Square or Triangle, then click Classify."

## Model predicts
- ResultText.text = "Looks like: {Model.label} ({Model.confidence}%)"
- Clear scoreRows
### Repeat count(Model.classes) times
- Add row to scoreRows: label = Model.classes[index], score = Model.probs[index]
### Always
- Add row to history: prediction = Model.label, confidence = Model.confidence

## OpenTrainerButton clicked
- Open "https://tools.learningwaypoints.com/trainer/"
`,
};
