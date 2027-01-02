# The event language

**The standard App Builder and Site Builder both follow for events.** Built with Matthew's go-ahead, 26 Dec 2026. Read it before you add or change an event's words in either tool.

**What we're aiming for: every line is easy to read, has no spare words, and means exactly one thing.** It's a guide for choosing between two wordings, not a test that every line has to pass.

**The rule that keeps it working: new wording goes in here first,** then in the dictionary, then in a tool. If a tool needs something the other already has, it uses the form here.

| Part | What it does |
|---|---|
| **This page** | Says how events are written and what they mean, for people and AIs |
| **`dictionary.js`** | The words both tools share, in code, and what each line needs. Also the terms below, and the lists of verbs and nouns |
| **`slots.js`** | A line as JSON with named slots, and a check that nothing is missing or extra |
| **The tests** | Fail if the terms here and in the dictionary differ, if a tool's shared words differ from the dictionary, if a line isn't one of the six shapes or the named exception, or if an App Builder example on this page doesn't read |

**Where it's used:** App Builder's event text and blocks (from 2.16.0), the words in Site Builder's Events tab (from 0.57.0; the tab was called Behaviour until 0.64.0), and Site Builder's Text tab, which writes and reads a page's events (from 0.58.0): see `site-builder/plans/events-text-plan.md`.

## What the parts are called
**Use these words for the parts of an event,** on screen, in notes and in instructions for an AI. They follow Construct 3, and `TERMS` in `dictionary.js` has the same list.

| Term | What it is |
|---|---|
| **Event** | Its conditions, and the actions that run when they pass. At most one condition is a trigger. An event with no conditions is written `Always` |
| **Condition** | What has to happen, or be true, for an event to run. There are three kinds: triggers, plain conditions and loops |
| **Trigger** | A condition for something that just happened, such as `save clicked`. It comes first, and the event runs at that moment |
| **Plain condition** | A condition that asks if something is true right now, such as `score > 3`. With no trigger above it or in front of it, it's looked at on every tick |
| **Loop** | A condition that runs the event once for each turn, such as `For each row in songs` |
| **Action** | One thing an event does, such as `Show menu` |
| **Sub-event** | An event under another event. It's looked at only when the event above it runs, after that event's actions |
| **Behaviour** | A ready-made ability you attach to an object, a class or a part. It can bring its own triggers for your events to use. Examples are Draggable in App Builder, and Only one open in Site Builder |

```text
## save clicked          an event, and its trigger
- count += 1             an action
### score > 3            a sub-event, and its plain condition
- Show menu              its action
```

- **Say "condition", not "check".** "Plain condition" is only for a rule that leaves out triggers and loops, such as where `not` can go. App Builder's messages follow this from 2.19.8.
- **`Every 2 seconds` and `After 2 seconds` are triggers here,** as the time coming round is what happens. So neither can share an event with `save clicked`. `After` is the only trigger that can go in a sub-event.
- **`Every tick` is a plain condition that's always true.** `Once while` isn't a condition in the text: it goes in front, and changes how the conditions run. App Builder's screen calls it `Trigger once while true`, which is Construct's name, but it isn't a trigger.
- **App Builder's events** can have all of these.
- **Site Builder's events** have one trigger and one or more actions. They have no plain conditions, loops or sub-events yet. `@show when` is a condition on a part of the page, not on an event. `@filled in by` is a setting of a form's box, written `app.message` as an event reads it (Site Builder 0.73.0).

## Naming the parts
Both tools make names this way, and so do their templates and AI instructions. It's a habit to teach, not a rule: any
name that worked before still works.

**Say what it's for, then what it is.** In an app, a capital means a thing, and a small letter means a value the app
remembers.

| | Looks like | Not |
|---|---|---|
| An object in an app | `SaveButton`, `TotalText`, `NameInput`: a capital for each word | `SaveBtn`, `Button1`, `saveButton` |
| A variable | `highScore`: starts with a small letter | `HighScore`, `x` |
| A list or table | `scores`: a small letter, and more than one. A word for a collection is fine, such as `journal` | `Scores`, `score` |
| A function in an app | `AddTask`: a capital, and starts with what it does | `addtask`, `Task` |
| A part of a page (its id) | `save-button`, `times-section`: small letters and hyphens | `SaveButton`, `save` |

The things that come with App Builder have a capital too: `Screen`, `Pointer`, `Pictures`, `Sounds`. A part of a page
is different because its name becomes an `id` in HTML, where small letters and hyphens are usual.

Use whole words, as a clear name beats a short one. A name that already says what it is, such as `Title`, stays as it is.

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
| **1. Something happens** | `## [kind] name trigger [param name]`, or `[on name]` when it meets another thing | `## save clicked` · `## class letter clicked` · `## Key Space pressed` · `## piano sends param chordChosen` · `## Card dropped on Bin` |
| **2. Something is true** | `## value operator value` | `## score > 3` · `## Star.x == 40` · `## scores contains 3` |
| **3. Timing and loops** | One of a fixed list | `## Every 2 seconds` · `## After 2 seconds` · `## For each row in songs` · `## Repeat 3 times` · `## Every tick` · `## Once while score >= 10` |
| **4. Change a value** | `- [kind] name[.property] = value` (or `+=`, `-=`) | `- score += 1` · `- Star.colour = "gold"` · `- class chosen.background = "gold"` |
| **5. A command** | `- Verb …`, in one of [five types](#the-five-types-of-command) | `- Show menu` · `- Add class highlight to class beginner` · `- Send to Roll: param pos = 5` |
| **6. Run a function** | `- Name(name = value)` | `- ChooseChord(name = "C")` |
| **7. Name a value, inside a function** | `- name = value`, a name that isn't a variable | `- days = daysBetween(due, until)` |

**Events**
- A thing **does** something (shape 1), or a value **is compared** (shape 2). A comparison needs no trigger word, as the operator says it's a plain condition. Plain conditions can be joined, all with `and` or all with `or`.
- **`and` and `or` only join conditions.** A trigger can start a line joined with `and`, as in `## save clicked and score > 3`, but `or` never joins the trigger itself. For any one of the conditions under it, they go after `where`: `## save clicked where score > 3 or lives > 0`. Words that change how the conditions run go in front of them: `## Once while score >= 10 and lives > 0`. `Once while` covers every condition on the line, and doesn't go with `or`.
- **`not` goes in front of one plain condition, and is true when that condition isn't:** `## not scores contains 3`. With `and` or `or`, each condition has its own: `## not scores contains 3 and lives > 0` turns only the first one round. It keeps the copies that don't match, so `## not Star.x == 40` picks every other star. A trigger, a loop, `Every tick` and `Once while` can't take it. For one comparison, the opposite sign is shorter: `score <= 3`, not `not score > 3`.
- **A loop's own conditions go after `where`,** as in SQL: `### For each row in songs where row.length > 3 or row.artist == "Bach"`. It means only the rows that pass, and either `and` or `or` can join them. A loop reads best on a line of its own, under the event that starts it.
- **`After` is the word for waiting.** Under an event, `### After 2 seconds` counts from that event, and only the lines under it wait. It goes only under something that happens once: a trigger, or `Once while`. A plain condition is looked at on every tick, so it would start a new wait each time.
- A part of a thing goes after a dot, so the name stays one word: `Tabs.tab changed`.
- **Code is a function someone wrote in Python or JavaScript,** run with shape 6 like any other. It works beside the app, so its answer comes a moment later, under `## OrderList finished`, as `OrderList.result`. `## OrderList failed` is when it stopped with a mistake, and `OrderList.problem` says why. `### For each row in OrderList.result` has one turn for each row it gave back. Nothing else is said about it in event text: what it's given is on its own first line, `def OrderList(stock, weeks):`.
- **A code section holds code, not event text.** `# Code OrderList`, then a line `~~~python` or `~~~javascript`, the code, and a line `~~~`. Between those two lines `#` and `-` mean what they mean in that language. It's `~~~` and not ` ``` ` so that a whole app can still be put in a ` ``` ` block in a chat.
- **`dropped` is when someone lets go of a thing they dragged,** wherever it lands. `Card dropped on Bin` is only when it lands on that one, and it picks the two that met: `### Card.group == Bin.group` compares that card with that bin. `dragged` runs again and again while it's held.

**Actions**
- **`enabled` is whether someone can use a control:** `- save.enabled = false` turns it off, and `true` turns it back on. It stays on the screen, faded. Events can still change it, and it can be read, as in `save.enabled == true`.
- **A behaviour's values go under its own name:** `- Card.Draggable.enabled = false` switches Draggable off for that copy. It stays attached, and `true` switches it back on. Every behaviour has `enabled`.
- **`Sort scores` puts a list in order,** numbers by size and text A to Z. `Sort songs by length` does the same for a table's rows. The order is optional: `: order = "down"` is biggest first, or Z to A.
- **`Shuffle scores` puts a list or a table's rows in a new random order.** Nothing is added, lost or repeated.
- **`Reset variables` puts every variable and list back to how it started.** Tables stay, as they hold records people added. So does anything remembered between visits, such as a best score, and each copy's own variables.
- If there's a value to set, use shape 4: say what changes, then `=`. If it does a job, use shape 5: **the verb goes first**.

**Every piece**
- **What a line acts on is one name or value, with at most one kind word in front:** `class chosen`, `Key Space`, `note 60`. If it would need two words, join them with a dot: `Card.Draggable`, never `Card Draggable`. Not a dash, which reads as minus in a sum.
- **A small word stays only if it marks a slot,** such as `to`, `from` or `on` before a target, or `at`, `by` or `for` before a setting. If a line means the same without the word, leave it out: no "the", "is" or "then".
- **A value is never part of a name:** `note = 38`, never `drum-38`. Then it can be worked out, such as `note = Drums[index]`.
- **Kinds** go in front of a name when it isn't an object or part: `class`, `param`, `Key`, `Dialog`. A new kind is added here first.
- **A value can have spaces** only inside quotes or brackets, or around an operator: `"two words"`, `score + 1`.

**One named exception:** `Key Space held`, a plain condition with no operator. It pairs with `pressed` and `released`. Nothing new copies it.

### The five types of command
Commands are the loosest shape, so they're the likeliest to drift. **Every command is one of these types, and there are no others.**

| Type | Order of the pieces | Examples |
|---|---|---|
| **Do** | `Verb [noun] [thing] [joining word and one setting] [: pairs]` | `- Show menu` · `- Shuffle scores` · `- Reset variables` · `- Play note 60 for 1` · `- Create Card at 10, 20` · `- Open call to "0400 000 000"` |
| **Put in, take out** | `Add x to y` · `Remove x from y [where condition]` · `Toggle x on y` · `Clear x from y` · `Import x to y` · `Export x from y` · `Paste x to y` | `- Add 3 to scores` · `- Toggle class big on tip` · `- Add row to songs: title = "x"` · `- Paste answer to songs` |
| **Send** | `Send to thing: param name = value` | `- Send to Roll: param pos = 5` |
| **Go** | `Go to screen` · `Go back` | `- Go to Quiz` |
| **Match** | `Match x to value: pairs` | `- Match class chosen to button.text: "C" = tipC` |

- **One joining word and one setting at most.** Anything more goes after a colon, as named pairs: `- Play drum 36: kit = "Acoustic", velocity = 100`. The names say what each number is, a setting with a usual value can be left out, and a new setting can be added later without a new sentence. A place, `at 10, 20`, counts as one setting.
- **The dictionary holds the full list of commands,** and each has one form: its verb, its noun if it has one, its joining word, and its settings with their types.
- **The verbs are a closed list of 39:** Add, Centre, Classify, Clear, Confirm, Copy, Create, Destroy, Export, Filter, Find, Go, Hide, Highlight, Import, Listen, Match, Open, Paste, Pause, Play, Print, Prompt, Refresh, Remove, Reset, Resume, Return, Run, Say, Send, Show, Shuffle, Sort, Stop, Take, Toast, Toggle, Undo.
- **The nouns are a closed list too:** note, drum, photo, form, CSV, Excel, backup, variables, prompt, answer, pictures, data, text, speech, location, email, call.
- **A verb can have more than one command** only if the piece after it tells them apart: `Toggle menu` and `Toggle class big on tip`, or `Open form for songs` and `Open "https://…"`.
- **The test refuses** a verb, noun, joining word or type that isn't in the dictionary.

### Every word has a purpose
**A word with no job to write down here doesn't go in a line.** These are all the fixed words. Everything else on a line is a name, a property such as `text` or `colour`, a setting after a colon, or a value.

| Job | Words | Purpose |
|---|---|---|
| **Trigger** | `clicked` `pressed` `released` `switched` `moved` `changed` `submitted` `drawn` `played` `dragged` `dropped` `taken` `finished` `loaded` `failed` `sends` `starts` `confirmed` `restored` `pasted` `imported` `found` `scanned` `shaken` `sent` `predicts` | What just happened |
| | `held` | It's happening now. The one named exception |
| **Timing and loops** | `Every` | Again and again, with this long between |
| | `After` | One time, this long after the event it's under, or after the screen starts |
| | `Every tick` | Each time the app looks at its events, many times a second |
| | `For each` | One turn for each row or item |
| | `Repeat` | This many turns |
| | `where` | Only the turns that pass the conditions after it. After a trigger, any one of them, joined with `or`. After `Remove rows from songs`, only the rows that pass |
| **How the conditions run** | `Once while` | One time for each stretch that the conditions after it are true. It can run again once they've stopped being true. A trigger never needs it |
| | `not` | The one condition after it, turned round: it passes when that condition doesn't |
| **Choosing** | `Else` `Else if` | When the event before it didn't run |
| | `Always` | An event with no condition of its own |
| | `and` `or` | All the conditions, or any one of them |
| **Command** | [The 39 verbs](#the-five-types-of-command) | What to do |
| **What the command works on** | `note` `drum` `photo` `form` `CSV` `Excel` `backup` `prompt` `answer` `pictures` `data` `text` `speech` `location` `email` `call` | Tells two commands with one verb apart, or says what's made |
| | `variables` | All the app's variables and lists, not one of them |
| | `row` | One line of a table, not an item in a list |
| | `rows` | Every line that passes the condition after `where` |
| | `item` | One thing in a list |
| | `classes` | All the classes on a thing, not the thing itself |
| **Kind** | `class` `param` `Key` `Dialog` | What sort of name comes next, when it isn't an object or part |
| **Built-in thing** | `Screen` `Pointer` `MIDI` `Synth` `Model` `Backup` `User` `Site` | A part of the tool, not something you made. `Site` holds the values every page shares. `Pointer.x` and `Pointer.y` are where the finger or mouse is. `User.organiser` is true when whoever is signed in is an organiser (App Builder, with Supabase) |
| **Joiner** | `to` | Where it goes, or what it's matched with |
| | `from` | Where it's taken out of |
| | `on` | What's toggled, or what something is dropped on |
| | `in` | The list or table to go through |
| | `at` | The place |
| | `by` | The field to sort or filter with |
| | `for` | How long, or what a form, a prompt or listening is for |
| | `with` | The camera that takes the photo |
| **Comparison** | `contains` | The list has this in it. The rest are signs: `==` `!=` `<` `<=` `>` `>=` |
| **Unit** | `seconds` | The number is a time |
| | `times` | The number is a count |

### What a colon means
**In an event, a colon means "with these named settings".** What the line does goes before it, and `name = value` pairs go after it, with commas between them. A line has one colon at most, not counting any inside quotes.

| Where | Example | What the colon says |
|---|---|---|
| **An action** | `- Add row to songs: title = "x", length = 3` | Do this, with these settings |
| **Match** | `- Match class chosen to button.text: "C" = tipC` | The same, but each pair is a value and its result |
| **An object or part,** outside events | `- SaveButton: button "Save"; x: 24` | This is what it's like when the app starts |

**So `:` describes and `=` sets.** `x: 24` is where an object starts, and `Star.x = 24` moves it while the app runs. A colon never sets anything in an event.

## What a box takes (App Builder, from 2.38.0)
**A Text input says what people type in it, and the tool does the rest:** the right keyboard or picker, turning a number into a number, and keeping a date in one form. The settings go on the object's own line.

```text
- NameInput: text input; label: "Your name"
- YearInput: text input; label: "Year level"; takes: "number"; from: 7; to: 12
- StartInput: text input; label: "Start date"; takes: "date"; from: "2027-01-01"
- WhyInput: text input; label: "Why do you want to join?"; takes: "long"
```

- **`label` is the words above the box.** A screen reader says them too. A Dropdown has one as well (from App Builder 2.86.0): `SuburbPicker: dropdown; label: "Suburb"; options: "One, Two"`.
- **`takes` is what fits in it:** `"long"`, `"number"`, `"date"` or `"time"`. One line of words is the usual, so it isn't written.
- **`from` and `to` are the limits,** for a number, a date or a time. A number is written plain. A date is `"2027-01-01"` and a time is `"09:30"`, as in the rest of the language. They guide the box, and don't stop someone typing past them.
- **`YearInput.value` is a number.** An empty box gives a blank, which works as an empty number cell in a table does: 0 in a sum or beside a number, and equal to `""`. Other boxes have only `.text`.
- **Setting one uses `.text`,** whatever it takes: `YearInput.text = ""` empties it. `YearInput.value = 8` reads as the same thing.

**A Tick list is for choosing any number** (from 2.40.0):

```text
- ClubTicks: tick list; label: "Which clubs?"; options: "Chess, Art, Band"

## ClubTicks changed
### ClubTicks.chosen contains "Chess"
- Note.text = "{count(ClubTicks.chosen)} ticked: {ClubTicks.chosen}"
```

- **`chosen` is a list,** so the words for lists work: `contains`, `count`. It's in the options' own order. A Dropdown has `value`, as it's only ever one.
- **`ClubTicks.chosen = []` clears it,** and `= ["Chess", "Art"]` ticks those and clears the rest. Words with commas work too, so a table cell can put an answer back: `ClubTicks.chosen = people[0].clubs`.
- **In a form it's one object, not a Toggle for each option,** so nobody has to join the answers together.

## Behaviours on an object (App Builder, from 2.20.0)
A behaviour is a ready-made ability. It's one line under the object, written the way an object's own line is: the word `behaviour`, its name, then its settings with colons. Every copy has it.

```text
- Card: button "Frog"; x: 24; y: 112
  - behaviour Draggable; dropOn: Bin; missed: "back"; lineUp: yes
```

- **It describes, so it uses `:`.** Events use `=` to switch it off and on for one copy: `Card.Draggable.enabled = false`.
- **Its values sit under its name,** so two behaviours can use the same word: thing, behaviour, value.
- **All its settings are written,** so nobody has to know what's usual to read it. One that has no use is left out: with `dropOn: anywhere`, nothing can miss.
- **Only the behaviours App Builder has** can be written. A name, setting or object that doesn't exist is an error that says what there is.
- **Its own trigger comes after its name too:** `## Timer.CountsDown finished`.
- **A name for a value says what it counts:** `secondsRemaining`, not `left`, which could be a direction.
- What each one does, its settings and its blocks are in one place, `app-builder/src/core/behaviours.js`.

**Forms (from 2.40.0).** Two behaviours do a form's checking, so events only say what to do with a good one:

```text
- NameInput: text input; label: "Your name"; x: 24; y: 80
  - behaviour MustBeFilledIn
- YearInput: text input; label: "Year level"; takes: "number"; from: 7; to: 12; x: 24; y: 160
  - behaviour MustBeFilledIn; message: "Which year are you in?"
- SendButton: button "Send"; x: 24; y: 240
  - behaviour ChecksForm; within: screen

## SendButton clicked
### SendButton.ChecksForm.passed == true
- Add row to signups: name = NameInput.text, year = YearInput.value
```

- **`clicked` still runs when a box needs fixing.** The maker writes the check, so the rule can be seen in the events. A hidden rule (no `clicked` until the form is right) was turned down for that reason.
- **`passed`, not `valid`:** it says what happened the last time the button was pressed, in an everyday word.
- **`message` is left out when it's empty.** It's the one setting that is, because the words App Builder uses depend on what the box is.
- **The limits aren't said twice.** `from` and `to` on the box are the rule, and ChecksForm reads them.

**Needed only when something else is so (from 2.100.0).** One setting on MustBeFilledIn:

```text
- ReasonInput: text input; label: "Why?"; x: 24; y: 240
  - behaviour MustBeFilledIn; when: MarkInput.changed == true or UrgentToggle.on == true
```

- **`when` is a formula,** the same as an event's condition, so there's nothing new to learn. It isn't in quotes, and it's left out when the box is always needed.
- **Not a new behaviour.** "Required" would be a second word for Must be filled in.
- **`changed` is a value of any box with `savesTo`:** is it different from the row that was opened? It's false for a new row.
- **Each change is asked about (from 2.106.0).** When `when` asks about `changed`, what was saved for the last change doesn't count: the box empties and asks again.

**Blanks to fill in (from 2.96.0).** Square brackets in a Text input's words are blanks:

```text
- Note: text input "Please send [what] by [date]."; takes: "long"; x: 24; y: 80; height: 160
  - behaviour HasBlanks; canChange: yes
```

- **The brackets are in the text itself,** not in a setting, so words from a table can have blanks too. `{ }` stays for values the app works out.
- **`blanksLeft`, not `left`,** for the same reason as `secondsRemaining`.

**A page to print (from 2.105.0).** What's on the page belongs to the Container, and the event only says when to print it:

```text
- ReportPanel: container; layout: free; x: 8; y: 70; width: 374; height: 600
  - behaviour PrintedPage; title: "Claim {ClaimInput.text}"; date: "{asDate(today())}"; from: "Sparky Electrical\nABN 00 000 000 000"; logo: Pictures.logo; note: "Keep a copy."; leaveOut: "HelpText, CostChart"

## PrintButton clicked
- Print ReportPanel
```

- **The settings are `title`, `date`, `from`, `to`, `logo`, `note` and `leaveOut`,** and each can be left out. They're the words `Print` already has, and `{ }` in them is worked out at each print. A setting written on the `Print` line is used instead, for that print.
- **`leaveOut` names what stays on the screen and off the page,** not what goes on it, so something added later is printed unless someone says otherwise. Leaving out a Container leaves out what's in it.

**One row of a table on a form (from 2.78.0).** Tapping a row, filling in a form and saving it are ready-made:

```text
# Screen Hires

- HireCards: cards; x: 24; y: 24; width: 340; height: 400; shows: hires
  - behaviour OpensForm; screen: Hire
- NewButton: button "New hire"; x: 24; y: 440
  - behaviour OpensForm; screen: Hire

# Screen Hire

- ToolInput: text input; label: "Tool"; savesTo: "hires.tool"; x: 24; y: 24
  - behaviour MustBeFilledIn
- SaveButton: button "Save"; x: 24; y: 120
  - behaviour ChecksForm
  - behaviour SavesForm; table: hires; then: Hires; adds: yes
- RemoveButton: button "Remove"; x: 24; y: 180
  - behaviour RemovesRow; table: hires; then: Hires

## SaveButton clicked
### count(filter(hires, "tool", ToolInput.text)) > 0 and SaveButton.SavesForm.isNew == true
- Toast "That tool is on the list already."
- SaveButton.ChecksForm.passed = false

## SaveButton.SavesForm saved
- Toast "Saved"
```

- **`savesTo` is on the box, not a list on the button.** A new box is then added in one place. It's written out, never guessed from the box's name. `savesTo: "nothing"` says a box isn't meant to be saved, such as a search.
- **`clicked` is before it saves, `saved` is after.** There's no third trigger for "about to save", as `clicked` already is that.
- **`passed = false` says no.** The same word that ChecksForm sets, so there's one rule: a form that didn't pass isn't saved.
- **`then` has two words that aren't screens:** `here` stays with the row still open, and `new` stays and empties the form. A screen of that name wins over `new`.
- **`place`, from 0, is where the open row is in its table,** and -1 for a new one, as other positions are.
- **Behaviours, not a Form object.** A box can go anywhere on the screen, and what isn't usual stays in events.
- **Turned down:** separate ways to start a form for a new row and an old one. In Power Apps, forgetting which to use shows an empty form. Here, a row that was tapped is open, and anything else is new.

**A Table people can sort, search and change (from 2.79.0).** Three settings on its own line, all off until they're written:

```text
- StockTable: table; x: 24; y: 80; width: 640; height: 400; shows: stock; sorts: yes; search: yes; edits: "count, supplier"

## StockTable edited
- stock[indexOf(stock, StockTable.clickedItem)].checked = today()
```

- **Settings, not a new object or a behaviour.** It's still a Table, and a Table without them is as it was.
- **`sorts` and `search` change what this Table is showing, not the table.** `Sort stock by count` still changes the table's own order, for everyone and every screen.
- **`headings` and `dates` change how it looks (from 2.84.0).** `headings: "hiredBy: Hired by, dueBack: Due back"` gives a column's heading its words, with no commas in them, and a column left out shows its name. `dates: "words"` shows 2027-01-04 as 4 January 2027. Events still use the column's name and the date as it's kept.
- **`money` names the columns that are money (from 2.99.0),** the same word and the same way of writing it as in `Print`: `money: "cost, paid"` shows 1450 as $1,450.00. Events, sorting and a cell people can change still use the plain number, and `Print StockTable` prints them as money too.
- **`summary` adds a row at the bottom (from 2.85.0),** for the rows showing: `summary: "days: Total, tool: Count"`. Total, Average, Biggest and Smallest are for number columns, and Count is for any.
- **`edits` names the columns,** as `columns` does. All of them at once was turned down: a column such as a price or an id would then be open to a slip nobody planned for.
- **`edited` runs once the new value is in the table,** and `clickedItem` is that row, as it is now. `changed` was turned down, as it could mean any change to the table, such as one an event made.

**Filters on Cards and Tables (from 2.89.0).** Cards and Tables write `lists:` for the table they list (older apps with `shows:` still read). Two kinds of filter work without events:

```text
- TypeButtons: tick list; label: "Type"; look: buttons; filters: "HiresCards.type"
- CustomerPicker: dropdown; label: "Customer"; filters: "HiresCards.customer"
- DueFrom: text input; label: "Due from"; takes: "date"; filters: "HiresCards.dueBack >="
- HiresCards: cards; x: 24; y: 200; width: 340; height: 320; lists: hires where row.status != "Returned"; search: yes
```

- **`lists:` replaces `shows:`** on Cards and Tables so `Show` and `Hide` mean visibility only. `shows:` still reads everywhere.
- **`where` is the maker's filter,** always on, using the same `row.column` formula as `For each row in hires where …`. The total in "Showing 4 of 7" counts only rows that pass `where`.
- **`filters:` goes on a control** (Tick list, Dropdown, Toggle or Text input) and names the Cards or Table and column it filters, as `savesTo` names where a box saves. A number or date input can add `>=` or `<=` for a range. With no `options:` or `shows:`, a Dropdown or Tick list offers the values in that column automatically.
- **How they combine:** inside one Tick list, any ticked choice matches (OR). Across controls, all active filters, the `search: yes` box, and any `Filter` action in events have to match (AND).
- **`look: buttons` on a Tick list** draws selectable pill buttons instead of tick boxes.

**How a Text looks (from 2.93.0).** `style` on its own line is `heading` or `caption`. Leave it out, or write `normal`, for ordinary words:

```text
- TitleText: text "Your jobs"; style: heading
```

- **Names, not sizes,** so headings match across an app and a screen reader knows what is a heading.

**A Dropdown people type in (from 2.80.0).** Two settings on its own line, for a list too long to scroll:

```text
- CustomerPicker: dropdown; x: 24; y: 80; width: 330; height: 42; shows: customers; field: "name"; search: yes; also: "suburb, phone"
```

- **`search` is the word a Table has,** as it does the same thing: type, and see what matches.
- **It's still a Dropdown.** `value` is one of the choices, `changed` runs when one is chosen, and `Choose "Mary Chen" in CustomerPicker` is the step in a test. Half a name never counts.
- **It starts with nothing chosen,** so `value` is `""`, and emptying the box goes back to that. The first of 300 customers is never the one that was meant.
- **`also` names more columns,** as `columns` does. They're shown beside each choice and searched, and aren't part of `value`.

**A pop-up panel (from 2.81.0).** One setting on a Container:

```text
- HirePanel: container "Hire details"; width: 340; popup: yes
- ToolBox: text input; in: HirePanel; savesTo: "hires.tool"

## HelpButton clicked
- Show HelpPanel
```

- **A setting, not a new object, and no new actions.** It's open while it's visible, so `Show`, `Hide` and `HirePanel.visible` are the words for it. What's inside is written `in:`, as in any Container.
- **It has no x or y,** as it's always in the middle. The words after `container` are its title.
- **It starts closed.** To have it open at the start, `Show` it under `Screen starts`.
- **`OpensForm; screen: HirePanel`** opens a form in it. The same setting names a screen, since both answer "where is the form?". A second setting for panels was turned down.
- **There's no event for closing it.** A form has `saved`. One can be added if real apps need it.

**Undo after removing (from 2.82.0).** One line of the app:

```text
- undo after removing: on
```

- **A setting of the app, not an action.** Every place that removes something would need the action, and the one that was forgotten is the one that loses someone's work.
- **It undoes a whole tap:** the row, and whatever else that tap's events did to variables, lists and tables. Undoing only the row would leave a total wrong, or a job in two tables.
- **Only what a person did.** What a timer or `Screen starts` removes isn't offered.

## Getting around (App Builder, from 2.42.0)
```text
# Screen Home

- MainMenu: menu; x: 0; y: 0; width: 390; height: 48; every screen: yes; not on: "Welcome"

# Screen Songs

- BackButton: button "Back"; x: 24; y: 640; every screen: yes; not on: "Home, Welcome"

# All screens

## BackButton clicked
- Go back
```

- **`every screen: yes` goes on the object's own line,** on the screen where it was made. It shows on the others too, with what's inside it. `not on` lists the screens without it, so it can't name the one it was made on.
- **Its events go under `# All screens`.** An event on one screen's sheet only runs there, as for anything else.
- **A Menu needs no events.** It goes to each screen and marks the one people are on. `screens: "Home, Songs"` is only for some of them, or for another order. `look: button` is one ☰ button that opens them.
- **`Go back` goes to the screen before this one,** as a phone's Back does, so the maker doesn't keep track. On the first screen nothing happens. A second `Go back` goes one further.
- **A screen with its own object by that name keeps its own,** so one screen can have a different header.
- **Turned down:** a `# Every screen` section for objects, as the same thing would then be written in two ways.

## How far along, and photos (App Builder, from 2.43.0)
```text
- DoneBar: progress bar; value: 3; max: 8; says: "count"
- OrderSteps: progress bar; steps: "Basket, Address, Pay"
- Photos: photo gallery; shows: trips; pictureField: "photo"; titleField: "place"

## NextButton clicked
- OrderSteps.value = OrderSteps.value + 1
```

- **`value` counts from 0, as positions do.** With `steps`, 0 is the first one, and one past the last means they're all done.
- **One object, not two.** A bar and a row of steps both answer "how far along?", so `steps` is a setting, and events set `value` either way.
- **`says` is `"percent"`, `"count"` or `"nothing"`,** so the maker doesn't work out the words.
- **A photo gallery opens a photo big by itself.** `opens: no` leaves that to the maker's own `Photos.item clicked`, such as to go to another screen.

## Cards you design (App Builder, from 2.44.0)
```text
- SongCards: cards; x: 24; y: 80; width: 340; height: 420; shows: songs; layout: "stack"
- Cover: image; width: 60; height: 60; picture: row.cover; in: SongCards
- Name: text "{row.title} by {row.artist}"; in: SongCards
- Likes: button "♥ {row.likes}"; colour: if(row.likes > 9, "red", "grey"); in: SongCards

## Likes clicked
- songs[Likes.index].likes += 1
```

- **A card is made of ordinary objects,** put `in:` the Cards. The maker designs one, and every row gets its own. No loop, and nothing to copy.
- **`{row.title}` in words, `picture: row.cover` for the rest.** Both are the formulas events already use, with `row` as in "For each row" (`item` for a list). `picture`, `colour`, `on`, `value`, `max` and `hidden` can come from the row.
- **It's one way.** The card follows the table. To change the table, write the event, `## Done switched` and `tasks[Done.index].done = Done.on`. Turned down: a tick that quietly writes to the table, as nothing in the text would say so.
- **`Likes.index` is the row's place in the table, even when the cards are filtered,** and `Likes.row` is the row itself. So neither needs `indexOf`.
- **The card is as tall as what's on it.** There's no card height to keep right. With no `x` or `y`, each thing goes under the last.
- **A Text anywhere keeps itself up to date the same way (from 2.85.0):** `- TotalText: text "Total: {asMoney(totalCost)}"`, with no event. If an event sets that Text's words, the event is in charge, and its own stay as they're written. So do words with a slip in their `{ }`, or a random value. A Button's own words aren't worked out.
- **A tap on a card's words or picture still chooses the card** (`SongCards.item clicked`). A tap on a button or a box doesn't.
- Not allowed: Cards inside Cards, and dragging things off a card.

## Putting things in order (App Builder, from 2.45.0)
```text
- TaskList: cards; shows: tasks; layout: "stack"
  - behaviour Reorders

## TaskList reordered
### For each row in tasks
- tasks[index].place = index + 1
```

- **A behaviour, with no settings.** It moves the row in the list or table itself, so there's nothing to write for the usual case. The trigger is for what comes after, such as numbering the places.
- **With some rows filtered out, a row goes beside the one it was put next to,** so its place still makes sense when the rest come back.
- **Not for rows from a Google Sheet or Supabase,** where the order comes from there. The app says so, and shows no grips.
- Turned down: moving rows between two lists. That's Draggable's job for now.

## Handing work to an AI chat (App Builder, from 2.46.0)
```text
## CopyButton clicked
- Copy prompt for marks: ask = "Mark each answer with the guide.", using = "questions, pages", columns = "code, mark, reason"

## PasteButton clicked
- Paste answer to marks: match = "code"

## marks pasted
- Go to Check

## AddPagesButton clicked
- Import pictures to pages: code = "S{index + 1}"

## DownloadButton clicked
- Export pictures from pages: as = "PDF"
```

- **The maker decides what to ask and which columns come back. The tool does the rest:** how to answer goes in the prompt by itself, and the answer is checked before anything goes in the table. So no line says "reply in CSV", and no event takes the text apart.
- **The app never connects to an AI.** The person copies, and pastes back. `using` names what goes with the prompt, so it can be read in the events.
- **`match` is for filling in rows that are there,** in the columns that came back only. Without it, every row is added.
- **`marks pasted` runs only when the rows are in.** A bad answer is handled in the box, with words to send back to the AI.
- **`Import pictures to` is written as `Add row to` is,** and gives a row for each picture chosen. `index` is the row's place, as in a loop.
- Turned down: one action for the whole round trip, as nobody could see where one step ends; and a table's rows as text in a value, as the maker would have to write the answer's format too.

## Code (App Builder, from 2.50.0)
`````text
# Code OrderList

~~~python
def OrderList(stock, weeks):
    return [{"item": s["item"]} for s in stock if s["left"] < s["sold"] * weeks]
~~~

# Screen Stock

## OrderButton clicked
- OrderList(stock = stock, weeks = 3)

## OrderList finished
- Clear orders
### For each row in OrderList.result
- Add row to orders: item = row.item

## OrderList failed
- Toast OrderList.problem
`````
Its values are `result`, `problem` and `printed`. Used in a formula, `OrderList(…)` is a mistake, since its answer isn't ready yet.

A **Code box** is an object people write code in. Its starting code goes under its line, indented, between the same marks. `checks` names a table with a `try` column and an `expect` column.
`````text
- AnswerBox: code box; checks: tests

  ~~~python
  def double(n):
      return n
  ~~~

## CheckButton clicked
- Run AnswerBox

## AnswerBox finished
- ResultText.text = "{AnswerBox.passed} of {AnswerBox.total} checks passed"
`````
The code can also be `~~~javascript`, or `~~~html` for a whole web page.

`Run` is only for a Code box: it runs what a person wrote. A function is run by its name.

## Email, phone calls and text messages (App Builder, from 2.56.0)
```text
## EmailButton clicked
- Open email to EmailInput.text: subject = "Your quote", message = "Hi {NameInput.text},\n\nThe total is {asMoney(total)}."

## CallButton clicked
- Open call to jobs[0].phone

## LateButton clicked
- Open text to jobs[0].phone: message = "Running 10 minutes late"
```

- **`Open sheet for songs`** (2.66.0) opens the Google Sheet a table reads, for people to change it there. Like `Open form for songs`, it names the table and never an address, so the address stays out of text and AI chats.
- **`Open`, not `Send`:** the person's own email, phone or messages app opens with everything filled in, and nothing goes until they press send or call. It's `Open` with a noun, as in `Open form for songs`, and `to` is where it goes.
- **An address or a number is written as people write it.** The tool takes out the spaces and brackets, and makes the link. The maker never meets `mailto:` or `%20`.
- **`\n` starts a new line** in a message, and in any words in quotes (2.69.0). So `split(PasteInput.text, "\n")` gives a pasted list's lines.

## Computed values (App Builder, from 2.75.0)
**A computed value works itself out from other values and keeps itself up to date.** No event sets it. A table column gives one answer a row; a variable gives one answer for the whole app. The name is Vue's; "calculated" would do, but this is the word the app, the guide and the text all use.

```text
- variable feePerDay = 15
- table hires: tool, dueBack, returnedOn, daysLate (computed), lateFee (computed)
  - computed lateFee = daysLate * feePerDay

  | tool | dueBack | returnedOn |
  |---|---|---|
  | Saw | 2027-05-03 |  |

- computed totalFees = sum(hires, "lateFee")

# Computed hires.daysLate
- until = returnedOn
## returnedOn == ""
- until = countUpTo
## Always
- days = daysBetween(dueBack, until)
- Return max(0, days)
```

- **One line or steps.** One line for a short sum. Steps when it would take a formula inside a formula, as that's hard to read. Steps are a small event sheet: name a value, a condition, `Else`, `Return`, a `//` note.
- **Steps only work out the answer.** The names in them last until the answer is given, and can't be the name of a column, a variable or a function. They can't change the app.
- **In a column's formula, a column is its plain name,** as in `daysLate * feePerDay`, and means this row's. It wins over a variable of the same name. `row.daysLate` reads too.
- **They can't use what's on a screen, or `random()`,** as the answer has to be the same wherever it's asked for. Put what's typed in a variable, or write a function and call it with what's typed.
- **Events can't change one,** and rows leave its column out. A cell written for one is not used.
- **Two that need each other** are a mistake, and it says so: "lateFee uses total, and total uses lateFee".

## Values a function names (App Builder, from 2.77.0)
**Inside a function, `- days = 3` names a value, if `days` isn't a variable of the app.** It's the same line, with the same meaning, as in the steps of a computed value, so there's one way to learn. It's how Python does it. An AI wrote functions this way without being told it could, and App Builder refused the app.

```text
# Function LateDays(dueBack, returnedOn)
- until = returnedOn
## returnedOn == ""
- until = today()
## Always
- days = daysBetween(dueBack, until)
- Return max(0, days)
```

- **It's just for these steps.** It starts again each time the function runs, and nothing outside can see it. The Variables list is for what the app remembers.
- **The lines after it can use it,** and naming it again changes it. `days += 1` reads as `days = days + 1`.
- **A line that sets a variable still does.** A name can't be one of the app's variables, the function's own parameters, or anything else with a name.
- **A name nothing uses is taken for a slip,** so a mistyped variable is still caught: "There's no variable called "scoer". Did you mean score?"
- **Only in functions and computed values.** An event that isn't in a function can't name a value yet: no app has needed it.
- A computed value can use a function that names values, as it still only gives an answer.

## Sums with dates (App Builder, from 2.70.0)
**`daysBetween("2027-01-05", "2027-01-12")` is 7, and `addDays("2027-01-05", 7)` is `2027-01-12`.** Before, a late fee or a due date took a sum with `minutesBetween`, and four of the six apps an AI made from a plan had to work round it. Our own.
- **The start comes first,** as in `minutesBetween`. The answer is below 0 when the second date is earlier, so days late is `max(0, daysBetween(row.due, today()))`.
- **`addDays(date, -7)` is a week before.** There's no second word for taking away.
- **A blank date gives a blank answer,** as a job with no due date isn't late.
- **They count days on the calendar,** so a day the clocks change is still one day.

## Working days (App Builder, from 2.101.0)
**`addWorkingDays("2027-01-22", 3)` is `2027-01-27`.** 22 January 2027 is a Friday, so it counts Monday, Tuesday and Wednesday. Before, a due date that skips weekends and holidays took JavaScript. Spreadsheets call it `WORKDAY`; ours follows `addDays`.
- **Dates to skip come from a table and its column,** as in `sum(expenses, "amount")`: `addWorkingDays(row.sent, 10, daysOff, "date")`. With 26 January in the table, the answer above is `2027-01-28`. A list of dates works too, with no column. Blank cells are left out.
- **It knows no holidays itself.** They differ by place and year, so the app's maker keeps the list.
- **Counting starts the next day.** So 0 gives the same date back, even on a weekend, and 1 from a Saturday is Monday. Below 0 counts back.
- **The weekend is Saturday and Sunday,** and can't be changed yet.
- **A blank date gives a blank answer,** as with `addDays`.
- **It's for planning, not for legal deadlines,** which have their own rules about what counts as a day.

## Removing every row that matches (App Builder, from 2.70.0)
```text
## TidyButton clicked
- Remove rows from jobs where row.status == "done"
```

- **It's `Remove x from y`, and `where` means what it means after a loop:** only the rows that pass. `row` is the row being looked at, so `where row.back > row.due` works too.
- **One condition.** For more than one, use a loop: `### For each row in jobs where row.status == "done" and row.paid == "yes"`, with `- Remove jobs[index]` under it.
- **A blank never counts as less or more,** so `where row.due < today()` leaves the rows with no date alone. Deleting is hard to take back. `where row.due == ""` removes them.
- **`Remove jobs[index]` is still how to remove one row,** and `Clear jobs` removes them all.

## Printing a page (App Builder, from 2.57.0)
```text
## PrintButton clicked
- Print LinesTable: title = "Tax invoice {number}", from = businessDetails, to = "{customer}\n{address}", date = asDate(today()), money = "each, cost", totals = "GST: {asMoney(gst)}\nTotal: {asMoney(total)}", note = "Please pay within 14 days"
```

- **`Print songs` is every row of the table, and `Print SongTable` is the rows that object is showing,** after its filters. With nothing after it, either is a plain table.
- **The settings are the parts of any business page:** `title`, `from`, `to`, `date`, `logo`, `columns`, `money`, `totals` and `note`. There's no word for invoice, as the same ones make a quote, a receipt or a report.
- **`Print ReportPanel`, with the name of a Container, is everything in it on one page (from 2.105.0):** words, answers, tables, Cards, photos, charts and QR codes. The page follows the Container, so you arrange the page by arranging that: one thing under another, or side by side.
  - Only what's showing is printed, and only the rows that are showing. The Container itself can be hidden, to be a page and nothing else. It has to be on the screen that's open, or on every screen.
  - An empty box prints as a line to write on. Every Tab is printed, under its name.
  - Its title, logo and the rest are best set with its `PrintedPage` behaviour (Behaviours, above), and so is what to leave out.
  - Each Table keeps its own columns, headings, money and totals row, so `columns` and `money` aren't used here. The other settings are the same.
  - **A Calendar and a Map are drawn for paper (from 2.108.0),** as nobody can tap it. A Calendar shows the month, week or list it's on, with everything on each day and no "+3 more". A Map shows the part it's on, its pins are numbered, and what each one is goes in a list under it. Pins too close to tell apart share one: `1–3`.
  - Buttons, menus and players are left out. So are PDFs, Embeds, the Linear graph and sensors, and the event sheet says so.
- **`totals` is words, not sums.** Each line is a name, a colon and an amount the app has worked out, so the page never disagrees with the screen.

## A true or false value in `if(...)` (from 2.70.0)
**`if(open, "Open", "Closed")` works when `open` is true or false,** the same as `if(open == true, …)`. So does anything else that is true or false: `if(Done.on, …)`, `if(contains(name, "a"), …)`. A number or words there are still a mistake, with a message saying to compare them: `if(score > 0, …)`. A 0 or an empty text never quietly means false. `not` stays out of formulas: swap the two answers, or write `== false`.

## Money and dates in words (from App Builder 2.56.0)
**`asMoney(total)` is `$739.20` and `asDate(today())` is `5 January 2027`.** They make text to show, so the table keeps the plain number and the `2027-01-05` date, which still add up and sort. Another money sign goes second, `asMoney(total, "€")`, and `asDate(date, "short")` is `5 Jan`. The names start with `as` because apps often have a variable called `money` or `date`. Our own.

## The outside world (App Builder, from 2.48.0)
```text
- FindsMap: map; shows: finds; titleField: "what"

## FindsMap clicked
- lat = FindsMap.clickedLat

## HereButton clicked
- Find location

## Location found
- Centre FindsMap: lat = Location.lat, lon = Location.lon, zoom = 15

## ReadButton clicked
- Say "Bonjour {Name.text}": language = "fr", speed = 0.8
- Say StoryText.text: controls = true
- Pause speech
- Resume speech

## SpeakButton clicked
- Listen for NotesInput

## OpenButton clicked
- Import CSV to finds: match = "code"

## WeatherButton clicked
- Import data to forecast: from = "weather", place = TownInput.text

## GetMessagesButton clicked
- Import form answers to messages: extra = "notes"

## forecast imported
- Note.text = "{forecast[0].high} degrees today"
```

- **`Import … to` is one family:** pictures, a CSV file, text, a website's data, or a Google Form's answers. Whatever brought them, `forecast imported` runs when the rows are in.
- **`Import form answers to messages` says nothing about Google, a sheet or an address** (2.62.0). Whoever uses the app picks the form's sheet the first time, so an app someone shares never carries it. The questions find their columns by name (`howManyPeople` is "How many people?"), a `timestamp` column says which answers are already there, and `extra` names the column for the rest, so nothing a customer wrote goes missing.
- **A website is a name, not an address.** `from = "weather"` picks one from a list the tool looks after, with no key to keep. The maker names the columns they want, and never meets a URL, JSON or a request. An address of the maker's own is turned down: most need a key, which an app can't hide, and it would send people's data anywhere.
- **`place = "Ballarat"` is enough.** The tool finds where that is. `lat` and `lon` are for a place that's already known.
- **A map shows every pin by itself.** Zoom and the middle are only for a maker who wants something else, and `Centre FindsMap` with nothing after it goes back to every pin.
- **Tapping a map is `clicked`, as on anything else,** and `clickedLat` and `clickedLon` say where. There's no word of its own for it.
- **What's said goes in a box,** as if it had been typed, so `NotesInput.text changed` runs and nothing new is needed to read it.
- **When something can't be done** (no permission, no internet, a browser that can't), the app says so itself.

## Calendar, formatted text and codes (App Builder, from 2.58.0)
`````text
- BookingsCalendar: calendar; shows: bookings; dateField: "start"; endField: "end"; timeField: "time"; titleField: "what"; colourField: "status"; view: "week"; rowField: "person"

## BookingsCalendar.item clicked
- Note.text = BookingsCalendar.clickedItem.what

## BookingsCalendar.day clicked
- DateInput.text = BookingsCalendar.clickedDate

## TodayButton clicked
- BookingsCalendar.date = today()
- BookingsCalendar.view = "month"

- HelpText: formatted text; x: 24; y: 80; width: 342; height: 300

  ~~~
  # Opening hours
  - **Monday** to Friday, 9 to 5
  - [Book a visit](Bookings)
  ~~~

- ItemCode: QR code "{row.code}"
- StockScanner: scanner

## StockScanner scanned
- code = StockScanner.code
`````

- **`Filter` compares with any of `==`, `!=`, `<`, `<=`, `>`, `>=`,** as well as `contains`. `Filter Jobs by "due" <= today()` shows what's due today or earlier. A row with nothing in that column is never less or more than anything, so it's left out (2.69.0). `Filter Jobs by "due" == ""` clears whatever was filtering that column.
- **`Remove jobs[index]` inside `For each row in jobs` removes that row,** and the loop carries on with the next one, however many go (2.68.0). There's no need to count what's gone.
- **A calendar is another way to show a table,** so it has `shows`, `titleField` and `colourField`, and `Filter`, as Cards and a chart do. There's nothing to say about months, weeks or how long a month is.
- **`day clicked` is a tap on a day, `item clicked` is a tap on something in it.** They're apart because they nearly always do different things: add one, and open one. `clickedDate` is written as `today()` is, so it goes straight in a date box or a table.
- **`rowField` makes a week into a roster:** a row for each person, room or van, and a column for each day. `clickedRow` is whose row was tapped.
- **`colourField` can be any column.** Colours are used as they are. Other words, such as a status or a name, get a colour each and a key.
- **Formatted text is written on lines of its own,** between `~~~` and `~~~`, as code is, so it can be read. Its marks are Markdown's, which people and AIs know already. `HelpText.text = article.words` changes it, as with any words.
- **A link is a web address, an email address, or one of the app's screens by name.** So a page of help can lead into the app with no event.
- **`scanned` is one trigger for every kind of code,** a QR code or the barcode on a packet. `StockScanner.code` is what it said. Which kind it was isn't something an app needs to decide on.
- **Turned down:** HTML in formatted text, as it could put anything on the page, and `Start scanning` as a command, as the person has to tap to allow the camera anyway.

## Sensors (App Builder, from 2.59.0)
```text
- RoomBit: micro:bit; x: 16; y: 60; width: 358; height: 180
- PhoneMotion: phone sensors; x: 16; y: 60; width: 358; height: 180

## Every 60 seconds
### RoomBit.ready == true
- Add row to readings: time = time(), degrees = RoomBit.temperature

## RoomBit pressed
### RoomBit.button == "A"
- RoomBit.text = "OK"

## RoomBit shaken
- RoomBit.icon = "surprised"

## RoomBit sent
- Add row to log: name = RoomBit.sentName, value = RoomBit.sentValue
```

- **A sensor is an object with values,** as a Slider is. `RoomBit.temperature`, `light`, `sound`, `tiltX` and `tiltY` are always the latest, so a formula or `Every 60 seconds` can use one straight away. There's nothing to say about cables, ports, baud rates or parsing.
- **A phone's own sensors have the same names:** `tiltX`, `tiltY`, `sound` and `shaken`, with `heading` for its compass. So an app made with one works with the other.
- **Numbers mean something:** `temperature` is in degrees C, tilt and heading are in degrees, and `light` and `sound` go from 0 to 100.
- **`pressed` is one trigger for every button,** and `RoomBit.button` says which: `"A"`, `"B"`, `"A+B"` or `"logo"`.
- **App Builder has the program for the micro:bit.** The maker drags one file onto it. Someone who'd rather write their own sends `name:value` lines, as MakeCode's `serial write value` does. A name in the list above sets that value, and any other runs `RoomBit sent`.
- **Text and icons go the other way:** `RoomBit.text = "OK"` and `RoomBit.icon = "heart"` show on its lights.
- **The person has to press Connect,** as browsers insist. So there's no `Connect` command. With no micro:bit there, the object has a pretend one, so an app can be made and tried without it.

## Ready-made parts (App Builder, from 2.41.0)
A ready-made part, such as a number line, a spreadsheet or a 3D viewer, is an object like any other, so it's written like one. Its settings have the words of its Properties panel, and a setting that is a list is a line for each of its rows.

```text
- Line1: number line; x: 24; y: 80; width: 366; height: 240; smallest number: -6; largest number: 4; step: 1; starts at: 1; name of the moving point: "P"
  - point "A"; at: -4
  - point "B"; at: -1

## Line1 sends param value
- Note.text = "The point is at {Line1.value}"
```

- **It describes, so it uses `:`,** as a behaviour does. A row starts with what it is (`point`, `event`, `outcome`) and its first setting, then the others by name.
- **A setting left out is the usual one.** App Builder writes them all, so nobody has to know what's usual to read it. A list with nothing in it is `fixed points: none` where that isn't clear.
- **A few settings of a row are left out while they're the usual ones,** such as a 3D part's turn, tilt and words. Most parts have none, and a model can have dozens of rows. The part itself says which (`quiet`).
- **A picture or 3D file is written by its name,** `picture: "map"`, as an image's is, and the file is an `uploaded picture` or `uploaded 3D file` line under `# App`. `""` is the part's own example. (From 2.47.0.)
- **What it sends and gets isn't listed.** A ready-made part always sends the same things, so there's no decision for the maker.
- **`settings from: Line1`** is for an object that shares another one's settings, as a duplicate does. One on another screen is `settings from: "Quiz".Line1`. A copy shares the first one's settings unless its line has its own.
- **`version` is only written for an older one,** which stays as it was made.
- **The words come from the part itself,** so a new one from waypoints-components needs no new rules here.
- **Turned down:** settings as JSON on one line, as nobody could read or fix it, and an `embed` that names a page described under `# App`, as the maker would have to follow a name to find what they set.

## Behaviours on a class (Site Builder, from 0.65.0)
In Site Builder a behaviour goes on a class, so it's one line under `# Page`, after its title and before its CSS and parts. Every part of the right kind with that class has it.

```text
# Page Help
- title: Help
- class questions: behaviour OnlyOneOpen
- Show more: When do you open?
  @classes: questions
  - Paragraph: At nine.
```

- `class` in front says it's a class, as in an event's line. The name is one word: `OnlyOneOpen`, shown on screen as *Only one open*.
- It becomes ordinary HTML where HTML can do the job. `OnlyOneOpen` gives every `<details>` in the class the same `name`, with no JavaScript.
- `OneChosen` (from 0.70.0) goes on Action buttons: `- class choices: behaviour OneChosen`. The button someone presses gets class `chosen`, and the others in the class lose it. `@classes: choices chosen` starts with that one chosen, and an event can choose one with `Add class chosen to art-button`. It uses a small script, as HTML has nothing for this.
- They're in one place, `site-builder/src/core/behaviours.js`.

## The same line as JSON
The lines in the dictionary can also be plain JSON with named slots: `trigger` or `action`, `target`, `param`, `value`, then that command's own settings.

| Text | JSON |
|---|---|
| `## save clicked` | `{"trigger": "clicked", "target": "save"}` |
| `## class letter clicked` | `{"trigger": "clicked", "target": {"class": "letter"}}` |
| `## piano sends param chordChosen` | `{"trigger": "sends", "target": "piano", "param": "chordChosen"}` |
| `- Send to piano: param showChord = "G"` | `{"action": "send", "target": "piano", "param": "showChord", "value": "G"}` |
| `- Send to piano: param level = score + 1` | `{"action": "send", "target": "piano", "param": "level", "value": {"formula": "score + 1"}}` |
| `- Add class big to class tip` | `{"action": "addClass", "classes": "big", "target": {"class": "tip"}}` |
| `- Clear classes from class tip` | `{"action": "clearClasses", "target": {"class": "tip"}}` |
| `- class chosen.background = "gold"` | `{"action": "setStyle", "target": {"class": "chosen", "property": "background"}, "value": "gold"}` |
| `- Match class chosen to button.text: "C" = tipC` | `{"action": "match", "target": {"class": "chosen"}, "value": {"formula": "button.text"}, "choices": [["C", "tipC"]]}` |
| `- Toggle menu` | `{"action": "toggle", "target": "menu"}` |

- Text is `"G"`, a number is `5`, and yes or no is `true`. Anything to work out is `{ "formula": "score + 1" }`, so it can't be mistaken for text. That includes one name, such as `button.text`.
- A target is a name, or `{ "class": "chosen" }`.
- `checkSlots` in `slots.js` finds a missing slot, an extra one, the wrong kind of thing, or a trigger or action that doesn't exist. **It can't check word order,** as JSON has none: the text patterns do that.
- **It isn't saved.** Each tool keeps its own saved form, so old files still open. App Builder saves a value as a formula (`"\"G\""`), and Site Builder as plain text (`G`). `valueOf` and `formulaOf` change one to the other.
- The dictionary has only the lines both tools share, and Site Builder's own. App Builder's other blocks have typed inputs in its catalog.

## What it means
1. Events run from top to bottom, and so do their actions.
2. An event has at most one trigger, and it comes first. For either of two triggers, write two events.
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
| Send a message | `- Send to piano: param showChord = "G"` |
| The value that came | `app.chordChosen` on a page, `WebPage.showChord` or `Sim.pos` in an app |

## Reserved: a form that's ready for a tool that doesn't have it yet
| | Form | Has it now | If the other tool adds it |
|---|---|---|---|
| **A class** | `## class important clicked`, `- Add class important to SaveButton` | Site Builder | App Builder uses this form. It means a label on things, and never an object and its copies |
| **A class's look** | `- class important.background = "gold"` | Site Builder | The same. App Builder's own property names stay, such as `colour` |
| **One result for each value** | `- Match class chosen to button.text: "C" = tipC, "F" = tipF` | Site Builder | The same |
| **Conditions, Else, sub-events** | `### score > 3`, `### Else` | App Builder | Site Builder uses this form |
| **Variables, sums, loops, timers** | `score += 1`, `### For each item in items`, `## After 2 seconds` | App Builder | The same. Site values are Site Builder's own [below](#site-values-site-builder-from-0630) |
| **Notes** | `// Show the chord` | App Builder | The same |
| **Not** | `### not scores contains 3` | App Builder, from 2.19.0 | The same |
| **Turn a control off** | `- save.enabled = false` | App Builder, from 2.19.0 | The same |
| **Shuffle, Reset variables** | `- Shuffle scores`, `- Reset variables` | App Builder, from 2.19.0 | The same, if it ever has lists or variables |
| **Wait for a time** | `### After 2 seconds`, under a trigger or `Once while` | App Builder, from 2.17.0 | The same. `After` is the one word that says "wait", so there's no `Wait` command |
| **Wait for something to finish** | `### After songs loaded`, `### After songs failed` | Neither | The same. It has to know which event asked for the load first |

**Reserved doesn't mean planned.** It only means that nobody uses the form for something else. Working things out still belongs in an app. Remembering and counting what a site's pages share is a site value's job.

### Site values (Site Builder, from 0.63.0)
A site's own list of named values, shared by every page. Declared under `# Site`: `- value expert = false`, or `- value found = 0 (remembered)` to keep it between visits. A name has no spaces, and starts as `true`, `false`, a number or `"text"`, which it stays.

| Line | Shape | Meaning |
|---|---|---|
| `- Site.expert = true` · `- Site.found += 1` · `- Site.found -= 1` | 4 | Change one, with a plain value |
| `- Reset Site` | 5, Do | Put every site value back to its start, remembered ones too |
| `@show when: Site.found >= 6` | A setting under a part, not an event | The part shows only while the condition is true |
| `@filled in by: class-finder.classChosen` | A setting under a form's box, not an event | When the app sends this message, it goes in the box. Visitors can still change it |
| `{Site.found}` | Values inside text | Show it in a part's words |

`Site` is a built-in thing and the value is its property, as in `MIDI.note`. When App Builder can use them, it uses these forms.

## Where each part comes from
**Everything an event language has to cover, and whose form we use.** Matthew asked for this on 26 Dec 2026, so nobody has to guess why a line looks the way it does. It compares today's forms with each source. It doesn't say a form was copied from there.

- **Adopted:** the same form as the source, give or take capitals and marks.
- **Aligned:** the same idea or word order, but not the same form.
- **Our own:** none of the sources has it this way.

| What it has to cover | Our form | | Closest source, and why we differ |
|---|---|---|---|
| **Names for the parts** | event, condition, trigger, action, sub-event, behaviour | Adopted | Construct. It says "normal condition" where we say "plain condition". Two rules differ: its `Or` blocks can hold several triggers, and its `Every X seconds` isn't a trigger |
| **Sections and lists** | `#`, `##`, `- ` | Adopted | Markdown's headings and lists, so the text also reads well as a document |
| **Notes** | `// note` | Adopted | JavaScript, Quorum and OCR |
| **Something happens** | `## save clicked` | Aligned | Scratch's `when this sprite clicked` and _hyperscript's `on click`. The name goes first here, and `##` stands in for "when" |
| **A message arrives** | `## piano sends param chordChosen` | Our own | Scratch has `when I receive`, and _hyperscript `on doIt(answer)`. Ours also says who sent it |
| **Compare** | `score == 40`, `!=`, `<`, `>=` | Adopted | JavaScript, Python and OCR. Scratch and Quorum use one `=`, which we keep for setting |
| **Contains** | `scores contains 3` | Adopted | Scratch's list block, without its question mark |
| **Not** | `not scores contains 3` | Adopted | Python's `not`, in front of the condition. Construct inverts a condition, and keeps the copies that don't match, as ours does |
| **Else, sub-events, once while, every tick** | `### Else`, `### Else if score > 1`, `## Once while score >= 10` | Adopted | Construct's event sheets, where the third is a condition of its own, `Trigger once while true`. Ours puts the condition in place of `true`. Sub-events carry on with the copies their parent picked, as in Construct |
| **Repeat and for each** | `Repeat 3 times`, `For each row in songs` | Adopted | Quorum and _hyperscript's `repeat 3 times`, and Scratch's `for each … in …`. Its conditions go after `where`, as SQL and _hyperscript filter rows |
| **Timers** | `Every 2 seconds`, `After 2 seconds` | Aligned | Construct has `Every X seconds`. `After` is our own: most of the others pause with `wait`. JavaScript's `setTimeout` is the closest: it runs its steps later, and pauses nothing |
| **Set and change a value** | `score = 5`, `score += 1` | Adopted | JavaScript and Python. Scratch says `set … to` and `change … by` |
| **Drag and drop** | `Card dropped on Bin` | Aligned | HTML's `dragstart`, `drag` and `drop` events. Construct's Drag & Drop behaviour has `On drop`, and leaves you to work out what it landed on. Ours says it |
| **An ability you attach** | `behaviour Draggable; dropOn: Bin` | Aligned | Construct's behaviours, which are added in its editor and not written as text. `Card.Draggable.enabled` puts the behaviour's name in the middle, as Construct's `Sprite.Bullet.Speed` does |
| **Turn a control off** | `save.enabled = false` | Aligned | Construct's Button has `Set enabled`. HTML and JavaScript say it the other way round, `disabled = true`. Ours is a property, like `Toggle.on` |
| **Shuffle** | `Shuffle scores` | Aligned | Python's `random.shuffle(scores)`, which also changes the list itself. Verb first here, as with every command |
| **Start the variables again** | `Reset variables` | Aligned | Construct's `Reset global variables`. Ours leaves tables and remembered values alone, so a New game button can't wipe someone's records |
| **A thing's property** | `Star.x`, `songs[0].title` | Adopted | JavaScript's dots and brackets |
| **Values inside text** | `"Score: {score}"` | Aligned | Python's f-strings, without the `f` |
| **A command's settings** | `: kit = "Acoustic", velocity = 100` | Aligned | Python's keyword arguments, `f(velocity=100)`. We use a colon in place of brackets, which mean a function here |
| **How a thing starts** | `SaveButton: button "Save"; x: 24` | Aligned | CSS's `property: value;` |
| **What a box takes** | `takes: "number"; from: 7; to: 12` | Aligned | HTML's `<input type="number" min="7" max="12">`. `takes` says it from the maker's side, since "type" could mean what people do. `from` and `to` read well for dates and times, where "smallest" doesn't. HTML calls a long answer a `textarea` |
| **A box's label** | `label: "Year level"` | Adopted | HTML's `<label>` |
| **Send a message** | `Send to piano: param showChord = "G"` | Aligned | _hyperscript's `send doIt(answer:42) to #div1`. We put the thing first, as with every command, and use the same colon and `=` as other settings |
| **Add, remove and toggle a class** | `Toggle class big on tip` | Adopted | _hyperscript's `add .a to .b`, `remove .a from .b` and `toggle .a on .b`, with `class big` in place of `.big` |
| **Name a class** | `class letter` | Aligned | CSS writes `.letter`. A dot already reads a property here, so a word says it instead |
| **One result for each value** | `Match class chosen to button.text: "C" = tipC` | Our own | Python's `match` picks code to run, and _hyperscript's `take` moves a class to one thing. Ours does both in a line |
| **Functions** | `ChooseChord(name = "C")` | Adopted | Python's keyword arguments |
| **Types** | `length (number)` | Aligned | Quorum's names `number` and `text`. Quorum puts the type first, and says `boolean` where we say `true/false` |
| **Go, Show, Hide, Play, Create, Destroy** | `Show menu` | Aligned | Verb first, as in Scratch and _hyperscript. The words are ours where theirs differ, such as Scratch's `create clone of` |
| **Sort a list** | `Sort scores: order = "down"` | Aligned | Python's `scores.sort(reverse=True)`, which also changes the list itself. The setting is written as it already was for a table |
| **Tables, files and photos** | `Sort songs by length: order = "down"` | Our own | App Builder's own blocks, some with no match in any source, so they follow the five command types |

### What they cover and we don't
None of these is planned. It's a list to check before someone asks "can it …?"

| Missing here | Who has it | What to do for now |
|---|---|---|
| **Pause a list of actions** | Scratch's `wait … seconds`, _hyperscript's `wait 2s` | `### After 2 seconds` under the event. Only what's under it waits, and nothing pauses |
| **Wait until something happens or finishes** | Scratch's `wait until` and `broadcast and wait`, _hyperscript's `wait for` | A separate event. `### After songs loaded` is reserved |
| **Repeat while, or until** | Scratch, _hyperscript, Quorum, OCR, Construct | `Repeat 3 times`, or a condition that's looked at every tick |
| **Stop a loop early** | _hyperscript's `break`, Construct's `Stop Loop`, JavaScript, Python | Nothing |
| **Two things touching** | Scratch's `touching` | Work it out from `x` and `y` |
| **Turn a group of events on or off** | Construct's `Is group active` | A variable, and a condition in each event |
| **Limit how often an event runs** | _hyperscript's `debounced` and `throttled` | Nothing |
| **Find things by where they are** | _hyperscript's `closest` and `next`, CSS selectors | A name or a class |
| **Say what to do if something fails** | Python and JavaScript's `try`, Construct's `On load failed` | The tool reports the problem |

**Checked on 26 Dec 2026 against:** [CommonMark](https://spec.commonmark.org/0.30/) · MDN on [property accessors](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Property_accessors) and [CSS selectors](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics/Basic_selectors) · Python on [functions and match](https://docs.python.org/3/tutorial/controlflow.html), [f-strings](https://docs.python.org/3/tutorial/inputoutput.html) and [`+=`](https://docs.python.org/3/reference/simple_stmts.html) · _hyperscript's [reference](https://hyperscript.org/reference/), [send](https://hyperscript.org/commands/send/), [toggle](https://hyperscript.org/commands/toggle/), [take](https://hyperscript.org/commands/take/), [wait](https://hyperscript.org/commands/wait/) and [on](https://hyperscript.org/features/on/) · Construct 3 on [system conditions](https://www.construct.net/en/make-games/manuals/construct-3/system-reference/system-conditions), [conditions](https://www.construct.net/en/make-games/manuals/construct-3/project-primitives/events/conditions) and [sub-events](https://www.construct.net/en/make-games/manuals/construct-3/project-primitives/events/sub-events) · Quorum on [loops](https://quorumlanguage.com/tutorials/language/repeat.html), [if](https://quorumlanguage.com/tutorials/language/if.html), [types](https://quorumlanguage.com/tutorials/language/types.html) and [comments](https://quorumlanguage.com/tutorials/language/comments.html) · Scratch's own block text, in the `scratch-blocks` 1.3.0 package · OCR's [GCSE pseudocode guide](https://sahumphreys.github.io/mkdocs-gcse/files/ocr_pseudocode.pdf) of February 2015, from a school's copy. **Checked on 27 Dec 2026, for the names of the parts:** Construct 3 on [conditions](https://www.construct.net/en/make-games/manuals/construct-3/project-primitives/events/conditions), [system conditions](https://www.construct.net/en/make-games/manuals/construct-3/system-reference/system-conditions) and [behaviours](https://www.construct.net/en/make-games/manuals/construct-3/project-primitives/objects/behaviors), and Construct 2 on [how events work](https://www.construct.net/en/construct-2/manuals/construct-2/project-primitives/events/events-work), for one trigger to an event and several in an `Or` block. **Not checked:** Construct 3's own pages on how events work and on system actions wouldn't open, and OCR's newer guide wasn't found on its own site.

## PDFs (App Builder, PDFs extension)

A `pdf` object displays a PDF document and links pins or boxes to rows of a table.

- **Properties:** `file: "plan"` (an uploaded PDF name, `media:` reference, or `https://` link), `marks: jobs` (the table whose rows appear as marks on the PDF), `fills: "number, date, total"` (columns a box can fill on the selected row), `allow open: yes` (whether people can open another PDF from their device).
- **Which marks show:** `marks: jobs where row.done == "no"`, the same `where` as Cards and Tables.
- **Table columns:** a `page (number)` column and a `mark` text column store where each pin or box sits. `words`, `crop (picture)` and `file` are filled in when the table has them.
- **Triggers:** `Plan.mark added`, `Plan.mark clicked`, `Plan boxed`, `Plan opened`.
- **Actions:** `Open PDF Plan with file`, `Show mark Plan at Jobs.clickedItem` (a row, or its position in the table from 0).
- **Readings:** `Plan.selectedRow` is the chosen mark's position in its table, so `jobs[Plan.selectedRow]` is its row, whatever is filtered or sorted. -1 for none.

## Adding something
1. Look here and in the dictionary. If the form exists, use it.
2. If not, look at how the sources above write it, and say in the table whether the new line is adopted, aligned or our own, and why. Then pick one of the six shapes. For a command, pick one of the five types, and use a verb from the list if one fits. Then write the new line here, with an example. Say which tools get it. A new shape or exception is a last resort. Matthew agrees the wording.
3. If both tools will have it, add it to `dictionary.js`, and take it from there with `wordsFor`. If only one will, add it to that tool's catalog. A new verb or noun goes in the lists in `dictionary.js`. A new name for a part goes in its `TERMS`, and in the table at the top. The tests check the rest.
4. **Changing** a form: put the old line in the entry's `was`, so it still reads and **Fix these** rewrites it. If old text would now mean something else, it's a new version: raise `EVENT_TEXT_NUMBER` in App Builder's `core/event-text.js`.
