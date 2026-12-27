# Site Builder WebKit Test Report

## Where it's up to

24 Dec 2026: rechecked the first four faults on 0.50.0 (main 3c68349), Playwright WebKit 27.2/2413 on Debian 13. All requested journeys checked. Seven focused WebKit tests pass locally in 22 seconds; 241 unit tests pass and the build is unchanged. Full branch CI passed (run 51558796733, 241 unit + 221 Chromium + 7 WebKit). Matthew approved fixing Escape in the embedded app. Fixed Escape without changing sandbox permissions; the regression test failed before the fix and passes after it in both desktop and touch WebKit. Local 241 unit and 7 WebKit tests pass; full branch CI passed (run 51570166343; 241 unit, 221 Chromium, 7 WebKit). Matthew approved merging. Main planning notes brought in, version 0.50.1 assigned; rebuilding and retesting the final release commit before merge.

## Follow-up: original faults

1. Backspace: passed. In the outline and read-only Code, the event is prevented and a real key press keeps the page and its words.
2. Double-tap: passed at 1180 × 820 with touch, both heading and page-tab editing.
3. OGG: passed with unsupported OGG simulated: absent from the file picker and rejected with a helpful message. This does not establish real iPad audio playback.
4. Large reading toolbar: at 1366 × 768, 59 px high, one line and no overflow. At 1180 × 820, 105 px and two lines, no horizontal overflow. The current stylesheet intentionally wraps at widths up to 1270 px with large reading, so this is not the old one-line height fault. File, Options and Share remained on screen; at 1280 × 600 the height was 59 px, one line and no overflow. Linux WebKit reports OGG, MP3 and WAV as “maybe”; the unsupported-OGG check therefore deliberately simulates a browser lacking OGG.

## New findings (worst first)

1. **Low–medium: Escape does not leave Preview after using an embedded app.** On both sizes, after a mouse click or touch tap on an app button, the main document's active element is the sandboxed live-app iframe. Escape stays in that frame and Preview remains open. The Preview button exits normally, including by touch. Repeated for the original and replaced app. This matters to people using a keyboard and is not an app failure or lost work. **Fixed with Matthew’s approval.** The focused, mounted sandbox can send exactly one Escape request to Site Builder; no other key or command is forwarded, and unrelated frames cannot exit Preview. Focus returns to Preview. The app retains allow-scripts only, and exported and AI-window apps do not get the bridge. The WebKit test verifies this before and after Replace at both sizes and rejects messages from the parent and an unrelated sandbox.
2. **Low: large reading wraps the toolbar on 1180 × 820.** Intentional responsive behaviour, not a clipped button or the old 63 px threshold fault; no change needed.

No other faults reproduced on the journeys below. The only production change is the Escape bridge in the editor preview; no app player or export changes.

## New features checked

Both 1366 × 768 with mouse and 1180 × 820 with real Playwright touchscreen taps (not a real iPad), except combined AI tested on touch only.

| Journey | Result |
|---|---|
| Create with text / AI | Filled prompt, Copy reported success, pasted a known valid reply, read and made a three-page site. No external AI service was contacted. |
| Your own CSS | Edited whole-site, page and one part via their respective controls; the heading changed purple → green → blue. Shared view and starter copy preserved the computed blue. |
| Show more | Added a part and opened/closed it natively in Preview; opened it again in the shared view. |
| Share by link | Created #view= and #open= links in the real dialog. Shared view kept existing localStorage unchanged; starter opened a copy with CSS intact. |
| Embedded app and Replace | Uploaded a small .app.json, ran it in Preview, clicked/tapped its button and observed the changed label; replaced it with a differently named app, ran it again, and verified the exported ZIP included the original app path with updated content and its player. |
| Combined AI/CSS/app (touch) | Unsafe CSS reply blocked; pasted the saved combined reply, saw its CSS review and ran the counter inside the AI window and again in the finished site's Preview. |

## Small WebKit CI suite

The new tests/webkit/journeys.test.mjs has seven tests, including the four old faults and the main new journeys above. The dedicated WebKit job runs in parallel with the existing full Chromium job. It installs the matching WebKit engine and dependencies via Playwright; the Chromium job and its coverage are unchanged. Initial run: 7/7, 22 seconds excluding install. After the Escape fix, 7/7 in 23 seconds. Local Chromium launch/install was unavailable in this environment; the full GitHub Chromium run is the check for that engine. No workflow that publishes is changed.

Still to check on real hardware: Safari/iPadOS, actual audio decoding, real file picker and HEIC, iPad virtual keyboard/selection/drag, clipboard paste into an external chat, storage and downloads on device. This is Linux WebKit emulation, not Safari certification. Historical Windows observations below are retained for comparison.

## Original Windows report (historical)

Tested `site-builder/index.html` on `main` (`e0f3169`) in Playwright WebKit 27.2 (`webkit-2413`) on Windows at:
- **1366 × 768** (desktop)
- **1180 × 820** (touch iPad held sideways, `hasTouch: true`)

No code was changed.

---

## 1. Real problems found (worst first)

### 1. Pressing `Backspace` in the outline navigates Back out of Site Builder
- **Impact:** High — students can accidentally leave the tool (back to Google Classroom or the tutorials page) right after finishing an inline edit or trying to delete a selected outline item.
- **Why:** In WebKit, pressing `Backspace` when focus is on a non-editable element (like `[role=treeitem]` in the outline) triggers browser Back navigation unless prevented. `site-builder/src/ui/outline.js` does not call `preventDefault()` on `Backspace`.
- **Steps to repeat:**
  1. Open Site Builder from another page (so browser history has a previous entry).
  2. Add a **Paragraph**, type `Hello`, press `Enter` twice (exiting inline edit, which returns focus to the outline row).
  3. Press `Backspace`.
  4. **Actual:** WebKit navigates back to the previous URL. **Expected:** Stay on Site Builder (do nothing).

### 2. Double-tapping on a touch iPad does not edit words on the page or rename page tabs
- **Impact:** Medium–High on iPads — students cannot edit existing text directly on the preview (or rename a page tab inline) by double-tapping, even though the hint bar says *"Double-click to type"*.
- **Why:** `site-builder/src/ui/preview.js` (line 59) and `site-builder/src/ui/pages.js` (line 9) rely solely on `ondblclick`, which does not fire from touch double-taps in WebKit (`hasTouch: true`).
- **Workarounds that still work:** Adding a new element opens its inline editor automatically; tapping an existing element lets you edit its text in the **Settings** panel on the right (and rename pages in **This page** settings).
- **Steps to repeat:**
  1. Open Site Builder at `1180 × 820` with touch enabled and click **Start with an example**.
  2. Double-tap the main heading in the preview.
  3. **Actual:** Focus/selection only; `textarea.editor` never opens.
  4. Double-tap the **Home** page tab.
  5. **Actual:** Inline rename input never opens.

### 3. `.ogg` audio is offered in Choose Sound, though Safari/WebKit cannot play OGG
- **Impact:** Low–Medium — Safari/WebKit reports `canPlayType('audio/ogg') === ""`. `site-builder/src/ui/choose-sound.js` (lines 44–50) lists OGG in `accept` and the error prompt (*"MP3, M4A, WAV or OGG"*). On real Safari/iPad, uploading an `.ogg` will be caught cleanly by `lengthOf()` with *"This browser can’t play that file. Try an MP3."*, so it won't corrupt the site, but the UI promises a format Safari cannot play.

### 4. Top bar is 63 px tall in WebKit with `Easier reading: large` (minor, single-line)
- **Impact:** Low — the top bar does **not** wrap onto a second line (`rowSpread = 4–5 px`, `overflowX = 0 px` at `1366 × 768`, `1280 × 600`, and `1180 × 820`), so students aren't affected, but WebKit's native `<select>`/`<button>` metrics make `.top` 63 px tall instead of `< 62 px`, which fails `tests/browser/panels.test.mjs:63`.

---

## 2. Existing browser test suite in WebKit (`tests/browser/*.test.mjs`)

Ran all 21 test files unmodified via a Node `--import` loader shim mapping `playwright.chromium` → `playwright.webkit`: **108 passed, 9 failed** (out of 117 tests).

| Test file & test | Verdict | Cause |
|---|---|---|
| `builder.test.mjs:721` (*typing straight after adding…*) | **Real WebKit bug** | Failed at line 732: `Backspace` in the outline navigated away (`Execution context was destroyed`). See #1 above. |
| `panels.test.mjs:61` (*top bar keeps to one line…*) | **Test threshold / font metrics** | `.top` stayed on one line (`rowSpread=4px`), but WebKit height is `63px` vs the test's `< 62` check. |
| `builder.test.mjs:418` & `:426` (*by touch: swipe / hold*) | **Test-only** | Uses `browserContext.newCDPSession`, which is Chromium-only. |
| `builder.test.mjs:807` (*five-page portfolio…*) | **Test-only (Windows)** | `EBUSY` on `rmSync` of the temp exported `file://` folder while WebKit still held a handle to `images/paper.svg`. |
| `choose-sound.test.mjs:26` & `:43` (*listen, upload, play…*) | **Windows WebKit limitation** | Playwright's Windows WebKit build returns `MEDIA_ERR_SRC_NOT_SUPPORTED` (code 4) for `data:` and `blob:` audio (both MP3 and WAV), and times out on HTTP MP3 metadata — so `lengthOf()` rejects every uploaded sound in Windows WebKit. Needs testing on real Safari/iPadOS. |
| `uploads.test.mjs:38` (*upload a picture…*) | **Windows WebKit / ephemeral IDB** | Storing a `Blob` in IndexedDB aborted in Playwright WebKit on Windows (`putBlobErr`), so `media-store.js` fell back to `data:image/png;base64,…` instead of `blob:…`. The image still rendered at 800×400 and persisted. |
| `saved-parts.test.mjs:19` (*six 4.6 MB pictures…*) | **Test-only + IDB fallback** | Playwright's `setFiles({ buffer })` rejected the saved zip (`Cannot set buffer larger than 50Mb, please write it to a file and pass its path instead`), likely compounded by the IDB fallback above. |

---

## 3. Year 7 student walkthrough & Lesson 1 (`?lesson=code/site-builder/same-page-two-ways`)

Tested at **1366 × 768** (desktop) and **1180 × 820** (touch iPad landscape):

- **What worked cleanly in both modes:**
  - **Add things:** Hero, heading, paragraph, list, image, button, footer all added and rendered in preview, outline, and code.
  - **Drag:** Mouse drag worked; touch press-and-hold (400 ms) lifted the ghost and dropped, while a quick touch swipe did not trigger a drag.
  - **Bold, italic & links:** Floating format bar (`.fbar`) appeared on selection; Bold, Link dialog (`Another address…` + Done), and rendered `<strong>` / `<a>` all worked without `focusout` closing the dialog prematurely.
  - **Upload a picture:** PNG uploaded, resized, rendered in preview, persisted across refresh, and exported into `images/` in the zip.
  - **Typed page & Choose sound:** Live preview rendered; inserting ready-made `chime.mp3` inserted `<audio controls src="sounds/chime.mp3"></audio>`, drew `.live-sound`, and bundled `sounds/chime.mp3` on Export. (Actual audio playback/upload could not be verified on Windows WebKit — see below.)
  - **Form in Preview:** `.live-forms` overlay aligned to the pixel (`dx=0, dy=0, dw=0, dh=0`), inputs/checkboxes/selects worked, and Submit showed the *"Sent! (pretend)"* note cleanly inside the viewport.
  - **Save, Open, Export & Refresh:** Save downloaded `.site.zip` (via `<a download>` fallback since WebKit has no `showSaveFilePicker`), Export downloaded a valid zip with `index.html`, `typed.html`, `css/style.css`, `images/`, and `sounds/`, Refresh kept both pages, and Open restored the saved `.site.zip`.
  - **Lesson 1 (`same-page-two-ways`):** All 6 steps completed end-to-end with auto-ticks (`100000` → `111111`), fold/unfold card (`40px` / `280px`), tick always in view, zero horizontal overflow and zero panel overlap even with all 4 columns open on `Built` at `1180 × 820` in `Easier reading: large` (preview scroller width stayed `368px` on iPad, `450px` on desktop).
- **Harmless console noise noted:** WebKit logs `Blocked script execution in 'about:srcdoc' because the document's frame is sandboxed and the 'allow-scripts' permission is not set` (~20 times per session) whenever the sandboxed preview iframe renders. It does not affect behaviour.

---

## 4. What WebKit on Windows can't tell us about a real iPad

1. **Real Safari/iPadOS audio playback and upload:** Windows WebKit failed to decode *any* audio (`MEDIA_ERR_SRC_NOT_SUPPORTED` for MP3 and WAV), so built-in sound playback, uploaded MP3/M4A/WAV duration checks, `.live-sound` playback in Preview, and iOS autoplay/gesture restrictions still need a quick check on a real iPad.
2. **Detached `<input type="file">` reliability on iPadOS:** `site-builder/src/ui/files.js` (lines 65–66), `site-builder/src/ui/upload.js` (lines 12–14), and `site-builder/src/ui/choose-sound.js` (lines 44–56) call `input.click()` without appending the `<input>` to `document.body`. That works in Playwright WebKit, but real iOS/iPadOS Safari has a history of dropping `change` events on detached file inputs (especially when the Photos/Files picker stays open for a few seconds).
3. **HEIC photo uploads:** Real iPads/iPhones capture HEIC; Windows WebKit can't test whether iPadOS Safari decodes HEIC into canvas as expected.
4. **On-screen keyboard & visual viewport:** Playwright doesn't open the iPadOS software keyboard, which shrinks `visualViewport.height` by ~40–50% and can push fixed/absolute overlays (`.fbar`, `.linkbox`, `.keys`, `.sent-note`, or the Lesson 1 `.step .tick` footer) behind the keyboard.
5. **Native iOS touch selection & callout bar:** Selecting text in `textarea.editor` on a real iPad shows Apple's native Copy/Look Up/Format callout right above the selection — which may sit directly on top of Site Builder's `.fbar` floating toolbar.
6. **Real iOS scroll/drag inertia and long-press callouts:** Touch press-and-hold drag vs native scrolling/text-selection/context-menu suppression (e.g. `-webkit-touch-callout: none`) behaves differently under real iPadOS touch recognition than synthetic `PointerEvent`s.
7. **Real IndexedDB `Blob` storage & iPadOS 7-day eviction / quota:** Windows Playwright WebKit aborted `Blob` writes in IndexedDB; real iPadOS Safari supports `Blob` in IndexedDB, though storage pressure and the Files app download sheet for `<a download>` (Save / Export) should be verified on device.
