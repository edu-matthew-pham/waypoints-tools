export default {
  id: 'linear-explorer',
  title: 'Linear Graph Explorer',
  tier: 'science',
  blurb: 'Explore how the slope changes a line, and use graph events to update a prediction.',
  tags: ['Interactive Graphs', 'Maths', 'Events'],
  text: `# App Linear Graph Explorer

- event text: 3
- rearrange on phones: on
- size: wide
- extension graphs
- sends to the page: param direction ("up", "flat", "down")
- gets from the page: param slope

# Screen Explore
- Title: text "Explore slope"; x: 24; y: 16; width: 620; height: 40
- Graph: linear graph; x: 24; y: 66; width: 730; height: 600; value: 1; intercept: 2
- Prompt: text "Predict what happens when the slope is zero or negative. Move the slider to test your prediction."; x: 782; y: 80; width: 390; height: 100
- Result: text "Slope: 1"; x: 782; y: 200; width: 390; height: 44
- FlatButton: button "Set slope to zero"; x: 782; y: 276; width: 350; height: 48
- RisingButton: button "Set slope to 2"; x: 782; y: 338; width: 350; height: 48
- FallingButton: button "Set slope to -2"; x: 782; y: 400; width: 350; height: 48

## Graph moved
- Graph.value = round(Graph.value * 10) / 10
- Result.text = "Slope: {Graph.value}"

## FlatButton clicked
- Graph.value = 0
- Result.text = "Slope: {Graph.value}"

## RisingButton clicked
- Graph.value = 2
- Result.text = "Slope: {Graph.value}"

## FallingButton clicked
- Graph.value = -2
- Result.text = "Slope: {Graph.value}"

// These work when the app is in a web page. Site Builder's Slope lesson template has one
## WebPage sends param slope
- Graph.value = max(-5, min(5, WebPage.slope))
- Result.text = "Slope: {Graph.value}"

## Once while Graph.value > 0
- Send to WebPage: param direction = "up"

## Once while Graph.value == 0
- Send to WebPage: param direction = "flat"

## Once while Graph.value < 0
- Send to WebPage: param direction = "down"
`,
};
