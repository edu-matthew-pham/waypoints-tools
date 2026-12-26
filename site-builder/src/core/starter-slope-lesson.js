// A lesson with an App Builder template inside it, and the two talking both ways. It's written as the Text tab shows it.
// The app is App Builder's own Linear explorer: tools/build.mjs copies it into starter-apps.js, so the two can't drift apart.
export default {
  app: 'linear-explorer',
  text: `# Site Slope lesson
- event text: 3
- style: Clean
- colours: Ocean
- css:
  .direction { border: 2px solid var(--line); }
  .direction::before { content: "✓ On the graph now"; font-weight: 700; visibility: hidden; }
  .chosen { border-color: #1b6b3a; background: #e8f6ec; }
  .chosen::before { visibility: visible; }

# Page Home
- title: What slope tells you
- Heading 1: What slope tells you
- Paragraph: Slope says how steep a line is, and which way it goes. Some books call it **gradient**. Move the slider, or press an example further down, and watch the line.
- App linear-explorer, wide, keep in view, full screen: Linear graph explorer
- Heading 2: Which way does it go?
- Paragraph: Read the line from left to right, like a sentence. The card that matches your graph lights up.
- Card row
  - Card
    @classes: direction going-up chosen
    - Heading 3: Going up
    - Paragraph: The slope is **more than 0**. Each step to the right takes you higher.
  - Card
    @classes: direction flat
    - Heading 3: Flat
    - Paragraph: The slope is **exactly 0**. You can step to the right all day and stay at the same height.
  - Card
    @classes: direction going-down
    - Heading 3: Going down
    - Paragraph: The slope is **less than 0**. Each step to the right takes you lower.
- Heading 2: How steep is it?
- Paragraph: The number says how far the line goes up for every 1 step to the right. Press each example to see it on the graph.
- Card row
  - Card
    - Heading 3: A gentle ramp
    - Paragraph: Slope **0.5**. Up half a step for every 1 step right.
    - Action button, id ramp: Show the ramp
  - Card
    - Heading 3: A steep hill
    - Paragraph: Slope **3**. Up 3 steps for every 1 step right.
    - Action button, id hill: Show the hill
  - Card
    - Heading 3: A level road
    - Paragraph: Slope **0**. No steps up, however far you go.
    - Action button, id road: Show the road
  - Card
    - Heading 3: A slide
    - Paragraph: Slope **-2**. Down 2 steps for every 1 step right.
    - Action button, id slide: Show the slide
- Heading 2: Check your thinking
- Paragraph: Decide on your answer first. Then test it on the graph.
- Show more: Which is steeper, a slope of 2 or a slope of -4?
  - Paragraph: A slope of **-4**. The minus sign only says it goes down. The 4 says how steep it is.
- Show more: What changes when the slope goes from 1 to -1?
  - Paragraph: The line is just as steep, but it goes down where it used to go up. It still crosses the y-axis at 2.
- Footer
  - Paragraph: The graph was made in App Builder. This page and the graph send each other messages.

## ramp clicked
- Send to linear-explorer: param slope = 0.5

## hill clicked
- Send to linear-explorer: param slope = 3

## road clicked
- Send to linear-explorer: param slope = 0

## slide clicked
- Send to linear-explorer: param slope = -2

## linear-explorer sends param direction
- Match class chosen to app.direction: "up" = class going-up, "flat" = class flat, "down" = class going-down
`,
};
