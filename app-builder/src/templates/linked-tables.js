export default {
  id: 'linked-tables',
  title: 'Playlist & Track Manager (Linked Tables)',
  tier: 'data',
  blurb: 'Two linked tables (Playlists and Tracks) with live filtering, Sound playback, and Nested JSON view in the sidebar.',
  tags: ['Linked tables', 'Container', 'Filter', 'Sound', 'Dark'],
  text: `# App Playlist Manager

- event text: 3
- size: wide
- theme: dark
- variable currentList = "All"
- table Playlists: name, mood

  | name | mood |
  |---|---|
  | Focus | Quiet study |
  | Upbeat | High energy |
  | Chill | Relaxed |

- table Tracks: title, artist, playlist (links to Playlists), sound (sound)

  | title | artist | playlist | sound |
  |---|---|---|---|
  | Soft Horizon | Studio A | Focus | calm |
  | Music Box Lullaby | Studio B | Focus | sleepy |
  | Morning Bounce | Synth Crew | Upbeat | upbeat |
  | Four on the Floor | Drum Lab | Upbeat | beat |
  | Silver Chime | Bell Works | Chill | chime |
  | Victory Fanfare | Brass Co | Chill | win |

# Screen Manager
- HeaderRow: container; x: 24; y: 16; width: 1152; height: 38; layout: "row"; gap: 16; padding: 0; align: center; border: no
- Title: text "Playlist Manager"; width: 320; height: 36; colour: "#f8fafc"; in: HeaderRow
- NowPlaying: text "Select a playlist on the left, then click a track to play it."; width: 816; height: 30; colour: "#3ddc97"; in: HeaderRow; fill: yes
- MainRow: container; x: 24; y: 68; width: 1152; height: 494; layout: "row"; gap: 24; padding: 0; border: no
- PlCol: container; width: 356; height: 494; layout: "column"; gap: 12; padding: 0; border: no; in: MainRow
- PlHeadRow: container; width: 356; height: 34; layout: "row"; gap: 10; padding: 0; align: center; border: no; in: PlCol
- PlHead: text "Playlists"; width: 190; height: 28; colour: "#94a3b8"; in: PlHeadRow; fill: yes
- ShowAllBtn: button "Show all tracks"; width: 152; height: 34; colour: "#334155"; in: PlHeadRow
- PlTable: table; width: 356; height: 380; shows: Playlists; in: PlCol; fill: yes
- AddPlRow: container; width: 356; height: 40; layout: "row"; gap: 10; padding: 0; border: no; in: PlCol
- NewPlInput: text input ""; width: 230; height: 40; in: AddPlRow; fill: yes
- AddPlBtn: button "+ Playlist"; width: 112; height: 40; colour: "#8b6cff"; in: AddPlRow
- TrCol: container; width: 772; height: 494; layout: "column"; gap: 12; padding: 0; border: no; in: MainRow; fill: yes
- TrHead: text "Tracks (All)"; width: 772; height: 34; colour: "#94a3b8"; in: TrCol
- TrTable: table; width: 772; height: 310; shows: Tracks; columns: "title, artist, playlist"; in: TrCol; fill: yes
- AddTrRow: container; width: 772; height: 40; layout: "row"; gap: 10; padding: 0; border: no; in: TrCol
- NewTrackTitle: text input ""; width: 220; height: 40; in: AddTrRow; fill: yes
- NewTrackArtist: text input ""; width: 160; height: 40; in: AddTrRow
- PlPick: dropdown; width: 130; height: 40; shows: Playlists; field: "name"; in: AddTrRow
- SoundPick: dropdown; width: 110; height: 40; options: "calm, upbeat, beat, sleepy, chime, win"; value: "calm"; in: AddTrRow
- AddTrackBtn: button "+ Track"; width: 112; height: 40; colour: "#2fa36b"; in: AddTrRow
- Player: sound; width: 420; height: 56; sound: Sounds.calm; in: TrCol
- TipText: text "Tip: Open the left sidebar's { } JSON view on Playlists to see Tracks nested inside each playlist."; x: 24; y: 584; width: 1152; height: 44; colour: "#94a3b8"

## PlTable.item clicked
- currentList = PlTable.clickedItem.name
- TrHead.text = "Tracks in {currentList} ({PlTable.clickedItem.mood})"
- Filter TrTable by "playlist" == currentList

## ShowAllBtn clicked
- currentList = "All"
- TrHead.text = "Tracks (All)"
- Filter TrTable by "playlist" == ""

## TrTable.item clicked
- Player.sound = TrTable.clickedItem.sound
- Play Player
- NowPlaying.text = "Playing: {TrTable.clickedItem.title} — {TrTable.clickedItem.artist} ({TrTable.clickedItem.playlist})"

## AddPlBtn clicked
### NewPlInput.text != ""
- Add row to Playlists: name = NewPlInput.text, mood = "Custom"
- NewPlInput.text = ""
- NowPlaying.text = "Added playlist — it now appears in the linked Dropdown too!"

## AddTrackBtn clicked
### NewTrackTitle.text != ""
- Add row to Tracks: title = NewTrackTitle.text, artist = if(NewTrackArtist.text != "", NewTrackArtist.text, "Unknown"), playlist = PlPick.value, sound = SoundPick.value
- NewTrackTitle.text = ""
- NewTrackArtist.text = ""
- NowPlaying.text = "Added track to {PlPick.value}."
`,
};
