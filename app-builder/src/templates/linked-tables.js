export default {
  id: 'linked-tables',
  title: 'Playlist & Track Manager (Linked Tables)',
  tier: 'data',
  blurb: 'Two linked tables (Playlists and Tracks) with live filtering, Sound playback, and Nested JSON view in the sidebar.',
  tags: ['Linked tables', 'Filter', 'Sound', 'Dark'],
  text: `# App Playlist Manager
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
- Title: text "Playlist Manager"; x: 24; y: 18; width: 320; height: 36; colour: "#f8fafc"
- NowPlaying: text "Select a playlist on the left, then click a track to play it."; x: 360; y: 22; width: 816; height: 30; colour: "#3ddc97"
- PlHead: text "Playlists"; x: 24; y: 70; width: 200; height: 28; colour: "#94a3b8"
- ShowAllBtn: button "Show all tracks"; x: 224; y: 66; width: 152; height: 34; colour: "#334155"
- PlTable: table; x: 24; y: 110; width: 352; height: 310; shows: Playlists
- NewPlInput: text input ""; x: 24; y: 436; width: 230; height: 40
- AddPlBtn: button "+ Playlist"; x: 264; y: 436; width: 112; height: 40; colour: "#8b6cff"
- TrHead: text "Tracks (All)"; x: 404; y: 70; width: 772; height: 28; colour: "#94a3b8"
- TrTable: table; x: 404; y: 110; width: 772; height: 310; shows: Tracks; columns: "title, artist, playlist"
- NewTrackTitle: text input ""; x: 404; y: 436; width: 220; height: 40
- NewTrackArtist: text input ""; x: 634; y: 436; width: 160; height: 40
- PlPick: dropdown; x: 804; y: 436; width: 130; height: 40; shows: Playlists; field: "name"
- SoundPick: dropdown; x: 944; y: 436; width: 110; height: 40; options: "calm, upbeat, beat, sleepy, chime, win"; value: "calm"
- AddTrackBtn: button "+ Track"; x: 1064; y: 436; width: 112; height: 40; colour: "#2fa36b"
- Player: sound; x: 404; y: 500; width: 420; height: 56; sound: Sounds.calm
- TipText: text "Tip: Open the left sidebar's { } JSON view on Playlists to see Tracks nested inside each playlist."; x: 24; y: 584; width: 1152; height: 44; colour: "#94a3b8"

## PlTable item clicked
- currentList = PlTable.clickedItem.name
- TrHead.text = "Tracks in {currentList} ({PlTable.clickedItem.mood})"
- Filter TrTable: "playlist" == currentList

## ShowAllBtn clicked
- currentList = "All"
- TrHead.text = "Tracks (All)"
- Filter TrTable: "playlist" == ""

## TrTable item clicked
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
