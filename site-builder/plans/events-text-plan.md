# Page events as text, and an AI that can write them

> An AI can make a page, and an app that sends messages. This lets it join the two.

## Where it's up to
**25 Dec 2026:** plan written, for Matthew to read. Nothing in either tool has changed, and **no build is approved**.
**Waiting for Matthew:** whether the rest of the plan reads right, and when to build it.
*Suggested:* build it after stage 5 (full screen) of `app-size-plan.md`, so the AI's instructions are only rewritten once.

**Agreed (Matthew, 25 Dec):** plan this. The words come from `app-size-plan.md`: param and value, action and target, and the names of the class actions. A message in the text [says param and value](#how-a-message-reads). Everything else below is *suggested*.

## How Learn Twinkle reads
These are its two events, complete. They go at the end of the page, after its parts:

```text
## App piano-chord-finder sends param chordChosen
- Match class chosen to the value
  - "C": class chord-c-use
  - "F": class chord-f-use
  - "G": class chord-g-use
- Set class chosen background for each value
  - "C": gold
  - "F": lightgreen
  - "G": lightblue

## Any button with class verse-chord pressed
- Send param showChord with the value to piano-chord-finder
- Match class chosen to the value
  - "C": class chord-c-use
  - "F": class chord-f-use
  - "G": class chord-g-use
- Set class chosen background for each value
  - "C": gold
  - "F": lightgreen
  - "G": lightblue
```

The whole page as text is in [learn-twinkle.txt](events-text/learn-twinkle.txt). The piano's own half already works today, in App Builder's text:

```text
## ChordButtons clicked
- ChooseChord(name = ChordButtons.text)
- Send chordChosen = ChordButtons.text to WebPage

## WebPage sends showChord
- ChooseChord(name = WebPage.showChord)
```

## The text form
**The same shape as App Builder's:** `##` starts an event, and each `- ` line under it is an action. **The words are the ones Behaviour shows.**

| What starts it | Text |
|---|---|
| An Action button | `## Button with id menu-button pressed` |
| Any button with a class | `## Any button with class verse-chord pressed` |
| An app sends something | `## App piano-chord-finder sends param chordChosen` |

| Action | Text |
|---|---|
| Show or hide a section | `- Show or hide id menu`, or `- Show or hide id menu, open` if it starts open |
| Add class | `- Add class highlight to class beginner` |
| Remove class | `- Remove class highlight from id judo` |
| Toggle class | `- Toggle class highlight on class beginner` |
| Match class | `- Match class chosen to the value`, then a line for each value: `  - "C": class chord-c-use` |
| Set class style | `- Set class chosen background to gold`, or `to the value`, or `for each value` with a line for each |
| Clear classes | `- Clear classes from class beginner` |
| Send to an app | `- Send param showChord with the value to piano-chord-finder`, or `with value "G"` |

- **A target is `id …` or `class …`,** with no dot or `#`. Parts already have ids in the text, and Behaviour gives an id to every part an event uses.
- **"The value"** is what the app sent, or the words on the button that was pressed.
- **Quotes go round values and nothing else,** so a value can hold any words. `"5"` is text and `5` is a number, as in App Builder. The reader also takes a value with no quotes.
- **An app is named as on its own line** (`- App piano-chord-finder: …`). If a page has the same app twice, the second is `piano-chord-finder (2)`.
- **One event for each button,** as Behaviour has now. All its actions go under it.

### New parts and settings it needs
| Text | Why |
|---|---|
| `- Action button, id menu-button: Show the menu` | Action buttons have no text form today, so an AI can't make one |
| `- Text section, id menu` | Show or hide needs a section, and only Hero can be written now |
| `- App piano-chord-finder, wide, keep in view: Piano` | Stage 4's reader takes this. Writing it out is new |
| `, full screen` on an App or a Text section | From stage 5. Use whatever name its tick has |

## How a message reads
**Decided (Matthew, 25 Dec):** say param and value. *Turned down:* the same line as App Builder.

| | Text | For | Against |
|---|---|---|---|
| **Chosen** | `- Send param showChord with value "G" to piano-chord-finder` | It says param and value, as Behaviour does. Matthew's reason on 25 Dec was that `=` looks like setting a variable | One line differs from App Builder's text |
| App Builder's line | `- Send showChord = "G" to piano-chord-finder` | One way to write it in both tools | It looks like setting a variable |

**Both can be read either way.** An AI that has just written the app may use App Builder's line, so the reader takes it and writes it back with param and value.

## There and back without losing anything
**Today no site can be turned into text by a user.** The code that does it is only used by the tests and the AI prompt's example. It stops at events, and also at Action buttons and apps. Learn Twinkle has all three.

**I tried this form with a throwaway script** on Site Builder's real code at stage 4 (0.55.0), going to text and back:

| Site | Result |
|---|---|
| Learn Twinkle, stage 4 | Its HTML and CSS came back identical. Its script differed only in the events' hidden ids |
| The site saved by 0.51.0 that the tests use, with Show or hide, Add, Remove and Toggle | The same |
| A made-up page with all three ways to start, every action, two copies of one app, and values with quotes and colons in them | The same |

The script read only correct text. It didn't try mistakes, a browser, or an AI.

**What the build has to keep to**
- Events' hidden ids, and the saved names Behaviour shows for a missing part, are made again. Nothing a person sees uses the old ones.
- **An event that needs repair stops the text,** and says which event. Its missing part has no id to write, so the text would lose it.
- **The app's file isn't in the text,** only its name. It comes from the `# App` block in the same reply, or from the site that's open.
- Uploaded pictures, sounds, My components, your own colours, Gallery, Table, Form, Custom HTML and typed pages still stop it, as they do now.

*Later, as its own job:* a button to copy a site as text, and **Edit this site** with an AI. That has been planned as a second version since 23 Dec. This makes it possible for sites with events.

## The AI's instructions
**In the window:** a third tick, **Include page events**, beside **Include custom CSS** and **Include an app**. It turns custom CSS on too, as a class with no look changes nothing. With an app ticked as well, the prompt also covers messages. Without the tick, the prompt stays as it is now.

**Size, keep in view and full screen** go in whenever an app is ticked, as they don't need events.

### Draft: page events
```text
Page events:
- After all of a page's parts, add its events. Each starts with ## and what starts it, then its actions as - lines:
  ## Button with id menu-button pressed
  - Show or hide id menu
  ## Button with id beginners pressed
  - Toggle class highlight on class beginner
- Actions: Show or hide id X · Add class A to T · Remove class A from T · Toggle class A on T · Clear classes from T ·
  Match class A to the value · Set class A background to gold. T is "id name" or "class name", with no dot or #.
- A button that runs an event is "- Action button, id menu-button: Show the menu". A plain Button only goes to a link.
- One event for each button, with all its actions under it.
- Show or hide needs a Text section or Hero with an id, and its button must be outside it.
- Give each class an event adds a rule in the CSS under # Site, such as .highlight. Use an outline or bold as well as a
  colour, as some people can't see a colour change. Don't use that class to find parts: give them another one.
- To run one event from many buttons, give them all a class: ## Any button with class letter pressed
- Match class puts a class on the target for the value, and takes it off the others. The value is the button's words:
  - Match class chosen to the value
    - "Mars": class about-mars
    - "Venus": class about-venus
- If something has to be remembered, counted or worked out, it belongs in an app, not in page events.
```

### Draft: with an app as well
```text
Messages between the page and the app:
- Decide the messages first, and use exactly the same names and values in both halves. Each has a param (its name) and a value.
- In the app: "- web page: on", "- sends to the page: param planetPicked (Mars, Venus)" and
  "- gets from the page: param showPlanet (Mars, Venus)", with events that use both.
- On the page:
  ## App planet-picker sends param planetPicked
  - Match class chosen to the value
    - "Mars": class about-mars
    - "Venus": class about-venus
  ## Any button with class planet pressed
  - Send param showPlanet with the value to planet-picker
  - Match class chosen to the value
    - "Mars": class about-mars
    - "Venus": class about-venus
- When two events match the same class, give both the same list. Never send an app something because of its own message.
- The app must not send planetPicked when the page chose the planet, only when someone picks it in the app.

The app's place on the page:
- "- App planet-picker, wide: Pick a planet" makes it wider than the words. "whole page" fills the window, for an app that is
  the main thing. "keep in view" holds it at the top while people scroll, for an app the page's buttons change.
- "full screen" on an App or a Text section adds a full screen button.
- Sizes and keep in view are only for an app straight on the page, not inside a Row, Card or section. Don't use keep in view with whole page.
```

The combined prompt now says "no messages between the site and the app". That line goes when events are ticked. App Builder's own prompt already explains its half, so it stays as it is.

### When the reply has mistakes
Every message gives the line and what to write, so **Copy errors for AI** can fix it in one go:

| Mistake | Message |
|---|---|
| A plain Button starts an event | Only an Action button can start an event. Write `- Action button, id menu-button: Menu`. |
| A name that isn't there | No part has the id `mneu`. Did you mean `menu`? |
| The two halves don't match | The app doesn't send param `chordPicked`. It sends `chordChosen`. |
| A value the app can't have | Param `showChord` can have the values C, F, G. |
| Two events for one button | This button already has an event, on line 40. Put these actions under it. |
| A class with no look | A note, not an error: class `chosen` has no CSS yet, so nothing will look different. |

Behaviour's own checks run after that, on the page and the app together. **Make the site without the app** also takes out the events that need the app, and says so.

## Testing it with an AI
**The aim is the one Matthew set on 23 Dec: it works after one Copy errors for AI.**

| Ask | What it tests |
|---|---|
| "A page to help a beginner play and sing Twinkle Twinkle, with a small piano. Pressing a chord on the piano shows where it's used in the words, and pressing a chord over the words plays it on the piano." | The whole thing |
| "A page about the four seasons, with an app for picking one. The page shows which season is picked, and buttons on the page can pick one too." | That it isn't only good at Twinkle |
| "A page of lunchtime clubs, with a button that shows the beginner ones and a button that opens the menu." | Events with no app |

- Use a new chat for each, in ChatGPT's quick model and in Claude: six chats, with at most one repair each. None of the asks is about planets, as that's the prompt's own example and an AI could copy it.
- **By the tool:** no lines it can't read, every event works, and the app has no problems.
- **By hand, in Preview and the export:** press every value from both sides. Does the right part light up, and only that part? Does it make a sound? Does the piano stay in view? Does Escape leave full screen?
- Keep the replies as test files, as was done for CSS (`tests/evals/site-css-ai/`). A saved reply checks the reader. A changed prompt needs new replies.

## Building it
Two releases, each on its own branch. Merging each needs Matthew's yes. Only Site Builder changes.

**1. The text form**
- `src/core/events-text.js` (new) writes and reads events, with one table of forms that the prompt uses too, as `FORMS` does for parts. That way the three can't drift apart. Use `fits` and `compile` from `event-core/event-text.js` if they suit. Don't change that folder, as App Builder uses it.
- `src/core/site-text.js`: add Action button, Text section and App to `FORMS`. Write events after a page's parts.
- `src/core/site-text-read.js`: a `##` line that starts an event ends the page's parts. It accepts `## Page Home` as a page today, so check for a page first.
- Turn names into parts only after the app is attached (`attachAppToSite` in `site-app-ai.js`), as that can correct the app's name. Then use `linkedCss`, `readPageEvents` and `resolvePageEvents`, as Behaviour does when it saves. Nothing gets a second set of rules.
- The saved format doesn't change.
- **Test:** every trigger and action there and back; the examples in `app-size-stage-1` to `-5` and the 0.51.0 file; each mistake above; text with no events reads as it does today, to the letter.

**2. The AI's instructions**
- `src/core/ai-prompt.js`, `src/core/site-app-ai.js`, `src/ui/ai-window.js`: the tick, the text above, and **Make the site without the app**. The window's summary says how many events each page has.
- Generate the prompt's example with the real writer, as now.
- Then the test above. Show Matthew the finished pages, not only the results.
- With no new tick, the prompt is the same as today's, apart from the app's size settings.

**Which model:** a cheaper one can build release 1 from this. For release 2, use a stronger one to judge the replies.
