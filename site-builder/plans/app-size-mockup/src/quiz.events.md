# App Chord quiz

- size: web
- theme: dark
- variable right = 0

---

# Screen Start

- Title: text "Chord quiz"; x: 40; y: 30; width: 500; height: 40
- About: text "Three notes make a chord. Which one is it?"; x: 40; y: 80; width: 500; height: 28
- StartBtn: button "Start"; x: 40; y: 124; width: 140; height: 46

## StartBtn clicked
- Go to screen Quiz

# Screen Quiz

- Question: text "G, B and D make which chord?"; x: 40; y: 30; width: 500; height: 34
- CBtn: button "C"; x: 40; y: 84; width: 110; height: 60
- FBtn: button "F"; x: 166; y: 84; width: 110; height: 60
- GBtn: button "G"; x: 292; y: 84; width: 110; height: 60
- Star: text "★"; x: 640; y: 40; width: 60; height: 60
- Feedback: text "Yes, that's G. Press G again to drop the star, or see your score."; x: 40; y: 170; width: 560; height: 30; visible: no
- ScoreBtn: button "See my score"; x: 40; y: 216; width: 180; height: 46; visible: no

## GBtn clicked
- right += 1
- Show Feedback
- Show ScoreBtn
- Star.y = Star.y + 90

## ScoreBtn clicked
- Go to screen Score

# Screen Score

- Result: text "You found it."; x: 40; y: 30; width: 500; height: 40
- AgainBtn: button "Play again"; x: 40; y: 86; width: 160; height: 46

## AgainBtn clicked
- Go to screen Start
