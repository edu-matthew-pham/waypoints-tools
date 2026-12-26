# Page events as text, and an AI that can write them

> An AI can make a page, and an app that sends messages. This lets it join the two, in the same event language as App Builder.

## Where it's up to
**26 Dec 2026: four gaps in App Builder's events are built, merged and live** (App Builder 2.19.0, Site Builder rebuilt as 0.59.1, [PR 15](https://github.com/edu-matthew-pham/waypoints-tools/pull/15)): Shuffle, turning a control off, `not`, and Reset variables. Matthew agreed to building them, in App Builder only. They then asked for sorting a plain list too, up or down, `Sort Scores: order = "down"`, so that's in it as well. **Suggested, for Matthew to check:** Reset variables covers variables and lists, and leaves tables, remembered values and objects' own variables. A control that's turned off stays on screen at half strength. **Not tried:** a real iPad or phone, a screen reader, a real AI reply. Merging needs Matthew's yes.

**26 Dec 2026: release 3, the AI's instructions, is merged and live** (Site Builder 0.59.0, App Builder 2.18.0, [PR 14](https://github.com/edu-matthew-pham/waypoints-tools/pull/14)). It follows [the draft below](#the-ais-instructions), with the lines taken from the tools' own catalogs. It also covers the parts and settings the old prompt left out. Matthew asked for that: everything both tools do, picked up later by itself. **Left out on purpose:** Custom HTML (the parts and CSS are what students learn), pictures from the web and uploads (an AI can't know them), Online data (only a person can connect a sheet), and turning on camera, microphone, YouTube or any website. **Changed 26 Dec 2026:** there's no events tick. Events are always in the instructions and the AI decides whether to use them, as with App Builder's extensions, because an AI that isn't told about them has to guess. Matthew agreed. It replaces the tick in the draft below. Include custom CSS stays a choice; without it the AI writes CSS only for what its events change. **Tried 26 Dec 2026** on fresh Claude Haiku helpers with [three site asks](../tests/evals/cases.json) and one App Builder case. Three of the four read first time. The one that didn't had a `//` comment above an app screen's objects, so the app prompt now says not to; a second reply to the same ask read cleanly. Every button in the three made sites did what was asked. Not tried: ChatGPT or other AIs, edit mode, a real iPad or phone.

**26 Dec 2026: release 1, the same words, is merged and live** (App Builder 2.16.0, Site Builder 0.57.0, [PR 11](https://github.com/edu-matthew-pham/waypoints-tools/pull/11)). The rules are in [event-core/LANGUAGE.md](../../event-core/LANGUAGE.md).
[`After` under an event](events-text/after.md) is merged and live too (App Builder 2.17.0, [PR 12](https://github.com/edu-matthew-pham/waypoints-tools/pull/12)).
**Release 2, the text form, is merged and live** too, and it holds a whole site: [the Text tab](#the-text-tab) (Site Builder 0.58.0, App Builder 2.17.1, [PR 13](https://github.com/edu-matthew-pham/waypoints-tools/pull/13)). **Still to try:** a real iPad or phone, a very large site, and a real AI reply.
**Everything discussed, and where it stands,** is in [the list below](#the-whole-list).
**Left out of release 1:** types for params and variables. They change both tools' saved formats, so they're suggested as a release of their own. A param written as `(number)` still reads, with a note that the type isn't kept.

**Decided (Matthew)**
- **Consistent event text in both tools is a goal of this plan** (26 Dec: "I thought bring consistent event sheet text was part of the plan").
- **Less filler, more like programming** (25 and 26 Dec: "less filler is better standard"), **but still readable, and somewhat writable, by people** (26 Dec). *Turned down:* the first version, in Behaviour's full sentences, such as "Any button with class verse-chord pressed".
- **A message has to show that it's a param** (25 Dec). *Turned down:* `Send showChord = "G" to …`, which doesn't say so. `=` itself is fine, and `Send param showChord = …` passed at first. It's now `Send to piano: param showChord = …` (26 Dec, [why](#where-the-param-goes-after-a-colon)).

- **One event language in both tools** (26 Dec, card): the same words, the [five changes to the form](#is-the-form-robust) and one shared dictionary, in App Builder and Site Builder. Old App Builder text and saved files still open. *Turned down:* changing Site Builder only.

- **Keep a standard** that both tools follow (26 Dec). The draft's wording is *suggested*.
- **Fix the structure of a line too,** as part of the standard (26 Dec): pieces in a set order, with spaces between them, and one word each. *Suggested:* [six shapes](../../event-core/LANGUAGE.md#the-shape-of-a-line), [five types of command](../../event-core/LANGUAGE.md#the-five-types-of-command) with a closed list of verbs, and [every line in both tools checked against them](events-text/structure-check.md).

Everything else below is *suggested*.

## The whole list
**Everything from the talks about one event language, in one place.** *Agreed* means Matthew said yes to it. *Suggested* means he hasn't. Nothing is built without its own yes.

| | Where it stands | Where to read it |
|---|---|---|
| **Release 1: the same words in both tools,** with `Once while` in front and `where` for loops | **Agreed.** Merged and live | [LANGUAGE.md](../../event-core/LANGUAGE.md) |
| **`### After 2 seconds` under an event** | **Agreed.** Merged and live, App Builder 2.17.0 | [after.md](events-text/after.md) |
| **`After` is the one word for waiting,** and only the lines under it wait | **Agreed** as the direction. It replaces the idea of `- Wait 2` | [after.md](events-text/after.md#the-form) |
| **`### After Songs loaded` and `### After Songs failed`** | The form is kept for later. Building it is *suggested*, once a load knows which event asked for it and a failed load tells the events | [after.md](events-text/after.md#left-for-later) |
| **Long chains of waits** | Open. Each step nests deeper, and functions can't wait | [nordcraft.md](events-text/nordcraft.md#still-open) |
| **Waiting for several things at once** | Open. No form yet | The same |
| **Whether a trigger belongs to the action that started it** | Open | The same |
| **Gaps found from Construct:** Shuffle, turning a control on or off, `not`, Reset variables | *Suggested,* in that order | [construct-checklist.md](events-text/construct-checklist.md) |
| **Ideas from Nordcraft:** a value that keeps itself up to date, and warnings about variables and events nothing uses | *Suggested.* The first needs a plan of its own | [nordcraft.md](events-text/nordcraft.md) |
| **`Play note 60 for 1` becomes `Play note 60 for 1 seconds`** | *Suggested,* for a later release. The old line would still read | Here |
| **Types for params and variables:** number, text, true/false, list | The four words are **agreed**. Building it is *suggested* as its own release, as it changes both saved formats | [LANGUAGE.md](../../event-core/LANGUAGE.md#how-its-written) |
| **Release 2: Site Builder's events as text** | **Agreed.** Merged and live, Site Builder 0.58.0 | [The Text tab](#the-text-tab) |
| **The design of a site as text too,** to see, copy and edit | **Agreed** and built with release 2 | The same |
| **A site's apps in its text,** in App Builder's own text | **Agreed** and built with release 2 | The same |
| **Pictures:** download them with the text, and list the ones a text needs, by name or description | Matthew's idea, 26 Dec. Built with release 2 | The same |
| **A picture that's still to come shows as an empty box on the page** | *Suggested.* It changes the saved format | [The Text tab](#the-text-tab) |
| **Release 3: the AI writes page events** | Merged and live, PR 14 | [Building it](#building-it) |
| **A dictionary of allowed words, added to when a real case isn't covered** | **Agreed.** Built in release 1 | [LANGUAGE.md](../../event-core/LANGUAGE.md#adding-something) |

## How Learn Twinkle reads
These are its two events, complete. They go at the end of the page, after its parts:

```text
## piano-chord-finder sends param chordChosen
- Match class chosen to app.chordChosen: "C" = class chord-c-use, "F" = class chord-f-use, "G" = class chord-g-use
- Match class chosen.background to app.chordChosen: "C" = "gold", "F" = "lightgreen", "G" = "lightblue"

## class verse-chord clicked
- Send to piano-chord-finder: param showChord = button.text
- Match class chosen to button.text: "C" = class chord-c-use, "F" = class chord-f-use, "G" = class chord-g-use
- Match class chosen.background to button.text: "C" = "gold", "F" = "lightgreen", "G" = "lightblue"
```

The whole page as text is in [learn-twinkle.txt](events-text/learn-twinkle.txt). The piano's own half, in App Builder's text, would be:

```text
## ChordButtons clicked
- ChooseChord(name = ChordButtons.text)
- Send to WebPage: param chordChosen = ChordButtons.text

## WebPage sends param showChord
- ChooseChord(name = WebPage.showChord)
```

The word `param` is all that's new in those events. Its messages would be declared at the top, with quotes:

```text
# App Piano chord finder
- event text: 3
- web page: on
- sends to the page: param chordChosen ("C", "F", "G")
- gets from the page: param showChord ("C", "F", "G")
```

And the page's text starts with `# Site Learn Twinkle`, then `- event text: 3`. A param that isn't a list of values gives its type, such as `param score (number)`.

## One event language in both tools
**In short:** the two tools do share an engine, but not their words. Each wrote its own. Most differences have a reason, as a page isn't an app. **Eight are accidents or have no good reason left,** and are worth fixing now, while Behaviour is a day old.

### How much they really share
| Shared code | App Builder | Site Builder's Behaviour |
|---|---|---|
| `event-core/events.js`, the shape of an event | Yes | Yes. Events are saved in the same shape |
| `event-core/runtime.js`, running events | Everything | Preview only, and only to say "this event ran". What each action does is in `behaviour-dom.js`. The exported page doesn't use the engine at all |
| `event-core/event-text.js`, writing and reading lines | Yes | No |
| `event-core/expr.js`, formulas | Yes | No |
| The words | From `catalog.js`: a `label` for the screen and a `text` for event text | Typed again in `ui/behaviour.js` and `ui/behaviour-messages.js`. Its own catalog has `label` and `text` too, but nothing shows them, and one still says "Change a class", which Matthew turned down |

- `event-core/README.md` says the shared engine is there "so the two event sheets can't drift apart". That's true of how events are saved, and **nothing checks the words**.
- **Sharing event text was the intention.** The same README says App Builder's text code would move there, as far as it's shared, when Site Builder's own text was designed. That step wasn't picked up when Behaviour was built.
- **Not using the engine in an exported page is a good choice.** The script stays short and readable, and Preview runs the same `behaviour-dom.js`, so they match.

### Accidents, and what to use in both
| | App Builder now | Site Builder now | Use in both | What it changes |
|---|---|---|---|---|
| **1. A button** | "is clicked", `clicked` | "pressed" | **clicked** | Site Builder's screen, guides and tests |
| **2. A message, in text** | `Send pos = 5 to Roll`, `Roll sends pos` | None yet | **`Send to Roll: param pos = 5`, `Roll sends param pos`** | App Builder's text, guide and AI prompt. Old lines still read |
| **3. A message, on screen** | The page: "Send to WebPage param pos value 5". An Embed: "Send pos = 5 to Roll" | "Send", target, param, value | **Param and value everywhere** | App Builder's two Embed blocks |
| **4. To, from, on** | "Add … to", "Remove … from" | Often "Add class … on", "Remove class … on" and "Clear classes on" | **Add to, Remove from, Clear from, Toggle on** | Site Builder's screen reader text and its list of actions |
| **5. Changing a value** | `Star.colour = "gold"` | None yet. An earlier version here had `Set .chosen background to gold` | **`class chosen.background = "gold"`** | Only this plan |
| **6. A list of pairs** | `Add row to Songs: title = "x", length = 3` | None yet. An earlier version here had `{ "C": gold }` | **`: "C" = "gold", "F" = "lightgreen"`** | Only this plan |
| **7. Notes to yourself** | `// Purpose of these events` | Not possible, and a saved one is refused | **Allow `//` in both** | See below |
| **8. Behaviour's own word list** | Used everywhere | Written but not used | **Use it, as App Builder does** | Site Builder's code |

- **Clicked** (1): in App Builder, "pressed" is a different trigger: the moment the button goes down, paired with "released". Behaviour's "pressed" runs on a full click. It was chosen on 24 Dec because it covers keyboard, mouse and touch, but a web page's own `click` does too. App Builder's lesson test files have 400 clicked events and no pressed ones. **Saved sites don't change:** the word saved in the file stays, and only what's shown is new. "Action button pressed" becomes "Action button clicked".
- **Param for Embeds too** (2 and 3): this goes further than `app-size-plan.md`, which kept Embeds' words. One rule for every message is easier than two. If Matthew would rather leave Embeds, change WebPage only.
- **Notes** (7): App Builder's AI prompt asks for `//` notes, so an AI is likely to write them in the page's events too. *Suggested:* read them and leave them out, with a message saying so. Keeping them in Behaviour is a separate small job, as it changes the saved format.

### Differences with a good reason: keep them
| | App Builder | Site Builder | Why |
|---|---|---|---|
| **Naming a thing** | `SaveBtn` | `save`, or `class letter` | A part's id works like an object's name. Several parts share a class, and the word `class` says so |
| **"Object" and "part"** | Object | Part | Site Builder's word everywhere |
| **What was clicked** | `ChordButtons.text`, the group's name | `button.text` | It's clear that it's the one that was clicked. App Builder uses the group's name for that |
| **A look** | `Card.colour`, one object | `class chosen.background`, a class and a CSS property | It changes everything with the class, and the property's name is CSS's own |
| **Conditions, Else, sub-events, "always"** | `### minutes >= goal`, `### Else` | None: one trigger and its actions | Agreed 24 Dec: remembering, counting and working things out go in an app. **If Behaviour ever gets them, use App Builder's form** |
| **Match** | None | One line does "if C, if F, if G", and takes the class off the rest | Without conditions, a page needs it |
| **Show or hide** | `Show Pic`, `Hide Pic` | One action that switches, `Toggle menu` | A screen reader is told if the section is open |
| **Timers, keys, variables, tables, functions** | Yes | None | They belong in an app |
| **On screen: rows or a sentence** | One sentence with boxes | Named rows: action, target, value | Matthew, 25 Dec: one match can have several targets |
| **"Events" and "Behaviour"** | The Events tab | The Behaviour view, headed Page events | Chosen 24 Dec. Both say event, + Add event and + Action |

### Stopping it happening again
1. **One dictionary,** `event-core/dictionary.js` (new): the official name, the words and the typed inputs for what both tools have, which is clicked, sends param and Send param. It also keeps the pattern for Add to and Remove from. Both catalogs take them from there. [More on it](#is-the-form-robust), with the saved names.
2. **Behaviour shows its catalog's words,** so there's one place to change them.
3. **Both write and read text with `event-core/event-text.js`.** I tried it: every page event went through it, and it didn't need changing.
4. **A test** that both catalogs use the shared words, and that each shared line reads the same in both tools. It runs when either tool or `event-core` changes.
5. Correct `event-core/README.md`, which still says Site Builder "will use it".

The orchestrator suggested the list and the test. The list alone isn't enough: Behaviour already had a word list and didn't use it, so 2 matters as much.

### What changing App Builder would affect
- **Old text has to keep working.** App Builder's README calls the wording a promise once lessons use it. `Send pos = 5 to Roll` and `Roll sends pos` still read, with the amber note and **Fix these** that older forms get now.
- **Saved apps, play links and exports don't change.** They hold blocks, not text.
- **What to update:** the two entries in `catalog.js`, `blockLabel` in `web-page-settings.js`, the AI prompt, the Blocks and event text guide, and tests with these lines. One lesson project in the repo's tests uses an Embed's messages.
- **I can't see the lessons,** as they're in the waypoints-tutorials repo. Search it for `Send `, `sends ` and "pressed" first.

## The text form

| What starts it | Text |
|---|---|
| An Action button | `## menu-button clicked` |
| Any button with a class | `## class verse-chord clicked` |
| An app sends something | `## piano-chord-finder sends param chordChosen` |

| Action | Text |
|---|---|
| Show or hide a section | `- Toggle menu`, or `- Toggle menu: open = true` if it starts open |
| Add class | `- Add class highlight to class beginner` |
| Remove class | `- Remove class highlight from judo` |
| Toggle class | `- Toggle class highlight on class beginner` |
| Clear classes | `- Clear classes from class beginner` |
| Match class | `- Match class chosen to button.text: "C" = class chord-c-use, "F" = class chord-f-use` |
| Set class style | `- class chosen.background = "gold"`, or `= button.text` |
| Set class style, one for each value | `- Match class chosen.background to button.text: "C" = "gold", "F" = "lightgreen"` |
| Send to an app | `- Send to piano-chord-finder: param showChord = button.text`, or `= "G"` |

- **`class name` is every part with that class. A name by itself is one part,** by its id. The CSS keeps its dot.
- **`button.text`** is the words on the button that was clicked. When an app starts the event, the value is `app.chordChosen`: the app that sent it, then the param. App Builder reads a message in a similar way (`WebPage.showChord`).
- **Text is in quotes and numbers aren't,** as in App Builder.
- **`- event text: 3`** goes first under `# Site` and `# App`. With no version, the text is read by the older rules.
- **Any other value** matches nothing.
- **An app is named as on its own line** (`- App piano-chord-finder: …`). If a page has the same app twice, the second is `piano-chord-finder[1]`, as App Builder counts from 0.
- **One event for each button,** as Behaviour has now. All its actions go under it.
- **Forgiving when read,** as App Builder is: `pressed` for `clicked`, no `param`, and any capitals.

**Readable or writable?** The short lines are easy to type. A `Match` with many values gets long, and people will mostly make those in Behaviour's window. A translator into plain sentences, which Matthew mentioned, already half exists: Behaviour's screen shows the same event in full words. So the text can stay short.

### Where the param goes: after a colon
**Matthew chose it on a card (26 Dec):** `- Send to piano: param showChord = "G"`. *Turned down:* `Send param showChord = "G" to piano`, the only command with a pair in the middle. After a colon, one rule covers every named setting, and the app's name isn't lost behind a long value.
- `piano sends param showChord` has no value, so it needs no colon.
- It's still one param for each Send, in both tools.

### One choice: the word class, or a dot
Matthew asked (26 Dec) if `class` could go in front of a name, as `param` does, and if App Builder could use the same form one day. **Not chosen yet.** The plan now uses the word throughout, and it's easy to switch back.

| | Words (*suggested*) | Signs |
|---|---|---|
| Any button with a class | `## class verse-chord clicked` | `## .verse-chord clicked` |
| One button | `## menu-button clicked` | `## #menu-button clicked` |
| Show or hide | `- Toggle menu` | `- Toggle #menu` |
| Add, Remove, Toggle | `- Add class highlight to class beginner` | `- Add .highlight to .beginner` |
| One part | `- Toggle class highlight on judo` | `- Toggle .highlight on #judo` |
| Match | `- Match class chosen to button.text: "C" = class chord-c-use, "F" = class chord-f-use` | `- Match .chosen to button.text: "C" = .chord-c-use, "F" = .chord-f-use` |
| Set class style | `- class chosen.background = "gold"` | `- .chosen.background = "gold"` |

**Why words**
- They match Behaviour's screen ("class chosen", with no dot), `param`, and the page's own lines, which already say `@classes: beginner` and `id menu`.
- One part is only its name, as an object is in App Builder.
- **Against:** the lines are a little longer, and signs are what a student types in CSS. The CSS keeps its dot either way.

**It passes the same test.** All three sites went to text and back with nothing lost, even with classes and ids called `to`, `on` and `class`. A name never needs `id` in front, because a class always says `class`, and an app only comes after `to` or before `sends`. The reader could still take `id menu`, `#menu` and `.beginner`, and write them back in the chosen form.

**How it fits App Builder**

| In App Builder | Nearest thing on a page | The same? |
|---|---|---|
| **An object's name,** `SaveBtn` | An id, `save` | Nearly. Both are unique, but an object can have copies, and an id is only ever one part |
| **A group,** `ChordButtons` | A class, `verse-chord` | Nearly. Both name many things, and a thing can be in several. A group's members are fixed while the app runs, and a class can be added or removed |
| **An object and its copies** | None | No. This is what programming calls a class and its instances |

- **If App Builder gets classes like a page's,** the same lines would work: `## class important clicked`, `- Add class important to SaveBtn`. App Builder's reader refuses both lines today, so they don't mean anything else yet. Its reader would have to tell the second one from `Add "x" to Journal`, which adds to a list.
- **Watch out for the word.** In CSS a class is a label you put on things. In programming it's a kind of thing that you make copies from, which App Builder already has as an object and its copies. Using `class` for both would confuse students, so keep it for the label.

### Is the form robust?
Matthew asked (26 Dec) if this text was only convenient, and if it's future proof. I tried harder events on it, and wrote Learn Twinkle by hand for Construct and React. The details are in [stress-test.md](events-text/stress-test.md). **Matthew agreed to the five changes and the dictionary, in both tools** (26 Dec). The rest is suggested.

**In short: keep the form, and fix five things first.** Its shape holds up: `and`, `or`, `Else`, loops, copies, and names that match a keyword all read correctly. What's missing is what makes a format last: a version, types, and firm rules for names. These are cheap now, and hard to change once lessons and saved text depend on them.

**Change before building.** Agreed, and shown in this plan's samples.

| | Now | Suggested | Why now |
|---|---|---|---|
| **1. A version** | None is written | `- event text: 3` under `# Site` and `# App`. None means the older form | Later readers need to know which rules a text follows |
| **2. Allowed values in quotes** | `param chordChosen (C, F, G)` | `param chordChosen ("C", "F", "G")` | `(number)` now means a value called "number", so it can't be a type. The old way still reads where there's no version |
| **3. Types, said once** | None for params and variables. Table columns have them: `length (number)` | `param score (number)`, `variable lives (number) = 3` | The reader can then catch `lives = "three"`, or a list in a message, before the app runs |
| **4. The value an app sent** | Earlier here: `piano-chord-finder.chordChosen` | `app.chordChosen`, to go with `button.text` | A formula would read the dashes as minus signs. It's shorter too |
| **5. One name, one thing** | A list and an object can share a name in text, and one is picked quietly | An error that says which two things clash. Names have no spaces | It's the one real ambiguity found |

**Types**
- **Four are enough:** `number`, `text`, `true/false` and `list`, or a list of allowed values. Tables already use the first two and `list`.
- **No `int`.** TypeScript doesn't have one either, and Construct has only number, string and boolean. Formulas already have `int(…)` to make a whole number.
- **They go where a param or variable is declared,** never on an action line. They're optional: with none, it's worked out from the starting value.
- **A wrong type is a warning first,** so older apps keep working.
- Behaviour has to keep a number as a number. It turns everything an app sends into text today.

**Colours for the words**
- App Builder's Text view already colours conditions amber, actions blue, and text in quotes. *Suggested:* make the command word bold too (`Send`, `Match`, `Add`), and give `param` and `class` one quieter colour. Site Builder uses the same colours.
- Colour is only for display. It's never saved or copied, and bold means it doesn't rely on colour alone.

**The saved data: the same sentence shape, but different words**

Matthew asked (26 Dec) if the saved events are already a shared language. **Only half.** Both tools save an event as a trigger, conditions, actions and sub-events, and share the code that checks that shape. What goes inside it is different:

| | App Builder saves | Site Builder saves |
|---|---|---|
| A button is clicked | `onClicked` | `pressed` or `pressedAny` |
| An app or embed sends | `onEmbedSends` | `appSends` |
| Send a value | `sendToEmbed` | `send` |
| **What a value is** | A formula: `"\"G\""` is the text G, and `Btn.text` is a button's words | The plain text `"G"`. Nothing at all means "the button's words" |
| **What a target is** | An object's name | A part's hidden key, or a class |
| Input types in its catalog | Yes, for all 108 blocks | For three of its seven blocks, and `Match` isn't fully covered |

- **No saved name is the same in both.** The shared check also passes a Site Builder "send" with no app, param or value. Site Builder catches that with a separate check of its own.
- **The value matters more than the names.** A converter can swap `pressed` for `onClicked`. It can't tell a formula from plain text unless something says which it is.

**One dictionary is worth doing, and it's the same thing as the shared words file.** The orchestrator suggested it. Each entry in `event-core/dictionary.js` would hold:

```js
clicked: { label: '{target} is clicked', text: '{target} clicked', slots: { target: 'thing' },
           saved: { app: ['onClicked'], site: ['pressed', 'pressedAny'] } },
send:    { label: 'Send to {target} param {param} value {value}', text: 'Send to {target}: param {param} = {value}',
           slots: { target: 'thing', param: 'name', value: 'value' },
           saved: { app: ['sendToEmbed'], site: ['send'] } },
```

- **An official name, its words, and typed inputs,** in one place. Each tool keeps its own extras, such as `Match` or `Play note`, in its own catalog, in the same form.
- **Don't rename what's saved.** The dictionary lists each tool's saved names, so old files are understood and nothing has to be converted. Renaming would make new files unreadable to older copies of the tools, and users would see no difference. A new block that both tools get should use its official name from the start.
- **Each tool says how it saves a value:** App Builder as a formula, Site Builder as plain text. If Behaviour ever gets formulas, it should save them as App Builder does.
- **The slots can also check a line.** Matthew asked (26 Dec) if JSON with named slots could enforce the rules. It can, and it needs no extra layer: the [neutral JSON](../../event-core/LANGUAGE.md#the-same-line-as-json) is a saved event with the dictionary's slot names. *Suggested:* release 1 has the slots, the function that converts to them, and the check, only for the lines both tools share and for Behaviour's seven blocks. The rest of App Builder's blocks can use the typed inputs they already have. A converter for exports, or an AI that writes JSON, comes later if it's wanted.
- **Cost:** small for the four or so entries both tools have, as the words file was planned anyway. Filling in Site Builder's missing input types is the main extra work. Moving App Builder's other blocks into it isn't worth it until another tool needs them.
- **Test:** both catalogs match the dictionary, and every saved name in it still opens.

**When something can't move to another tool**
- **Convert from the saved JSON, not the text,** and read it through the dictionary. Each tool's JSON is exact, but the two don't mean the same thing by themselves.
- **Never drop a line quietly.** List what didn't transfer, and leave a note in its place, such as `// Not transferred: Send param showChord to piano-chord-finder`.
- React is a better fit than Construct for a page. Construct's file format isn't published and can change at any time, so an export to it could break.
- **Neither export is part of this plan.**

**Leave room for, but don't build:** `not` in front of a condition, and `Wait`. **Corrected 26 Dec:** this said `### After 2 seconds` already does what Wait does. It doesn't. In App Builder, `After` counts from when the screen starts and can't go in a sub-event, so nothing pauses after a click yet.

**A standard both tools follow.** Matthew wants a ruleset to maintain (26 Dec), so that something added to one tool later, such as classes in App Builder, already has a form to adopt. The draft is [LANGUAGE.md](../../event-core/LANGUAGE.md). It has three parts: a short page of rules, the dictionary that puts them in code, and a test that checks both tools. It keeps forms reserved for things a tool doesn't have yet, starting with `class`, and **new wording goes into the standard first**.

### New parts and settings it needs
| Text | Why |
|---|---|
| `- Action button, id menu-button: Show the menu` | Action buttons have no text form today, so an AI can't make one |
| `- Text section, id menu` | Show or hide needs a section, and only Hero can be written now |
| `- App piano-chord-finder, wide, keep in view: Piano` | The reader takes this now. Writing it out is new |
| `, full screen` on an App or a Text section | Stage 5's reader takes it on an App. Text section is new |

## There and back without losing anything
**Today no site can be turned into text by a user.** The code that does it is only used by the tests and the AI prompt's example. It stops at events, and also at Action buttons and apps. Learn Twinkle has all three.

**I tried this form with a throwaway script** on Site Builder's real code at stage 5 (0.56.0), using `event-core/event-text.js` to write and read each line:

| Site | Result |
|---|---|
| Learn Twinkle, stage 5 | Its HTML and CSS came back identical. Its script differed only in the events' hidden ids |
| The site saved by 0.51.0 that the tests use, with Show or hide, Add, Remove and Toggle | The same |
| A made-up page with all three ways to start, every action, two copies of one app, and values with quotes, commas, `=` and brackets in them | The same |

The version line and `app.chordChosen` were in that test. Types and quoted allowed values weren't, as they're App Builder's lines. App Builder already reads the quotes. The script read only correct text. It didn't try mistakes, a browser, or an AI.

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
- Put "- event text: 3" on the first line under # Site.

Page events:
- After all of a page's parts, add its events. Each starts with ## and what starts it, then its actions as - lines:
  ## menu-button clicked
  - Toggle menu
  ## beginners clicked
  - Toggle class highlight on class beginner
- "class name" means every part with that class. A name by itself is the part with that id. Only the CSS uses dots.
- Actions, where T is "class name" or an id: Toggle id (shows or hides it) · Add class a to T · Remove class a from T · Toggle class a on T ·
  Clear classes from T · Match class a to button.text: "Mars" = T, "Venus" = T · class a.background = "gold"
- A button that runs an event is "- Action button, id menu-button: Show the menu". A plain Button only goes to a link.
- One event for each button, with all its actions under it. Keep each action on one line.
- Toggle on its own needs a Text section or Hero with an id, and its button must be outside it.
- Give each class an event adds a rule in the CSS under # Site, such as .highlight. Use an outline or bold as well as a
  colour, as some people can't see a colour change. Don't use that class to find parts: give them another one.
- To run one event from many buttons, give them all a class: ## class letter clicked
- Match puts a class on the target for the value, and takes it off the others. button.text is the clicked button's words:
  - Match class chosen to button.text: "Mars" = class about-mars, "Venus" = class about-venus
- Page events have no conditions, Else, variables or // notes. Anything to remember, count or work out goes in an app.
```

### Draft: with an app as well
```text
Messages between the page and the app:
- Decide the messages first, and use exactly the same names and values in both halves. Each has a param (its name) and a value.
- In the app: "- web page: on", "- sends to the page: param planetPicked ("Mars", "Venus")" and
  "- gets from the page: param showPlanet ("Mars", "Venus")", with events that use both:
  "## WebPage sends param showPlanet" and "Send to WebPage: param planetPicked = PlanetButtons.text".
- Put allowed values in quotes. If any value will do, give its type instead: (number), (text) or (true/false). No lists.
- On the page, app.planetPicked is the value the app sent:
  ## planet-picker sends param planetPicked
  - Match class chosen to app.planetPicked: "Mars" = class about-mars, "Venus" = class about-venus
  ## class planet clicked
  - Send to planet-picker: param showPlanet = button.text
  - Match class chosen to button.text: "Mars" = class about-mars, "Venus" = class about-venus
- When two events match the same class, give both the same list. Never send an app something because of its own message.
- The app must not send planetPicked when the page chose the planet, only when someone picks it in the app.

The app's place on the page:
- "- App planet-picker, wide: Pick a planet" makes it wider than the words. "whole page" fills the window, for an app that is
  the main thing. "keep in view" holds it at the top while people scroll, for an app the page's buttons change.
- "full screen" on an App or a Text section adds a full screen button.
- Sizes and keep in view are only for an app straight on the page, not inside a Row, Card or section. Don't use keep in view with whole page.
```

The combined prompt now says "no messages between the site and the app". That line goes when events are ticked. App Builder's own prompt already explains its half. Only its message lines change: the word param, quotes and types.

### When the reply has mistakes
Every message gives the line and what to write, so **Copy errors for AI** can fix it in one go:

| Mistake | Message |
|---|---|
| A plain Button starts an event | Only an Action button can start an event. Write `- Action button, id menu-button: Menu`. |
| A name that isn't there | No part has the id `mneu`. Did you mean `menu`? |
| The two halves don't match | The app doesn't send param `chordPicked`. It sends `chordChosen`. |
| A value the app can't have | Param `showChord` can have the values C, F, G. |
| Two events for one button | This button already has an event, on line 40. Put these actions under it. |
| The wrong value for the event | An app starts this event, so use `app.chordChosen`, not `button.text`. |
| The wrong type | Param `score` is a number, so `"high"` won't work. |
| Two things with one name | There are two parts with the id `menu`. Each needs its own. |
| A condition or Else | Page events can't have conditions. Put this part in the app. |
| A class with no look | A note, not an error: `class chosen` has no CSS yet, so nothing will look different. |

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

## The Text tab
**Built on 26 Dec 2026** as Site Builder 0.58.0. Beside Outline and Code, at **Everything**, and never in a lesson or on a locked link.

- **It holds the whole site:** the look, every page, every kind of part, the CSS and the events. *Tested:* made-up sites, the templates, the saved sites in this repo and every App Builder template as a site's app come back the same.
- **Tested with luck, every time** (`tests/text-luck.test.js`, with `tests/made-up.js`): 300 made-up sites with events, about 2,400 texts with slips in them, and about 500 app texts with slips. Each slip has to end in a clear message, or a site that comes back whole. A failure gives a number, which makes the same one again.
- **Change the text and the page follows,** at a pause in typing. If a line can't be read, it's listed with its number, and the page stays as it was. Undo takes a change back.
- **Parts keep their hidden ids,** so events, Undo and what's picked still work. It matches the new text with the open site (`core/site-text-keep.js`).
- **With its apps** adds each app after the site, as a `# App` part in App Builder's own text. It can be changed there too, and a `# App` the site doesn't have joins it.
- **Files are only named:** pictures, sounds, trained models, and which Google Sheet a table uses. They come from the open site. **Download** gives the text with the site's pictures and sounds beside it. Files inside an app aren't in the download.
- **A picture that isn't in the site is listed,** with its description. `- Image: A dog on a beach` works too, with no name. Add them one at a time, several at once by name, or use a drawing for now.
- **An event that lost its part stops the text** and says which page, with a button to Behaviour.
- **If a site ever has something this can't hold,** the text is only to read and copy, so nothing is lost.

**How the new parts are written** (*suggested*)

| Part | Text |
|---|---|
| Table | `- Table, id times`, then rows under it: `\| Day \| Activity \|` |
| Form | `- Form: Send`, then its boxes: `- Short text: Your name`, `- Email: …`, `- Long text: …` |
| Custom HTML, or a page of typed HTML | `- Custom HTML:` or `- html:`, then the HTML under it, two spaces in |
| A part made from My components | `- Card, component feature-card: …` |
| Who made a picture | `@made-by: Sam` and `@from: Openverse`, under the Image |
| Your own look | `- main colour: #1f4e5f`, `- background: …`, `- accent colour: …`, `- corners: Round`, `- headings: Serif` |

**Left for later:** a picture that's still to come showing as an empty box, opening a downloaded text with its pictures in one go, `//` notes that stay, and **Edit this site** with an AI. **Create with text / AI** has the same prompt as before.

## Building it
Three releases. Merging each needs Matthew's yes.

**1. The same words** (both tools): **merged and live, 26 Dec 2026**
- `event-core/LANGUAGE.md` (the standard), `dictionary.js` (the shared words, verbs and nouns), `slots.js` (a line as JSON, and the check).
- **App Builder:** the 24 lines in [structure-check.md](events-text/structure-check.md) are reworded, and each keeps its old line in `was`. `- event text: 3` comes first. A param's values are in quotes. A line that could mean two things with one name is an error. Embed blocks show a param and a value. The templates and the AI prompt use the new lines.
- **Site Builder:** Behaviour takes its words from the dictionary: **clicked**, **Add to**, **Remove from**, **Clear from**, **Toggle on**. The shared check now refuses an action with something missing.
- **Saved files don't change.** The lesson checks read the blocks' labels, and those are the same too.
- **Not in it:** types (above), and `//` notes on a page, which come with the text form.

**2. The text form** (Site Builder)
- `src/core/events-text.js` (new) says how each target, value and app is written and checked. The lines come from the catalog, through `event-core/event-text.js`. The prompt uses the same catalog, so they can't drift apart.
- `src/core/site-text.js`: add Action button, Text section and App to `FORMS`. Write events after a page's parts.
- `src/core/site-text-read.js`: a `##` line that starts an event ends the page's parts. It accepts `## Page Home` as a page today, and would read `## page-turner sends param x` as one too. So check for an event first: a line ending in `clicked` or `pressed`, or `name sends param x`.
- Turn names into parts only after the app is attached (`attachAppToSite` in `site-app-ai.js`), as that can correct the app's name. The names in the events have to follow it. Then use `linkedCss`, `readPageEvents` and `resolvePageEvents`, as Behaviour does when it saves. Nothing gets a second set of rules.
- The saved format doesn't change.
- **Test:** every trigger and action there and back; the examples in `app-size-stage-1` to `-5` and the 0.51.0 file; each mistake above; text with no events reads as it does today, to the letter.

**Built, 26 Dec 2026.** What it became is in [The Text tab](#the-text-tab).

**3. The AI's instructions** (Site Builder)
- `src/core/ai-prompt.js`, `src/core/site-app-ai.js`, `src/ui/ai-window.js`: the tick, the text above, and **Make the site without the app**. The window's summary says how many events each page has.
- Generate the prompt's example with the real writer, as now.
- Then the test above. Show Matthew the finished pages, not only the results.
- With no new tick, the prompt is the same as today's, apart from the app's size settings.

**Which model:** a cheaper one can build releases 1 and 2 from this. For release 3, use a stronger one to judge the replies.
