// A lesson of three pages with an App Builder template inside it, and the two talking both ways. It's written as the Text tab shows it.
// The graph is on Learn and on Practise. Each page has its own, as an app only talks to the page it's on.
// The app is App Builder's own Linear explorer: tools/build.mjs copies it into starter-apps.js, so the two can't drift apart.
export default {
  app: 'linear-explorer',
  text: `# Site All about slope
- event text: 3
- style: Clean
- colours: Ocean
- css:
  .direction { border: 2px solid var(--line); }
  .direction::before { content: "✓ On the graph now"; font-weight: 700; visibility: hidden; }
  .chosen { border-color: #1b6b3a; background: #e8f6ec; }
  .chosen::before { visibility: visible; }

# Every page
- Navbar, site name first
- Footer
  - Paragraph: The graph was made in App Builder. The page and the graph send each other messages.

# Page Learn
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
    - Action button, id ramp-button: Show the ramp
  - Card
    - Heading 3: A steep hill
    - Paragraph: Slope **3**. Up 3 steps for every 1 step right.
    - Action button, id hill-button: Show the hill
  - Card
    - Heading 3: A level road
    - Paragraph: Slope **0**. No steps up, however far you go.
    - Action button, id road-button: Show the road
  - Card
    - Heading 3: A slide
    - Paragraph: Slope **-2**. Down 2 steps for every 1 step right.
    - Action button, id slide-button: Show the slide
- Heading 2: Where to next?
- Paragraph: A ramp, a flight of stairs and a slide all have a slope. See how to work it out.
- Button to slopes-around-you.html: See slopes around you

## ramp-button clicked
- Send to linear-explorer: param slope = 0.5

## hill-button clicked
- Send to linear-explorer: param slope = 3

## road-button clicked
- Send to linear-explorer: param slope = 0

## slide-button clicked
- Send to linear-explorer: param slope = -2

## linear-explorer sends param direction
- Match class chosen to app.direction: "up" = class going-up, "flat" = class flat, "down" = class going-down

# Page Slopes around you
- title: Slopes around you
- Heading 1: Slopes around you
- Paragraph: To find a slope, measure how far it goes **up**, measure how far it goes **along**, then divide. Going down counts as less than 0.
- Row, middles
  - Image ramp: A long, gentle ramp with a handrail, leading up to a door
  - Column
    - Heading 2: A ramp
    - Paragraph: This one goes up 1 metre while it goes along 14 metres.
    - Paragraph: 1 ÷ 14 is a slope of about **0.07**. That’s gentle enough to roll up in a wheelchair.
- Row, middles
  - Image stairs: Five wide steps going up, with a handrail
  - Column
    - Heading 2: Stairs
    - Paragraph: Each step goes up 18 centimetres and along 30 centimetres.
    - Paragraph: 18 ÷ 30 is a slope of **0.6**. Lay a plank up the stairs and that’s how steep it would be.
- Row, middles
  - Image slide: A yellow playground slide with a ladder
  - Column
    - Heading 2: A slide
    - Paragraph: From the top, it goes down 2 metres while it goes along 2.5 metres.
    - Paragraph: -2 ÷ 2.5 is a slope of **-0.8**. The minus sign says you’re going down.
- Row, middles
  - Image court: A basketball on an indoor court, seen from above
  - Column
    - Heading 2: A basketball court
    - Paragraph: It goes along 28 metres and doesn’t go up at all.
    - Paragraph: 0 ÷ 28 is a slope of **0**. If it were anything else, the ball would roll away.
- Heading 2: Measure one yourself
- List, numbers
  - Find something that slopes, such as a path, a ramp or a book leaning on a wall.
  - Measure how far it goes up.
  - Measure how far it goes along the ground, not along the slope.
  - Divide the first number by the second.
- Button to practise.html: Try some questions

# Page Practise
- title: Practise: slope
- Heading 1: Practise
- Paragraph: Decide on your answer first. Then show the line on the graph, or open the answer.
- App linear-explorer, wide, keep in view, full screen: Linear graph explorer
- Heading 2: 1. Which is steeper?
- Paragraph: One line has a slope of 2. Another has a slope of -4.
- Action button, id show-two-button: Show a slope of 2
- Action button, id show-minus-four-button: Show a slope of -4
- Show more: See the answer
  - Paragraph: A slope of **-4**. The minus sign only says it goes down. The 4 says how steep it is.
- Heading 2: 2. What changes?
- Paragraph: A line has a slope of 1. What happens to it when the slope becomes -1?
- Action button, id show-one-button: Show a slope of 1
- Action button, id show-minus-one-button: Show a slope of -1
- Show more: See the answer
  - Paragraph: It’s just as steep, but it goes down where it used to go up. It still crosses the y-axis at 2.
- Heading 2: 3. What’s the slope of this path?
- Paragraph: A path goes up 3 metres while it goes along 6 metres.
- Action button, id show-path-button: Show the path
- Show more: See the answer
  - Paragraph: 3 ÷ 6 is a slope of **0.5**. On the graph, the line goes up half a step for every 1 step right.
- Heading 2: 4. And this waterslide?
- Paragraph: A waterslide goes down 9 metres while it goes along 6 metres.
- Action button, id show-waterslide-button: Show the waterslide
- Show more: See the answer
  - Paragraph: -9 ÷ 6 is a slope of **-1.5**. It goes down, so the slope is less than 0.
- Button to index.html: Back to Learn

## show-two-button clicked
- Send to linear-explorer: param slope = 2

## show-minus-four-button clicked
- Send to linear-explorer: param slope = -4

## show-one-button clicked
- Send to linear-explorer: param slope = 1

## show-minus-one-button clicked
- Send to linear-explorer: param slope = -1

## show-path-button clicked
- Send to linear-explorer: param slope = 0.5

## show-waterslide-button clicked
- Send to linear-explorer: param slope = -1.5
`,
};
