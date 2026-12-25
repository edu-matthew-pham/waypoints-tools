# Apps in a page: their size, and messages between them

> An app takes the room it needs on the page, and the page and the app can tell each other things.

## Where it's up to
**25 Dec 2026** · Matthew asked for app size and messages in one plan, so this now covers both. It replaces `app-messages-plan.md`.
- **Messages:** the mock-up now has them. **Waiting for Matthew:** try moments A, B and C, and say what to change or that you're happy with it.
- **Size:** he was happy with that mock-up ("Looks fine flexible"), and its [build brief](#build-brief-25-dec-2026) is written.
- **Next, once he's happy with the messages:** one build brief for both, and a short prompt he can paste into another chat. **No build is approved.**

**Agreed (Matthew)**
- **New apps start with the fit off. Apps made with a page in Site Builder's Create with text / AI start with it on** (25 Dec). *Why:* an app that runs by itself wants the whole screen, and lessons use today's sizes. *Turned down:* off for every new app, and on for every new app.
- Keep a clean split: Site Builder makes pages, App Builder makes things that work, and an embedded app joins them.
- App space should be more flexible. App Builder was designed for apps that run by themselves, so its fixed screens waste space inside a page.
- **Messages matter more than size** (25 Dec: "The more important thing is that they also communicate"), and both go in one plan.
- Different sections can go full screen, as in `ai-music-coach`, where the chords, the melody and the mixer each have their own button.

## Why now
[Learn Twinkle](https://github.com/edu-matthew-pham/waypoints-tools/tree/learn-a-song/site-builder/plans/learn-a-song) put a small piano in a page. The keyboard fills the top third of the app. Below it is a large
empty area, with a second scrollbar beside it. A wide app can't be shorter than 720 pixels (`DEVICES` and `sizeOf` in `app-builder/src/core/project.js`).

## The size parts

| Part | What it does | Tool |
|---|---|---|
| **1. Fit the app to what's in it** | The app is only as tall as it needs to be. The chord finder becomes a strip | App Builder |
| **2. Size on the page** | **Normal**, **Wide** (past the text column) or **Whole page** (the main thing on the page, with the navbar still above it) | Site Builder |
| **3. Full screen on a section** | A button on an app, or on any section where the maker turns it on, such as a song's words | Site Builder |

Part 1 comes first, as it's what makes the page look wrong now.

## Messages
An app says what it **sends** and what it **listens for**. The page's Behaviour does the rest. In Learn Twinkle:

| Who starts it | Message | What happens |
|---|---|---|
| Someone presses C, F or G on the piano | `chordChosen` = G | The page lights up the G tip, and every word played with G |
| Someone presses a letter over the words | `showChord` = G | The piano lights G's three keys and plays them |

All of this is *suggested*, not agreed. It's what the mock-up does.

**In App Builder**
- **One tick, "Send messages to the web page it's in",** off by default. It has **Sends** and **Listens for**, like an Embed's. Each name can have a short list of choices, such as C, F, G.
- **The page is one more object, WebPage,** and uses the blocks an Embed already has: "WebPage sends showChord", `WebPage.showChord`, and "Send chordChosen = … to WebPage". So there are no new blocks to learn, and it's a small change. *Turned down:* new blocks of its own.
- **In Run,** "The web page" sits under the app. It shows what the app sent, and has a button for each choice the page could send.

**In Site Builder's Behaviour**
- **Two new ways to start an event:** an app sends something, or **any button with a class** is pressed. So one event covers all 22 letters over the words.
- **Send something to an app.** The value is the button's own words, or one you choose.
- **Mark the one that matches.** You pick a part, or a class, for each choice. It adds a class to the one that matches and takes it off the others. This is the first gap Learn Twinkle found: how the page picks the right tip. *Turned down:* choosing a part by a name the app sends, as an app could then reach any part of the page.
- **Everything is picked from lists,** as the site reads the names and choices from the app when it's added or replaced. If a name goes missing, the event stays and asks to be repaired.
- **Letters that are part of the words stay visible** if the script doesn't load. Other Action buttons stay hidden until it does, as now.

**Keeping it safe**
- The app says "ready" and nothing else. The page answers with a private channel to that one app, and everything goes through it. A second copy of the same app gets its own channel.
- A message is a name and one plain value: text (up to 1,000 characters), a number, or true or false. Both sides check the name, and the app checks the choices. Nothing in a message is run as code or used to find a part.
- **No going round in circles:** an app's message can't send something back to the same app. The piano doesn't send `chordChosen` when the page chose the chord.
- If the app isn't ready, the page's own part of the event still runs, and nothing is saved up to send later. The build should also limit how fast messages can come.

**What I checked** (Chromium only)
- The finished page works opened from a folder and from a web server, and still works after the app reloads.
- **Sound:** pressing a letter on the page, without touching the piano first, starts the app's sound in both. That was the biggest doubt. Safari and iPads are stricter, so one needs a real try.
- With nothing turned on, Learn Twinkle's HTML and CSS are the same as now. Its Behaviour script isn't, as the shared part of it has grown.

**Found on the way**
- **The piano has to stay in view.** The verse is further down the page, so pressing a letter would light a piano nobody can see. The mock-up keeps it at the top with a rule in Your CSS. *Suggested:* a tick, **Keep in view while scrolling**, with the size settings. Preview can't show this yet, because its frame is as tall as the page.
- A verse in full screen covers the piano. It still plays, but you can't see the keys. Full screen on a section that holds both is for later.

## Suggested build order
1. **Messages,** one app and its page. It matters most, and Learn Twinkle can use it straight away.
2. **Fit an app to what's in it.** It's small once stage 1 is in, as both read facts from the app and change `app-player.js`, `apps.js`, `tree.js` and App Builder's Properties.
3. **Size on the page,** with Keep in view.
4. **Full screen.**

Each stage can go live by itself. Doing them one after another, in one chat, avoids two chats changing the same files.

## The mock-up
Download [index.html](app-size-mockup/index.html) and open it. It's the real App Builder 2.11.0 and Site Builder 0.51.0 with these settings put in, plus finished pages made by the same code. It keeps nothing. It opens on the messages, and the size moments are beside them.

| Moment | Pictures |
|---|---|
| A. Page and piano | [From the page](app-size-mockup/6-from-the-page.jpg) · [From the piano](app-size-mockup/6-from-the-piano.jpg) · [On a phone](app-size-mockup/6-from-the-page-phone.jpg) |
| B. The app's side | [The setting](app-size-mockup/7-setting.jpg) · [Events](app-size-mockup/7-events.jpg) · [Run](app-size-mockup/7-run.jpg) |
| C. The page's side | [Behaviour](app-size-mockup/8-events.jpg) · [An app sends something](app-size-mockup/8-app-sends.jpg) · [A button sends to an app](app-size-mockup/8-buttons.jpg). Tablet: [Behaviour](app-size-mockup/8-events-tablet.jpg) · [app](app-size-mockup/8-app-sends-tablet.jpg) · [button](app-size-mockup/8-buttons-tablet.jpg) |
| 1. Before and after | [Now](app-size-mockup/1-now.jpg) · [Fitted](app-size-mockup/1-fitted.jpg) · [On a phone](app-size-mockup/1-fitted-phone.jpg) |
| 2. Turn on the fit | [Piano](app-size-mockup/2-fit.jpg) · [Three screens](app-size-mockup/2-three-screens.jpg) · [Something moved past the bottom](app-size-mockup/2-past-the-bottom.jpg) · [Tablet](app-size-mockup/2-fit-tablet.jpg) |
| 3. Choose a size | [The setting](app-size-mockup/3-setting.jpg) · [Wide](app-size-mockup/3-wide.jpg) · [Whole page's setting](app-size-mockup/3-whole-page-setting.jpg) · [Whole page](app-size-mockup/3-whole-page.jpg) |
| 4. Full screen | Piano: [computer](app-size-mockup/4-piano.jpg) · [tablet](app-size-mockup/4-piano-tablet.jpg) · [phone](app-size-mockup/4-piano-phone.jpg) · [phone sideways](app-size-mockup/4-piano-phone-sideways.jpg). Verse: [computer](app-size-mockup/4-verse.jpg) · [tablet](app-size-mockup/4-verse-tablet.jpg) |
| 5. Turn on full screen | [The setting](app-size-mockup/5-setting.jpg) · [Preview](app-size-mockup/5-preview.jpg) · Tablet: [setting](app-size-mockup/5-setting-tablet.jpg) · [Preview](app-size-mockup/5-preview-tablet.jpg) |

Its code is in `app-size-mockup/src/`, joined to copies of the real tools by `build.mjs` (the messages' changes are listed in `joins-messages.mjs`). `shots.mjs` takes the pictures and checks Escape, focus, coming back to the same place, and that nothing in the verse is cut off.

## What the size mock-up suggests
Matthew was happy with the mock-up on 25 Dec, so this is what the build brief follows.

**Fitting an app (App Builder)**
- **One tick, "Fit to what's in it",** under Page height. The height is where the lowest object ends, plus some space (16 to start). On Design a line shows where the app ends, and people can still drag below it: the line follows.
- **Hidden objects count,** as an event may show them later.
- **Something an event moves below the bottom is cut off,** as it is now. Run says so, and **Space at the bottom** gives it room. *Turned down:* growing while it runs, as the page underneath would jump.
- **Several screens share one height,** the tallest one's, for the same reason. A screen with its own Page height still scrolls, as now.
- **It's the smallest change:** Design keeps its full size, and only the player uses the fitted one. Nothing saved in an app changes unless the tick is on.
- **The sound credits need a line too.** They're counted in the height and shrink with the app.

**Size on the page (Site Builder)**
- The page gets the app's shape as an ordinary rule in `style.css`, so sizes need no script.
- **Wide** goes past the text, up to 90rem. It's the one that suits Learn Twinkle.
- **Whole page** fills the window under the navbar, edge to edge. It hides and moves nothing: parts above are scrolled past, and Settings offers **Move it to the top**. For a short, wide app like the piano it's hardly bigger than Wide. It should suit squarer apps, which I haven't tried.
- An app inside a column or a section has no choice of size: it takes the width it's given.
- An app that isn't fitted yet gets a note saying how much empty space it has, and how to take it out.

**Full screen**
- **An app grows until its width or height fits,** and keeps its layout.
- **A section's words grow, up to three times, in one column or two,** whichever makes them bigger. Learn Twinkle's verse is 2.4 times bigger at 1366 × 768, in two columns. Lyric lines don't break to get there. If it doesn't fit even at its own size, it stays that size and scrolls.
- **Turning pages can wait.** Learn Twinkle fits on every size tried, including a phone sideways.
- **Escape** closes full screen first, then leaves Preview. It works from inside the app too.
- **The button** says **Full screen**, then **Exit full screen**, as in App Builder and the coach. It's above an app, so it never covers a key, and beside a section's heading.
- **Focus** stays on the button, and returns to it from inside the app. The page behind can't be tabbed to. A screen reader is told it's a dialog, with the app's title or the section's heading as its name.
- **It needs a small script,** `js/full-screen.js`, added only when it's used. The button is hidden in the HTML until the script loads, so without it there's no dead button and the page still works.
- **It fills the window with CSS,** as the coach does, so it needs no permission and works on an iPhone. The app isn't moved in the page, so it carries on where it was.
- **On a phone held upright** the piano can't get much bigger, so it says "Turn your phone sideways to make it bigger."
- The mock-up has it on apps and Text sections. Card rows, galleries, tables and rows would need a box round them, as an app has.

**The rest**
- **Open the app by itself:** not needed. Full screen does the same job on a phone. The app's own page is still in the export for anyone who wants to link to it.
- **Shared links:** a site with an app can't be shared by link today, and that stays. Full screen on a section would work in one.
- **Replace** reads the new app's height. The size and the full screen tick belong to the page, so they stay.
- **Older sites** have none of these settings. With nothing turned on, the HTML and CSS for Learn Twinkle came out exactly the same as the real tool's.
- **Behaviour** could later have an action, "Open full screen", that presses the same button.
- **New apps:** decided, at the top of this plan.

**Not tried:** Safari, a real iPad or phone, a screen reader, and sound. A message or question box inside a very short app on a phone may not fit, so the build has to handle that.

## Build brief (25 Dec 2026)
**Size only for now.** The messages go in once Matthew is happy with them, and the stages are numbered again then.

**For** a new chat, once Matthew says yes to building. **No build is approved.** Follow the mock-up: it's the behaviour he saw, and its code works. `app-size-mockup/build.mjs` has a list, `JOINS`, with every change it made
to the real files, and `app-size-mockup/src/` has the new code. Move that code into `src/` properly. Don't copy the mock-up's page, samples or `shell.js`.

### Decided
- New apps start with the fit off. Apps made with a page in Create with text / AI start with it on, with 16 of space.
- The suggestions in "What the size mock-up suggests" are the behaviour to build. Matthew saw the mock-up and said "Looks fine flexible" (25 Dec). If the build has to differ from one of them, ask first.

### Must not change
- With nothing turned on, an app plays at today's size, and a site's exported HTML and CSS are the same to the letter. No migration turns anything on.
- Design's canvas keeps its full size. Object positions are never rewritten.
- A screen with its own Page height scrolls, as now.
- Existing play links, embeds and lessons, App Builder's three screen sizes, and the rule that a site with an app can't be shared by link.
- An app in a page keeps running when full screen opens or closes. Never move or reload its iframe.

### What's saved

| Where | Field | Values |
|---|---|---|
| App project | `fit` | Missing: off. A whole number from 0: the space under the lowest object |
| Site's list of apps | `fit: [width, height]` | The fitted shape, with the credits line. Missing: not fitted |
| Site's list of apps | `spare` | How much empty space an unfitted app has, for the note in its settings. It changes nothing in the export |
| App on a page | `size` | Missing: Normal. `wide` or `whole` |
| App on a page, Text section | `fill` | `yes`: it has the full screen button |

Site Builder's `VERSION` goes from 15 to 16. Drop a bad value when a file is opened, and don't refuse the file. Check that `VERSION` is still 15 first, as another build may have taken 16.

### Stage 1: fit an app, in both tools
**This can go live by itself,** and is worth doing alone: it's what makes Learn Twinkle's page look wrong. It has to include the Site Builder half. App Builder's half is harmless without it, but the page would still keep the old space.

- **`shared/app-size.js`** (new), from the mock-up. It's the only place that works out a height. Import `DEVICES` sizes from one place if the layer rules allow it, or add a test that the two lists match.
- **App Builder**
  - `src/player.js`: both `setSize` calls use `playSize`.
  - `src/app-player.js`: when fitted, no gaps or frame round the app, it can grow to 4 times, and it doesn't take the focus on loading.
  - `src/views/design.js`, `src/views/run.js`, `src/style.css`: the tick, **Space at the bottom**, the line on Design, and Run's note about something past the bottom.
  - `src/core/event-text.js` (`SETTINGS`) and `event-text-read.js` (`SETTINGS`, `readAppLine`): a line such as `- fit: 16`. Check it goes there and back. Any list of app settings in the AI prompt needs it too.
  - Message and Ask boxes in a short frame: they must fit or scroll, with their buttons reachable, at 390 pixels wide. The mock-up didn't solve this.
- **Site Builder**
  - `src/core/apps.js`, `ui/app-upload.js`, `ui/app-field.js`: work out `fit` or `spare` when an app is added or replaced. **Replace** must also remove an old `fit`.
  - `src/core/tree.js`: keep both fields, and the new `VERSION`.
  - `src/core/generate.js`: a class and an `aspect-ratio` rule for each fitted app. Preview must give the same height.
  - `src/core/html-to-parts.js` (about line 522): it compares the iframe's classes exactly, so teach it the new one, or a typed page loses its app. Add new classes to `RESERVED_CLASSES` in `components.js`, in every stage.
  - `src/app-ai-bundle.js` (`readApp`): set `fit` to 16 when the app's text doesn't say. `ui/ai-window.js` (about line 380) builds the site's app entry by hand, so give it the shape as well, and **Try the app** the same height.
- **An app already in a site** isn't fitted until someone turns the fit on in App Builder and uses **Replace**. The note in Settings says so.

### Stage 2: size on the page
- `src/core/types.js`, `ui/props.js`, `ui/app-field.js`: **Size on the page**, only for an app that sits straight on the page. In a column or a section, hide it and ignore a saved value.
- `src/core/generate.js`: the box round the app and its rules, from `markup.js`. No box for Normal without full screen, so today's HTML stays the same.
- An app that isn't fitted never grows past its own size in `app-player.js`. In a Wide or Whole page box it must grow. Pass that in the iframe's address (such as `#grow`), as one app file can be used in two places.
- `ui/preview.js`: use the window's height, not `svh`, as the preview frame is as tall as the page.
- `core/site-text.js`, `site-text-read.js`: the size and full screen as settings after the app's name. `site-text-read.js` refuses every App setting now (about line 209). Text without them reads as it does today.
- `core/html-to-parts.js`: read the box back as one App part, with its size.

### Stage 3: full screen
- **`src/full-screen.js`** (new), from the mock-up. The export and Preview use the same code, as `behaviour-dom.js` does. `tools/build.mjs` needs its source as text, the way it does `__PAGE_BEHAVIOUR_SOURCE__`.
- `core/types.js`, `ui/props.js`: the tick on App and Text section. Not on rows, cards, galleries or tables yet.
- `core/generate.js`, `src/app.js`: the button (hidden until the script runs) and `js/full-screen.js`, only on pages that use it.
- `ui/preview.js`: Escape closes full screen first and leaves Preview second, also from inside an app. Hide the page's other apps while one is full screen.
- `core/apps.js`, App Builder's `src/app-player.js`: the messages between the page and the app. Only listen to the frame it opened.
- `src/view-page.js`: the button works for a section in a shared link.
- `ui/code.js` and `ui/outline.js`: the JS tab and the tags show what's really exported. `html-to-parts.js` and `site-text*.js` keep the tick.
- **Watch for** a parent with `transform` or `filter`, which breaks `position: fixed`. A page's own CSS can do that, so test one.

### Test
Use made-up apps and pages. Turn the mock-up's checks in `shots.mjs` into real tests, and add to the files already there.

| Stage | Unit | Browser |
|---|---|---|
| 1 | Heights: hidden objects, several screens, a scrolling screen, sounds without a player, an empty app. Event Text and the site file there and back. Files from before | Fitted and unfitted apps in Run, Preview and the export. A Message and an Ask box on a phone. Replace, both ways. Create with text gives a fitted app |
| 2 | Each size's HTML and CSS, valid. Site text and typed HTML there and back | Wide and Whole page at 1366 × 768, 1180 × 820 and 390 wide, with no sideways scrolling. An unfitted app grows |
| 3 | The script is there only when used. The file opens in both directions | Escape, focus, Tab, the same place on the page, and the app carrying on. The export opened from a folder. The page with JavaScript off. The verse at each size, with nothing cut off |

- **Every stage:** a site and an app with nothing turned on give exactly the same output as before. Save that output before you start.
- `tests/webkit` for stage 3. It isn't a real iPad, so ask Matthew to try one, with sound.
- `shared/` belongs to both tools: run both sets of unit tests, and rebuild both. While fixing, run only what failed. Let the branch's checks do the full browser runs.

### How to work
- One branch and one release for each stage, in order. Stop after each for Matthew to try it. Merging needs his yes.
- Both tools go up a version in stages 1 and 3. Site Builder takes `app-player.js` from the live App Builder, so publish them together. Rebuild `app-ai.js`.
- Before starting, check `NOW.md` for other work in `generate.js`, `tree.js`, `preview.js` or `types.js`. The Google Form build would change some of them too.
- Update the guides and What's new when a stage goes live.
- **Cheaper model:** stages 1 and 2 suit one. Stage 3 has the riskiest parts (focus, Escape, Preview), so have a stronger model check it.
- **Not part of this:** in an exported page, the Behaviour button (`button.button`) shows the browser's own border and font. It's a small fix by itself.

## Brief for the mock-up (orchestrator, 25 Dec 2026)
**For** Claude, in a new chat. **Make** a clickable mock-up Matthew can judge, using Learn Twinkle as the example. The files are on the branch `learn-a-song`. Don't change `src/`.

**Look first at** how `ai-music-coach` does it (public, `edu-matthew-pham/ai-music-coach`): `FULL_SCREEN_JS` in `chord_sheet.py` and `melody_lanes.py`, and the comments on full screen in `main.py`. It fills the browser
window with CSS instead of asking the browser for real full screen, and explains why. Then see what App Builder already has: Full screen in Run and in embedded play links.

**Show these,** at 1366 × 768 and 1180 × 820, with one phone width:
1. **Learn Twinkle before and after,** with the piano fitted to its keys.
2. **Turning on the fit** in App Builder. What happens when something is moved below the bottom, or appears only while the app runs? What about an app with several screens of different heights?
3. **Choosing a size** in the app's settings in Site Builder. Say what **Whole page** does when the page has other parts.
4. **Full screen on the piano,** then on the verse, and coming back to the same place on the page.
5. **Turning full screen on** for an ordinary section, and what a visitor sees.

**Work out, and give a suggestion for each**
- **Fitting things in full screen.** Someone playing an instrument can't scroll, so aim for everything needed on one screen. The coach hides the intro, keeps the controls in place, uses more columns when there's
  room, and turns pages instead of scrolling (`FLOW_JS` in `melody_lanes.py`). For an app, that means scaling the whole app until its width or height fits, with nothing cut off. For an ordinary section such as
  the verse, compare larger text with two columns, and say what happens when it still doesn't fit. Turning pages is probably for later: say if Learn Twinkle needs it.
- **Escape.** It leaves Preview now, even from inside an app. When a section is full screen, it should close that first.
- The button's words and place, keyboard focus going in and coming back, and what a screen reader is told.
- Whether full screen needs JavaScript in the export, and what happens if that doesn't load.
- Whether **Open the app by itself**, in its own tab, is still needed once full screen exists. Phones may be the reason to keep it.
- Shared links, Replace, and a site saved before this existed.
- Whether **Behaviour** could open a section full screen later. A line is enough.

**Keep to these**
- **Existing apps and sites look exactly as they do now** unless someone turns this on. Say what a new app should start with.
- In full screen an app gets bigger and keeps its layout. Rearranging itself is a much bigger job, for later.
- Look for the smallest change to App Builder that does part 1. Its lessons and shared links use the current sizes.

**How to work.** Branch `app-size-mockup`, from `main`. Put the mock-up in `site-builder/plans/app-size-mockup/`. Push when you start, after each piece, and when you stop to ask something. Keep "Where it's up to" current.
There's no full test run to wait for, as neither tool changes.

**When it's ready,** give Matthew the mock-up and only the choices that are really his, one at a time, each with your suggestion. **Once he's happy, write the implementation brief here,** so a cheaper model can build it: the
decisions, the files to change, the stages, what to test, and what must not change. Say if part 1 can go live by itself, before the rest. Then merge the notes and mock-up into `main`, and stop.

## Later, not now
- Apps that rearrange themselves for the space.
- **Messages between two or more apps on one page,** passed on by the page. From the earlier messages plan: only offer apps that can take the value, one missing app doesn't stop the others, and no loops between apps. One app and its page comes first.
- Lists or tables in a message, shared data, and messages between pages.
