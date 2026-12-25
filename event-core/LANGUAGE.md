# The event language

**The standard App Builder and Site Builder both follow for events.** Built with Matthew's go-ahead, 26 Dec 2026. Read it before you add or change an event's words in either tool.

**The rule that keeps it working: new wording goes in here first,** then in the dictionary, then in a tool. If a tool needs something the other already has, it uses the form here.

| Part | What it does |
|---|---|
| **This page** | Says how events are written and what they mean, for people and AIs |
| **`dictionary.js`** | The words both tools share, in code, and what each line needs. Also the lists of verbs and nouns |
| **`slots.js`** | A line as JSON with named slots, and a check that nothing is missing or extra |
| **The tests** | Fail if a tool's shared words differ from the dictionary, if a line isn't one of the six shapes or the named exception, or if an App Builder example on this page doesn't read |

**Where it's used:** App Builder's event text and blocks (from 2.16.0), and the words in Site Builder's Behaviour (from 0.57.0). **Site Builder can't read or write its events as text yet.** Its lines here are the agreed forms for when it does: see `site-builder/plans/events-text-plan.md`.

## How it's written
1. `#` starts a section, such as `# App`, `# Screen`, `# Site` or `# Page`. The first line under `# App` or `# Site` is `- event text: 3`, the version of these rules. Text without it follows older rules, and still reads.
2. `##` starts an event. `- ` starts an action. One more `#` is a sub-event.
3. **Text has quotes.** Numbers, `true` and `false` don't.
4. **`=` gives a value,** `==` compares, and `thing.property` reads one.
5. **A name has no spaces, and means one thing.** If a line could mean two things with one name, it's an error. A name by itself is one object or part. If it's something else, a word in front says so: `class chosen`, `param score`.
6. **Pairs** are `name = value`, with commas between them, after a colon.
7. **What a param can hold is said once,** where it's declared. Today that's its allowed values, in quotes: `param chordChosen ("C", "G")`. The types `number`, `text`, `true/false` and `list` are agreed for params and variables, but neither tool keeps them yet. Table columns have them.
8. `//` starts a note.

## The shape of a line
**Pieces go in a fixed order, with one space between them. Each name is one word.** A colon starts a list of pairs. There are six shapes, and every line is one of them. `[ ]` means only when it's needed.

| | Order of the pieces | Examples |
|---|---|---|
| **1. Something happens** | `## [kind] name trigger [param name]` | `## save clicked` · `## class letter clicked` · `## Key Space pressed` · `## piano sends param chordChosen` |
| **2. A check** | `## value operator value` | `## score > 3` · `## Star.x == 40` · `## Scores contains 3` |
| **3. Timing and loops** | One of a fixed list | `## Every 2 seconds` · `## After 2 seconds` · `## For each row in Songs` · `## Repeat 3 times` · `## Every tick` · `## Once while true` |
| **4. Change a value** | `- [kind] name[.property] = value` (or `+=`, `-=`) | `- score += 1` · `- Star.colour = "gold"` · `- class chosen.background = "gold"` |
| **5. A command** | `- Verb …`, in one of [five types](#the-five-types-of-command) | `- Show menu` · `- Add class highlight to class beginner` · `- Send to Roll: param pos = 5` |
| **6. Run a function** | `- Name(name = value)` | `- ChooseChord(name = "C")` |

**Events**
- A thing **does** something (shape 1), or a value **is compared** (shape 2). A comparison needs no trigger word, as the operator says it's a check. Checks can be joined, all with `and` or all with `or`.
- A part of a thing goes after a dot, so the name stays one word: `Tabs.tab changed`.

**Actions**
- If there's a value to set, use shape 4: say what changes, then `=`. If it does a job, use shape 5: **the verb goes first**.

**Every piece**
- **What a line acts on is one name or value, with at most one kind word in front:** `class chosen`, `Key Space`, `note 60`. If it would need two words, join them with a dot: `MIDI.drum`, never `MIDI drum`. Not a dash, which reads as minus in a sum.
- **A value is never part of a name:** `note = 38`, never `drum-38`. Then it can be worked out, such as `note = Drums[index]`.
- **Kinds** go in front of a name when it isn't an object or part: `class`, `param`, `Key`, `Dialog`. A new kind is added here first.
- **A value can have spaces** only inside quotes or brackets, or around an operator: `"two words"`, `score + 1`.

**One named exception:** `Key Space held`, a check with no operator. It pairs with `pressed` and `released`. Nothing new copies it.

### The five types of command
Commands are the loosest shape, so they're the likeliest to drift. **Every command is one of these types, and there are no others.**

| Type | Order of the pieces | Examples |
|---|---|---|
| **Do** | `Verb [noun] [thing] [joining word and one setting] [: pairs]` | `- Show menu` · `- Play note 60 for 1` · `- Create Card at 10, 20` |
| **Put in, take out** | `Add x to y` · `Remove x from y` · `Toggle x on y` · `Clear x from y` | `- Add 3 to Scores` · `- Toggle class big on tip` · `- Add row to Songs: title = "x"` |
| **Send** | `Send to thing: param name = value` | `- Send to Roll: param pos = 5` |
| **Go** | `Go to screen` | `- Go to Quiz` |
| **Match** | `Match x to value: pairs` | `- Match class chosen to button.text: "C" = tipC` |

- **One joining word and one setting at most.** Anything more goes after a colon, as named pairs: `- Hit MIDI.drum: note = 36, kit = "Acoustic", velocity = 100`. The names say what each number is, and a new setting can be added later without a new sentence. A place, `at 10, 20`, counts as one setting.
- **The dictionary holds the full list of commands,** and each has one form: its verb, its noun if it has one, its joining word, and its settings with their types.
- **The verbs are a closed list of 29:** Add, Classify, Clear, Confirm, Create, Destroy, Export, Filter, Go, Hide, Highlight, Hit, Import, Match, Open, Play, Print, Prompt, Refresh, Remove, Return, Send, Show, Sort, Stop, Take, Toast, Toggle, Undo.
- **The nouns are a closed list too:** note, drum, photo, form, CSV, Excel, backup.
- **A verb can have more than one command** only if the piece after it tells them apart: `Toggle menu` and `Toggle class big on tip`, or `Open form for Songs` and `Open "https://…"`.
- **The test refuses** a verb, noun, joining word or type that isn't in the dictionary.

### What a colon means
**In an event, a colon means "with these named settings".** What the line does goes before it, and `name = value` pairs go after it, with commas between them. A line has one colon at most, not counting any inside quotes.

| Where | Example | What the colon says |
|---|---|---|
| **An action** | `- Add row to Songs: title = "x", length = 3` | Do this, with these settings |
| **Match** | `- Match class chosen to button.text: "C" = tipC` | The same, but each pair is a value and its result |
| **An object or part,** outside events | `- SaveButton: button "Save"; x: 24` | This is what it's like when the app starts |

**So `:` describes and `=` sets.** `x: 24` is where an object starts, and `Star.x = 24` moves it while the app runs. A colon never sets anything in an event.

## The same line as JSON
The lines in the dictionary can also be plain JSON with named slots: `event` or `action`, `target`, `param`, `value`, then that command's own settings.

| Text | JSON |
|---|---|
| `## save clicked` | `{"event": "clicked", "target": "save"}` |
| `## class letter clicked` | `{"event": "clicked", "target": {"class": "letter"}}` |
| `## piano sends param chordChosen` | `{"event": "sends", "target": "piano", "param": "chordChosen"}` |
| `- Send to piano: param showChord = "G"` | `{"action": "send", "target": "piano", "param": "showChord", "value": "G"}` |
| `- Send to piano: param level = score + 1` | `{"action": "send", "target": "piano", "param": "level", "value": {"formula": "score + 1"}}` |
| `- Add class big to class tip` | `{"action": "addClass", "classes": "big", "target": {"class": "tip"}}` |
| `- Clear classes from class tip` | `{"action": "clearClasses", "target": {"class": "tip"}}` |
| `- class chosen.background = "gold"` | `{"action": "setStyle", "target": {"class": "chosen", "property": "background"}, "value": "gold"}` |
| `- Match class chosen to button.text: "C" = tipC` | `{"action": "match", "target": {"class": "chosen"}, "value": {"formula": "button.text"}, "choices": [["C", "tipC"]]}` |
| `- Toggle menu` | `{"action": "toggle", "target": "menu"}` |

- Text is `"G"`, a number is `5`, and yes or no is `true`. Anything to work out is `{ "formula": "score + 1" }`, so it can't be mistaken for text. That includes one name, such as `button.text`.
- A target is a name, or `{ "class": "chosen" }`.
- `checkSlots` in `slots.js` finds a missing slot, an extra one, the wrong kind of thing, or an action that doesn't exist. **It can't check word order,** as JSON has none: the text patterns do that.
- **It isn't saved.** Each tool keeps its own saved form, so old files still open. App Builder saves a value as a formula (`"\"G\""`), and Site Builder as plain text (`G`). `valueOf` and `formulaOf` change one to the other.
- The dictionary has only the lines both tools share, and Behaviour's own. App Builder's other blocks have typed inputs in its catalog.

## What it means
1. Events run from top to bottom, and so do their actions.
2. An event has at most one trigger, and it comes first.
3. A check picks the copies that match. The event's actions use only those.
4. `and` and `or` don't mix in one event. Use a sub-event.
5. `Match` acts on the listed value, and turns the rest off. A value that isn't listed turns them all off.
6. A message is one named value: text, a number, or true or false.
7. A reader never guesses or drops a line quietly. It says which line, and what to write.

## In both tools
| | Text |
|---|---|
| A button is clicked | `## save clicked` |
| Something sends a message | `## piano sends param chordChosen` |
| Send a message | `- Send to piano: param showChord = "G"` |
| The value that came | `app.chordChosen` on a page, `WebPage.showChord` or `Sim.pos` in an app |

## Reserved: a form that's ready for a tool that doesn't have it yet
| | Form | Has it now | If the other tool adds it |
|---|---|---|---|
| **A class** | `## class important clicked`, `- Add class important to SaveBtn` | Site Builder | App Builder uses this form. It means a label on things, and never an object and its copies |
| **A class's look** | `- class important.background = "gold"` | Site Builder | The same. App Builder's own property names stay, such as `colour` |
| **One result for each value** | `- Match class chosen to button.text: "C" = tipC, "F" = tipF` | Site Builder | The same |
| **Conditions, Else, sub-events** | `### score > 3`, `### Else` | App Builder | Site Builder uses this form |
| **Variables, sums, loops, timers** | `score += 1`, `### For each item in Items`, `### After 2 seconds` | App Builder | The same |
| **Notes** | `// Show the chord` | App Builder | The same |
| **Not** | `### not score > 3` | Neither | Both |
| **Wait** | `- Wait 2` | Neither | Both. Try `### After 2 seconds` first |

**Reserved doesn't mean planned.** It only means that nobody uses the form for something else. Remembering, counting and working things out still belong in an app.

## Adding something
1. Look here and in the dictionary. If the form exists, use it.
2. If not, pick one of the six shapes. For a command, pick one of the five types, and use a verb from the list if one fits. Then write the new line here, with an example. Say which tools get it. A new shape or exception is a last resort. Matthew agrees the wording.
3. If both tools will have it, add it to `dictionary.js`, and take it from there with `wordsFor`. If only one will, add it to that tool's catalog. A new verb or noun goes in the lists in `dictionary.js`. The tests check the rest.
4. **Changing** a form: put the old line in the entry's `was`, so it still reads and **Fix these** rewrites it. If old text would now mean something else, it's a new version: raise `EVENT_TEXT_NUMBER` in App Builder's `core/event-text.js`.
