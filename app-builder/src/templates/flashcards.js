export default {
  id: 'flashcards',
  title: 'Flashcards & Quiz Trainer',
  tier: 'common',
  blurb: 'Flip cards, track your score and streak, and retry only the ones you missed. Edit the Deck table in the sidebar for any subject.',
  tags: ['Tables', 'Container', 'Functions', 'Sound'],
  text: `# App Flashcards & Quiz Trainer

- event text: 3
- variable index = 0
- variable flipped = 0
- variable score = 0
- variable streak = 0
- variable bestStreak = 0 (remembered)
- variable retryMode = 0
- variable done = 0
- table Deck: front, back, topic

  | front | back | topic |
  |---|---|---|
  | What gas do plants take in for photosynthesis? | Carbon dioxide (CO2) | Science |
  | What is the largest planet in our solar system? | Jupiter | Space |
  | What is the chemical symbol for water? | H2O | Chemistry |
  | Which continent is the Sahara Desert on? | Africa | Geography |
  | How many degrees are in the angles of a triangle? | 180 degrees | Maths |
  | What force keeps planets in orbit around the Sun? | Gravity | Physics |
  | What is the capital city of Australia? | Canberra | Geography |
  | Which part of a cell contains its DNA? | The nucleus | Biology |

- table Missed: front, back, topic

# Function ShowCard()
## retryMode == 0 and index < count(Deck)
- done = 0
- TopicText.text = "{Deck[index].topic}  ·  Card {index + 1} of {count(Deck)}"
- CardText.text = if(flipped == 1, Deck[index].back, Deck[index].front)
- FlipBtn.text = if(flipped == 1, "Show question", "Flip card")
- Show ActionRow
- Hide RetryBtn
## Else if retryMode == 1 and index < count(Missed)
- done = 0
- TopicText.text = "Retry missed  ·  {Missed[index].topic}  ·  {index + 1} of {count(Missed)}"
- CardText.text = if(flipped == 1, Missed[index].back, Missed[index].front)
- FlipBtn.text = if(flipped == 1, "Show question", "Flip card")
- Show ActionRow
- Hide RetryBtn
## Else
- done = 1
- TopicText.text = "Session complete"
- CardText.text = if(count(Missed) > 0, "Round finished! Score: {score}. Choose Retry missed to practise the {count(Missed)} card(s) you marked.", "Every card mastered! Final score: {score}.")
- Hide ActionRow
### count(Missed) > 0
- Show RetryBtn
### Else
- Hide RetryBtn
- Sfx.sound = Sounds.win
- Play Sfx

# Screen Study
- HeaderRow: container; x: 24; y: 18; width: 752; height: 38; layout: "row"; gap: 16; padding: 0; align: center; border: no
- Title: text "Flashcards"; width: 320; height: 36; in: HeaderRow
- StatsText: text "Score: 0  ·  Streak: 0  ·  Best: 0"; width: 416; height: 28; in: HeaderRow; fill: yes
- CardPanel: container; x: 24; y: 74; width: 752; height: 300; layout: "column"; gap: 16; padding: 22; colour: "#eef4ff"
- TopicText: text ""; width: 704; height: 28; colour: "#2f6fdd"; in: CardPanel
- CardText: text ""; width: 704; height: 190; in: CardPanel; fill: yes
- ActionRow: container; x: 24; y: 396; width: 752; height: 48; layout: "row"; gap: 16; padding: 0; border: no
- FlipBtn: button "Flip card"; width: 220; height: 48; colour: "#2f6fdd"; in: ActionRow; fill: yes
- GotItBtn: button "Got it ✓"; width: 240; height: 48; colour: "#2fa36b"; in: ActionRow; fill: yes
- MissedBtn: button "Review again"; width: 240; height: 48; colour: "#d97706"; in: ActionRow; fill: yes
- RetryBtn: button "Retry missed"; x: 24; y: 396; width: 360; height: 48; hidden: yes; colour: "#7c3aed"
- FooterRow: container; x: 24; y: 462; width: 752; height: 44; layout: "row"; gap: 16; padding: 0; align: center; border: no
- RestartBtn: button "Restart deck"; width: 220; height: 42; in: FooterRow
- TipText: text "Tip: Edit or paste your own questions into the Deck table in the left sidebar."; width: 512; height: 36; in: FooterRow; fill: yes
- Sfx: sound; x: 24; y: 520; width: 260; height: 52; hidden: yes; sound: Sounds.chime; player: no

## Screen starts
- ShowCard()
- StatsText.text = "Score: {score}  ·  Streak: {streak}  ·  Best: {bestStreak}"

## FlipBtn clicked
- flipped = if(flipped == 1, 0, 1)
- ShowCard()

## GotItBtn clicked
- score += 1
- streak += 1
- Sfx.sound = Sounds.chime
- Play Sfx
### streak > bestStreak
- bestStreak = streak
### Always
- StatsText.text = "Score: {score}  ·  Streak: {streak}  ·  Best: {bestStreak}"
- index += 1
- flipped = 0
- ShowCard()

## MissedBtn clicked
- streak = 0
- Sfx.sound = Sounds.oops
- Play Sfx
### retryMode == 0
- Add row to Missed: front = Deck[index].front, back = Deck[index].back, topic = Deck[index].topic
### Else
- Add row to Missed: front = Missed[index].front, back = Missed[index].back, topic = Missed[index].topic
### Always
- StatsText.text = "Score: {score}  ·  Streak: {streak}  ·  Best: {bestStreak}"
- index += 1
- flipped = 0
- ShowCard()

## RetryBtn clicked
- retryMode = 1
- index = 0
- flipped = 0
- ShowCard()

## RestartBtn clicked
- index = 0
- flipped = 0
- score = 0
- streak = 0
- retryMode = 0
- Clear Missed
- StatsText.text = "Score: {score}  ·  Streak: {streak}  ·  Best: {bestStreak}"
- ShowCard()
`,
};
