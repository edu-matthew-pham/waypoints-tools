# Learn Twinkle: example and findings

25 Dec 2026. Made in the live App Builder 2.11.0 and Site Builder 0.51.0, through their normal Create with text / AI dialogs, then edited with the normal Site Builder controls. No tool files changed.

## Open the example

1. Download [piano-chord-finder.app.json](piano-chord-finder.app.json). In [App Builder](https://tools.learningwaypoints.com/app-builder/), choose File → Open and Run. Choose C, F or G, then a single piano key.
2. Download [learn-twinkle.site.zip](learn-twinkle.site.zip). In [Site Builder](https://tools.learningwaypoints.com/site-builder/), choose File → Open (do not unzip the editable file). Press Preview. Try the embedded piano and the Highlight G in the verse button twice, once with a mouse and once with Space/Enter.
3. In Site Builder choose Share → Export website, unzip the result and open index.html in a browser. Check the chord changes against the traditional tune and whether the first and subsequent chord sounds are right. The example has no automatic song player.

The lyrics are Jane Taylor's first verse of “The Star” (1806); the tune is the traditional 18th-century French melody “Ah! vous dirai-je, maman”. The chord labels are a simple practice guide for Matthew to review, not a claim of a particular published arrangement.

## What worked and what was awkward

| Finding | What I was trying to do | Result / suggestion |
|---|---|---|
| 1. Group picking is easy to get wrong in Event Text | Compare each piano key with the selected chord notes | Read it said all 28 buttons were pressed and nothing broke, but the general expression compare did not select matching members; none lit. Replaced it with three sibling conditions comparing the member's semi variable to each of the three table notes (minus 60). This works for any three-note chord in the table. Explain or detect non-picking compares involving group variables. |
| 2. Fixed app canvas makes short tools awkward | Embed a two-octave chord finder without wasting space | Wide screen is at least 1200 × 720. The keyboard occupies the upper 320 pixels. Shrinking the frame to 300px scaled the entire app and made the labels tiny; 480px is a compromise. Nested scrollbars and unused space remain. A compact responsive app/frame or shorter canvas would help; CSS on the iframe cannot restyle the app inside. |
| 3. IDs on cards | Give each tip a stable target | The text reader rejected an id directly on a Card. It explained the workaround: give the heading the id instead. The three card wrappers still have .chord-card. This is enough for targeting headings or classes but not an exact card-by-id action. |
| 4. Combined AI workflow is useful | Reuse the same chord-finder Event Text beside the tips | After fixing the card IDs, the site and app read successfully together, including custom CSS and an interactive app preview before Make the site. No hand-written project JSON. The site saves as a ZIP because it contains the app; the app remains separately editable. |
| 5. Behaviour works well with classes | Highlight all four occurrences of G and undo the highlighting | Target chooser counted four .chord-g-use parts and linked the CSS line. Saved event reported 4 of 4 highlighted and then 0 of 4. Mouse and Space worked. The new button was inserted before the first G-containing row (second lyric line), so I used Outline → Move up to place it above the verse. |
| 6. Colour and labels | Reuse Jam Pad's keys | White key labels were invisible against near-white keys in the dark theme. I changed the white-key group to slate grey and the selected keys to amber, retaining black keys, two-octave positions and names. A way to specify contrasting button text would help preserve a piano-like white appearance. |
| 7. CSS review | Add a class that only exists after an event | Reader warned that no starting part uses .highlight-g. Accurate at creation, but it is deliberately an event-only class. Later Behaviour correctly found its rule. |
| 8. Audio fallback | Use Piano, not the synth alone | The instruments extension is on, and the runtime dispatches Piano note commands. The instrument engine retrieves the MIDI library, worklet and sound bank from the tools site, falling back to oscillator voices while loading or on failure. The export is not a self-contained sampled piano. First press and offline sound need a real listening check. |

## Test record

- The live App Builder accepted both replies. Run: clicked G and F, focused C and activated with Enter, and pressed Space on C4. Labels changed for C/F/G and the corrected G keys lit visibly.
- The live Site Builder accepted the combined reply after moving the card IDs. App inside Preview responded to G and displayed the three notes, with the three keys highlighted. Full width and built-in Tablet preview inspected; cards and lyrics remained legible. The cloud browser screenshot was 1363 × 936; Tablet preview is 768px wide, not the requested 1180 × 820. Exact 1366 × 768 and 1180 × 820 viewports and real touch are still to try.
- Behaviour mouse then Space showed 4/4 → 0/4; after moving the button and correcting the lyric grouping, another mouse press showed 4/4. Exported markup contains the correct action button, four targets, the CSS rule, and the generated JS.
- Saved .app.json and exported embedded app JSON were loaded independently into the repository's headless App Builder Runtime (not the live browser). For each C/F/G, asserted all three selected MIDI note numbers, exactly three highlighted keys, correct chord label, and three Play instrument calls; B0 emits the C#4 note. No runtime errors.
- The exported ZIP contains index.html, CSS, JS, the app HTML and app player, and its embedded data passed the runtime test above. Local Chromium failed to launch (missing binary); the remote browser was not allowed to open a file URL. Consequently the finished export has not been opened interactively, and physical audio has not been heard. The instrument commands were checked, not sound quality or actual output. No builder source changes, so no full tool CI required.

**Follow-up check (25 Dec, 12:02 pm):** Reopened the existing live preview. C and G by mouse, F with Enter all displayed the expected three note names. Highlight G by mouse then Space toggled 4 → 0. Switching from full width to Tablet retained the selected G chord; the tablet screenshot shows all three highlighted keys and the nested scrollbars. A fresh Share → Export website download passed ZIP integrity (five files), with four G targets, the embedded app iframe, generated JS and CSS. The local Chromium wrapper is installed but the executable is absent, and the cloud browser offers no exact viewport control; the interactive local export and actual audio output remain unverified. No tool source changes.

Screenshots: [App Builder Run](chord-finder.jpg), [site full-width Preview](learn-twinkle-preview.jpg), [Tablet Preview](learn-twinkle-tablet.jpg), [Behaviour after final edits](learn-twinkle-behaviour.jpg).

## Messages this example needs (proposal only)

| Sender | Name | Value (Text) | Receiver action |
|---|---|---|---|
| Piano chord finder | chordSelected | C, F or G | Site Behaviour removes the previous tip highlight, adds a selected class to the relevant tip (and optionally the corresponding lyric positions). |
| Site | chooseChord | C, F or G | Piano chord finder uses its existing ChooseChord function to select the row, light its keys, update its text label and try to play the chord. |

The app should not send chordSelected again merely because it received chooseChord. Unknown values should be ignored with a useful test status, not treated as expressions or selectors. Manual controls must keep working without messages. None of these messages exists yet.

### What section A of the app messages plan covers

One placement, named text messages, explicit routes, declared directions, saved declarations, a test status, readiness and validation are the right foundation. No variables in Site Builder, no structured payload, no broadcast or forwarding to multiple apps, and no automatic song playback are needed. This example does not need Reset.

### What section A is missing

- An app-to-page message carries a choice, not merely an event. Section A's Add class example doesn't describe how to pick the right card based on the received text. Use a small explicit value-to-target mapping (C/F/G) or equality check branches with a fixed target. Don't build arbitrary selectors from message data.
- In the other direction, a page control needs to send a declared literal text value, rather than only a no-value Reset. Repeated G positions should be able to send the same value to the same placement.
- A page-originated message may not preserve the browser's audio user activation when the app receives it, and the audio bank may not be ready. Always show the selection visually, try audio only with permission, provide a manual Play/press action if necessary, and avoid automatic sound replay.
- Distinguish an app-local user selection from a received command. The latter must not automatically emit another selection; this prevents accidental loops while retaining the independent app controls.
- For this first example, the exact same single text value is sufficient for both directions. No scheme for note arrays, multiple applications or stored site state is needed.

No changes to the messaging plan, App Builder or Site Builder are proposed for implementation in this branch.
