// A small revision website with App Builder's Flashcards on its Practise page. Choosing a topic deals that topic's cards, each card
// lights up the topic it's from, and finishing a topic marks it as done. It's written as the Text tab shows it, like the other two.
export default {
  app: 'flashcards',
  text: `# Site Quick revision
- event text: 3
- style: Clean
- colours: Ocean
- css:
  .topic { padding: 0.5rem 1rem 1rem; border: 2px solid var(--line); }
  .topic h2 { margin: 0 0 0.5rem; font-size: 1.15rem; }
  .topic button { margin: 0; }
  .topic::before { content: "On the card now"; font-size: 0.9rem; font-weight: 700; visibility: hidden; }
  .chosen { border-color: #1c5d99; background: #e8f1fa; }
  .chosen::before { visibility: visible; }
  .done h2::after { content: " ✓ Done"; color: #1b6b3a; }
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
  - Card
    - Heading 3: Space
    - Paragraph: The planets, the Moon and what holds them in place.
  - Card
    - Heading 3: Geography
    - Paragraph: Oceans, continents and capital cities.

# Page Practise
- title: Practise: Quick revision
- Heading 1: Practise
- Paragraph: Choose a topic, or go through all the cards. A topic is done when you’ve got every card in it.
- Card row
  - Card
    @classes: topic living chosen
    - Heading 2: Living things
    - Action button, id choose-living: Practise living things
  - Card
    @classes: topic space
    - Heading 2: Space
    - Action button, id choose-space: Practise space
  - Card
    @classes: topic geography
    - Heading 2: Geography
    - Action button, id choose-geography: Practise geography
- App flashcards, full screen: Flashcards
- Action button, id choose-all: Use all the cards
- Link to study-tips.html: How to get more out of the cards

## choose-living clicked
- Send to flashcards: param chooseTopic = "Living things"

## choose-space clicked
- Send to flashcards: param chooseTopic = "Space"

## choose-geography clicked
- Send to flashcards: param chooseTopic = "Geography"

## choose-all clicked
- Send to flashcards: param chooseTopic = "all"

## flashcards sends param topic
- Match class chosen to app.topic: "Living things" = class living, "Space" = class space, "Geography" = class geography

## flashcards sends param livingDone
- Add class done to class living

## flashcards sends param spaceDone
- Add class done to class space

## flashcards sends param geographyDone
- Add class done to class geography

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
