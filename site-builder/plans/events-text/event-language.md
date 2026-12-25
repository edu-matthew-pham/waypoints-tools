# The event language (draft)

**A draft of the standard both tools follow.** In release 1 it moves to `event-core/LANGUAGE.md`, beside the shared engine. Nothing follows it yet.

**The rule that keeps it working: new wording goes in here first,** then in the dictionary, then in a tool. If a tool needs something the other already has, it uses the form here.

| Part | What it does |
|---|---|
| **This page** | Says how events are written and what they mean, for people and AIs |
| **`event-core/dictionary.js`** | The same words in code: official names, labels, text and typed inputs. Both tools read it |
| **The test** | Fails if a tool's words differ from the dictionary, if a tool uses a reserved word for something else, or if an example on this page doesn't read |

## How it's written
1. `#` starts a section, such as `# App`, `# Screen`, `# Site` or `# Page`. The line under `# App` or `# Site` is `- event text: 3`.
2. `##` starts an event. `- ` starts an action. One more `#` is a sub-event.
3. **Text has quotes.** Numbers, `true` and `false` don't.
4. **`=` gives a value,** `==` compares, and `thing.property` reads one.
5. **A name has no spaces, and means one thing.** A name by itself is one object or part. If it's something else, a word in front says so: `class chosen`, `param score`.
6. **Pairs** are `name = value`, with commas between them, after a colon.
7. **Add … to, Remove … from, Toggle … on.** Other commands start with a plain verb, such as `Show` or `Send`.
8. **Types are said once,** where a thing is declared: `number`, `text`, `true/false`, `list`, or the allowed values in quotes.
9. `//` starts a note.

## What it means
1. Events run from top to bottom, and so do their actions.
2. An event has at most one trigger, and it comes first.
3. A condition picks the copies that match. The event's actions use only those.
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
| **A class's look** | `- class important background = "gold"` | Site Builder | The same. App Builder's own property names stay, such as `colour` |
| **One result for each value** | `- Match class chosen to button.text: "C" = tipC, "F" = tipF` | Site Builder | The same |
| **Conditions, Else, sub-events** | `### score > 3`, `### Else` | App Builder | Site Builder uses this form |
| **Variables, sums, loops, timers** | `score += 1`, `### For each item in Items`, `### After 2 seconds` | App Builder | The same |
| **Notes** | `// Show the chord` | App Builder | The same |
| **Not** | `### not score > 3` | Neither | Both |
| **Wait** | `- Wait 2` | Neither | Both. Try `### After 2 seconds` first |

**Reserved doesn't mean planned.** It only means that nobody uses the form for something else. Remembering, counting and working things out still belong in an app.

## Adding something
1. Look here and in the dictionary. If the form exists, use it.
2. If not, write the new form here, with an example, and say which tools get it. Matthew agrees the wording.
3. Add it to the dictionary, then the tool. The test checks the rest.
4. **Changing** a form is a new version. The old one still reads, and **Fix these** rewrites it.
