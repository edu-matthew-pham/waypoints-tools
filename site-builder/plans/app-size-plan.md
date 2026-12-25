# Apps in a page: their size, and messages between them

> An app takes the room it needs on the page, and the page and the app can tell each other things.

## Where it's up to
**Stage 5, full screen (25 Dec 2026):** built on `claude/project-thread-n51wio` (App Builder 2.15.0, Site Builder 0.56.0, saved format 20). GitHub’s full tests passed on `bdb4c3c`: Site Builder run 51783725930 (with WebKit) and App Builder run 51783725890. Only notes changed after it. **Not merged:** waiting for Matthew to try it and say yes.
- The example is in `plans/app-size-stage-5/`. Tests are in `tests/full-screen.test.js` and `tests/browser/full-screen.test.mjs`, which WebKit runs too.
- **Different from the mock-up in small ways:** a section too long to fit now scrolls down (in the mock-up it would have gone sideways). What's behind is hidden, not only covered, and a part's own CSS or a parent's `transform` or `filter` can't leave some of the page showing. The app tells the page if it's a wide shape, so the "turn your phone" hint also works for a Whole page app.
- **An app inside a section** can have its own button. If the section goes full screen, the app in it takes at most 60% of the height, and isn't enlarged with the words.
- **The channel:** the page opens a private one each time (`app-player:screen`), separate from an app's messages, so neither can close the other.
- **Text for a site** can say `full screen` after an app's name. The AI prompt doesn't mention it, and a Text section has no text form yet.
- **Good to know:** a wide app that is already **Wide** on the page, like the piano, hardly grows on a computer. It helps most on a Normal app, and on a phone held sideways.
- **Not tested:** real Safari, a real iPad or phone, a screen reader.

**Stage 4, size on the page (25 Dec 2026):** built on `claude/project-thread-v1m7vu`, on top of stage 3's branch (App Builder 2.14.0, Site Builder 0.55.0, saved format 19). GitHub's full tests passed: Site Builder run 51774207383 and App Builder run 51774207437 on `d66229b` (only notes changed after it). Matthew said to merge (25 Dec). **Next:** stage 5, full screen.
- **An app that scales as one piece is fine for now** (Matthew, 25 Dec). A second layout for phones is only a possible later idea.
- **Keep in view while scrolling** is built. Matthew said yes (25 Dec). *Why:* otherwise a letter pressed in the verse lights a piano that has scrolled away. *Turned down:* leaving it to a rule in Your CSS.
- **Built differently in small ways:** no Keep in view for a Whole page app, as it would cover the rest. A kept app is at most 60% of the window's height, and doesn't stick on a window under 500 pixels tall. Text for a site can say `wide`, `whole page` and `keep in view` after an app's name; the AI prompt doesn't mention them yet.
- The example is in `plans/app-size-stage-4/`.
- **Not tested:** real Safari, a real iPad or phone, a screen reader. With an app kept in view, tabbing back up the page could leave the focused button behind it.

**Stage 3, fit an app (25 Dec 2026):** built on `claude/project-thread-vq9sbb` (App Builder 2.13.0, Site Builder 0.54.0, saved format 18). GitHub's full tests passed: App Builder run 51771242370 on `5c54014` (nothing in App Builder changed after it) and Site Builder run 51772968747 on `1bd9a32`, with WebKit. Matthew said to merge (25 Dec). **Next:** stage 4, size on the page.
- The example is in `plans/app-size-stage-3/`.
- **Fixed on the way:** saving a site dropped what had been read from an app about its messages (live since 0.52.0), and Undo and the browser's own copy did too. `packed` in `core/tree.js` now keeps it.
- **Built differently in small ways:** a fitted app's keyboard hint has its own line under the app, like the sound credits, so it isn't cut off.
- **Not tested:** real Safari, a real iPad or phone, a screen reader, sound.

**Stage 2, class looks (25 Dec 2026):** built on `claude/project-thread-je2brm` (Site Builder 0.53.0, saved format 17). GitHub's full tests passed on `24dd851` (run 51766326351, with WebKit). Matthew said to merge (25 Dec). **Next:** stage 3, fit an app, on a new branch from `main`.
- The example is in `plans/app-size-stage-2/`. Tests are in `tests/class-looks.test.js` and `tests/browser/class-looks.test.mjs`.
- **Built differently in small ways:** a new look gets an outline only when its first property is a colour. The class view's counts and outlines are redrawn from Preview's own layout step, so they follow size changes, pictures and runs.
- **Still open:** real Safari, a real iPad, a screen reader. Matthew watches one or two students use it: can they tell Add class from Set class style?

**Stage 1, messages (25 Dec 2026):** built on `app-size-stage-1-messages` (App Builder 2.12.0, Site Builder 0.52.0, saved format 16). Started by ChatGPT, then checked and finished by Claude. Matthew said yes to merging (25 Dec). **Next:** stage 2, class looks, on a new branch from `main`.
- **Fixed after the first GitHub run:** App Builder's Properties stopped with an error when nothing was picked, so projects didn't open. A test now covers it.
- **Matched to this plan:** an app's message can be sent on to another app, but not back round to the first, straight away or through others. The first build refused every app. A typed page keeps only the iframe ids Behaviour makes, so an id someone typed stays in their HTML.
- **Also covered by tests:** a slow or silent app, too many messages, making both events from the lists, a site saved by 0.51.0 in Behaviour, Preview and the export, an app with its own WebPage object, and `WebPage sends …` as a step in App Builder's Tests tab.
- **GitHub's full tests passed** on `a88d382`: Site Builder run 51756560916 (with WebKit) and App Builder run 51756560920. Only this note changed after that.
- **Not tested:** real Safari, a real iPad (open: does pressing a letter on the page first start the sound?), a screen reader. After trying it, Matthew watches one or two students use it.
- The example is in `plans/app-size-stage-1/`.
**25 Dec 2026** · Matthew asked for app size and messages in one plan, so this covers both, and replaces `app-messages-plan.md`. He was happy with both mock-ups. Then he asked for Behaviour's events to be clearer, and worked out how classes should behave. He said to put all of that in the plan, and it's in the mock-up and the brief too, apart from the two advanced features. He's happy with the new mock-up, including the helpers.
- The [build brief](#build-brief-25-dec-2026) is ready, in five stages. **Next:** stage 1, messages, in a new chat, when Matthew pastes the prompt for it there. Stage 1 is now built, as above.

**Agreed (Matthew)**
- **New apps start with the fit off. Apps made with a page in Site Builder's Create with text / AI start with it on** (25 Dec). *Why:* an app that runs by itself wants the whole screen, and lessons use today's sizes. *Turned down:* off for every new app, and on for every new app.
- Keep a clean split: Site Builder makes pages, App Builder makes things that work, and an embedded app joins them.
- App space should be more flexible. App Builder was designed for apps that run by themselves, so its fixed screens waste space inside a page.
- **Messages matter more than size** (25 Dec: "The more important thing is that they also communicate"), and both go in one plan.
- **Messages work as the mock-up shows, and are built before size** (25 Dec, after trying it). *Turned down:* size first.
- **Behaviour keeps changing classes, and CSS sets the look** (25 Dec). *Why:* it's how a web page does it. App Builder keeps its own way: groups, conditions and Set colour.
- **There are two patterns to teach** (25 Dec): changing which things have a class, then changing what a class looks like.
- **Each class action is named by what it does:** Add class, Remove class, Toggle class, Match class and Set class style (25 Dec). *Turned down:* Change a class, which sounds like changing its look, and Switch class, as a part can have several classes and adding one doesn't replace the others.
- **An event can change a class's look as well** (25 Dec). *Turned down:* only a fixed rule in Your CSS.
- **Adding several classes at once, and clearing them, are advanced features** (25 Dec).
- **The class events, and the helpers that show what a class touches, work as the mock-up shows** (25 Dec, after the mock-up). The helpers are built with class looks, in stage 2, after messages. *Turned down:* leaving the helpers for later.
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

Of these, part 1 comes first, as it's what makes the page look wrong now. Messages come before all three (see Build order).

## Messages
An app says what it **sends** and what it **gets**. Each message is a **param** (its name) and a **value**, like micro:bit's "radio send value". The param only names the value: it isn't a variable and stores nothing. The page's Behaviour does the rest. In Learn Twinkle:

| Who starts it | Message | What happens |
|---|---|---|
| Someone presses G on the piano | param `chordChosen`, value G | The page lights up the G tip, and every word played with G |
| Someone presses G over the words | param `showChord`, value G | The piano lights G's three keys and plays them |

Matthew was happy with this in the mock-up on 25 Dec, so it's what the build follows.

**In App Builder**
- **One tick, "Send messages to the web page it's in",** off by default. It has two short tables, **Sends to the page** and **Gets from the page**, with the columns **Param** and **Values it can have** (such as C, F, G).
- **The page is one more object, WebPage,** and uses the blocks an Embed already has: "WebPage sends param showChord", `WebPage.showChord` for its value, and "Send to WebPage param chordChosen value …". Only the words shown differ from an Embed's, because "chordChosen = …" looked like setting a variable (Matthew, 25 Dec). So it's a small change. *Turned down:* new blocks of its own.
- **In Run,** "The web page" sits under the app. It shows what the app sent ("param chordChosen, value F"), and has a button for each value the page could send.

**In Site Builder's Behaviour**
- **Two new ways to start an event:** an app sends something, or **any button with a class** is pressed. So one event covers all 22 letters over the words.
- **Send something to an app,** with a box for **Param** and a box for **Value**. The value is the button's own words, or one you choose. 
- **Match class** is new. You pick a target, a part or a class, for each value. The class goes on the target that matches and comes off the others. This is the first gap Learn Twinkle found: how the page picks the right tip. *Turned down:* choosing a part by a name the app sends, as an app could then reach any part of the page.
- **Each event shows its action and its target in separate, named rows.** The order is App Builder's: what happens, then what it happens to. Construct puts the target first. App Builder writes both in one sentence, such as "Set Chosen text to …". Behaviour uses rows, because one match can have several targets. A param, a value and a class each have their word beside them, with no dot before a class. *Turned down:* one sentence with the classes in it.
- **Everything is picked from lists,** as the site reads the names and choices from the app when it's added or replaced. If a name goes missing, the event stays and asks to be repaired.
- **Letters that are part of the words stay visible** if the script doesn't load. Other Action buttons stay hidden until it does, as now.

**Cases for Match class** (the mock-up does the first four)

| Case | What happens |
|---|---|
| A value with no target, such as "none" | The class comes off every target, so nothing stays marked. The event says "any other value: nothing" |
| A **Clear** button | An event with the same matches, on a button called Clear. Its word matches nothing, so it clears |
| A part that has other classes | They stay. Add, Remove, Toggle and Match change only the class they name |
| Two events mark the same parts, such as the piano and the letters | Allowed only when both have the same matches for that class, and do nothing else but send or set a class's style. Otherwise both stop, and say "Another event controls the same button or state" |
| Toggle in one event and Match in another, for the same class and part | Both stop, with the same message. Behaviour already does this for any two events that change the same class on the same part |
| Two values share a target | It's marked for both |
| Capitals | "c" isn't "C" |
| A part that starts with the class | It's marked from the start, until a value comes |

### Two patterns for classes

| Pattern | What changes | Actions | Example |
|---|---|---|---|
| **1. Which things have a class** | The parts | Add, Remove, Toggle, Match class | Press G, and the G tip gets `chosen` |
| **2. What a class looks like** | The look of everything that has it | Set class style | Someone picks blue, and everything `chosen` turns blue |

Teach the first one first. It covers most cases, and the looks stay in the CSS. The second is for a value nobody knows beforehand, such as a colour someone picks.

[Webflow](https://help.webflow.com/hc/en-us/articles/42832337629075-Actions-and-animations) also offers add, remove and toggle for classes. This is from its help pages, not from using it. Match is our own.

**The starting look**
- The window for a class action has a small table: **1. Set how class chosen looks at the start**, then **2. Set the class on its target**. The table is the class's own rule in Your CSS (`.chosen { … }`). It's written once, when the event is saved, as one Undo, and nothing else keeps a copy.
- The event's own row says which properties the look sets, or "no CSS yet".

**Set class style: how it works**
- **It uses a CSS variable,** and only one line of the student's rule changes, where they can see it:
  ```css
  .chosen { background: var(--chosen-background, gold); }
  ```
  `gold` is the start. The event sets `--chosen-background` on the page (`document.documentElement.style.setProperty`), and everything with the class follows, including parts that get the class later. *Turned down:* changing the rule itself from JavaScript, as a browser can block that when a page is opened from a folder, and a style on each part, as parts that get the class later would miss it.
- **When the page loads again** it's back to the start. Nothing is kept, and the saved CSS never changes while the page runs. **Restart** in Behaviour does the same.
- **The value** is the same every time, one for each value the event can have, or what was sent.
- **What it can change:** background, text colour, border colour, text size, rounded corners and opacity. The property has to be in the table first, so there's always a start to go back to.
- **A sent value is checked before it goes into CSS.** It has to be one plain colour, size or number for that property, up to 100 characters. Anything with `url(`, `var(`, `;`, a brace or a backslash is refused, so a message can't load a file or add other CSS. A refused value changes nothing, and Behaviour says so: "F isn't right for background, so nothing changed".
- **Two events can set the same look,** such as a Blue button and a Pink one. The last one pressed wins.

**Advanced, in Everything only** (Matthew, 25 Dec: "only as an advanced feature"; the details are *suggested*, and they aren't in the mock-up)
- **Add class and Remove class can take several classes,** separated by spaces, as in HTML. In Layout, two actions do the same.
- **Clear classes** takes off every class that this page's events can add, from the target. **Classes given in Design stay.** Without that, clearing the C tip would take off `chord-c-use`, and the next press of C couldn't find it. It would also lose its card look. The window lists what comes off and says "Classes from Design stay". A class given in Design stays even if an event also uses it.
- Clear classes can be used beside other events that change the same class, as clearing up after them is its job.
- An event made in Everything still shows and runs at the other levels.

### Seeing what a class touches
Matthew asked for visual helpers that unpack which CSS and which parts a class connects to, and likes the idea (25 Dec). He's happy with the first two, as the mock-up shows them. The other two are only ideas.

1. **The class view.** Above the events is a row with every class they use. Press one to see its CSS and the line it's on, how many parts have it now, how many more could get it, and what each event does with it.
2. **Outlines on the page.** Pressing a class also outlines its parts: a solid line has it now, a dashed one could get it. They follow each run. Pointing at an action, or tabbing to it, outlines its targets. On a tablet, pressing the class does the same job.
3. **A run, step by step** (not in the mock-up): value C, matches `chord-c-use`, 13 parts get `chosen`, background gold. Behaviour's last line already says most of this, so it would mean laying it out.
4. **Try it** (not in the mock-up): a tick that puts a class on its targets for a moment, without running an event.

**Where the ideas come from:** pressing a class to outline everything with it is in [Webflow](https://help.webflow.com/hc/en-us/articles/33961362040723), and ticking a class on and off is in [Chrome's DevTools](https://developer.chrome.com/docs/devtools/css/reference). They're two references among several, not something to match (Matthew, 25 Dec). *Suggested aim:* match real CSS and JavaScript, and be clear to a student.

**Stage:** 1 and 2 are in stage 2, with class looks, as they explain the same thing (Matthew, 25 Dec). 3 and 4 wait until later, after watching students use it. **Find a class** already finds every use across the site and links to the rules, so share its lookup (`classUses` in `ui/css-editor.js`) and link to it. The class view is only about this page and its events.

**Found in Behaviour now:** Add in one event and Remove in another can't be used on the same class and part, so a Highlight button and a Clear button can't be made that way. Toggle, Match or Clear classes does the job. Leave the rule as it is.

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

## Build order
1. **Messages,** one app and its page. It matters most, and Learn Twinkle can use it straight away.
2. **Class looks:** the starting look in the event's window, and Set class style. Straight after messages, by itself (Matthew, 25 Dec), with the helpers. Learn Twinkle works without it, so messages can go live sooner.
3. **Fit an app to what's in it.** It's small once stage 1 is in, as both read facts from the app and change `app-player.js`, `apps.js`, `tree.js` and App Builder's Properties.
4. **Size on the page,** with Keep in view.
5. **Full screen.**

Each stage can go live by itself. Doing them one after another, in one chat, avoids two chats changing the same files.

## The mock-up
Download [index.html](app-size-mockup/index.html) and open it. It's the real App Builder 2.11.0 and Site Builder 0.51.0 with these settings put in, plus finished pages made by the same code. It keeps nothing. It opens on the messages, and the size moments are beside them.

| Moment | Pictures |
|---|---|
| A. Page and piano | [From the page](app-size-mockup/6-from-the-page.jpg) · [From the piano](app-size-mockup/6-from-the-piano.jpg) · [On a phone](app-size-mockup/6-from-the-page-phone.jpg) |
| B. The app's side | [The setting](app-size-mockup/7-setting.jpg) · [Events](app-size-mockup/7-events.jpg) · [Send to the page](app-size-mockup/7-send.jpg) · [Run](app-size-mockup/7-run.jpg) |
| C. The page's side | [Behaviour](app-size-mockup/8-events.jpg) · [An app sends something](app-size-mockup/8-app-sends.jpg) · [A button sends to an app](app-size-mockup/8-buttons.jpg) · [Match class](app-size-mockup/8-match.jpg) · [The starting look](app-size-mockup/8-look.jpg) · [Set class style](app-size-mockup/8-style.jpg) · [What a class touches](app-size-mockup/8-class.jpg). Tablet: [Behaviour](app-size-mockup/8-events-tablet.jpg) · [app](app-size-mockup/8-app-sends-tablet.jpg) · [button](app-size-mockup/8-buttons-tablet.jpg) |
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
**For** a new chat. Matthew pasting the prompt there approves building that stage on a branch, not merging it. Follow the mock-up: it's the behaviour he saw, and its code works. `app-size-mockup/build.mjs` has a list, `JOINS`, with every change it made
to the real files for size, `joins-messages.mjs` has the ones for messages, and `app-size-mockup/src/` has the new code. Move that code into `src/` properly. Don't copy the mock-up's page, samples or `shell.js`.

### Decided
- New apps start with the fit off. Apps made with a page in Create with text / AI start with it on, with 16 of space.
- The behaviour to build is what's under "Messages" and "What the size mock-up suggests". Matthew was happy with both mock-ups (25 Dec). **Keep in view while scrolling** is only a suggestion: ask him in stage 4. If the build has to differ from one of them, ask first.
- **Every screen says "param" and "value"** for a message, never `name = value` (Matthew, 25 Dec). That covers settings, blocks, Behaviour, results, problems and guides. Embeds keep their own words.

### Must not change
- With nothing turned on, an app plays at today's size, and a site's exported HTML and CSS are the same to the letter. No migration turns anything on.
- **Page events saved in 0.51.0 open, run and save the same.** The new names only change words on screen: `changeClass` with `add`, `remove` or `toggle` is saved as it is today, and nobody has to edit an old event. Keep a site saved by 0.51.0, with each of today's actions, as a test file, and check it in Behaviour, Preview and the export. Their exported script may change, as its shared part grows.
- The blocks, names and messages of Embeds.
- Design's canvas keeps its full size. Object positions are never rewritten.
- A screen with its own Page height scrolls, as now.
- Existing play links, embeds and lessons, App Builder's three screen sizes, and the rule that a site with an app can't be shared by link.
- An app in a page keeps running when full screen opens or closes. Never move or reload its iframe.

### What's saved

| Where | Field | Values |
|---|---|---|
| App project | `webPage` | Missing: no messages. `{ sends, listens, choices }`, as in the mock-up |
| Site's list of apps | `messages` | `{ sends, listens, choices }`, read from the app |
| A page's events | New triggers `pressedAny` and `appSends`, a new action `send`, `match` as a fourth `operation` of `changeClass`, and in stage 2 a new action `classStyle` | As `behaviour-part.js` checks them. The mock-up saves the match as an action of its own; the build saves `{ type: 'changeClass', operation: 'match', stateClass, choices }`. `classStyle` is `{ type, target: { kind: 'class', value }, property }`, with `value`, or `choices`, or neither for what was sent |
| App project | `fit` | Missing: off. A whole number from 0: the space under the lowest object |
| Site's list of apps | `fit: [width, height]` | The fitted shape, with the credits line. Missing: not fitted |
| Site's list of apps | `spare` | How much empty space an unfitted app has, for the note in its settings. It changes nothing in the export |
| App on a page | `size` | Missing: Normal. `wide` or `whole` |
| App on a page, Text section | `fill` | `yes`: it has the full screen button |

Site Builder's `VERSION` goes up by one in each stage that saves something new: 16 for stage 1, if it's still 15 then. Drop a bad setting when a file is opened, and don't refuse the file. A malformed event still refuses the file, as now.

### Stage 1: messages between one app and its page
**This can go live by itself.** Matthew chose to build it first.

- **`shared/app-messages.js`** (new): the checks both tools need, from `web-page.js` and `embed-bridge.js`. A name on the list, one plain value, and one of its choices. `core/embed-bridge.js` keeps its own exports, as other code uses them.
- **App Builder**
  - `src/core/web-page.js` (new): the page as an object called **WebPage**, from the mock-up's `web-page.js`. It's added when an app runs or is checked, and never saved in the app's screens.
  - `src/core/runtime.js` (the `Runtime` constructor) and `src/core/project.js` (`scopeFor`, `exprScopeFor`): add WebPage only when messages are on. With them off, nothing about the scope changes.
  - **The name WebPage:** an app that already has an object or group with that name must keep working. Don't add the page's WebPage there. The setting says to rename the object first.
  - `src/player.js`: `toPage`, `fromPage`, and never draw WebPage on the stage. Check the live values, Map and Tests tabs show it sensibly, or not at all.
  - `src/app-player.js`: `connectToPage`. It does nothing when the app isn't in a frame.
  - `src/views/design.js`: the tick, and the two tables with **Param** and **Values it can have**. Show it at the levels where Embed shows, not in the lessons for beginners.
  - `src/views/run.js`: "The web page" under the app. `src/ui/sheet-dialogs.js`: the tile says "The page it's in". There and in `src/ui/event-sheet.js`, `blockLabel` changes the words for WebPage only.
  - `src/core/event-text.js` and `event-text-read.js`: lines such as `- sends to the page: param chordChosen (C, F, G)` and `- gets from the page: param showChord (C, F, G)`. The event lines keep an Embed's form, `Send chordChosen = "G" to WebPage`, so there's one way to write and read them. Read them before the events, as the events use the names. Check they go there and back.
  - Changing a name in Properties doesn't change the events that use it, the same as an Embed's names now. Problems has to say which event is wrong.
- **Site Builder, reading the app**
  - `core/apps.js`, `ui/app-upload.js`, `ui/app-field.js`, `ui/ai-window.js`: save `messages` when an app is added, replaced or made with AI. **Replace** also removes old ones. `core/tree.js`: keep them, checked, and the new `VERSION`.
- **Site Builder, Behaviour**
  - `src/behaviour-dom.js`: becomes the mock-up's `page-behaviour.js`. It runs in Preview and is copied into the export, so it can't import anything.
  - `src/behaviour-runtime.js`, `core/behaviour.js`, `core/behaviour-draft.js`, `core/behaviour-script.js`, `ui/behaviour.js`: the new triggers and actions. `joins-messages.mjs` has every change. Tidy them into the files, as some are squeezed onto one line there. The list of events shows named rows (`showTrigger`, `showAction`), and a screen reader hears the whole action (`actionFull`). **Change a class** in the Action list becomes **Add class, Remove class, Toggle class** and **Match class**, grouped under **Classes**, and the Operation box goes. Show or hide, and Add, Remove and Toggle, get the same rows, and their classes lose the dot (`.highlight` becomes `class highlight`), also in results. These rename and redraw what's live in 0.51.0, but saved events and what they do stay the same. Update its guide, lessons and tests that use the old words. In this stage a class's look is a link to its rule in Your CSS, as now. The table comes in stage 2, so leave `look-table.js`, `classStyle` and the `look` row out. Build every case in the table under "Messages".
  - `core/generate.js`: an id on an app's iframe when an event uses it, and `disabled` in place of `hidden` on buttons picked by class. The id can't clash with one someone typed.
  - `ui/preview.js`: the running app sits in the builder's own page, not in the preview's frame, so pass `host` and `windowOf`. **Don't change either frame's sandbox.**
  - `core/html-to-parts.js`: accept the iframe's id, or a typed page loses its app. `ui/outline.js`: warn before deleting an app that an event uses, as it does for a button now. Copying a page keeps its events joined to the copy's own apps.
- **Limits the mock-up doesn't have:** at most 20 messages a second each way from one app. Drop the rest, and say so in Behaviour. If a frame loads something else, its old channel closes.
- **Unanswered:** if an app never says it's ready, Behaviour's result says so. On the finished page, the rest of the event still runs.
- **Behaviour has no text form** (`core/site-text.js` says so), so Create with text / AI can't join the page to the app yet. It can still make an app that has messages. Leave the joining for later.

### Stage 2: class looks
**Site Builder only.** It can go live by itself.
- **`ui/look-table.js`**, from the mock-up: the starting look, for every class action. It's a plain table of properties and values, with buttons for five common ones. The full table in `visual-css-plan.md`, with its sliders and **Any property**, isn't built. When it is, it should replace this one. Both use `css-edit.js` from that plan's mock-up, so move that into `core/`.
- The table shows a rule with exactly this class. Rules such as `.card.chosen`, page-only rules and ones inside `@media` stay as links to their line. If Your CSS has something broken, the table waits and says so.
- `core/behaviour.js`, `core/behaviour-script.js`, `core/behaviour-draft.js`, `behaviour-dom.js`: the action `classStyle`. The checks run again in the exported page, as an app can send anything. If someone takes the variable out of the rule, or the class out of Your CSS, the event asks to be repaired.
- Turning a line into `var(…)` happens on Save, in the same Undo. Taking the action away leaves the line as it is, as it still works.
- `core/css-cascade.js`, which **Why purple?** uses: check it reads `var(--x, gold)` sensibly.
- **The helpers** (agreed): the class view and the outlines, from the mock-up's `class-view.js`. The outlines are drawn over the preview, never in it. Redraw them when the page changes size, a picture loads or a run ends. A screen reader gets the counts in words, as the outlines are hidden from it.
- **The advanced part, last:** several classes, and **Clear classes**, in Everything. Build it as described under "Two patterns for classes".
- Saved events can hold something new, so `VERSION` goes up.

### Stage 3: fit an app, in both tools
**This can go live by itself.** It's what makes Learn Twinkle's page look wrong. It has to include the Site Builder half. App Builder's half is harmless without it, but the page would still keep the old space.

- **`shared/app-size.js`** (new), from the mock-up. It's the only place that works out a height. Import `DEVICES` sizes from one place if the layer rules allow it, or add a test that the two lists match.
- **App Builder**
  - `src/player.js`: both `setSize` calls use `playSize`.
  - `src/app-player.js`: when fitted, no gaps or frame round the app, it can grow to 4 times, and it doesn't take the focus on loading.
  - `src/views/design.js`, `src/views/run.js`, `src/style.css`: the tick, **Space at the bottom**, the line on Design, and Run's note about something past the bottom.
  - `src/core/event-text.js` (`SETTINGS`) and `event-text-read.js` (`SETTINGS`, `readAppLine`): a line such as `- fit: 16`. Check it goes there and back. Any list of app settings in the AI prompt needs it too.
  - Message and Ask boxes in a short frame: they must fit or scroll, with their buttons reachable, at 390 pixels wide. The mock-up didn't solve this.
- **Site Builder**
  - `src/core/apps.js`, `ui/app-upload.js`, `ui/app-field.js`: work out `fit` or `spare` when an app is added or replaced. **Replace** must also remove an old `fit`.
  - `src/core/tree.js`: keep both fields.
  - `src/core/generate.js`: a class and an `aspect-ratio` rule for each fitted app. Preview must give the same height.
  - `src/core/html-to-parts.js` (about line 522): it compares the iframe's classes exactly, so teach it the new one, or a typed page loses its app. Add new classes to `RESERVED_CLASSES` in `components.js`, in every stage.
  - `src/app-ai-bundle.js` (`readApp`): set `fit` to 16 when the app's text doesn't say. `ui/ai-window.js` (about line 380) builds the site's app entry by hand, so give it the shape as well, and **Try the app** the same height.
- **An app already in a site** isn't fitted until someone turns the fit on in App Builder and uses **Replace**. The note in Settings says so.

### Stage 4: size on the page
- `src/core/types.js`, `ui/props.js`, `ui/app-field.js`: **Size on the page**, only for an app that sits straight on the page. In a column or a section, hide it and ignore a saved value.
- `src/core/generate.js`: the box round the app and its rules, from `markup.js`. No box for Normal without full screen, so today's HTML stays the same.
- An app that isn't fitted never grows past its own size in `app-player.js`. In a Wide or Whole page box it must grow. Pass that in the iframe's address (such as `#grow`), as one app file can be used in two places.
- `ui/preview.js`: use the window's height, not `svh`, as the preview frame is as tall as the page.
- `core/site-text.js`, `site-text-read.js`: the size and full screen as settings after the app's name. `site-text-read.js` refuses every App setting now (about line 209). Text without them reads as it does today.
- `core/html-to-parts.js`: read the box back as one App part, with its size.

### Stage 5: full screen
- **`src/full-screen.js`** (new), from the mock-up. The export and Preview use the same code, as `behaviour-dom.js` does. `tools/build.mjs` needs its source as text, the way it does `__PAGE_BEHAVIOUR_SOURCE__`.
- `core/types.js`, `ui/props.js`: the tick on App and Text section. Not on rows, cards, galleries or tables yet.
- `core/generate.js`, `src/app.js`: the button (hidden until the script runs) and `js/full-screen.js`, only on pages that use it.
- `ui/preview.js`: Escape closes full screen first and leaves Preview second, also from inside an app. Hide the page's other apps while one is full screen.
- `core/apps.js`, App Builder's `src/app-player.js`: tell the app it's full screen, and hear its Escape. Use stage 1's private channel, not a second way of talking. An app with no messages still needs one for this.
- `src/view-page.js`: the button works for a section in a shared link.
- `ui/code.js` and `ui/outline.js`: the JS tab and the tags show what's really exported. `html-to-parts.js` and `site-text*.js` keep the tick.
- **Watch for** a parent with `transform` or `filter`, which breaks `position: fixed`. A page's own CSS can do that, so test one.

### Test
Use made-up apps and pages. Turn the mock-up's checks in `shots.mjs` into real tests, and add to the files already there.

| Stage | Unit | Browser |
|---|---|---|
| 1 | Every case in the match table. The checks: wrong name, wrong choice, too long, not a plain value. Triggers and actions saved, copied, repaired and refused. Event Text there and back. An app that already has an object called WebPage | Both ways, in Behaviour, Preview and the export, opened from a folder and from a server. Two copies of one app: only the right one answers. A message from another window is ignored. The app loads slowly, reloads, or never says ready. Too many messages. Mouse, keyboard and touch. JavaScript off |
| 2 | Exact edits to the rule: comments and other lines stay, no rule yet, a broken style sheet. Values refused: `url(…)`, `var(…)`, `red; position: fixed`, an empty one. Clear classes leaves Design's classes | A look for each value, a sent value, a wrong value. Two buttons that set the same look. Reload and Restart. The export opened from a folder. Undo after Save |
| 3 | Heights: hidden objects, several screens, a scrolling screen, sounds without a player, an empty app. Event Text and the site file there and back. Files from before | Fitted and unfitted apps in Run, Preview and the export. A Message and an Ask box on a phone. Replace, both ways. Create with text gives a fitted app |
| 4 | Each size's HTML and CSS, valid. Site text and typed HTML there and back | Wide and Whole page at 1366 × 768, 1180 × 820 and 390 wide, with no sideways scrolling. An unfitted app grows |
| 5 | The script is there only when used. The file opens in both directions | Escape, focus, Tab, the same place on the page, and the app carrying on. The export opened from a folder. The page with JavaScript off. The verse at each size, with nothing cut off |

- **Every stage:** a site and an app with nothing turned on give exactly the same output as before. Save that output before you start.
- `tests/webkit` for stages 1 and 5. It isn't a real iPad, so ask Matthew to try one. In stage 1 the thing to try is sound: open the finished page, press a letter first, and listen.
- **Watch one or two students use it** (Matthew agreed, 25 Dec). Matthew does this, after he tries stage 1 and again after stage 2, so remind him when each is ready. Can they tell a param from its value? After stage 2, can they tell Add class from Set class style? Note where they stop, without helping. Keep anything about the students out of this public repo.
- **A mark never relies on colour alone** (Matthew agreed, 25 Dec). In Learn Twinkle, `chosen` has an outline as well as a background, so keep both. When the class table makes a new look, start it with a background and an outline. If a look sets only colours, the window says "Some people can't see this colour change. Add an outline or bold too." It doesn't stop them. Check the example in greyscale.
- Learn Twinkle is the example to show him. The mock-up's `sites.js` makes the version with messages.
- `shared/` belongs to both tools: run both sets of unit tests, and rebuild both. While fixing, run only what failed. Let the branch's checks do the full browser runs.

### How to work
- One branch and one release for each stage, in order. Stop after each for Matthew to try it. Merging needs his yes.
- **Start each branch from `main`.** If the plan isn't on `main` yet, merge `app-size-mockup` into your branch first: it only adds notes and the mock-up.
- Only Site Builder goes up a version in stage 2. Both tools do in stages 1, 3 and 5, and in stage 4 if `app-player.js` changes. Site Builder takes `app-player.js` from the live App Builder, so publish them together. Rebuild `app-ai.js`.
- Before starting, check `NOW.md` for other work in `generate.js`, `tree.js`, `preview.js` or `types.js`. The Google Form build would change some of them too.
- Update the guides and What's new when a stage goes live.
- **Which model:** stages 2, 3 and 4 suit a cheaper one. Stages 1 and 5 have the riskiest parts (the channel and Preview, then focus and Escape), so use a stronger one, or have one check the work.
- **Not part of this:** in an exported page, the Behaviour button (`button.button`) shows the browser's own border and font. It's a small fix by itself.

## A small job of its own: a shorter list of names
**App Builder only, and not part of the five stages.** It has nothing to do with messages, so it shouldn't hold them up or go in the same release. *Suggested, waiting for Matthew.*

**The problem:** the action window offers a name for every object with a variable. The piano's 25 keys give `W0.semi` to `W14.semi` and `B0.semi` to `B9.semi`. Matthew asked if they should be an array.

**What App Builder does now**
- A group's name works in a formula: `AllKeys.semi` is the one that was clicked or picked, or the first if none was. There's no `AllKeys[1].semi`. Square brackets are for lists and tables.
- App Builder's own way to have many of the same thing is **one object with copies**. I tried the piano as two objects, WhiteKey and BlackKey, with their copies. Its events worked with no changes, and the list would have one name for each.

**Build this**
- In `app-builder/src/ui/sheet-dialogs.js` (`names`): fold an object's name away when a group it's in offers the same variable. A button, **+ 25 in these groups**, shows them. With fewer than three to fold, show them as now. The mock-up's `nameChips` does this.
- Hovering over a group's name says it's the one that was clicked or picked. Nothing about how formulas work changes.
- **Test:** an object in two groups, a group whose objects don't all have the variable, Quick edit, and lessons that point at a name (`data-ab="name:…"`) that would now be folded.
- **Another idea, for later:** tell an AI making an app to use copies in place of W0, W1, W2, and offer to turn objects like that into copies.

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
