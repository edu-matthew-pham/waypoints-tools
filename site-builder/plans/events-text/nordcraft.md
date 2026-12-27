# Nordcraft's events, compared with ours

**Where it's up to:** notes and suggestions, 26 Dec 2026. The first idea, waiting, is agreed and has its own plan: [after.md](after.md). The rest is *suggested*, and nothing is approved to build.

**The short version:** Nordcraft doesn't change our event language, and most of it backs up what we have. It gives a better answer for **waiting**, and one idea we don't have at all: **a value that keeps itself up to date**.

Nordcraft (once called Toddle) builds web pages, components and their logic in one editor. Its logic is made of nodes you click together and is saved as JSON. The docs don't show a text form for people to read or write, so there's no wording to adopt from it, only ideas.

## What's the same
| Idea | Nordcraft | Ours |
|---|---|---|
| **Something happens, then actions run in order** | An event has a workflow, a list of actions | An event has its actions under it |
| **Working out and doing are separate** | Formulas work a value out and change nothing. Workflows do things | A sum such as `count(Songs) + 1`, and an action |
| **Messages go in and out by name** | Attributes go into a component, and events come out | `Send to piano: param showChord = "G"` and `## piano sends param chordChosen` |
| **Else** | `Switch` runs the first case that's true, or the default | `### score > 3`, `### Else if`, `### Else` |
| **Reusing steps** | Workflows with parameters | Functions, `ChooseChord(name = "C")` |
| **A variable's type** | Taken from its first value | Agreed as a word where it's declared, but not kept yet. Ours is easier to read |

## What it does better
### 1. Waiting, without pausing anything
Its `Sleep` action doesn't stop the workflow. The actions to run later sit **inside** it, and the ones after it carry on straight away. If the component goes away, the wait is cancelled.

We could do that with a word we already have, by letting `After` go under another event:

```
## Card clicked
- Card.face = "up"
### After 2 seconds
- Card.face = "down"
```

- **No new word.** `After` would mean "this long after the event it's under". With no event above it, that's the screen starting, as now.
- **It's clear what waits:** only the lines under it. With `- Wait 2`, you have to know that everything below it stops.
- **It fits an earlier decision.** The roadmap turned down functions that wait, and nothing pauses here.
The full rule, and what our engine makes of it, is in [Waiting: the suggested rule](#waiting-the-suggested-rule).

### 2. A value that keeps itself up to date
In Nordcraft you can give text, a class or "show" a formula, and it changes whenever the variables in it do. In ours, an event has to set it again: after each change, or on every tick.

Our notation for how a thing starts could hold it one day, such as `ScoreLabel: label "Score: {score}"`, but whether that stays live needs its own plan. It would remove many small events. The catch is that students then have two places to look when something changes, so an event setting the same property would need a clear rule.

### 3. What to do when something fails
Its API calls have `On success` and `On error`. We have `## Songs loaded`, but nothing for when a table doesn't load. `## Songs failed` would match it. It only matters for apps with online tables.

### 4. Finding mistakes before you run it
It warns about a variable nothing uses, an event nothing triggers, and a check inside `and` or `or` that makes no difference. These are tool features and don't change the language. The first two would suit **Fix these** or the mistakes list.

### 5. Example values
Each parameter and event can have a test value, so you can work on one part without the other. We partly have this: allowed values are listed with the param, and App Builder's web page panel lets you try them. No change needed.

## Waiting: the suggested rule
**Suggested on 26 Dec 2026, from Matthew's questions. Nothing is built.** The plan for the first part is in [after.md](after.md), and it writes the second as `### After Songs loaded`, so that `After` always means "wait". Today both tools refuse a trigger or timer under another event.

> **A timer or a "finished" trigger under another event waits for it, starting from there. Only the lines underneath wait. A check there is looked at right away.**

So it does the job `await` does in JavaScript, but as a callback: the event above never pauses.

| Under an event | What it does |
|---|---|
| `### score > 3` | Looks now, once. As today |
| `### After 2 seconds` | Waits 2 seconds, then runs the lines under it once |
| `### After Songs loaded` | Waits for the load, then runs the lines under it once |

### `After` under an event
**The engine suits this.** An event already carries the copies it picked, and changing screen already clears the timers.

- **Each click gets its own wait.** Clicking three cards turns each one back over in its own time.
- **It remembers which copy was clicked,** and skips one that has been destroyed since.
- **Leaving the screen cancels it.**
- **Values are read when the time is up,** not when the click happened. So `score` is the score by then.
- **It needs one limit: only under something that happens once,** so a trigger such as `Card clicked`, or `Once while`. A plain check runs on every tick, so `## score >= 10` with `### After 2 seconds` under it would start a new wait many times a second. The tool should refuse that and suggest `Once while`.
- **Clicking the same card twice starts two waits,** so the first can turn it down early. That's how `setTimeout` works too. A check, such as only running if the card is face down, avoids it.
- **`Every` stays at the top level.** Under a click it would never stop, and each click would add another.

### `After Songs loaded` under an event
**This is harder, so keep it as a reserved form.** Three things have to be settled first.

1. **Whose load is it?** The engine only knows that Songs loaded, not who asked. A load from the app starting, or from another button, would set off the lines under a click. The refresh would need to carry a label back to the event that started it.
2. **`Songs failed` has to come with it.** Nothing tells events about a failed load today. Without it, the wait stays open, and a later load would run it by surprise. When one of the two happens, the other should stop waiting.
3. **Only "finished" triggers.** Waiting for a click, such as `### After Star clicked`, isn't part of the rule.

### Still open
| Question | Where it's up to |
|---|---|
| **Long chains** | Each step nests one level deeper. **Moving the later steps into a function doesn't work today,** as a function can't hold a trigger or timer. A function can hold the plain actions at the end of a chain. Letting it wait too would be a change of its own, because a function that gives back a value can't wait |
| **Several things at once,** such as two tables both loading | No form yet. For now, a variable for each one, and a check that they're all true |
| **Whether a trigger belongs to the action that started it** | It should, for the first reason above. How to do it isn't worked out |

**Suggested order:** `After` on its own first. The rest when a real app needs it.

## What I'd leave out
| Nordcraft has | Why not |
|---|---|
| **Loops by a workflow that calls itself** | Its docs warn that it can run forever and crash the editor. `For each row in Songs where …` is safer and easier to read |
| **Actions written in JavaScript** | The point of ours is that an event can be read without code |
| **Contexts,** which share data through many levels of components | We have one page and the apps on it, so messages are enough |
| **`map`, `filter` and `reduce` as formulas** | `where`, `Filter` and `Sort` cover the usual cases in plainer words |
| **Actions that may finish out of order** | Steps run in order, and something slow gets its own event |

## Changes this would make to the Construct checklist
1. **Wait:** use `### After 2 seconds` under an event, in place of `- Wait 2`. See [after.md](after.md).
2. **New, further down the list:** `## Songs failed`.
3. **New, needs its own plan:** values that keep themselves up to date.

**Shuffle** and **not** are both in Nordcraft too, as formulas, which supports having them. The order of the rest stays the same.

## Where this came from
Nordcraft's own docs and code on GitHub, read 26 Dec 2026. Its live site wasn't opened, and the tool itself wasn't tried.
- [Workflows](https://github.com/nordcraftengine/documentation/blob/main/docs/workflows/working-with-workflows/index.md), and [workflows that call themselves](https://github.com/nordcraftengine/documentation/blob/main/docs/workflows/recursive-workflows/index.md)
- [Formulas](https://github.com/nordcraftengine/documentation/blob/main/docs/formulas/overview/index.md) and [variables](https://github.com/nordcraftengine/documentation/blob/main/docs/variables/working-with-variables/index.md)
- [Attributes and events](https://github.com/nordcraftengine/documentation/blob/main/docs/components/interface-and-lifecycle/index.md), and [contexts](https://github.com/nordcraftengine/documentation/blob/main/docs/contexts/overview/index.md)
- [Mistakes it looks for](https://github.com/nordcraftengine/documentation/blob/main/docs/references/issue-rules/index.md)
- The code for [`Sleep`](https://github.com/nordcraftengine/nordcraft/blob/main/packages/lib/actions/sleep/handler.ts) and [`Switch`](https://github.com/nordcraftengine/nordcraft/blob/main/packages/runtime/src/events/handleAction.ts)
