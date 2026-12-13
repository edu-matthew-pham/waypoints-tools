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

- Title: text "Values journal"; x: 24; y: 30; width: 342; height: 36
- Prompt: text "Which value did you show today?"; x: 24; y: 74; width: 342; height: 40
- KindnessPicture: image "Kindness"; x: 58; y: 140; width: 100; height: 100; picture: heart
- KindnessButton: button "Kindness"; x: 24; y: 250; width: 165; height: 46
- CouragePicture: image "Courage"; x: 235; y: 140; width: 100; height: 100
- CourageButton: button "Courage"; x: 201; y: 250; width: 165; height: 46
- HonestyPicture: image "Honesty"; x: 58; y: 340; width: 100; height: 100; picture: tick
- HonestyButton: button "Honesty"; x: 24; y: 450; width: 165; height: 46
- RespectPicture: image "Respect"; x: 235; y: 340; width: 100; height: 100; picture: smile
- RespectButton: button "Respect"; x: 201; y: 450; width: 165; height: 46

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

- Question: text; x: 24; y: 40; width: 342; height: 64
- TextInput: text input; x: 24; y: 120; width: 342; height: 46
- AddButton: button "Add to my journal"; x: 24; y: 184; width: 342; height: 48

## On start of screen
- Set Question text to "What did you do to show " & Chosen & "?"

## AddButton is clicked
- Add uppercase(Chosen) & ": " & TextInput.text to the end of list Journal
- Go to screen Journal

---

# Screen Journal

- Heading: text "My values in action"; x: 24; y: 30; width: 342; height: 36
- Count: text; x: 24; y: 72; width: 342; height: 30
- List: list; x: 24; y: 110; width: 342; height: 360; shows: Journal
- AnotherButton: button "Add another"; x: 24; y: 490; width: 342; height: 48

## On start of screen
- Set Count text to "Entries: " & count(Journal)

## AnotherButton is clicked
- Go to screen Choose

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
