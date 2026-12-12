# App v1 everything

- size: phone
- camera: on
- mic: on
- variable Chosen = ""
- list Journal = []
- variable Saved = 0 (remembered)
- list People = ["Ana","Ben"] (remembered)
- table Kinds: kind

  | kind |
  |---|
  | drawing |
  | photo |

- table Clips: note, n (number), picture (picture), sound (sound), kind (links to Kinds) (remembered)

  | note | n | picture | sound | kind |
  |---|---|---|---|---|
  | start | 1 | star | calm | drawing |

---

# All screens

## HomeBtn is clicked
- Call Bump with by = 1
- Go to screen Choose

---

# Function Bump(by)

- Add by to variable Saved

---

# Screen Choose

- Title: text "Values journal" at 24, 30 size 342×36
- Prompt: text "Which value did you show today?" at 24, 74 size 342×40
- KindnessPicture: image "Kindness" at 58, 140 size 100×100; picture: heart
- KindnessButton: button "Kindness" at 24, 250 size 165×46
- CouragePicture: image "Courage" at 235, 140 size 100×100
- CourageButton: button "Courage" at 201, 250 size 165×46
- HonestyPicture: image "Honesty" at 58, 340 size 100×100; picture: tick
- HonestyButton: button "Honesty" at 24, 450 size 165×46
- RespectPicture: image "Respect" at 235, 340 size 100×100; picture: smile
- RespectButton: button "Respect" at 201, 450 size 165×46

## KindnessButton is clicked
- Set variable Chosen to "Kindness"
- Go to screen Describe

## CourageButton is clicked
- Set variable Chosen to "Courage"
- Go to screen Describe

## HonestyButton is clicked
- Set variable Chosen to "Honesty"
- Go to screen Describe

## RespectButton is clicked
- Set variable Chosen to "Respect"
- Go to screen Describe

---

# Screen Describe

- Question: text at 24, 40 size 342×64
- TextInput: text input at 24, 120 size 342×46
- AddButton: button "Add to my journal" at 24, 184 size 342×48

## On start of screen
- Set Question text to "What did you do to show " & Chosen & "?"

## AddButton is clicked
- Add uppercase(Chosen) & ": " & TextInput.text to the end of list Journal
- Go to screen Journal

---

# Screen Journal

- Heading: text "My values in action" at 24, 30 size 342×36
- Count: text at 24, 72 size 342×30
- List: list at 24, 110 size 342×360; shows: Journal
- AnotherButton: button "Add another" at 24, 490 size 342×48

## On start of screen
- Set Count text to "Entries: " & count(Journal)

## AnotherButton is clicked
- Go to screen Choose

---

# Screen Media

- Pad: drawing at 250, 24 size 300×300
- Cam: photo at 250, 340 size 300×225
- Mic: recorder at 250, 488 size 300×104
- Player: sound at 270, 540 size 260×52
- Clip: video at 240, 392 size 320×200; link: "https://commons.wikimedia.org/wiki/File:Example.webm"
- Show: image at 340, 472 size 120×120
- KeepBtn: button "Button" at 325, 546 size 150×46
- HomeBtn: button "Button" at 325, 546 size 150×46
- Msg: text "Text" at 290, 560 size 220×32
- Gallery: table at 170, 352 size 460×240; shows: Clips
- Names: list at 229, 372 size 342×220; shows: People

## Pad is drawn on
- Set Msg text to "lines: " & Pad.lines

## KeepBtn is clicked
- Add a row to table Clips: note = "drawn", n = Saved, picture = Pad.picture, kind = "drawing"
- Set Show picture to the one in Pad.picture
- Clear Pad

## A photo is taken with Cam
- Add a row to table Clips: note = "photo", n = 0, picture = Cam.picture, kind = "photo"

## Mic finishes a recording
- Set Player sound to the one named Mic.sound
- Play Player
