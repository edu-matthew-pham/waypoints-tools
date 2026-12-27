// A small website with an App Builder template on one of its pages. It has what an app can't give you by itself: a home page, a navbar,
// pictures and a page to plan from. On Explore, the places and the app change each other. The app only talks to the page it's on.
// It's written as the Text tab shows it. tools/build.mjs copies the app, App Builder's own Field guide, into starter-apps.js.
export default {
  app: 'field-guide',
  text: `# Site Magpie Hill Trail
- event text: 3
- style: Clean
- colours: Forest
- css:
  /* The places go down the left, with the field guide beside all of them */
  .trail { grid-auto-flow: row; grid-template-columns: 1fr 1fr; align-items: start; }
  .trail > button { justify-self: start; }
  .guide { grid-column: 2; grid-row: 1 / span 4; }
  .place { padding: 0.75rem 1.25rem 1.25rem; border: 2px solid var(--line); border-radius: var(--radius); }
  .place::before { content: "✓ This find lives here"; font-weight: 700; visibility: hidden; }
  .chosen { border-color: #1b6b3a; background: #e8f6ec; }
  .chosen::before { visibility: visible; }
  /* On a phone the places sit in one line, so the field guide is in view when you choose one */
  @media (max-width: 34rem) {
    .trail { grid-template-columns: repeat(3, 1fr); gap: 0.5rem; }
    .trail > button { grid-column: 1 / -1; justify-self: stretch; margin: 0; }
    .guide { grid-column: 1 / -1; grid-row: auto; }
    .place { padding: 0.5rem; }
    .place::before { content: "✓ Here"; }
    .place h2 { margin: 0 0 0.5rem; font-size: 1rem; }
    .place p { display: none; }
    .place button { width: 100%; margin: 0; padding: 0.5rem 0.25rem; }
  }

# Every page
- Navbar, site name first
- Footer
  - Paragraph: Magpie Hill Trail is a made-up place, for practice. The field guide was made in App Builder.

# Page Home
- title: Magpie Hill Trail: a short walk with a lot living on it
- Hero
  - Row, middles
    - Column
      - Heading 1: A short walk with a lot living on it
      - Paragraph: Magpie Hill Trail is 2 km long. It starts at a creek, climbs through a gully full of ferns and ends at a lookout.
      - Button to explore.html: See what lives here
      - Link to plan-your-visit.html: Plan your visit
    - Image river: A river winding through green hills, with mountains behind
- Heading 2: Three places to stop
- Card row
  - Card
    - Heading 3: Creek
    - Paragraph: Stand still for a minute. You’ll hear the frogs before you see one.
  - Card
    - Heading 3: Fern gully
    - Paragraph: The coolest part of the walk, even in January.
  - Card
    - Heading 3: Lookout
    - Paragraph: The whole valley, and sometimes an eagle at eye level.
- Row, middles
  - Image forest: Fir trees in the mist
  - Column
    - Heading 2: Take the field guide with you
    - Paragraph: Our field guide shows what lives at each place. You can add your own finds to it, with a photo, a drawing or a sound.
    - Button to explore.html: Open the field guide

# Page Explore
- title: Explore: Magpie Hill Trail
- Heading 1: Explore the trail
- Paragraph: Choose a place to see what lives there. Or tap a find in the field guide, and its place lights up.
- Row
  @classes: trail
  - Column
    @classes: place creek chosen
    - Heading 2: Creek
    - Paragraph: Slow, shallow water with reeds along the edge.
    - Action button, id show-creek-button: Show the creek
  - Column
    @classes: place gully
    - Heading 2: Fern gully
    - Paragraph: Deep shade and damp ground. Look down as well as up.
    - Action button, id show-gully-button: Show the gully
  - Column
    @classes: place lookout
    - Heading 2: Lookout
    - Paragraph: Open and windy, with thin soil and plenty of sun.
    - Action button, id show-lookout-button: Show the lookout
  - Action button, id show-all-button: Show every find
  - Column
    @classes: guide
    - App field-guide: Field guide

## show-creek-button clicked
- Send to field-guide: param place = "Creek"

## show-gully-button clicked
- Send to field-guide: param place = "Fern gully"

## show-lookout-button clicked
- Send to field-guide: param place = "Lookout"

## show-all-button clicked
- Send to field-guide: param place = "all"

## field-guide sends param spot
- Match class chosen to app.spot: "Creek" = class creek, "Fern gully" = class gully, "Lookout" = class lookout

# Page Plan your visit
- title: Plan your visit: Magpie Hill Trail
- Heading 1: Plan your visit
- Paragraph: Allow an hour and a half, or two hours if you like to stop and look.
- Heading 2: When to go
- Table
  | Season | Gate open | Look out for |
  | Summer | 7 am to 8 pm | Dragonflies over the creek |
  | Autumn | 8 am to 6 pm | Orange fungi in the gully |
  | Winter | 8 am to 5 pm | Eagles above the lookout |
  | Spring | 7 am to 7 pm | Frogs calling, and golden everlastings in flower |
- Row
  - Column
    - Heading 2: What to bring
    - List
      - Water, as there’s no tap on the trail
      - Shoes that can get muddy
      - A hat for the lookout
      - A jacket for the gully
  - Column
    - Heading 2: How to get there
    - List, numbers
      - Take the bus to Magpie Hill.
      - Walk past the oval to the green gate.
      - Follow the yellow markers to the creek.
- Row, middles
  - Image hills: Green hills under a morning sun
  - Column
    - Heading 2: Before you go
    - Paragraph: The creek is flat, and wheelchairs and prams can reach it. After the creek the path is steep, with steps through the gully.
    - Button to explore.html: See what lives here
`,
};
