export default {
  id: 'field-guide',
  title: 'Field Guide (Photo & Voice)',
  tier: 'data',
  blurb: 'Snap a photo, draw labels over it, record a short voice note, and save entries into a remembered mobile gallery.',
  tags: ['Photo', 'Drawing', 'Recorder', 'Cards', 'Remember'],
  text: `# App Field Guide
- size: phone
- theme: warm
- camera: on
- mic: on
- group GalleryGroup = [FindCards, SelPic, SelTitle, SelSound, Tip]
- group NewGroup = [Cam, Pad, UsePhotoBtn, ClearPadBtn, Mic, FindName, FindSpot, SaveFindBtn, SaveMsg]
- table Finds: name, spot, photo (picture), note (sound) (remembered)

  | name | spot | photo | note |
  |---|---|---|---|
  | Creek ripple | North path | water | calm |
  | Evening stars | School oval | star | chime |
  | Sunny fern | Bush walk | smile | pop |

# Screen Guide
- Title: text "Field Guide"; x: 20; y: 12; width: 350; height: 30
- ModeTabs: tabs; x: 20; y: 48; width: 350; height: 40; tabs: "Gallery, New find"; value: "Gallery"
- FindCards: cards; x: 20; y: 98; width: 350; height: 290; shows: Finds; titleField: "name"; bodyField: "spot"; pictureField: "photo"; layout: "stack"
- SelPic: image; x: 20; y: 402; width: 96; height: 96; picture: Pictures.water
- SelTitle: text "Creek ripple — North path"; x: 128; y: 406; width: 242; height: 88
- SelSound: sound; x: 20; y: 512; width: 350; height: 52; sound: Sounds.calm
- Tip: text "Tap any card to view its picture and play its note, or switch to New find."; x: 20; y: 576; width: 350; height: 52
- Cam: photo; x: 20; y: 98; width: 170; height: 130; hidden: yes
- Pad: drawing; x: 200; y: 98; width: 170; height: 130; hidden: yes
- UsePhotoBtn: button "Draw on photo"; x: 20; y: 236; width: 170; height: 36; hidden: yes
- ClearPadBtn: button "Clear"; x: 200; y: 236; width: 170; height: 36; hidden: yes
- Mic: recorder; x: 20; y: 282; width: 350; height: 104; hidden: yes
- FindName: text input ""; x: 20; y: 396; width: 350; height: 40; hidden: yes
- FindSpot: text input ""; x: 20; y: 446; width: 350; height: 40; hidden: yes
- SaveFindBtn: button "Save find"; x: 20; y: 496; width: 350; height: 46; hidden: yes; colour: "#2fa36b"
- SaveMsg: text "Name + spot, optional photo, drawing or voice note."; x: 20; y: 550; width: 350; height: 48; hidden: yes

## Screen starts
- SelTitle.text = "{Finds[0].name} — {Finds[0].spot}"
- SelPic.picture = Finds[0].photo
- SelSound.sound = Finds[0].note

## ModeTabs tab changed
### ModeTabs.value == "Gallery"
- Show GalleryGroup
- Hide NewGroup
### Else
- Hide GalleryGroup
- Show NewGroup

## FindCards item clicked
- SelTitle.text = "{FindCards.clickedItem.name} — {FindCards.clickedItem.spot}"
- SelPic.picture = FindCards.clickedItem.photo
- SelSound.sound = FindCards.clickedItem.note
- Play SelSound

## UsePhotoBtn clicked
### Cam.picture != ""
- Pad.background = Cam.picture
- SaveMsg.text = "Photo copied onto the drawing pad!"
### Else
- SaveMsg.text = "Take or choose a photo first."

## ClearPadBtn clicked
- Clear Pad
- Pad.background = ""

## SaveFindBtn clicked
### FindName.text != ""
- Add row to Finds: name = FindName.text, spot = if(FindSpot.text != "", FindSpot.text, "Field"), photo = if(Pad.lines > 0, Pad.picture, if(Cam.picture != "", Cam.picture, Pictures.star)), note = if(Mic.sound != "", Mic.sound, Sounds.chime)
- FindName.text = ""
- FindSpot.text = ""
- Clear Pad
- Pad.background = ""
- SaveMsg.text = "Saved to gallery!"
- ModeTabs.value = "Gallery"
- Show GalleryGroup
- Hide NewGroup
### Else
- SaveMsg.text = "Give your find a name first."
`,
};
