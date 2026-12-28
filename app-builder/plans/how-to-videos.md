# How-to videos of an app

**Where it's up to (29 Dec 2026, Sydney time):** step 1 is built, on `claude/project-thread-0z3cbg`, waiting for PRs 65 and 66 to go in first. Steps 2 and 3 aren't started.

## What it's for
People who make an app can show others how to use it, the way the tutorials' clips do. They, or an AI chat, write a short text script. App Builder plays it in the app, and later records it as a video.

## Order (Matthew, 29 Dec 2026: "Build it in the plan's order")
1. **Script, check, play and written steps**, with Use the app once and the AI prompt. *Built, 2.49.0.*
2. **Recording** with captions, and the maker's own microphone. Tab capture cropped to the app, as the tutorials' Create page does (`create/clip.js` there). Chrome and Edge on a computer only; other browsers keep Play and the written steps.
3. **An AI voice** (Kokoro), all lines made first, then recorded. Needs a speed test on an ordinary laptop. Waypoints Audio already runs it in the browser.

## Decisions
- **In the maker's browser, not a GitHub build** (Matthew). A build needs a repo and a wait; the app is already open here.
- **Steps are the Tests tab's lines,** so there's one language to learn, and one reader. A separate video language was turned down.
- **Every step is tried before Play is offered,** so a script an AI wrote can't quietly show something that doesn't work.
- **Played in a fresh copy of the app** with its starting data, so a take is the same each time and the maker's data is safe.
- **AI is the maker's own chat:** copy a prompt, paste the reply. No AI connection in App Builder. The prompt holds the whole app, and says so.
- **No video inside apps:** that's still a link (ROADMAP › Considered, not planned).

## Known limits
- Use the app once doesn't write down grid clicks, sliders, drawing or photos. It says when it leaves one out.
- Renaming an object doesn't change the script; the check names the line.
- Making an app again from its event text drops the script, as it does the tests.

## Checked before for step 2
Capture, cropping and MP4 worked in full Chromium in a cloud test (28 Dec), not in the headless shell. Not tried on a real laptop. A capture only sends a frame when something changes, so still time at the end is lost unless something moves.
