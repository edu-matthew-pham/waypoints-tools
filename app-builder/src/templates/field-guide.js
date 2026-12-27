// The six finds, drawn for this template (CC0, like the rest of the tool). Twice as wide as tall, with the find in the
// middle band, as a card shows a wide strip of its picture and the big one shows all of it.
const drawing = (sky, body) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 120" width="480" height="240"><rect width="240" height="120" fill="${sky}"/>${body}</svg>`);
const PICTURES = {
  frog: drawing('#cfe3df', '<path d="M0 78Q60 70 120 78T240 76V120H0Z" fill="#8fb9b8"/><path d="M20 98h44M178 92h40M160 108h34" stroke="#d9ebe8" stroke-width="3" stroke-linecap="round"/><ellipse cx="120" cy="92" rx="72" ry="13" fill="#5f8f5a"/><path d="M72 88Q58 62 84 62Q96 34 126 38Q166 44 168 72Q184 72 176 90Z" fill="#7a6a45"/><path d="M84 86Q90 66 120 68Q150 70 158 88Z" fill="#c9b77e"/><path d="M168 88Q150 60 138 88Z" fill="#6a5b3a"/><circle cx="98" cy="42" r="10" fill="#7a6a45"/><circle cx="98" cy="42" r="6" fill="#e6c34a"/><circle cx="97" cy="42" r="3" fill="#23231f"/><path d="M74 66Q92 74 112 62" fill="none" stroke="#4a3f28" stroke-width="3" stroke-linecap="round"/><path d="M122 48Q146 50 154 64" fill="none" stroke="#c98a4b" stroke-width="5" stroke-linecap="round"/>'),
  dragonfly: drawing('#dbe8ea', '<path d="M196 120Q190 70 204 18M214 120Q214 80 226 46M30 120Q34 84 22 52" fill="none" stroke="#7f9f78" stroke-width="5" stroke-linecap="round"/><g fill="#f7fbfb" stroke="#7fa3ad" stroke-width="2"><path d="M100 56Q70 14 46 24Q44 44 98 60Z"/><path d="M110 56Q120 10 146 14Q156 34 112 60Z"/><path d="M98 62Q58 66 50 86Q72 98 104 66Z"/><path d="M110 64Q134 96 156 88Q156 68 112 60Z"/></g><path d="M108 60L190 72" stroke="#2f6f86" stroke-width="7" stroke-linecap="round"/><path d="M128 63v.1M146 66v.1M164 68.5v.1" stroke="#bfe0e6" stroke-width="5" stroke-linecap="round"/><ellipse cx="101" cy="60" rx="14" ry="9" fill="#24586b"/><circle cx="84" cy="54" r="7" fill="#b5483a"/><circle cx="83" cy="64" r="7" fill="#b5483a"/>'),
  fern: drawing('#dde8d6', '<path d="M0 96Q120 82 240 96V120H0Z" fill="#7d9a72"/><path d="M112 120L116 56H126L130 120Z" fill="#6b4f3a"/><path d="M114 72h14M113 86h16M112 100h17" stroke="#4e3829" stroke-width="3"/><g fill="none" stroke="#3f7a4a" stroke-width="5" stroke-linecap="round"><path d="M121 56Q86 18 32 52"/><path d="M121 56Q156 18 210 52"/><path d="M121 56Q92 40 54 84"/><path d="M121 56Q150 40 188 84"/><path d="M121 56Q112 22 84 14"/><path d="M121 56Q130 22 158 14"/></g><g fill="none" stroke="#5f9c62" stroke-width="13" stroke-dasharray="3 4"><path d="M108 44Q80 28 38 48"/><path d="M134 44Q162 28 204 48"/><path d="M108 54Q84 52 58 80"/><path d="M134 54Q158 52 184 80"/><path d="M116 40Q108 24 88 16"/><path d="M126 40Q134 24 154 16"/></g>'),
  fungi: drawing('#e4e3d3', '<path d="M0 90Q120 80 240 90V120H0Z" fill="#8c9a70"/><rect x="24" y="74" width="192" height="32" rx="16" fill="#7a5a42"/><circle cx="202" cy="90" r="15" fill="#c7a67f"/><circle cx="202" cy="90" r="8" fill="none" stroke="#8f6c4e" stroke-width="3"/><path d="M44 86h84M60 96h100" stroke="#5e4431" stroke-width="3" stroke-linecap="round"/><g fill="#f4ead6"><path d="M76 78Q80 60 78 52H90Q88 62 92 78Z"/><path d="M116 78Q120 52 117 42H133Q130 56 135 78Z"/><path d="M156 78Q159 64 157 58H167Q165 66 169 78Z"/></g><g fill="#d9772f"><path d="M58 54Q64 32 84 32Q104 32 110 54Q84 62 58 54Z"/><path d="M92 44Q100 16 125 16Q150 16 158 44Q125 54 92 44Z"/><path d="M142 60Q146 44 162 44Q178 44 182 60Q162 66 142 60Z"/></g><path d="M74 42Q80 38 86 38M110 28Q118 22 128 23M154 51Q158 48 163 49" stroke="#f3b27a" stroke-width="4" fill="none" stroke-linecap="round"/>'),
  eagle: drawing('#cfdfea', '<path d="M0 104L46 84L88 100L140 78L192 98L240 86V120H0Z" fill="#93a9b0"/><circle cx="204" cy="28" r="13" fill="#f6e3ae"/><path d="M120 52Q96 30 62 36Q36 38 14 52Q34 50 42 56Q56 52 64 60Q82 58 108 68L106 76L96 94L120 86L144 94L134 76L132 68Q158 58 176 60Q184 52 198 56Q206 50 226 52Q204 38 178 36Q144 30 120 52Z" fill="#4a3a2e"/><path d="M66 46Q94 44 112 60M174 46Q146 44 128 60" fill="none" stroke="#8a6a4a" stroke-width="5" stroke-linecap="round"/><path d="M112 52Q112 38 120 34Q128 38 128 52Z" fill="#6d5038"/><path d="M117 38L120 28L123 38Z" fill="#e8d9b8"/>'),
  daisy: drawing('#e3ead9', '<path d="M0 100Q120 86 240 100V120H0Z" fill="#a3ad7c"/><g fill="none" stroke="#6d8a58" stroke-width="5" stroke-linecap="round"><path d="M70 118Q74 90 68 60"/><path d="M124 118Q122 80 126 50"/><path d="M178 118Q174 92 182 68"/><path d="M123 98Q104 94 98 80M124 92Q144 90 150 76"/></g><g fill="none" stroke="#f0bf2f" stroke-linecap="round"><circle cx="68" cy="56" r="13" stroke-width="16" stroke-dasharray="1 9.2"/><circle cx="126" cy="44" r="17" stroke-width="20" stroke-dasharray="1 10.87"/><circle cx="182" cy="64" r="12" stroke-width="15" stroke-dasharray="1 8.4"/></g><g fill="#c7801f"><circle cx="68" cy="56" r="10"/><circle cx="126" cy="44" r="13"/><circle cx="182" cy="64" r="9"/></g>'),
};

export default {
  id: 'field-guide',
  title: 'Field Guide (Photo & Voice)',
  tier: 'data',
  blurb: 'Snap a photo, draw labels over it, record a short voice note, and save entries into a remembered mobile gallery.',
  tags: ['Photo', 'Drawing', 'Recorder', 'Tabs', 'Remember'],
  pictures: PICTURES,
  text: `# App Field Guide

- event text: 3
- size: phone
- theme: warm
- camera: on
- mic: on
- sends to the page: param spot ("Creek", "Fern gully", "Lookout")
- gets from the page: param place
- uploaded picture frog
- uploaded picture dragonfly
- uploaded picture fern
- uploaded picture fungi
- uploaded picture eagle
- uploaded picture daisy
- variable spot = "Creek"
- table Finds: name, spot, photo (picture), note (sound) (remembered)

  | name | spot | photo | note |
  |---|---|---|---|
  | Banjo frog | Creek | frog | pop |
  | Dragonfly | Creek | dragonfly | chime |
  | Tree fern | Fern gully | fern | calm |
  | Orange fungi | Fern gully | fungi | calm |
  | Wedge-tailed eagle | Lookout | eagle | chime |
  | Golden everlasting | Lookout | daisy | calm |

# Screen Guide
- Title: text "Field Guide"; x: 16; y: 12; width: 358; height: 30
- ModeTabs: tabs; x: 16; y: 48; width: 358; height: 636; tabs: "Gallery, New find"; value: "Gallery"; layout: "column"; gap: 10; padding: 10
- FindCards: cards; width: 338; height: 280; shows: Finds; titleField: "name"; bodyField: "spot"; pictureField: "photo"; layout: "stack"; in: ModeTabs; tab: "Gallery"; fill: yes
- SelectedRow: container; width: 338; height: 96; layout: "row"; gap: 10; padding: 0; align: center; border: no; in: ModeTabs; tab: "Gallery"
- SelectedPicture: image; width: 96; height: 96; picture: Pictures.frog; in: SelectedRow
- SelectedTitle: text "Banjo frog, Creek"; width: 232; height: 88; in: SelectedRow; fill: yes
- SelectedSound: sound; width: 338; height: 52; sound: Sounds.pop; in: ModeTabs; tab: "Gallery"
- Tip: text "Tap any card to view its picture and play its note, or switch to New find."; width: 338; height: 48; in: ModeTabs; tab: "Gallery"
- MediaRow: container; width: 338; height: 130; layout: "row"; gap: 10; padding: 0; border: no; in: ModeTabs; tab: "New find"
- Camera: photo; width: 164; height: 130; in: MediaRow; fill: yes
- Pad: drawing; width: 164; height: 130; in: MediaRow; fill: yes
- MediaButtons: container; width: 338; height: 36; layout: "row"; gap: 10; padding: 0; border: no; in: ModeTabs; tab: "New find"
- UsePhotoButton: button "Draw on photo"; width: 164; height: 36; in: MediaButtons; fill: yes
- ClearPadButton: button "Clear"; width: 164; height: 36; in: MediaButtons; fill: yes
- Mic: recorder; width: 338; height: 104; in: ModeTabs; tab: "New find"
- FindNameInput: text input ""; width: 338; height: 40; in: ModeTabs; tab: "New find"
- FindSpotInput: text input ""; width: 338; height: 40; in: ModeTabs; tab: "New find"
- SaveFindButton: button "Save find"; width: 338; height: 46; colour: "#2fa36b"; in: ModeTabs; tab: "New find"
- SaveMessage: text "Name + spot, optional photo, drawing or voice note."; width: 338; height: 46; in: ModeTabs; tab: "New find"

## Screen starts
- SelectedTitle.text = "{Finds[0].name}, {Finds[0].spot}"
- SelectedPicture.picture = Finds[0].photo
- SelectedSound.sound = Finds[0].note

## FindCards.item clicked
- SelectedTitle.text = "{FindCards.clickedItem.name}, {FindCards.clickedItem.spot}"
- SelectedPicture.picture = FindCards.clickedItem.photo
- SelectedSound.sound = FindCards.clickedItem.note
- Play SelectedSound
- spot = FindCards.clickedItem.spot
- Send to WebPage: param spot = spot

// These work when the app is in a web page: a place shows its own finds, and "all" shows them all.
// Site Builder's Nature trail template has one
## WebPage sends param place
- ModeTabs.value = "Gallery"
### WebPage.place == "all"
- Filter FindCards by "spot" == ""
### Else
- Filter FindCards by "spot" == WebPage.place
### For each row in Finds where row.spot == WebPage.place and spot != WebPage.place
- SelectedTitle.text = "{row.name}, {row.spot}"
- SelectedPicture.picture = row.photo
- SelectedSound.sound = row.note
- spot = row.spot
- Send to WebPage: param spot = spot

## UsePhotoButton clicked
### Camera.picture != ""
- Pad.background = Camera.picture
- SaveMessage.text = "Photo copied onto the drawing pad!"
### Else
- SaveMessage.text = "Take or choose a photo first."

## ClearPadButton clicked
- Clear Pad
- Pad.background = ""

## SaveFindButton clicked
### FindNameInput.text != ""
- Add row to Finds: name = FindNameInput.text, spot = if(FindSpotInput.text != "", FindSpotInput.text, "Field"), photo = if(Pad.lines > 0, Pad.picture, if(Camera.picture != "", Camera.picture, Pictures.star)), note = if(Mic.sound != "", Mic.sound, Sounds.chime)
- FindNameInput.text = ""
- FindSpotInput.text = ""
- Clear Pad
- Pad.background = ""
- SaveMessage.text = "Saved to gallery!"
- Filter FindCards by "spot" == ""
- ModeTabs.value = "Gallery"
### Else
- SaveMessage.text = "Give your find a name first."
`,
};
