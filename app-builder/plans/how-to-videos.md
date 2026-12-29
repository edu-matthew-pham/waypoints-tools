# How-to videos of an app

**Where it's up to (29 Dec 2026, Sydney time):** **finished.** All three steps are live: 1 (2.49.0), 2 (2.52.0) and 3 (2.55.0). Matthew hasn't tried them on a real laptop yet.

## What it's for
People who make an app can show others how to use it, the way the tutorials' clips do. They, or an AI chat, write a short text script. App Builder plays it in the app, and later records it as a video.

## Order (Matthew, 29 Dec 2026: "Build it in the plan's order")
1. **Script, check, play and written steps**, with Use the app once and the AI prompt. *Built, 2.49.0.*
2. **Recording** with captions, and the maker's own microphone. Tab capture cropped to the app, as the tutorials' Create page does (`create/clip.js` there). Chrome and Edge on a computer only; other browsers keep Play and the written steps. *Built, 2.52.0.*
3. **An AI voice** (Kokoro), all lines made first, then recorded. Waypoints Audio already runs it in the browser. *Built, 2.55.0.*

## Decisions
- **In the maker's browser, not a GitHub build** (Matthew). A build needs a repo and a wait; the app is already open here.
- **Steps are the Tests tab's lines,** so there's one language to learn, and one reader. A separate video language was turned down.
- **Every step is tried before Play is offered,** so a script an AI wrote can't quietly show something that doesn't work.
- **Played in a fresh copy of the app** with its starting data, so a take is the same each time and the maker's data is safe.
- **AI is the maker's own chat:** copy a prompt, paste the reply. No AI connection in App Builder. The prompt holds the whole app, and says so.
- **No video inside apps:** that's still a link (ROADMAP › Considered, not planned).

- **Only recorded where the browser can crop a tab.** Recording the whole tab elsewhere was turned down: it would show the maker's other work.
- **On a layer of its own while recording,** as the page's bars showed in the first recordings.
- **H.264 or WebM, never VP9 inside an MP4,** which many players can't open though the name looks right.
- **The video isn't kept in the app:** it would fill the browser's storage. Download it.

- **Waypoints Audio's way, as it is** (Matthew, 29 Dec): the same model and size (q8, WebAssembly), all lines made first. A speed test first was turned down, because a slow laptop only means a longer wait.
- **The voice isn't heard while recording:** it goes straight into the video. The tab's own sound is recorded too, so it would be in there twice.
- **The library and voice are downloaded, not copied into this site.** The voice is 92 MB. The library (kokoro-js, Apache 2.0) has eSpeak NG inside, which is GPL 3; copying it here would bring that licence's terms with it. That's an assistant's reading, not legal advice.

## Known limits
- Use the app once doesn't write down grid clicks, sliders, drawing or photos. It says when it leaves one out.
- Renaming an object doesn't change the script; the check names the line.
- Making an app again from its event text drops the script, as it does the tests.

- The video is the size the app is on the maker's screen.

## Checked for step 2
Recorded in full Chromium on a virtual screen: H.264 in MP4, the right length, only the app and caption in the picture, with a pretend microphone (`--auto-accept-this-tab-capture`; the headless shell can't capture, so the browser tests use a pretend tab). Not tried: a real laptop, a real microphone, Edge, a Chromebook, or the sound of an app that plays sounds.

## Checked for step 3
The real library, tokenising and voice files ran in full Chromium, with a small stand-in for the 92 MB model that makes a tone: each tone was in the video under its own caption. The cloud machine can't reach Hugging Face or jsDelivr, so **the real voice, its speed and the real download haven't been tried**. The browser tests use a pretend library.
