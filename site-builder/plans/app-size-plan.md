# Apps and sections that use the space they need

> An app takes the room it needs on the page, and any section worth concentrating on can fill the screen.

## Where it's up to
**25 Dec 2026** · Direction agreed. The mock-up is ready, on the branch `app-size-mockup`. **Waiting for Matthew:** try the mock-up, and say what to change or that he's happy with it. **No build is approved,** and the build brief comes after he's happy. This replaces the "Bigger apps in a page" plan of 23 Dec, and keeps what was agreed there.

**Agreed (Matthew)**
- **New apps start with the fit off. Apps made with a page in Site Builder's Create with text / AI start with it on** (25 Dec). *Why:* an app that runs by itself wants the whole screen, and lessons use today's sizes. *Turned down:* off for every new app, and on for every new app.
- Keep a clean split: Site Builder makes pages, App Builder makes things that work, and an embedded app joins them.
- App space should be more flexible. App Builder was designed for apps that run by themselves, so its fixed screens waste space inside a page.
- Different sections can go full screen, as in `ai-music-coach`, where the chords, the melody and the mixer each have their own button.

## Why now
[Learn Twinkle](https://github.com/edu-matthew-pham/waypoints-tools/tree/learn-a-song/site-builder/plans/learn-a-song) put a small piano in a page. The keyboard fills the top third of the app. Below it is a large
empty area, with a second scrollbar beside it. A wide app can't be shorter than 720 pixels (`DEVICES` and `sizeOf` in `app-builder/src/core/project.js`).

## The three parts

| Part | What it does | Tool |
|---|---|---|
| **1. Fit the app to what's in it** | The app is only as tall as it needs to be. The chord finder becomes a strip | App Builder |
| **2. Size on the page** | **Normal**, **Wide** (past the text column) or **Whole page** (the main thing on the page, with the navbar still above it) | Site Builder |
| **3. Full screen on a section** | A button on an app, or on any section where the maker turns it on, such as a song's words | Site Builder |

Part 1 comes first, as it's what makes the page look wrong now.

## The mock-up
Download [index.html](app-size-mockup/index.html) and open it. It's the real App Builder 2.11.0 and Site Builder 0.51.0 with these settings put in, plus finished pages made by the same code. It keeps nothing.

| Moment | Pictures |
|---|---|
| 1. Before and after | [Now](app-size-mockup/1-now.jpg) · [Fitted](app-size-mockup/1-fitted.jpg) · [On a phone](app-size-mockup/1-fitted-phone.jpg) |
| 2. Turn on the fit | [Piano](app-size-mockup/2-fit.jpg) · [Three screens](app-size-mockup/2-three-screens.jpg) · [Something moved past the bottom](app-size-mockup/2-past-the-bottom.jpg) · [Tablet](app-size-mockup/2-fit-tablet.jpg) |
| 3. Choose a size | [The setting](app-size-mockup/3-setting.jpg) · [Wide](app-size-mockup/3-wide.jpg) · [Whole page's setting](app-size-mockup/3-whole-page-setting.jpg) · [Whole page](app-size-mockup/3-whole-page.jpg) |
| 4. Full screen | Piano: [computer](app-size-mockup/4-piano.jpg) · [tablet](app-size-mockup/4-piano-tablet.jpg) · [phone](app-size-mockup/4-piano-phone.jpg) · [phone sideways](app-size-mockup/4-piano-phone-sideways.jpg). Verse: [computer](app-size-mockup/4-verse.jpg) · [tablet](app-size-mockup/4-verse-tablet.jpg) |
| 5. Turn on full screen | [The setting](app-size-mockup/5-setting.jpg) · [Preview](app-size-mockup/5-preview.jpg) · Tablet: [setting](app-size-mockup/5-setting-tablet.jpg) · [Preview](app-size-mockup/5-preview-tablet.jpg) |

Its code is in `app-size-mockup/src/`, joined to copies of the real tools by `build.mjs`. `shots.mjs` takes the pictures and checks Escape, focus, coming back to the same place, and that nothing in the verse is cut off.

## What the mock-up suggests
All of this is *suggested*, not agreed.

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
- Messages between a page and its app (`app-messages-plan.md`).
