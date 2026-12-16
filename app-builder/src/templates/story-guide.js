export default {
  id: 'story-guide',
  title: 'Branching Story & Decision Guide',
  tier: 'data',
  blurb: 'Multi-screen interactive adventure with an Inventory list and All screens restart — open the Map tab to see the full story graph.',
  tags: ['Multi-screen', 'Map tab', 'All screens', 'Lists', 'Dark'],
  text: `# App Trailhead Adventure
- theme: dark
- variable ending = ""
- list Inventory = []

# All screens
## RestartBtn clicked
- Clear Inventory
- ending = ""
- Go to Start

# Screen Start
- Title: text "Trailhead Adventure"; x: 24; y: 24; width: 540; height: 36; colour: "#f8fafc"
- RestartBtn: button "Restart"; x: 648; y: 22; width: 128; height: 38; colour: "#334155"
- Story: text "Dusk is falling at the edge of Pinewood Reserve. A wooden signpost splits into two tracks: a misty creek path and a steep rocky ridge. A spare lantern hangs by the gate."; x: 24; y: 88; width: 752; height: 120; colour: "#e2e8f0"
- TakeLanternBtn: button "Take the lantern"; x: 24; y: 236; width: 240; height: 48; colour: "#f59e0b"
- CreekBtn: button "Follow the misty creek →"; x: 24; y: 306; width: 360; height: 52; colour: "#2563eb"
- RidgeBtn: button "Climb the rocky ridge →"; x: 404; y: 306; width: 372; height: 52; colour: "#7c3aed"
- BagText: text "Bag: empty"; x: 24; y: 396; width: 752; height: 32; colour: "#94a3b8"
- Tip: text "Open the Map tab in App Builder to see every branching route as a wireflow!"; x: 24; y: 520; width: 752; height: 36; colour: "#94a3b8"

## Screen starts
- BagText.text = if(count(Inventory) > 0, "Bag: {join(Inventory, ", ")}", "Bag: empty")

## TakeLanternBtn clicked
### Inventory contains "Lantern"
- BagText.text = "You already have the Lantern."
### Else
- Add "Lantern" to Inventory
- BagText.text = "Bag: {join(Inventory, ", ")}"
- TakeLanternBtn.text = "Lantern packed ✓"

## CreekBtn clicked
- Go to Creek

## RidgeBtn clicked
- Go to Ridge

# Screen Creek
- Title: text "The Misty Creek"; x: 24; y: 24; width: 540; height: 36; colour: "#f8fafc"
- RestartBtn: button "Restart"; x: 648; y: 22; width: 128; height: 38; colour: "#334155"
- Story: text "Stepping stones cross the creek toward an old ranger cabin, while a narrow side track climbs up toward the ridge. A waterproof trail map sits on a dry log."; x: 24; y: 88; width: 752; height: 120; colour: "#e2e8f0"
- TakeMapBtn: button "Pick up the trail map"; x: 24; y: 236; width: 240; height: 48; colour: "#2fa36b"
- CabinBtn: button "Cross to the cabin →"; x: 24; y: 306; width: 360; height: 52; colour: "#2563eb"
- UpRidgeBtn: button "Climb up to the ridge →"; x: 404; y: 306; width: 372; height: 52; colour: "#7c3aed"
- BagText: text ""; x: 24; y: 396; width: 752; height: 32; colour: "#94a3b8"

## Screen starts
- BagText.text = if(count(Inventory) > 0, "Bag: {join(Inventory, ", ")}", "Bag: empty")

## TakeMapBtn clicked
### Inventory contains "Map"
- BagText.text = "You already have the Map."
### Else
- Add "Map" to Inventory
- BagText.text = "Bag: {join(Inventory, ", ")}"
- TakeMapBtn.text = "Map packed ✓"

## CabinBtn clicked
- Go to Cabin

## UpRidgeBtn clicked
- Go to Ridge

# Screen Ridge
- Title: text "The Rocky Ridge"; x: 24; y: 24; width: 540; height: 36; colour: "#f8fafc"
- RestartBtn: button "Restart"; x: 648; y: 22; width: 128; height: 38; colour: "#334155"
- Story: text "From the ridge you spot the lookout tower glowing across the valley. The shortcut down is steep and shadowed, or you can head down to the ranger cabin."; x: 24; y: 88; width: 752; height: 120; colour: "#e2e8f0"
- ShortcutBtn: button "Take the shadowed shortcut →"; x: 24; y: 260; width: 360; height: 52; colour: "#2fa36b"
- CabinBtn: button "Head down to the cabin →"; x: 404; y: 260; width: 372; height: 52; colour: "#2563eb"
- BagText: text ""; x: 24; y: 348; width: 752; height: 32; colour: "#94a3b8"

## Screen starts
- BagText.text = if(count(Inventory) > 0, "Bag: {join(Inventory, ", ")}", "Bag: empty")

## ShortcutBtn clicked
### Inventory contains "Lantern"
- ending = "With your lantern lighting every step, you reach the lookout tower before nightfall!"
- Go to Ending
### Else
- ending = "Without a lantern the shortcut is too dark — you wait safely at the ridge until the ranger's torch appears."
- Go to Ending

## CabinBtn clicked
- Go to Cabin

# Screen Cabin
- Title: text "The Ranger Cabin"; x: 24; y: 24; width: 540; height: 36; colour: "#f8fafc"
- RestartBtn: button "Restart"; x: 648; y: 22; width: 128; height: 38; colour: "#334155"
- Story: text "The cabin porch is warm and dry, with a radio and a trail board. From here you can either radio the lookout or follow the main fire trail home."; x: 24; y: 88; width: 752; height: 120; colour: "#e2e8f0"
- RadioBtn: button "Use the trail map & radio →"; x: 24; y: 260; width: 360; height: 52; colour: "#2fa36b"
- TrailBtn: button "Walk the main fire trail →"; x: 404; y: 260; width: 372; height: 52; colour: "#f59e0b"
- BagText: text ""; x: 24; y: 348; width: 752; height: 32; colour: "#94a3b8"

## Screen starts
- BagText.text = if(count(Inventory) > 0, "Bag: {join(Inventory, ", ")}", "Bag: empty")

## RadioBtn clicked
### Inventory contains "Map"
- ending = "You read the exact grid coordinates from your trail map — the lookout guides you straight to the summit!"
- Go to Ending
### Else
- ending = "You check in on the radio and share hot cocoa on the porch until the shuttle arrives."
- Go to Ending

## TrailBtn clicked
- ending = "You stroll calmly back along the wide fire trail under the first stars."
- Go to Ending

# Screen Ending
- Title: text "Journey Complete"; x: 24; y: 24; width: 540; height: 36; colour: "#3ddc97"
- RestartBtn: button "Play again"; x: 24; y: 270; width: 260; height: 52; colour: "#2563eb"
- Outcome: text ""; x: 24; y: 96; width: 752; height: 120; colour: "#f8fafc"
- BagText: text ""; x: 24; y: 224; width: 752; height: 32; colour: "#94a3b8"

## Screen starts
- Outcome.text = ending
- BagText.text = if(count(Inventory) > 0, "Items carried: {join(Inventory, ", ")}", "Items carried: none")
`,
};
