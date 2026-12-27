## Site and app, in brief

- **What a visitor sees first:** a playful, Ocean-coloured page headed "Play and sing Twinkle Twinkle", with a short line about the chords and the Chord piano app straight under it. The app is the first thing to try.
- **The pages:** there is one page (index.html). It holds the Hero, the app, the words with a chord button beside each line, a short "How to use it" list and a footer.
- **How the app works:** Chord piano is a small piano with three keys, C, F and G. Pressing a key plays its three notes on a piano sound, shows "You played …" and tells the page which chord was pressed, which lights up the matching lines. Pressing a chord button beside a line on the page plays that chord in the app. Nothing is saved, and there is only one screen.
- **Everything I made up, to check:** the site name "Twinkle Twinkle Chords" and the app name "Chord piano"; the chord for each line (C, F, G, C); the three notes for each chord (standard major chords, for example C, E and G); the hint, the how-to list and the footer wording. The lyrics are the traditional song. There are no names, dates, prices, places or contact details.
- **Not tested:** I could not run the App Builder checker or a browser from here, so the Event Text is untested and needs a manual import. The Site Builder text has not been run through a checker either.

Prompt: App Builder 2.18.0

```text
# Site Twinkle Twinkle Chords
- event text: 3
- style: Playful
- colours: Ocean
- css:
  .chosen { outline: 3px solid #0b5d7a; font-weight: bold; background-color: #cdeefa; }

# Page Home
- title: Twinkle Twinkle: play and sing
- Hero
  - Heading 1: Play and sing Twinkle Twinkle
  - Paragraph: Press a chord on the piano to light up its lines in the words. Press a chord beside a line to hear it on the piano.
  - Button to #words: Go to the words
- App chord-piano, wide: Piano with C, F and G chords
- Text section, id words
  - Heading 2: The words, with chords
  - Paragraph: Each line has a chord button beside it. Press it to hear the chord.
  - Row, middles
    - Action button, id word-c1: C
      @classes: word-chord
    - Paragraph: **Twinkle, twinkle, little star**
      @classes: line-C
  - Row, middles
    - Action button, id word-f2: F
      @classes: word-chord
    - Paragraph: **How I wonder what you are**
      @classes: line-F
  - Row, middles
    - Action button, id word-g3: G
      @classes: word-chord
    - Paragraph: **Up above the world so high**
      @classes: line-G
  - Row, middles
    - Action button, id word-c4: C
      @classes: word-chord
    - Paragraph: **Like a diamond in the sky**
      @classes: line-C
- Text section, id how-to
  - Heading 2: How to use it
  - List
    - Press C, F or G on the piano to light up the lines with that chord
    - Press a chord button beside a line to hear it on the piano
    - Sing each line while its chord plays
- Footer
  - Paragraph: These chords are a simple guide for beginners. Check them with a teacher or a songbook before you perform.

## class word-chord clicked
- Send to chord-piano: param showChord = button.text

## chord-piano sends param chordPicked
- Match class chosen to app.chordPicked: "C" = class line-C, "F" = class line-F, "G" = class line-G
```

No photos are needed, because the page uses no pictures.

```markdown
# App Chord piano

- event text: 3
- size: web
- theme: light
- fit: 16
- extension instruments
- web page: on
- sends to the page: param chordPicked ("C", "F", "G")
- gets from the page: param showChord ("C", "F", "G")

---

# Screen Home

- Main: container; x: 16; y: 16; width: 768; height: 560; layout: "column"; gap: 12; padding: 12; align: stretch; scroll: yes
- Title: text "Chord piano"; width: 744; height: 40; in: Main
- Hint: text "Press a key to hear its chord. The chord buttons on the page play here too."; width: 744; height: 28; in: Main
- Keys: container; width: 744; height: 200; in: Main; layout: "row"; gap: 16; padding: 12; align: stretch
- ChordC: button "C"; width: 200; height: 160; in: Keys
- ChordF: button "F"; width: 200; height: 160; in: Keys
- ChordG: button "G"; width: 200; height: 160; in: Keys
- LastText: text ""; width: 744; height: 28; in: Main

// Each key plays its chord on the piano, shows what was played, and tells the page which chord was picked.
## ChordC clicked
- Play note 60 for 2: instrument = "Piano"
- Play note 64 for 2: instrument = "Piano"
- Play note 67 for 2: instrument = "Piano"
- LastText.text = "You played C"
- Send to WebPage: param chordPicked = "C"

## ChordF clicked
- Play note 65 for 2: instrument = "Piano"
- Play note 69 for 2: instrument = "Piano"
- Play note 72 for 2: instrument = "Piano"
- LastText.text = "You played F"
- Send to WebPage: param chordPicked = "F"

## ChordG clicked
- Play note 67 for 2: instrument = "Piano"
- Play note 71 for 2: instrument = "Piano"
- Play note 74 for 2: instrument = "Piano"
- LastText.text = "You played G"
- Send to WebPage: param chordPicked = "G"

// The page asks for a chord when a chord button beside a line is pressed. Play it here; nothing is sent back.
## WebPage sends param showChord
### WebPage.showChord == "C"
- Play note 60 for 2: instrument = "Piano"
- Play note 64 for 2: instrument = "Piano"
- Play note 67 for 2: instrument = "Piano"
- LastText.text = "The page asked for C"
### WebPage.showChord == "F"
- Play note 65 for 2: instrument = "Piano"
- Play note 69 for 2: instrument = "Piano"
- Play note 72 for 2: instrument = "Piano"
- LastText.text = "The page asked for F"
### WebPage.showChord == "G"
- Play note 67 for 2: instrument = "Piano"
- Play note 71 for 2: instrument = "Piano"
- Play note 74 for 2: instrument = "Piano"
- LastText.text = "The page asked for G"
```
