# Is the event text robust? A check on paper

**26 Dec 2026.** Matthew asked if the text was chosen because it was convenient, and if it's future proof. This tests the form itself, before anything is built. **Everything here is a suggestion.** The summary is in [the plan](../events-text-plan.md#is-the-form-robust).

**How it was checked:** the harder events were read by App Builder's real reader, and one app was run. The Construct and React versions were written by hand and **haven't been run**. Construct's facts come from its own website.

## 1. Harder events

| Try | What App Builder does now | Verdict |
|---|---|---|
| `Btn clicked and score > 3`; `score > 3 or score < 0` | Reads both | Fine |
| `a and b or c` in one heading | Refuses: "Don't mix and and or in one event heading — use a sub-event instead" | Fine. It would be ambiguous, so refusing is right |
| `### Else if score > 1`, then `### Else` | Reads | Fine |
| Text with " and ", " or " or " to " inside quotes | Reads | Fine. Quotes protect it |
| `not Card.done == 1` | Refuses | Can't be said. `!=` or `Else` does most of it. Construct can invert most conditions |
| `- Wait 2` | Refuses | Can't be said. **Corrected 26 Dec:** App Builder's `After 2 seconds` doesn't do the job, as it counts from when the screen starts and can't go in a sub-event |
| `### Repeat 3 times`, `### For each item in Items` | Reads | Fine |
| `### Card.done == 1`, then `- Hide Card` | Reads, and hides only the copies that match | It works, but **the text doesn't show that copies are being picked**. It needs writing down as a rule |
| Things called `Else`, `param`, `class`, `to` or `and` | Reads all of them | Not ambiguous, but `Add to to Items` is hard to read |
| `Save button clicked`, a name with a space | Refuses | Right, but it should say so |
| **A list and an object with the same name,** then `Clear Items` | **Reads, and quietly picks the object** | A real ambiguity |
| **A list in a message,** `Send go = Items to Sim` | **Reads with no warning.** It fails when it runs: "Send one value: a number, some text…" | Found too late |
| **Text in a number,** `n = "three"`, then `n += 1` | **Reads with no warning.** It fails when it runs | Found too late |
| **`piano-chord-finder.chordChosen` as a value** | Formulas read it as piano minus chord minus finder.chordChosen | Fine in today's plan, as no sums are allowed there. **It breaks if Behaviour ever gets formulas** |
| **`param size (number)`** | Reads, as a list with one allowed value: the word "number" | **Types can't be added this way** until allowed values have quotes |
| `- format: events v9` | Refuses the line | There's nowhere to put a version. The code has one, `events v2`, but never writes it |

**Also found:** Behaviour turns every value an app sends into text (`String(data.value)` in `behaviour-dom.js`). If one app sends the number 5 and the page passes it to another, that app gets "5".

## 2. Learn Twinkle in Construct
Construct has objects, not classes. Each marked part becomes a copy of one object, `Part`, with a text variable `chord` and a yes/no variable `chosen`. The letters are copies of `Letter`.

```text
Letter: On clicked
    → Piano: send Letter.chord                  (no direct match: a function, or the two joined in one project)
    → Part (all): set chosen to False
    ▸ Part: chord = Letter.chord                (a sub-event: picks the matching copies)
        → Part: set chosen to True
```

| Event text | In Construct |
|---|---|
| `## class verse-chord clicked` | One object with copies, "On clicked" |
| `Match class chosen to …` | Two steps: turn it off for all, then a sub-event that picks the matches |
| `Add class`, `Remove class`, `Toggle class` | A yes/no variable on the object |
| `class chosen.background = "gold"` | **No direct match.** A look belongs to each object, so it's set on each one |
| `Send param … to …` | **No direct match** for an app inside a page |
| `Else`, `or`, sub-events, picking copies, `Repeat`, `For each` | The same ideas |

**Exporting to it is risky.** Construct's site says its project format "does not have any published specification", "is also subject to change over time", and that a wrongly edited project "may become unopenable" ([Construct's project format](https://www.construct.net/en/tutorials/constructs-project-format-3275)). It's JSON inside a zip, so it's possible, but it could break with any update.

## 3. The same in React
A declarative framework doesn't say "add this class". It says what the page looks like for each value it remembers.

```tsx
type Chord = 'C' | 'F' | 'G';
const looks: Record<Chord, string> = { C: 'gold', F: 'lightgreen', G: 'lightblue' };

function LearnTwinkle() {
  const [chosen, setChosen] = useState<Chord | null>(null);
  const press = (c: Chord) => { sendToPiano('showChord', c); setChosen(c); };   // class verse-chord clicked
  useMessage('piano-chord-finder', 'chordChosen', setChosen);                   // … sends param chordChosen
  const mark = (c: Chord) => ({
    className: c === chosen ? 'chosen' : '',                                    // Match class chosen to …
    style: c === chosen ? { background: looks[c] } : undefined,                 // … and its background
  });
  return <>…</>;
}
```

`sendToPiano` and `useMessage` stand for code that would have to be written once.

| Event text | In React |
|---|---|
| **`Match`** | **The best fit.** One remembered value, and everything follows from it |
| `Show or hide`, `Toggle` | One yes/no value |
| `Add` in one event and `Remove` in another | Works, but the converter has to gather every event that touches the class |
| `score += 1`, `If`, `Else` | Ordinary code |
| `### Card.done == 1`, then `- Hide Card` | Going through a list. The picking has to be spelled out |
| `## After 2 seconds` | A timer, with code to stop it |
| `Every tick` conditions | **A poor fit.** Each one has to become a rule about when values change |

**So `Match` is worth keeping.** It says the result, not the steps, which is why it moves well.

## 4. Other ways to write it

| | Learn Twinkle's two events | Good at | Bad at |
|---|---|---|---|
| **This text** | 7 lines, 595 characters | Reading, small edits, AI chats, lessons, seeing what changed | Our own form, so no ready-made tools. It needs its own reader, checks and rules |
| **JSON,** as it's saved now | 136 lines, or 1,088 characters on one line | Exact, never ambiguous, easy to check and convert | Nobody wants to read or type it. It's easy to break by hand |
| **Real code,** TypeScript | About 20 lines with its set-up | Types, editors and checks already exist. It can say anything | It can say anything, so most of it can't come back as blocks. Harder for Years 7 and 8 |
| **A standard,** such as W3C's [SCXML](https://www.w3.org/TR/scxml/) | Not tried | Events, conditions and actions are defined, with a version in every file | It's XML, and it's built around states, not pages and copies |

I found no common standard for event sheets in a quick search. Construct's own format isn't published. SCXML is the closest.

**The honest answer:** the text alone isn't enough to be a standard, and it doesn't need to be. **The saved JSON is the exact form,** and the text is one way to see and write it. Anything that converts to Construct or React should start from the JSON, never from the text. The two tools' JSON has the same shape but different names and values, so it needs [one dictionary](../events-text-plan.md#is-the-form-robust) to read both. Then the text can change without breaking them.
