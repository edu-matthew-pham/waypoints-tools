# Learn a song: a real page with a real app

> A **Learn Twinkle** page made in Site Builder, with a piano chord finder made in App Builder inside it. It tries both tools on something real, and it's the test case for messages between them.

## Where it's up to
**25 Dec 2026** · Example made in the live tools; app, site, screenshots and findings in [learn-a-song/](learn-a-song/README.md). Mouse/keyboard and page Behaviour checked again in the live preview; the selected chord survives switching to Tablet width. A fresh website export passes ZIP integrity and markup checks; instrument commands were tested in the headless runtime. The interactive export, physical sound, and exact screen sizes still need checking (browser environment limits). **Waiting for Matthew:** review chords, listen to Piano and try the local export. Nothing in either tool changed.

## Why this one
It comes from Matthew's own `ai-music-coach`. That repo is a big Python app and stays as it is: this borrows an idea from it, not its code. Both directions of a message have a real use here:
- pick G in the app, and the page highlights G's tip
- press G in the song, and the app shows and plays G

## Brief (orchestrator, 25 Dec 2026)
**For** Gemini on Helium, in a new chat.

**1. The chord finder, in App Builder.**
- **Start from Matthew's Jam Pad app,** `app-builder/jampad-pure.events.md`. Keep its keyboard (the `WhiteKeys` and `BlackKeys` groups) and how keys light up. Cut the loops, players, drums, MIDI
  and songs. Its template, `src/templates/jam-pad.js`, is a simpler version.
- Three chord buttons: **C, F and G**. Choosing one lights its three keys, shows their note names and plays the chord with the **Play instrument** block, using Piano.
- Keep the chords in a **table**, with their names and note numbers, so another chord is another row. Don't write a separate event for each chord.
- One right-hand shape for each chord. No inversions, fingering numbers, keys or minor chords yet.
- Pressing a piano key plays that note. The chosen chord is named in words too, not only by colour.

**2. The page, in Site Builder.**
- **Learn Twinkle, in C.** The tune is traditional. Use the first verse, with C, F and G marked above the words where they change.
- A card for each chord with a short tip, and the chord finder embedded beside or above them. Each card has an id and a shared class, such as `#chord-g` and `.chord-card`.
- Try **Behaviour** where it helps, such as a button that highlights every place G is used.
- It has to read well on a laptop at 1366 × 768 and a tablet at 1180 × 820.

**3. Make it the way a person would.** Use the tools themselves, including **Create with text / AI** if it helps, not hand-written project files. **Keep a list as you go** of anything that was awkward, missing,
confusing or surprisingly good, in either tool, with what you were trying to do. That list matters as much as the example. Don't fix the tools.

**4. Write down the messages it needs,** without building them. For each: which side sends it, its name, its value, and what the other side does. Compare that with section A of `app-messages-plan.md`, and say what
the plan is missing or doesn't need.

**Matthew plays, so ask him to check** that the chords change in the right places and sound right.

**How to work**
- Branch `learn-a-song`, from `main`. Push when you start, after each piece, and when you stop to ask something. Keep "Where it's up to" current.
- Put the saved app, the saved site, screenshots and the list in `site-builder/plans/learn-a-song/`. Nothing in `src/` changes, so there's no full test run to wait for.
- Test it as an export, with sound, and by keyboard as well as mouse.

**When it's ready,** give Matthew the app and the site to open, three things to try, and the five most useful things on your list. Then stop.

## Later, not now
- Messages between the two, once that's approved and built.
- **Kalimba and lever harp.** Matthew plays both and can check the shapes. The coach has rules for them, but its notes say the shapes haven't been played on the instruments yet.
- More songs, using traditional tunes only.
