# App v1 everything

- event text: 3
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

## HomeBtn clicked
- Bump(by = 1)
- Go to Choose

---

# Function Bump(by)

- Saved += by

---

# Screen Choose

- Title: text "Values journal"; x: 24; y: 30; width: 342; height: 36
- Prompt: text "Which value did you show today?"; x: 24; y: 74; width: 342; height: 40
- KindnessPicture: image "Kindness"; x: 58; y: 140; width: 100; height: 100; picture: Pictures.heart
- KindnessButton: button "Kindness"; x: 24; y: 250; width: 165; height: 46
- CouragePicture: image "Courage"; x: 235; y: 140; width: 100; height: 100
- CourageButton: button "Courage"; x: 201; y: 250; width: 165; height: 46
- HonestyPicture: image "Honesty"; x: 58; y: 340; width: 100; height: 100; picture: Pictures.tick
- HonestyButton: button "Honesty"; x: 24; y: 450; width: 165; height: 46
- RespectPicture: image "Respect"; x: 235; y: 340; width: 100; height: 100; picture: Pictures.smile
- RespectButton: button "Respect"; x: 201; y: 450; width: 165; height: 46

## KindnessButton clicked
- Chosen = "Kindness"
- Go to Describe

## CourageButton clicked
- Chosen = "Courage"
- Go to Describe

## HonestyButton clicked
- Chosen = "Honesty"
- Go to Describe

## RespectButton clicked
- Chosen = "Respect"
- Go to Describe

---

# Screen Describe

- Question: text; x: 24; y: 40; width: 342; height: 64
- TextInput: text input; x: 24; y: 120; width: 342; height: 46
- AddButton: button "Add to my journal"; x: 24; y: 184; width: 342; height: 48

## Screen starts
- Question.text = "What did you do to show " & Chosen & "?"

## AddButton clicked
- Add uppercase(Chosen) & ": " & TextInput.text to Journal
- Go to Journal

---

# Screen Journal

- Heading: text "My values in action"; x: 24; y: 30; width: 342; height: 36
- Count: text; x: 24; y: 72; width: 342; height: 30
- List: list; x: 24; y: 110; width: 342; height: 360; shows: Journal
- AnotherButton: button "Add another"; x: 24; y: 490; width: 342; height: 48

## Screen starts
- Count.text = "Entries: " & count(Journal)

## AnotherButton clicked
- Go to Choose

---

# Screen Media

- Pad: drawing; x: 250; y: 24; width: 300; height: 300
- Cam: photo; x: 250; y: 340; width: 300; height: 225
- Mic: recorder; x: 250; y: 488; width: 300; height: 104
- Player: sound; x: 270; y: 540; width: 260; height: 52
- Clip: video; x: 240; y: 392; width: 320; height: 200; link: "https://commons.wikimedia.org/wiki/File:Example.webm"
- Show: image; x: 340; y: 472; width: 120; height: 120
- KeepBtn: button "Button"; x: 325; y: 546; width: 150; height: 46
- HomeBtn: button "Button"; x: 325; y: 546; width: 150; height: 46
- Msg: text "Text"; x: 290; y: 560; width: 220; height: 32
- Gallery: table; x: 170; y: 352; width: 460; height: 240; shows: Clips
- Names: list; x: 229; y: 372; width: 342; height: 220; shows: People

## Pad drawn
- Msg.text = "lines: " & Pad.lines

## KeepBtn clicked
- Add row to Clips: note = "drawn", n = Saved, picture = Pad.picture, kind = "drawing"
- Show.picture = Pad.picture
- Clear Pad

## Cam.photo taken
- Add row to Clips: note = "photo", n = 0, picture = Cam.picture, kind = "photo"

## Mic.recording finished
- Player.sound = Mic.sound
- Play Player
