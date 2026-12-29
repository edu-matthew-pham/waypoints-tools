// A band's song list that everyone changes in one Google Sheet, and a big page for each song to play from. Shows the Google
// Sheets extension. Until a sheet is connected it has these made-up notes on traditional songs.
export default {
  id: 'band-songs',
  title: 'Band Song List',
  tier: 'data',
  blurb: 'Your band keeps its songs in a Google Sheet that you all change. The app shows the latest list, with a big page for each song to play from.',
  tags: ['Google Sheet', 'Cards', 'Phone'],
  text: `# App Band Song List

- event text: 3
- size: phone
- theme: warm
- extension online
- variable place = 0
- table songs: song, key, capo, notes, link (from a Google Sheet)

  | song | key | capo | notes | link |
  |---|---|---|---|---|
  | Drunken Sailor | Am | | Sam starts alone, and we all come in on the chorus | |
  | Scarborough Fair | F#m | 2 | Quiet first verse | |
  | Wellerman | Am | | Stop before the last chorus | |
  | Greensleeves | Em | 3 | Slow, in 3 | |

---

# Function ShowSong(at)

- place = at
- SongText.text = "# {songs[place].song}"
- KeyText.text = "# {songs[place].key}{if(songs[place].capo == "", "", ", capo {songs[place].capo}")}"
- BigNotesText.text = if(songs[place].notes == "", "", "# {songs[place].notes}")
- NextText.text = if(place < count(songs) - 1, "Next: {songs[min(place + 1, count(songs) - 1)].song}", "That's the last one")

---

# Screen Songs

- TitleText: text "Our songs"; x: 24; y: 16; width: 180; height: 40
- SheetButton: button "Open the sheet"; x: 214; y: 14; width: 152; height: 44
- CountText: text ""; x: 24; y: 62; width: 342; height: 26
- SongCards: cards; x: 24; y: 94; width: 342; height: 590; shows: songs; layout: "stack"
- SongName: text "{row.song}"; x: 12; y: 10; width: 200; height: 26; in: SongCards
- SongKey: text "{row.key}{if(row.capo == "", "", ", capo {row.capo}")}"; x: 12; y: 38; width: 200; height: 24; in: SongCards
- SongNotes: text "{row.notes}"; x: 12; y: 66; width: 290; height: 26; in: SongCards
- PlayButton: button "Play"; x: 220; y: 12; width: 86; height: 44; in: SongCards

// Say how many songs there are each time the list arrives from the sheet.
## songs loaded
- CountText.text = if(count(songs) == 1, "1 song", "{count(songs)} songs, in the order we play them")

// The list is changed in the sheet. Press Refresh under the songs afterwards.
## SheetButton clicked
- Open sheet for songs

## PlayButton clicked
- place = PlayButton.index
- Go to Song

---

# Screen Song

- BackButton: button "All songs"; x: 24; y: 16; width: 120; height: 44
- SongText: formatted text ""; x: 24; y: 76; width: 342; height: 100
- KeyText: formatted text ""; x: 24; y: 184; width: 342; height: 64
- BigNotesText: formatted text ""; x: 24; y: 260; width: 342; height: 170
- ChordsButton: button "Open the chords"; x: 24; y: 450; width: 342; height: 48
- NextText: text ""; x: 24; y: 520; width: 342; height: 50
- BeforeButton: button "Back a song"; x: 24; y: 590; width: 160; height: 64
- NextButton: button "Next song"; x: 206; y: 590; width: 160; height: 64

## Screen starts
### place < count(songs)
- ShowSong(at = place)

## BackButton clicked
- Go to Songs

// The first and last songs are as far as it goes.
## BeforeButton clicked
### place > 0
- ShowSong(at = place - 1)

## NextButton clicked
### place < count(songs) - 1
- ShowSong(at = place + 1)

// Each song can have a link to its chords, in the sheet.
## ChordsButton clicked
### songs[place].link == ""
- Toast "This song has no link in the sheet yet"
### Else
- Open songs[place].link
`,
};
