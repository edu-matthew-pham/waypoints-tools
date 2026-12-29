// Two versions of one app. The template is the flashcards alone, so the deck can have any topics. The copy inside Site Builder's
// Revision site (siteText) also has messages, so its page can choose a topic and tick it when it's finished.
const PAGE_PARAMS = `- sends to the page: param topic ("Living things", "Space", "Geography")
- sends to the page: param livingDone ("yes")
- sends to the page: param spaceDone ("yes")
- sends to the page: param geographyDone ("yes")
- gets from the page: param chooseTopic
`;
const PAGE_VARIABLES = `- variable topic = "all"
- variable shownTopic = ""
`;
const PAGE_FUNCTIONS = `# Function ShowTopic(name)
// This and SendDone are for a web page the app is in. Site Builder's Revision site template has one
## shownTopic != name
- shownTopic = name
- Send to WebPage: param topic = name

# Function SendDone()
## topic == "Living things" or topic == "all"
- Send to WebPage: param livingDone = "yes"
## topic == "Space" or topic == "all"
- Send to WebPage: param spaceDone = "yes"
## topic == "Geography" or topic == "all"
- Send to WebPage: param geographyDone = "yes"

`;
const PAGE_EVENT = `## WebPage sends param chooseTopic
- topic = WebPage.chooseTopic
- DealCards()

`;

const deckText = (inSite) => `# App Flashcards & Quiz Trainer

- event text: 3
- rearrange on phones: on
${inSite ? PAGE_PARAMS : ''}- variable index = 0
- variable flipped = 0
- variable score = 0
- variable streak = 0
- variable bestStreak = 0 (remembered)
- variable retryMode = 0
- variable done = 0
${inSite ? PAGE_VARIABLES : ''}- table deck: front, back, topic

  | front | back | topic |
  |---|---|---|
  | What gas do plants take in for photosynthesis? | Carbon dioxide (CO2) | Living things |
  | What is the largest planet in our solar system? | Jupiter | Space |
  | Which continent is the Sahara Desert on? | Africa | Geography |
  | Which part of a cell contains its DNA? | The nucleus | Living things |
  | What force keeps planets in orbit around the Sun? | Gravity | Space |
  | What is the capital city of Australia? | Canberra | Geography |
  | What do we call an animal that eats only plants? | A herbivore | Living things |
  | Which planet is closest to the Sun? | Mercury | Space |
  | What is the largest ocean on Earth? | The Pacific Ocean | Geography |
  | What part of a plant takes in water from the soil? | The roots | Living things |
  | What does the Moon travel around? | Earth | Space |
  | What do we call the line around the middle of the Earth? | The equator | Geography |

- table cards: front, back, topic
- table missed: front, back, topic

# Function DealCards()
${inSite ? "// Puts one topic's cards in play, or all of them when topic is \"all\"" : '// Puts every card in play'}
## Always
- Clear cards
- Clear missed
- index = 0
- flipped = 0
- score = 0
- streak = 0
- retryMode = 0
## For each row in deck${inSite ? ' where topic == "all" or row.topic == topic' : ''}
- Add row to cards: front = row.front, back = row.back, topic = row.topic
## Always
- StatsText.text = "Score: {score}  ·  Streak: {streak}  ·  Best: {bestStreak}"
- ShowCard()

# Function ShowCard()
## retryMode == 0 and index < count(cards)
- done = 0
${inSite ? '- ShowTopic(name = cards[index].topic)\n' : ''}- TopicText.text = "{cards[index].topic}  ·  Card {index + 1} of {count(cards)}"
- CardText.text = if(flipped == 1, cards[index].back, cards[index].front)
- FlipButton.text = if(flipped == 1, "Show question", "Flip card")
- Show ActionRow
- Hide RetryButton
## Else if retryMode == 1 and index < count(missed)
- done = 0
${inSite ? '- ShowTopic(name = missed[index].topic)\n' : ''}- TopicText.text = "Retry missed  ·  {missed[index].topic}  ·  {count(missed)} to go"
- CardText.text = if(flipped == 1, missed[index].back, missed[index].front)
- FlipButton.text = if(flipped == 1, "Show question", "Flip card")
- Show ActionRow
- Hide RetryButton
## Else
- done = 1
- TopicText.text = "Session complete"
- CardText.text = if(count(missed) > 0, "Round finished! Score: {score}. Choose Retry missed to practise the {count(missed)} card(s) you marked.", "Every card mastered! Final score: {score}.")
- Hide ActionRow
### count(missed) > 0
- Show RetryButton
### Else
- Hide RetryButton
- EffectSound.sound = Sounds.win
- Play EffectSound
${inSite ? '- SendDone()\n' : ''}
${inSite ? PAGE_FUNCTIONS : ''}# Screen Study
- HeaderRow: container; x: 24; y: 18; width: 752; height: 38; layout: "row"; gap: 16; padding: 0; align: center; border: no
- Title: text "Flashcards"; width: 320; height: 36; in: HeaderRow
- StatsText: text "Score: 0  ·  Streak: 0  ·  Best: 0"; width: 416; height: 28; in: HeaderRow; fill: yes
- CardPanel: container; x: 24; y: 74; width: 752; height: 300; layout: "column"; gap: 16; padding: 22; colour: "#eef4ff"
- TopicText: text ""; width: 704; height: 28; colour: "#2f6fdd"; in: CardPanel
- CardText: text ""; width: 704; height: 190; in: CardPanel; fill: yes
- ActionRow: container; x: 24; y: 396; width: 752; height: 48; layout: "row"; gap: 16; padding: 0; border: no
- FlipButton: button "Flip card"; width: 220; height: 48; colour: "#2f6fdd"; in: ActionRow; fill: yes
- GotItButton: button "Got it ✓"; width: 240; height: 48; colour: "#2fa36b"; in: ActionRow; fill: yes
- MissedButton: button "Review again"; width: 240; height: 48; colour: "#d97706"; in: ActionRow; fill: yes
- RetryButton: button "Retry missed"; x: 24; y: 396; width: 360; height: 48; hidden: yes; colour: "#7c3aed"
- FooterRow: container; x: 24; y: 462; width: 752; height: 44; layout: "row"; gap: 16; padding: 0; align: center; border: no
- RestartButton: button "Restart deck"; width: 220; height: 42; in: FooterRow
- TipText: text "Say your answer before you flip."; width: 512; height: 36; in: FooterRow; fill: yes
- EffectSound: sound; x: 24; y: 520; width: 260; height: 52; hidden: yes; sound: Sounds.chime; player: no

## Screen starts
- DealCards()

${inSite ? PAGE_EVENT : ''}## FlipButton clicked
- flipped = if(flipped == 1, 0, 1)
- ShowCard()

// When retrying, a card you get leaves the missed pile, and one you don't goes to the back of it
## GotItButton clicked
- score += 1
- streak += 1
- EffectSound.sound = Sounds.chime
- Play EffectSound
### streak > bestStreak
- bestStreak = streak
### Always
- StatsText.text = "Score: {score}  ·  Streak: {streak}  ·  Best: {bestStreak}"
- flipped = 0
### retryMode == 0
- index += 1
### Else
- Remove missed[index]
### Always
- ShowCard()

## MissedButton clicked
- streak = 0
- EffectSound.sound = Sounds.oops
- Play EffectSound
### retryMode == 0
- Add row to missed: front = cards[index].front, back = cards[index].back, topic = cards[index].topic
### Else
- Add row to missed: front = missed[index].front, back = missed[index].back, topic = missed[index].topic
- Remove missed[index]
### Always
- StatsText.text = "Score: {score}  ·  Streak: {streak}  ·  Best: {bestStreak}"
- index += if(retryMode == 0, 1, 0)
- flipped = 0
- ShowCard()

## RetryButton clicked
- retryMode = 1
- index = 0
- flipped = 0
- ShowCard()

## RestartButton clicked
- DealCards()
`;

export default {
  id: 'flashcards',
  title: 'Flashcards & Quiz Trainer',
  tier: 'common',
  blurb: 'Flip cards, track your score and streak, and retry only the ones you missed. Edit the deck table in the sidebar for any subject.',
  tags: ['Tables', 'Container', 'Functions', 'Sound'],
  text: deckText(false),
  siteText: deckText(true),
};
