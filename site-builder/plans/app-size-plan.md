# Apps and sections that use the space they need

> An app takes the room it needs on the page, and any section worth concentrating on can fill the screen.

## Where it's up to
**25 Dec 2026** · Direction agreed. The mock-up is **started**, on the branch `app-size-mockup`. **No build is approved.** This replaces the "Bigger apps in a page" plan of 23 Dec, and keeps what was agreed there.

**Agreed (Matthew)**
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
