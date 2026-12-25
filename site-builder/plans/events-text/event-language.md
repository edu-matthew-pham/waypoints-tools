# The event language (draft)

**A draft of the standard both tools follow.** In release 1 it moves to `event-core/LANGUAGE.md`, beside the shared engine. Nothing follows it yet.

**The rule that keeps it working: new wording goes in here first,** then in the dictionary, then in a tool. If a tool needs something the other already has, it uses the form here.

| Part | What it does |
|---|---|
| **This page** | Says how events are written and what they mean, for people and AIs |
| **`event-core/dictionary.js`** | The same words in code: official names, labels, text and typed inputs. Both tools read it |
| **The test** | Fails if a tool's words differ from the dictionary, if a tool uses a reserved word for something else, if a line isn't one of the six shapes or the named exception, or if an example on this page doesn't read |

## How it's written
1. `#` starts a section, such as `# App`, `# Screen`, `# Site` or `# Page`. The line under `# App` or `# Site` is `- event text: 3`.
2. `##` starts an event. `- ` starts an action. One more `#` is a sub-event.
3. **Text has quotes.** Numbers, `true` and `false` don't.
4. **`=` gives a value,** `==` compares, and `thing.property` reads one.
5. **A name has no spaces, and means one thing.** A name by itself is one object or part. If it's something else, a word in front says so: `class chosen`, `param score`.
6. **Pairs** are `name = value`, with commas between them, after a colon.
7. **Types are said once,** where a thing is declared: `number`, `text`, `true/false`, `list`, or the allowed values in quotes.
8. `//` starts a note.

## The shape of a line
**Pieces go in a fixed order, with one space between them. Each name is one word.** A colon starts a list of pairs. There are six shapes, and every line is one of them. `[ ]` means only when it's needed.

| | Order of the pieces | Examples |
|---|---|---|
| **1. Something happens** | `## [kind] name trigger [param name]` | `## save clicked` · `## class letter clicked` · `## Key Space pressed` · `## piano sends param chordChosen` |
| **2. A check** | `## value operator value` | `## score > 3` · `## Star.x == 40` · `## Songs contains "x"` |
| **3. Timing and loops** | One of a fixed list | `## Every 2 seconds` · `## After 2 seconds` · `## For each item in Songs` · `## Repeat 3 times` · `## Every tick` · `## Once while true` |
| **4. Change a value** | `- [kind] name[.property] = value` (or `+=`, `-=`) | `- score += 1` · `- Star.colour = "gold"` · `- class chosen.background = "gold"` |
| **5. A command** | `- Verb …`, in one of [five types](#the-five-types-of-command) | `- Show menu` · `- Add class highlight to class beginner` · `- Send param pos = 5 to Roll` |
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
| **Send** | `Send param name = value to thing` | `- Send param pos = 5 to Roll` |
| **Go** | `Go to screen` | `- Go to Quiz` |
| **Match** | `Match x to value: pairs` | `- Match class chosen to button.text: "C" = tipC` |

- **One joining word and one setting at most.** Anything more goes after a colon, as named pairs: `- Hit MIDI.drum: note = 36, kit = "Acoustic", velocity = 100`. The names say what each number is, and a new setting can be added later without a new sentence. A place, `at 10, 20`, counts as one setting.
- **The dictionary holds the full list of commands,** and each has one form: its verb, its noun if it has one, its joining word, and its settings with their types.
- **The verbs are a closed list of 29:** Add, Classify, Clear, Confirm, Create, Destroy, Export, Filter, Go, Hide, Highlight, Hit, Import, Match, Open, Play, Print, Prompt, Refresh, Remove, Return, Send, Show, Sort, Stop, Take, Toast, Toggle, Undo.
- **The nouns are a closed list too:** note, drum, photo, form, CSV, Excel, backup.
- **A verb can have more than one command** only if the piece after it tells them apart: `Toggle menu` and `Toggle class big on tip`, or `Open form for Songs` and `Open "https://…"`.
- **The test refuses** a verb, noun, joining word or type that isn't in the dictionary.

[Every line in both tools, checked against this](structure-check.md).

### What a colon means
**In an event, a colon means "with these named settings".** What the line does goes before it, and `name = value` pairs go after it, with commas between them. A line has one colon at most, not counting any inside quotes.

| Where | Example | What the colon says |
|---|---|---|
| **An action** | `- Add row to Songs: title = "x", length = 3` | Do this, with these settings |
| **Match** | `- Match class chosen to button.text: "C" = tipC` | The same, but each pair is a value and its result |
| **An object or part,** outside events | `- SaveButton: button "Save"; x: 24` | This is what it's like when the app starts |

**So `:` describes and `=` sets.** `x: 24` is where an object starts, and `Star.x = 24` moves it while the app runs. A colon never sets anything in an event.

**`Send` breaks this rule today,** as its pair is in the middle: `Send param pos = 5 to Roll`. *Suggested, waiting for Matthew:* `Send to Roll: param pos = 5`. [The two compared](../events-text-plan.md#one-choice-where-the-param-goes).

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
| Send a message | `- Send param showChord = "G" to piano` |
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
3. Add it to the dictionary, then the tool. The test checks the rest.
4. **Changing** a form is a new version. The old one still reads, and **Fix these** rewrites it.
