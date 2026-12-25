export default {
  id: 'field-guide',
  title: 'Field Guide (Photo & Voice)',
  tier: 'data',
  blurb: 'Snap a photo, draw labels over it, record a short voice note, and save entries into a remembered mobile gallery.',
  tags: ['Photo', 'Drawing', 'Recorder', 'Tabs', 'Remember'],
  text: `# App Field Guide

- event text: 3
- size: phone
- theme: warm
- camera: on
- mic: on
- table Finds: name, spot, photo (picture), note (sound) (remembered)

  | name | spot | photo | note |
  |---|---|---|---|
  | Creek ripple | North path | water | calm |
  | Evening stars | School oval | star | chime |
  | Sunny fern | Bush walk | smile | pop |

# Screen Guide
- Title: text "Field Guide"; x: 16; y: 12; width: 358; height: 30
- ModeTabs: tabs; x: 16; y: 48; width: 358; height: 636; tabs: "Gallery, New find"; value: "Gallery"; layout: "column"; gap: 10; padding: 10
- FindCards: cards; width: 338; height: 280; shows: Finds; titleField: "name"; bodyField: "spot"; pictureField: "photo"; layout: "stack"; in: ModeTabs; tab: "Gallery"; fill: yes
- SelRow: container; width: 338; height: 96; layout: "row"; gap: 10; padding: 0; align: center; border: no; in: ModeTabs; tab: "Gallery"
- SelPic: image; width: 96; height: 96; picture: Pictures.water; in: SelRow
- SelTitle: text "Creek ripple — North path"; width: 232; height: 88; in: SelRow; fill: yes
- SelSound: sound; width: 338; height: 52; sound: Sounds.calm; in: ModeTabs; tab: "Gallery"
- Tip: text "Tap any card to view its picture and play its note, or switch to New find."; width: 338; height: 48; in: ModeTabs; tab: "Gallery"
- MediaRow: container; width: 338; height: 130; layout: "row"; gap: 10; padding: 0; border: no; in: ModeTabs; tab: "New find"
- Cam: photo; width: 164; height: 130; in: MediaRow; fill: yes
- Pad: drawing; width: 164; height: 130; in: MediaRow; fill: yes
- MediaBtns: container; width: 338; height: 36; layout: "row"; gap: 10; padding: 0; border: no; in: ModeTabs; tab: "New find"
- UsePhotoBtn: button "Draw on photo"; width: 164; height: 36; in: MediaBtns; fill: yes
- ClearPadBtn: button "Clear"; width: 164; height: 36; in: MediaBtns; fill: yes
- Mic: recorder; width: 338; height: 104; in: ModeTabs; tab: "New find"
- FindName: text input ""; width: 338; height: 40; in: ModeTabs; tab: "New find"
- FindSpot: text input ""; width: 338; height: 40; in: ModeTabs; tab: "New find"
- SaveFindBtn: button "Save find"; width: 338; height: 46; colour: "#2fa36b"; in: ModeTabs; tab: "New find"
- SaveMsg: text "Name + spot, optional photo, drawing or voice note."; width: 338; height: 46; in: ModeTabs; tab: "New find"

## Screen starts
- SelTitle.text = "{Finds[0].name} — {Finds[0].spot}"
- SelPic.picture = Finds[0].photo
- SelSound.sound = Finds[0].note

## FindCards.item clicked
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
### Else
- SaveMsg.text = "Give your find a name first."
`,
};
