// A small revision website with App Builder's Flashcards on its Practise page. Choosing a topic deals that topic's cards, each card
// lights up the topic it's from, and finishing a topic ticks it, on Home too, with a site value. It's written as the Text tab shows it, like the other two.
export default {
  app: 'flashcards',
  text: `# Site Quick revision
- event text: 3
- style: Clean
- colours: Ocean
- value livingDone = false (remembered)
- value spaceDone = false (remembered)
- value geographyDone = false (remembered)
- css:
  .topic { padding: 0.5rem 1rem 1rem; border: 2px solid var(--line); }
  .topic h2 { margin: 0 0 0.5rem; font-size: 1.15rem; }
  .topic button { margin: 0; }
  .topic::before { content: "On the card now"; font-size: 0.9rem; font-weight: 700; visibility: hidden; }
  .chosen { border-color: #1c5d99; background: #e8f1fa; }
  .chosen::before { visibility: visible; }
  .tick { margin: 0.5rem 0 0; color: #1b6b3a; font-weight: 700; }
  /* No bigger than it needs to be, so the topics and the card's question are on the screen together */
  .app-part { max-width: 48rem; margin-left: auto; margin-right: auto; }
  /* On a phone the topics sit in one line above the cards */
  @media (max-width: 34rem) {
    .card-row:has(.topic) { grid-template-columns: repeat(3, 1fr); gap: 0.5rem; }
    .topic { display: flex; flex-direction: column; padding: 0.5rem; }
    .topic::before { content: "Now"; }
    .topic h2 { font-size: 1rem; }
    .topic button { width: 100%; margin-top: auto; padding: 0.5rem 0.25rem; }
  }

# Every page
- Navbar, site name first
- Footer
  - Paragraph: The flashcards were made in App Builder. Change the cards there to revise your own subject.

# Page Home
- title: Quick revision: five minutes at a time
- Hero
  - Row, middles
    - Column
      - Heading 1: Five minutes is enough
      - Paragraph: Pick a topic, go through its cards and stop when it’s done. Come back tomorrow for another one.
      - Button to practise.html: Start practising
      - Link to study-tips.html: Read the study tips
    - Image desk: An open notebook, a pencil and a mug on a wooden desk
- Heading 2: What’s in the cards
- Card row
  - Card
    - Heading 3: Living things
    - Paragraph: Plants, animals and cells.
    - Paragraph: ✓ Done
      @classes: tick
      @show when: Site.livingDone == true
  - Card
    - Heading 3: Space
    - Paragraph: The planets, the Moon and what holds them in place.
    - Paragraph: ✓ Done
      @classes: tick
      @show when: Site.spaceDone == true
  - Card
    - Heading 3: Geography
    - Paragraph: Oceans, continents and capital cities.
    - Paragraph: ✓ Done
      @classes: tick
      @show when: Site.geographyDone == true

# Page Practise
- title: Practise: Quick revision
- Heading 1: Practise
- Paragraph: Choose a topic, or go through all the cards. A topic is done when you’ve got every card in it, and its tick is still here next time.
- Card row
  - Card
    @classes: topic living chosen
    - Heading 2: Living things
    - Paragraph: ✓ Done
      @classes: tick
      @show when: Site.livingDone == true
    - Action button, id choose-living-button: Practise living things
  - Card
    @classes: topic space
    - Heading 2: Space
    - Paragraph: ✓ Done
      @classes: tick
      @show when: Site.spaceDone == true
    - Action button, id choose-space-button: Practise space
  - Card
    @classes: topic geography
    - Heading 2: Geography
    - Paragraph: ✓ Done
      @classes: tick
      @show when: Site.geographyDone == true
    - Action button, id choose-geography-button: Practise geography
- App flashcards, full screen: Flashcards
- Action button, id choose-all-button: Use all the cards
- Action button, id clear-ticks-button: Clear my ticks
- Link to study-tips.html: How to get more out of the cards

## choose-living-button clicked
- Send to flashcards: param chooseTopic = "Living things"

## choose-space-button clicked
- Send to flashcards: param chooseTopic = "Space"

## choose-geography-button clicked
- Send to flashcards: param chooseTopic = "Geography"

## choose-all-button clicked
- Send to flashcards: param chooseTopic = "all"

## clear-ticks-button clicked
- Reset Site

## flashcards sends param topic
- Match class chosen to app.topic: "Living things" = class living, "Space" = class space, "Geography" = class geography

## flashcards sends param livingDone
- Site.livingDone = true

## flashcards sends param spaceDone
- Site.spaceDone = true

## flashcards sends param geographyDone
- Site.geographyDone = true

# Page Study tips
- title: Study tips: Quick revision
- Heading 1: Study tips
- Paragraph: Flashcards work when you try to remember the answer. Reading both sides feels easier, but less of it stays.
- Row, middles
  - Column
    - Heading 2: Using the cards
    - List, numbers
      - Read the question.
      - Say your answer, or write it down.
      - Flip the card and check.
      - Press Got it only if you had it right.
      - Press Review again if you didn’t. The card comes back at the end.
  - Image paper: Wavy layers of cut paper in cream, green and blue
- Heading 2: A week of five minutes
- Table
  | Day | What to do |
  | Monday | Living things |
  | Tuesday | Space |
  | Wednesday | Geography |
  | Thursday | The topic you found hardest |
  | Friday | All the cards |
- Paragraph: Leaving a day or two before you see a card again gives you time to forget a little. Remembering it after that is what makes it stick.
- Button to practise.html: Start practising
`,
};
