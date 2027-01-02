// Rental Condition Record: each room's notes and photos when someone moves in, and the same again when they move out, printed as one
// report. It records what people saw. It never says what's fair wear, who should pay or what happens to a bond.
// Photos are files (Import pictures), so there's room for plenty, and a saved copy has them in it (src/backup-files.js).
// To suit other work, such as a hire car or a hall, change the table usual (what each kind of room starts with). The pictures are drawn, not real rooms.
const PICTURES = {
  carpetIn: 'data:image/webp;base64,UklGRmQFAABXRUJQVlA4WAoAAAAgAAAA3wEAZwEASUNDUMgBAAAAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADZWUDggdgMAAJBHAJ0BKuABaAE+tVqjT6cmI6MiU+iI4BaJaW7//73+BF//zg+uREH8zIJJ/4xH/AMKbcfzWlUf8cEVmAIPV9/1mYrX3/WZixbZQM2SLllAzZIuWUDNki5ZQM2SLllAzZIuWR4v/Wj+G7UD0hzEuq/DdqB6Q5iXVfhu1A9IcxLqvw3agedeTFQjfAlEIsQz+SiEWIZ/JRCLEM/kohFiGfyUQixDP5KII0PzETOXekpMvy1HAhy70lJl+Wo4EOXekpJAGoS9W4oZ1Dm+L74dqfF98O1Pi+bChZdQp8X3w7U+L74dqfF98O1PhZAVKBnHfqlAzjv1SgZx36pNoj0fHRln31SgZx36pQM479UoGbpziUCSO/VKBnHfqlAzjv1SgZx3z04Zx36pQM47yNfDO0H57Bn0Nmm8Ljg0coxT3Py6wnxffDrPCJ4O1Pi++HanxYC8EqkNJeyryIdwtinzztxylSJHfnHDNAzjv1SgZuZJHJJpEJqxNZK6q08ljGrjOO+f0DOO/VKBnG6PO5KBwCXv/9GJopXYvjxoAGtosK7knfqk2iPR8dGWffVKBnHbdUpYchvYINfw1DCJ0p+8whouu8jBT6z76m/KcM479UoGcd+pkD2fUb8X3wyR8X3w7U+L74poIvv0VxnHfpgSJHfqlAzjv1SgZx36pQM43zK9UoGcd+qUDOO/VKBnHfqk5hHfqlAzjv1SgZx36pQM479MCRI79UoGcd+qUDOO/VKBnG+ZXqlAzjv1SgZx36pQM479UkwAAP7/t0gJfR59D4O+VAhiNBYKF7hgrw5MSCVEFD0R8sVbQD4f/SXS5DfkFSLfuN1r3q1kIBtrn60SRJEkSRJCGDqqnNArPdTQD4CBBnzLuEjYHQnmDFAKvz1oB4wV73koeSuCmosG9hUS8W/YKRR2Kl+SQLbB2DpWltpviWU0kbFGYnrcoQjt30Et5xxcCH3o8w23WpQ9iqv52QDiY5Cb8uGNgaAeM2ZOMbIOoRYtoFwq7rK5/O5sOTtAHoMxFXaAeMa43NbgnadQx7yiHzu4LcKJJnv8bNX4HMf2fNCR57slakIO9XDFqglvGdyukN7bjjVUsoJyaSF66yIXS/TTQDxgANijpaAeMC3DcEtAPh7PmRPi3N/SNAPGDs+fWgHjAtw3BLQD4ez5kULa+d0gAAA=',
  carpetOut: 'data:image/webp;base64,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',
  wallIn: 'data:image/webp;base64,UklGRooEAABXRUJQVlA4WAoAAAAgAAAA3wEAZwEASUNDUMgBAAAAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADZWUDggnAIAANA5AJ0BKuABaAE+tVqqTyclpCIj1ohY4BaJaW7hdrERPe+ZgMfCL3RiA64dOLUy61c7eFE7HY7HYzTh042ptTam1NpiJYXyfCCwi90YgOuHTjaYiWF8nwip4OnG1NqbU2pr4xE1Nph8BYCwFgLAWAsA83AkReqwPPCL3RiA64dOLZkbDPxHjG5nhF7oxAdcOCnPoz8R94dcOnG1NqbU2mIlhfJ8ILCL3RiA64dONpiJYXyfCCwi90YgOuHTjaYg0itbgyQeVnGvhsM/J+T8n5PyfiPdg0RRHNG3yHFshWAsBYCwFgLAVeKshTgdL6m1NqbU2ptTaYiQQHWsGwz8n5Pyfk/J+I/A3PyYsKkS90YgOuHTjXxiJqbTD4CwFgLAWAsBYB5uBIi9VZbZONqbU2ptTaYiWF8nwgqfYjEa2ClPlHwx8MfC6gqlq//JtS0AQcjogvlmX+AAo+jRlDZ2h8a3rqTMt66kzLeupMy3rqTMt66MZsHKNUlMT6Gzza8G077+StuKpggKry9bL8lFQXqXl5etl+SioL1Ly8vWy/JRUF6l5eXrZfkoqC9HpPCL3RiA64dONqbU2ptTam1NqbU2ptTam1NqbU2ptTam1NqbU2ptTalgAAD+/3qP5St5bP96vgGwpZHP529k/0fqp3xp69zoi8P1gikcIX9xst1UBS1xst1UBS1xst1UBS1uAn71m3ADT2Ftx+gP8UG01BzSnkCwucXnOUxInLWGlHnj5FkNi6yGECvIlpAhmAhughughughuzHnMV4rUWf5zspZFIQqNfCT6V7aZA3bNKDDKJOJso12f8O9Lc4uf6tt7N0Vx+OyMZFjIsZFjIsZFjIsZFjIsZFjXuRGFOsa9yIwpdTp6YAS8IAAAAAA',
  wallOut: 'data:image/webp;base64,UklGRjIFAABXRUJQVlA4WAoAAAAgAAAA3wEAZwEASUNDUMgBAAAAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADZWUDggRAMAAFA9AJ0BKuABaAE+tVqoTyclJCIjkHiY4BaJaW7hdfHG79VWMp/AuaUGuOsY+0RWPtEUI2AYYFAytM7Yqea4fESU0ntEVj7RA4vGk9hhL38h09/IdPfyE/MlY+wxy46xj7RFY+0RV0jYn8hKObeHuxj7RFY+0CoN2MfDbpcdYx9oisfaIoXp9ntAG57RFY+0RWPtEUL0+z2gEKkppPApoSaZwp10faIrG0z/tET+x4iSbXm0nGm0j17BX5iHT38hPzJWPsMcuOsY0ZtQDlSAmMOaWCntPBr7RFXSBtIgSMG3vXId+ZPaInz3Cn2NlDM/rG/IdPeg5VF0xHJdYMET/U1Y+0RfU+IkppLTQlaIn9jxElNJ7RFY+0QOLxpPYY5cdYx9oisfaIq6RsT+QlHNvD3Yx9oisfaBUG7GPht0uOsY+0RWPtEUL0+z2gDc9oisfaIrH2iKF6fZ7QCFLtiMSNhFNbf4/S5GwiFS9aXFOnv1LOLLDMtwnXvFLBxQreP4dh2HYdh2HYdh2HYdh2HYdh2HYdedSoVsHPYJdZ39z3D8DbfrM3hMSIps2Ay2pXBDpnUrgh0zqVwQ6Z1K4IdMi1cEOmdSuCHTJUz2iKx9oisfaIrH2iKx9oisfaIrH2iKx9oisfaIrH2iKx9oisfaIrH2fwAA/v84a9MukORy3FXvcqE3v7a+Q74vys88N8jAEcBCCBHARYwvIRDiFH6k/+1oE6U+602Kee7lAfEXrcSvaEWpWesp/e+gid7sXFl+f9MoLkgpA3UYkqNeqJUeNQBhNVUiafWxbcat5x1WEaV72QgM3Pkh4qmFhOjtPNPVCkuZcOT5DEuxXkHbWEwdC9gGu9dD0qrLADjUk2TSKzsy7XoCVYkbEMqlwUepV+arDZAIGfkfvDRnqynwqaiQjXCQqaDTBjuRegcM6g315C0WOPc2YHjMIKMfTexzIGkyp3+fpXmq/0DvhZQiGRJARYwvIRExUgi9Y/QF+9G/0y9bR+H/uwJ59ICAgICAgICAgICAgHOHaOJWZKsTwXPz/pbi1IX/XqlrlJv6tJpF5dv781WqeWpD5akPlrJi1dLo7XoENO2Xc28934kScAOCEAAAAAAA',
};

export default {
  id: 'rental-condition',
  title: 'Rental Condition Record',
  tier: 'work',
  blurb: 'Go room by room when you move in, with notes and photos. Do it again when you move out, and print both side by side as one report.',
  tags: ['Photos', 'Form', 'Print', 'Backup', 'Phone'],
  pictures: PICTURES,
  text: `# App Rental Condition Record

- event text: 3
- size: phone
- undo after removing: on
- extension export
- uploaded picture carpetIn
- uploaded picture carpetOut
- uploaded picture wallIn
- uploaded picture wallOut
- variable stage = "Move-out" (remembered)
- variable address = "4 Example Street" (remembered)
- variable renter = "Sam Example" (remembered)
- variable owner = "Example Realty" (remembered)
- variable movedIn = "2026-02-03" (remembered)
- variable movedOut = "2027-01-29" (remembered)
- variable openRoom = ""
- variable place = -1
- variable roomTab = "Notes"
- computed toLook = sum(things, if(stage == "Move-in", "inBlank", "outBlank"))

- table usual: kind, thing (remembered)

  | kind | thing |
  |---|---|
  | Every room | Walls and ceiling |
  | Every room | Floor |
  | Every room | Doors, windows and blinds |
  | Every room | Lights and power points |
  | Kitchen | Oven and cooktop |
  | Kitchen | Sink, taps and benches |
  | Kitchen | Cupboards and drawers |
  | Bathroom | Shower and bath |
  | Bathroom | Toilet |
  | Bathroom | Basin, taps and mirror |
  | Laundry | Tub and taps |
  | Outside | Garden and lawn |
  | Outside | Fences and gates |
  | Outside | Paths, balcony or garage |

- table rooms: room, left (computed), pictures (computed) (remembered)
  - computed left = sum(filter(things, "room", room), if(stage == "Move-in", "inBlank", "outBlank"))
  - computed pictures = count(filter(photos, "room", room))

  | room |
  |---|
  | Bedroom |
  | Kitchen |

- table things: room, thing, inState, inNotes, outState, outNotes, spot (computed), inBlank (computed), outBlank (computed), atIn (computed), atOut (computed) (remembered)
  - computed spot = "{room}: {thing}"
  - computed inBlank = if(inState == "" or inState == "Not looked at yet", 1, 0)
  - computed outBlank = if(outState == "" or outState == "Not looked at yet", 1, 0)
  - computed atIn = "{if(inBlank == 1, "Not recorded", inState)}{if(inNotes == "", "", ". {inNotes}")}"
  - computed atOut = "{if(outBlank == 1, "Not recorded", outState)}{if(outNotes == "", "", ". {outNotes}")}"

  | room | thing | inState | inNotes | outState | outNotes |
  |---|---|---|---|---|---|
  | Bedroom | Walls and ceiling | Clean and undamaged |  | Marked or damaged | Small dent beside the door. |
  | Bedroom | Floor | Marked or damaged | Brown stain on the carpet, near the window. | Marked or damaged | The same stain. |
  | Bedroom | Lights and power points | Clean and undamaged |  | Clean and undamaged |  |
  | Kitchen | Oven and cooktop | Not clean | Grease inside the oven door. | Clean and undamaged |  |
  | Kitchen | Sink, taps and benches | Clean and undamaged |  | Not looked at yet |  |

- table photos: room, about, inPhoto (picture), inOn, outPhoto (picture), outOn (remembered)

  | room | about | inPhoto | inOn | outPhoto | outOn |
  |---|---|---|---|---|---|
  | Bedroom | Stain near the window | carpetIn | 2026-02-03 | carpetOut | 2027-01-29 |
  | Bedroom | Wall beside the door | wallIn | 2026-02-03 | wallOut | 2027-01-29 |

- table incoming: photo (picture)

# Function IsRoom(name)

- found = false
## For each row in rooms where row.room == name
- found = true
## Always
- Return found

// A move-in photo can’t be removed while recording the move-out.
# Function ShowPhoto()

- place = KeepButton.SavesForm.place
- Hide InTitle
- Hide InImage
- Hide OutTitle
- Hide OutImage
- Hide MatchButton
- Hide OffButton
- Hide DropButton
### place >= 0
#### photos[place].inPhoto != ""
- InTitle.text = "Move-in, {asDate(photos[place].inOn)}"
- InImage.picture = photos[place].inPhoto
- Show InTitle
- Show InImage
#### photos[place].outPhoto != ""
- OutTitle.text = "Move-out, {asDate(photos[place].outOn)}"
- OutImage.picture = photos[place].outPhoto
- Show OutTitle
- Show OutImage
#### stage == "Move-out" and photos[place].inPhoto != "" and photos[place].outPhoto == ""
- Show MatchButton
#### stage == "Move-out" and photos[place].inPhoto != "" and photos[place].outPhoto != ""
- Show OffButton
#### stage == "Move-in" or photos[place].inPhoto == ""
- Show DropButton

# Screen Rooms

- MainMenu: menu; x: 0; y: 0; width: 390; height: 48; screens: "Rooms, Report, About"; every screen: yes
- TitleText: text "{if(address == "", "Your rooms", address)}"; style: heading; x: 20; y: 58; width: 350; height: 34
- StagePicker: dropdown; label: "What are you recording?"; options: "Move-in, Move-out"; x: 20; y: 98; width: 350; height: 66
- CountText: text "{if(count(rooms) == 0, "Add your first room to start.", "{toLook} {if(toLook == 1, "thing", "things")} still to look at.")}"; style: caption; x: 20; y: 172; width: 350; height: 24
- AddRoomButton: button "+ Add a room"; x: 20; y: 202; width: 350; height: 48
- RoomCards: cards; x: 20; y: 262; width: 350; height: 420; lists: rooms; layout: "stack"
- CardRoom: text "{row.room}"; x: 10; y: 8; width: 296; height: 28; in: RoomCards
- CardLeft: text "{if(row.left == 0, "All looked at", "{row.left} still to look at")}  ·  {row.pictures} {if(row.pictures == 1, "photo", "photos")}"; style: caption; x: 10; y: 38; width: 296; height: 22; in: RoomCards

## Screen starts
- StagePicker.value = stage

## StagePicker changed
- stage = StagePicker.value

## AddRoomButton clicked
- Go to NewRoom

## RoomCards.item clicked
- openRoom = RoomCards.clickedItem.room
- roomTab = "Notes"
- Go to Room

# Screen NewRoom

- NewRoomTitle: text "Add a room"; style: heading; x: 20; y: 58; width: 350; height: 34
- KindPicker: dropdown; label: "What kind of room is it?"; options: "Bedroom, Living room, Kitchen, Bathroom, Laundry, Hallway, Outside, Other"; x: 20; y: 102; width: 350; height: 66
- RoomInput: text input; label: "What do you call it?"; x: 20; y: 178; width: 350; height: 66
  - behaviour MustBeFilledIn
- KindHelp: text "It starts with the usual things to look at. You can add more, or remove any."; style: caption; x: 20; y: 250; width: 350; height: 44
- MakeRoomButton: button "Add this room"; x: 20; y: 304; width: 350; height: 48
  - behaviour ChecksForm; within: screen

## Screen starts
- RoomInput.text = KindPicker.value

## KindPicker changed
- RoomInput.text = KindPicker.value

## MakeRoomButton clicked
### MakeRoomButton.ChecksForm.passed == true
#### IsRoom(RoomInput.text) == true
- Toast "You have a room called that. Try a name such as {RoomInput.text} 2."
#### Else
- openRoom = RoomInput.text
- roomTab = "Notes"
- Add row to rooms: room = openRoom
##### For each row in usual where row.kind == "Every room" and KindPicker.value != "Outside"
- Add row to things: room = openRoom, thing = row.thing, inState = "Not looked at yet", outState = "Not looked at yet"
##### For each row in usual where row.kind == KindPicker.value
- Add row to things: room = openRoom, thing = row.thing, inState = "Not looked at yet", outState = "Not looked at yet"
##### Always
- Go to Room

# Screen Room

- RoomTitle: text "{openRoom}"; style: heading; x: 20; y: 58; width: 250; height: 34
- RoomStage: text "{stage}"; style: caption; x: 20; y: 92; width: 250; height: 22
- ChangeRoomButton: button "Change"; x: 280; y: 62; width: 90; height: 44; colour: "#5a6478"
- RoomTabs: tabs; x: 20; y: 120; width: 350; height: 560; tabs: "Notes, Photos"; layout: "free"
- AddThingButton: button "+ Add something else"; x: 10; y: 10; width: 330; height: 46; in: RoomTabs; tab: "Notes"
  - behaviour OpensForm; screen: Thing
- ThingCards: cards; x: 10; y: 66; width: 330; height: 434; in: RoomTabs; tab: "Notes"; lists: things where row.room == openRoom; layout: "stack"
  - behaviour OpensForm; screen: Thing
- CardThing: text "{row.thing}"; x: 10; y: 6; width: 276; height: 26; in: ThingCards
- CardState: text "{if(stage == "Move-in", row.atIn, "At move-in: {row.atIn}\\nNow: {row.atOut}")}"; style: caption; x: 10; y: 34; width: 276; height: 62; in: ThingCards
- GoodButton: button "Clean and undamaged"; x: 10; y: 100; width: 276; height: 44; colour: "#1f7a4d"; in: ThingCards; hidden: if(stage == "Move-in", row.inBlank, row.outBlank) == 0
- AddPhotosButton: button "+ Add photos"; x: 10; y: 10; width: 330; height: 46; in: RoomTabs; tab: "Photos"
- PhotoHelp: text "{if(stage == "Move-in", "Take a wide one of the whole room, then close ones of any marks.", "Tap a move-in photo to put the same spot beside it.")}"; style: caption; x: 10; y: 62; width: 330; height: 40; in: RoomTabs; tab: "Photos"
- PhotoCards: cards; x: 10; y: 108; width: 330; height: 392; in: RoomTabs; tab: "Photos"; lists: photos where row.room == openRoom; layout: "stack"
  - behaviour OpensForm; screen: Photo
- CardIn: image; picture: row.inPhoto; x: 10; y: 8; width: 133; height: 100; in: PhotoCards; hidden: row.inPhoto == ""
- CardOut: image; picture: row.outPhoto; x: 153; y: 8; width: 133; height: 100; in: PhotoCards; hidden: row.outPhoto == ""
- CardAbout: text "{if(row.about == "", "Tap to say what it shows", row.about)}"; x: 10; y: 114; width: 276; height: 26; in: PhotoCards
- CardWhen: text "{if(row.inOn == "", "No move-in photo", "In {asDate(row.inOn, "short")}")}  ·  {if(row.outOn == "", "No move-out photo", "Out {asDate(row.outOn, "short")}")}"; style: caption; x: 10; y: 142; width: 276; height: 22; in: PhotoCards

// Back from a photo, it’s still on Photos.
## Screen starts
- RoomTabs.value = roomTab

## ThingCards.item clicked
- roomTab = "Notes"

## AddThingButton clicked
- roomTab = "Notes"

## PhotoCards.item clicked
- roomTab = "Photos"

// One tap for the usual answer. Anything else is on the thing's own screen.
## GoodButton clicked
### stage == "Move-in"
- things[GoodButton.index].inState = "Clean and undamaged"
### Else
- things[GoodButton.index].outState = "Clean and undamaged"

## ChangeRoomButton clicked
- Go to ChangeRoom

## AddPhotosButton clicked
- Clear incoming
- Import pictures to incoming

// Chosen photos land in incoming first, then go in photos for moving in or moving out.
## incoming imported
### For each row in incoming
#### stage == "Move-in"
- Add row to photos: room = openRoom, inPhoto = row.photo, inOn = today()
#### Else
- Add row to photos: room = openRoom, outPhoto = row.photo, outOn = today()
### Always
- Clear incoming

# Screen ChangeRoom

- NameInput: text input; label: "What do you call this room?"; x: 20; y: 60; width: 350; height: 66
  - behaviour MustBeFilledIn
- RenameButton: button "Save"; x: 20; y: 142; width: 350; height: 48
  - behaviour ChecksForm; within: screen
- DropRoomButton: button "Remove this room"; x: 20; y: 200; width: 350; height: 44; colour: "#8a2f2f"

## Screen starts
- NameInput.text = openRoom

// Its notes and photos go by the room's name, so they change with it.
## RenameButton clicked
### RenameButton.ChecksForm.passed == true
#### NameInput.text != openRoom and IsRoom(NameInput.text) == true
- Toast "You have a room called that."
#### Else
##### For each row in things where row.room == openRoom
- things[index].room = NameInput.text
##### For each row in photos where row.room == openRoom
- photos[index].room = NameInput.text
##### For each row in rooms where row.room == openRoom
- rooms[index].room = NameInput.text
##### Always
- openRoom = NameInput.text
- Go to Room

## DropRoomButton clicked
- Confirm "room": message = "Remove {openRoom}, with its notes and photos?"

## Dialog "room" confirmed
- Remove rows from things where row.room == openRoom
- Remove rows from photos where row.room == openRoom
- Remove rows from rooms where row.room == openRoom
- Go to Rooms

# Screen Thing

- height: 760
- ThingPart: container; x: 10; y: 56; width: 370; height: 690; layout: "column"; gap: 10; padding: 10; border: no
- ThingInput: text input; label: "What is it?"; width: 350; height: 66; in: ThingPart; savesTo: "things.thing"
  - behaviour MustBeFilledIn
- WasText: text ""; width: 350; height: 26; in: ThingPart; colour: "#1f5f8b"; hidden: yes
- InPicker: dropdown; label: "How is it at move-in?"; options: "Not looked at yet, Clean and undamaged, Not clean, Marked or damaged, Doesn’t work, Not here"; width: 350; height: 66; in: ThingPart; savesTo: "things.inState"
- InInput: text input; label: "What can you see, and where?"; takes: "long"; width: 350; height: 130; in: ThingPart; savesTo: "things.inNotes"
- OutPicker: dropdown; label: "How is it at move-out?"; options: "Not looked at yet, Clean and undamaged, Not clean, Marked or damaged, Doesn’t work, Not here"; width: 350; height: 66; in: ThingPart; savesTo: "things.outState"
- OutInput: text input; label: "What can you see now, and where?"; takes: "long"; width: 350; height: 130; in: ThingPart; savesTo: "things.outNotes"
- SaveButton: button "Save"; width: 350; height: 48; in: ThingPart
  - behaviour ChecksForm; within: screen
  - behaviour SavesForm; table: things; then: Room
- RemoveButton: button "Remove it from the list"; width: 350; height: 44; colour: "#8a2f2f"; in: ThingPart
  - behaviour RemovesRow; table: things; then: Room

// At move-out, what was written at move-in can be read and not changed.
## Screen starts
### stage == "Move-in"
- Hide WasText
- Show InPicker
- Show InInput
- Hide OutPicker
- Hide OutInput
### Else
- Show WasText
- Hide InPicker
- Hide InInput
- Show OutPicker
- Show OutInput
- WasText.text = "At move-in: {if(SaveButton.SavesForm.isNew, "Not recorded", things[SaveButton.SavesForm.place].atIn)}"

## SaveButton.SavesForm saved
- things[SaveButton.SavesForm.place].room = openRoom

# Screen Photo

- height: 860
- PhotoPart: container; x: 10; y: 56; width: 370; height: 800; layout: "column"; gap: 10; padding: 10; border: no
- AboutInput: text input; label: "What does it show?"; width: 350; height: 66; in: PhotoPart; savesTo: "photos.about"
- InTitle: text ""; style: caption; width: 350; height: 22; in: PhotoPart
- InImage: image; width: 350; height: 200; in: PhotoPart
- OutTitle: text ""; style: caption; width: 350; height: 22; in: PhotoPart
- OutImage: image; width: 350; height: 200; in: PhotoPart
- MatchButton: button "Add the move-out photo"; width: 350; height: 46; colour: "#1f7a4d"; in: PhotoPart
- KeepButton: button "Save"; width: 350; height: 48; in: PhotoPart
  - behaviour SavesForm; table: photos; then: Room; adds: no
- OffButton: button "Take the move-out photo off"; width: 350; height: 44; colour: "#8a2f2f"; in: PhotoPart
- DropButton: button "Remove this photo"; width: 350; height: 44; colour: "#8a2f2f"; in: PhotoPart
  - behaviour RemovesRow; table: photos; then: Room

## Screen starts
- ShowPhoto()

## MatchButton clicked
- Clear incoming
- Import pictures to incoming

// One goes beside the move-in photo. Any more that were chosen get a place of their own.
## incoming imported
- photos[place].outPhoto = incoming[0].photo
- photos[place].outOn = today()
### For each row in incoming where index > 0
- Add row to photos: room = openRoom, about = photos[place].about, outPhoto = row.photo, outOn = today()
### Always
- Clear incoming
- ShowPhoto()

## OffButton clicked
- photos[place].outPhoto = ""
- photos[place].outOn = ""
- ShowPhoto()

# Screen Report

- height: 1010
- AddressInput: text input; label: "Address"; x: 20; y: 60; width: 350; height: 66
- RenterInput: text input; label: "Who rents it?"; x: 20; y: 136; width: 350; height: 66
- OwnerInput: text input; label: "Agent or owner"; x: 20; y: 212; width: 350; height: 66
- InDateInput: text input; label: "Moved in"; takes: "date"; x: 20; y: 288; width: 170; height: 66
- OutDateInput: text input; label: "Moved out"; takes: "date"; x: 200; y: 288; width: 170; height: 66
- PrintInButton: button "Print the move-in record"; x: 20; y: 370; width: 350; height: 48
- PrintBothButton: button "Print move-in and move-out"; x: 20; y: 428; width: 350; height: 48
- PrintHelp: text "To keep it as a file, choose Save as PDF when it prints. Send it to the other person too, so you both have the same record."; style: caption; x: 20; y: 482; width: 350; height: 64
- BackupButton: button "Save a copy"; x: 20; y: 560; width: 170; height: 46; colour: "#5a6478"
- RestoreButton: button "Open a copy"; x: 200; y: 560; width: 170; height: 46; colour: "#5a6478"
- BackupText: text "A copy is a file with your notes and photos in it. Save one as soon as you’ve moved in, and keep it somewhere safe until you move out."; style: caption; x: 20; y: 612; width: 350; height: 64
- ClearButton: button "Clear the example and start mine"; x: 20; y: 690; width: 350; height: 46; colour: "#8a2f2f"
- ReportPage: container; x: 20; y: 750; width: 350; height: 240; layout: "column"; gap: 10; padding: 10; border: no; hidden: yes
  - behaviour PrintedPage; title: "Rental condition record"; date: "Printed {asDate(today())}"; from: "{address}"; note: "This is a record of what people saw and photographed. It doesn’t say who is responsible for anything."
- RenterText: text "Rented by: {renter}"; width: 330; height: 24; in: ReportPage
- OwnerText: text "Agent or owner: {owner}"; width: 330; height: 24; in: ReportPage
- DatesText: text "{if(movedIn == "", "", "Moved in: {asDate(movedIn)}")}{if(movedOut == "" or InTable.visible == true, "", "  ·  Moved out: {asDate(movedOut)}")}"; width: 330; height: 24; in: ReportPage
- NotesTitle: text "Room by room"; style: heading; width: 330; height: 30; in: ReportPage
- InTable: table; width: 330; height: 200; in: ReportPage; lists: things; columns: "spot, atIn"; headings: "spot: Where, atIn: At move-in"
- BothTable: table; width: 330; height: 200; in: ReportPage; lists: things; columns: "spot, atIn, atOut"; headings: "spot: Where, atIn: At move-in, atOut: At move-out"
- PhotosTitle: text "Photos"; style: heading; width: 330; height: 30; in: ReportPage
- InPhotos: cards; width: 330; height: 200; in: ReportPage; lists: photos where row.inPhoto != ""; cols: 2
- InPhotoWords: text "{row.room}{if(row.about == "", "", ": {row.about}")}"; x: 8; y: 8; width: 130; height: 24; in: InPhotos
- InPhotoDate: text "{asDate(row.inOn)}"; style: caption; x: 8; y: 34; width: 130; height: 20; in: InPhotos
- InPhoto: image; picture: row.inPhoto; x: 8; y: 58; width: 130; height: 90; in: InPhotos
- BothPhotos: cards; width: 330; height: 200; in: ReportPage; lists: photos; layout: "stack"
- BothWords: text "{row.room}{if(row.about == "", "", ": {row.about}")}"; x: 8; y: 8; width: 280; height: 24; in: BothPhotos
- BothInDate: text "{if(row.inPhoto == "", "No move-in photo", "Move-in, {asDate(row.inOn)}")}"; style: caption; x: 8; y: 34; width: 136; height: 20; in: BothPhotos
- BothIn: image; picture: row.inPhoto; x: 8; y: 58; width: 136; height: 90; in: BothPhotos; hidden: row.inPhoto == ""
- BothOutDate: text "{if(row.outPhoto == "", "No move-out photo", "Move-out, {asDate(row.outOn)}")}"; style: caption; x: 152; y: 34; width: 136; height: 20; in: BothPhotos
- BothOut: image; picture: row.outPhoto; x: 152; y: 58; width: 136; height: 90; in: BothPhotos; hidden: row.outPhoto == ""
- SignTitle: text "Signed"; style: heading; width: 330; height: 30; in: ReportPage
- SignRow: container; width: 330; height: 150; layout: "free"; padding: 0; border: no; in: ReportPage
- RenterSign: text input; label: "Renter"; x: 0; y: 0; width: 210; height: 66; in: SignRow
- RenterSignDate: text input; label: "Date"; x: 220; y: 0; width: 110; height: 66; in: SignRow
- OwnerSign: text input; label: "Agent or owner"; x: 0; y: 76; width: 210; height: 66; in: SignRow
- OwnerSignDate: text input; label: "Date"; x: 220; y: 76; width: 110; height: 66; in: SignRow

## Screen starts
- AddressInput.text = address
- RenterInput.text = renter
- OwnerInput.text = owner
- InDateInput.text = movedIn
- OutDateInput.text = movedOut

## AddressInput.text changed
- address = AddressInput.text

## RenterInput.text changed
- renter = RenterInput.text

## OwnerInput.text changed
- owner = OwnerInput.text

## InDateInput.text changed
- movedIn = InDateInput.text

## OutDateInput.text changed
- movedOut = OutDateInput.text

## PrintInButton clicked
- Sort things by room
- Sort photos by room
- Show InTable
- Hide BothTable
- Show InPhotos
- Hide BothPhotos
- Print ReportPage

## PrintBothButton clicked
- Sort things by room
- Sort photos by room
- Hide InTable
- Show BothTable
- Hide InPhotos
- Show BothPhotos
- Print ReportPage

## BackupButton clicked
- Export backup

## RestoreButton clicked
- Import backup

## Backup restored
- Go to Rooms

## ClearButton clicked
- Confirm "clear": message = "Remove every room, note and photo?"

## Dialog "clear" confirmed
- Clear rooms
- Clear things
- Clear photos
- stage = "Move-in"
- address = ""
- renter = ""
- owner = ""
- movedIn = ""
- movedOut = ""
- Go to Rooms

# Screen About

- AboutText: formatted text; x: 20; y: 60; width: 350; height: 620

  ~~~
  # About this app
  It keeps what each room was like when you moved in and when you moved out, and prints both as one report.

  ## How to use it
  1. Under **Report**, clear the example and add your address.
  2. Add each room. Write what you see, and add photos.
  3. Print the move-in record, and save a copy.
  4. When you leave, choose **Move-out** and go through the rooms again.

  ## It doesn’t
  - say what’s fair wear and tear, or who pays
  - take the place of your state or territory’s own condition report form
  - send anything to anyone

  A tenants’ advice service can help if you don’t agree with someone.

  ## Where it’s kept
  Only in this browser, on this device. Some browsers clear it if you don’t open the app for a while, so **save a copy**. Keep your original photos too, as they show when they were taken.

  > The example is made up, and its pictures are drawings.
  ~~~
`,
};
