export default {
  id: 'linked-tables',
  title: 'Playlist & Track Manager (Linked Tables)',
  tier: 'data',
  blurb: 'Two linked tables (playlists and tracks) with live filtering, Sound playback, and Nested JSON view in the sidebar.',
  tags: ['Linked tables', 'Container', 'Filter', 'Sound', 'Dark'],
  text: `# App Playlist Manager

- event text: 3
- rearrange on phones: on
- size: wide
- theme: dark
- variable currentList = "All"
- table playlists: name, mood

  | name | mood |
  |---|---|
  | Focus | Quiet study |
  | Upbeat | High energy |
  | Chill | Relaxed |

- table tracks: title, artist, playlist (links to playlists), sound (sound)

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
- PlaylistColumn: container; width: 356; height: 494; layout: "column"; gap: 12; padding: 0; border: no; in: MainRow
- PlaylistHeadingRow: container; width: 356; height: 34; layout: "row"; gap: 10; padding: 0; align: center; border: no; in: PlaylistColumn
- PlaylistHeading: text "Playlists"; width: 190; height: 28; colour: "#94a3b8"; in: PlaylistHeadingRow; fill: yes
- ShowAllButton: button "Show all tracks"; width: 152; height: 34; colour: "#334155"; in: PlaylistHeadingRow
- PlaylistTable: table; width: 356; height: 380; shows: playlists; in: PlaylistColumn; fill: yes
- AddPlaylistRow: container; width: 356; height: 62; layout: "row"; align: end; gap: 10; padding: 0; border: no; in: PlaylistColumn
- NewPlaylistInput: text input; label: "New playlist"; width: 230; height: 62; in: AddPlaylistRow; fill: yes
- AddPlaylistButton: button "+ Playlist"; width: 112; height: 40; colour: "#8b6cff"; in: AddPlaylistRow
- TrackColumn: container; width: 772; height: 494; layout: "column"; gap: 12; padding: 0; border: no; in: MainRow; fill: yes
- TrackHeading: text "Tracks (All)"; width: 772; height: 34; colour: "#94a3b8"; in: TrackColumn
- TrackTable: table; width: 772; height: 310; shows: tracks; columns: "title, artist, playlist"; in: TrackColumn; fill: yes
- AddTrackRow: container; width: 772; height: 62; layout: "row"; align: end; gap: 10; padding: 0; border: no; in: TrackColumn
- TrackTitleInput: text input; label: "New track"; width: 220; height: 62; in: AddTrackRow; fill: yes
- TrackArtistInput: text input; label: "Artist"; width: 160; height: 62; in: AddTrackRow
- PlaylistPicker: dropdown; width: 130; height: 40; shows: playlists; field: "name"; in: AddTrackRow
- SoundPicker: dropdown; width: 110; height: 40; options: "calm, upbeat, beat, sleepy, chime, win"; value: "calm"; in: AddTrackRow
- AddTrackButton: button "+ Track"; width: 112; height: 40; colour: "#2fa36b"; in: AddTrackRow
- Player: sound; width: 420; height: 56; sound: Sounds.calm; in: TrackColumn
- TipText: text "Tip: Open the left sidebar's { } JSON view on playlists to see tracks nested inside each playlist."; x: 24; y: 584; width: 1152; height: 44; colour: "#94a3b8"

## PlaylistTable.item clicked
- currentList = PlaylistTable.clickedItem.name
- TrackHeading.text = "Tracks in {currentList} ({PlaylistTable.clickedItem.mood})"
- Filter TrackTable by "playlist" == currentList

## ShowAllButton clicked
- currentList = "All"
- TrackHeading.text = "Tracks (All)"
- Filter TrackTable by "playlist" == ""

## TrackTable.item clicked
- Player.sound = TrackTable.clickedItem.sound
- Play Player
- NowPlaying.text = "Playing: {TrackTable.clickedItem.title} — {TrackTable.clickedItem.artist} ({TrackTable.clickedItem.playlist})"

## AddPlaylistButton clicked
### NewPlaylistInput.text != ""
- Add row to playlists: name = NewPlaylistInput.text, mood = "Custom"
- NewPlaylistInput.text = ""
- NowPlaying.text = "Added playlist — it now appears in the linked Dropdown too!"

## AddTrackButton clicked
### TrackTitleInput.text != ""
- Add row to tracks: title = TrackTitleInput.text, artist = if(TrackArtistInput.text != "", TrackArtistInput.text, "Unknown"), playlist = PlaylistPicker.value, sound = SoundPicker.value
- TrackTitleInput.text = ""
- TrackArtistInput.text = ""
- NowPlaying.text = "Added track to {PlaylistPicker.value}."
`,
};
