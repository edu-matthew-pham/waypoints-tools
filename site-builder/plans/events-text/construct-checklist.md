# What Construct's events cover, and what ours do

**Where it's up to:** a checklist only, 26 Dec 2026. Matthew asked if Construct's events could be the base for which words version 1 needs. The answer so far: yes, for **ideas to cover**. The words stay the ones in [`event-core/LANGUAGE.md`](../../../event-core/LANGUAGE.md). **Built 26 Dec 2026, in App Builder only (2.19.0), merged and live with [PR 15](https://github.com/edu-matthew-pham/waypoints-tools/pull/15):** Shuffle, turning a control on or off, `not`, and Reset variables. Matthew agreed to building those four. The rest isn't approved to build.

**How to read it:** "ours" means App Builder, unless it says Site Builder.

- **Covered:** there's a line for it.
- **Another way:** no line of its own, but you can do it.
- **Worth adding:** apps need it, and today's way is awkward or missing.
- **Not needed:** for games, or for how Construct draws and loads things.

## What I'd add first
Suggestions, in order.

| | Possible line | A classroom app that needs it | Today |
|---|---|---|---|
| **1. Wait** | `- Wait 2` | **Memory match:** show two cards for a second, then turn them back over | A variable that a timer counts down. Harder than the idea is. `After 2 seconds` can't do it, as it counts from when the screen starts |
| **2. Shuffle** | `- Shuffle Questions` | **Quiz or flashcards:** a new order each time, with no repeats | `random()` picks one, but can repeat |
| **3. Turn a control on or off** | `- SubmitBtn.enabled = false` | **Quiz:** no second answer until the next question | Hide the button, or check a variable in every event |
| **4. Not** | `### not Used contains Question` | **Word game:** only accept a word that hasn't been used | `Else`, or a sum such as `indexOf(Used, Word) == -1` |
| **5. Start the variables again** | `- Reset variables` | **Score keeper:** a New game button | Set each one again by hand |

**Update, 26 Dec: Wait has an answer,** `### After 2 seconds` under an event. See [after.md](after.md). The questions below are settled there.

**Wait is the biggest job.** The roadmap turned down functions that wait, so it needs its own talk: what happens to the wait if the screen changes, and which copies the later actions act on. It's also the one that students would miss most.

## System conditions
| Construct | Ours | |
|---|---|---|
| Compare two values, Compare variable, Is boolean set | `score > 3`, `Done == true` | Covered |
| Is between values | Two checks joined with `and` | Another way |
| Evaluate expression, Test regex, Is value type, Is NaN | `contains(…)` and other functions for the common cases | Another way |
| Every tick, Every X seconds | `Every tick`, `Every 2 seconds` | Covered |
| Compare time | `After 2 seconds`, or `minutesBetween` | Another way |
| Else, Trigger once while true | `Else`, `Else if`, `Once while score >= 10` | Covered |
| For each, Repeat | `For each row in Songs`, `Repeat 3 times` | Covered |
| For each (ordered) | `Sort` first | Another way |
| While | A check that runs every tick | Another way |
| Any condition inverted | Nothing | **Built** in App Builder 2.19.0 (`not`) |
| Is group active | A variable, checked in each event | Another way |
| Pick by comparison | A check on the object, which picks its copies | Covered |
| Pick random, last created, Nth | Variables on the copies | Another way |
| Start of layout | `Screen starts` | Covered |
| End of layout, suspended, resumed | Nothing | Not needed yet |
| On signal | A function | Another way |
| Save and load finished or failed | `Backup restored`. Variables can be remembered by themselves | Another way |
| Angles, layers, overlapping a point, canvas snapshots, image loading, object IDs, templates | | Not needed |

## System actions
| Construct | Ours | |
|---|---|---|
| Set value, Add to, Subtract from | `score = 5`, `score += 1`, `score -= 1` | Covered |
| Set and toggle boolean | `Done = true`, `Done = if(Done == true, false, true)` | Covered, though toggling is wordy |
| Reset one variable, or all | All: `Reset variables`. One: set it by hand | **Built** in App Builder 2.19.0 |
| Create object | `Create Card at 10, 20` | Covered |
| Create or go somewhere by name | An event for each name | Another way |
| Go to layout | `Go to Quiz` | Covered |
| Next or previous layout, restart layout | `Go to` and the name | Another way |
| Wait, Wait for signal, Wait for previous actions | Nothing for the first. Things that take time end in a trigger, such as `Songs loaded` | **Worth adding** (`Wait` only) |
| Set group active | A variable | Another way |
| Stop loop | `find` and `filter`, or a variable | Another way |
| Scroll to | Nothing | Not needed yet. A scrolling Container may change that |
| Sort Z order, layers, scale, sampling, time scale, memory, canvas size | | Not needed |

## Button and tick box
| Construct | Ours | |
|---|---|---|
| On clicked | `Save clicked` | Covered |
| Is checked, Set checked | `Agree.on == true`, `Agree.on = true` | Covered |
| Toggle checked | An `if` on `Agree.on` | Another way |
| Set text | `Save.text = "Saved"` | Covered |
| Set tooltip | Nothing | Not needed. Touch screens don't show one |
| Set enabled *(from general knowledge)* | `X.enabled = false` | **Built** in App Builder 2.19.0 |

## Text and text input
| Construct | Ours | |
|---|---|---|
| Set text, Append text | `Msg.text = "Hi"`, `Msg.text = "{Msg.text}!"` | Covered |
| Compare text, On text changed | `Name.text == "Ana"`, `Name.text changed` | Covered |
| On clicked | `Name clicked` | Covered |
| Enter pressed | `Name submitted` | Covered |
| Set placeholder | A Text object beside the box | Another way. Better as a setting on the object than an event |
| Set read-only | A Text object | Goes with **Set enabled** above |
| Set max length | Check `len(Name.text)` | Another way |
| Text that types itself out *(general knowledge)*, scroll to bottom | | Not needed |

## Keyboard, mouse and touch
| Construct | Ours | |
|---|---|---|
| Key pressed, released, down, and any key | `Key Space pressed`, `released`, `held`. The key can be any | Covered |
| Key codes, left or right Shift | | Not needed |
| On object clicked, On tap object | `Card clicked` | Covered |
| On touched object, touch end | `Card pressed`, `Card released` | Covered |
| Double-click, double-tap, hold | Nothing | Already on App Builder's roadmap. A button works on every screen, so not first |
| Cursor is over object | Nothing | On the roadmap. Hover doesn't work on touch screens |
| Drag an object *(general knowledge)* | Nothing | Later. **Sorting activities** would use it, but it needs a keyboard way too |
| Mouse wheel, pointer lock, cursor style, touch speed, tilt | | Not needed |

## Lists and records
Construct calls these Array and Dictionary. **Its pages for them wouldn't open, so the left column is from general knowledge.**

| Construct | Ours | |
|---|---|---|
| Add, insert, remove, clear | `Add 3 to Scores`, `Remove Scores[0]`, `Clear Scores` | Covered, except inserting in the middle |
| Set a value at a position | `Scores[0] = 5` | Covered |
| Contains value, For each | `Scores contains 3`, `For each item in Scores` | Covered |
| Sort | `Sort Songs by length`, `Sort Scores` | Covered. Plain lists from App Builder 2.19.0 |
| Shuffle | `Shuffle X` | **Built** in App Builder 2.19.0 |
| Dictionary: add, set, has key, for each key | A table and `find(Songs, "title", "Ode")` | Another way, and easier to see |
| Load and download as JSON | `Export backup`, `Import backup`, `Export CSV Songs` | Covered |

## Timers
Construct's Timer page wouldn't open past its summary: "On timer" runs regularly, or once after a delay. **The rest is from general knowledge.**

| Construct | Ours | |
|---|---|---|
| Regular timer | `Every 1 seconds` | Covered |
| One delay, started by an event | Nothing | **Worth adding.** `Wait` does the same job |
| Stop or pause a timer | `Every 1 seconds and Running == true` | Another way |

## What was read
Construct 3's manual for [system conditions](https://www.construct.net/en/make-games/manuals/construct-3/system-reference/system-conditions), [Button](https://www.construct.net/en/make-games/manuals/construct-3/plugin-reference/button) and [Keyboard](https://www.construct.net/en/make-games/manuals/construct-3/plugin-reference/keyboard). Construct Animate's manual, from the same makers, for [system actions](https://www.construct.net/en/animation-software/manual/system-reference/system-actions), [Text input](https://www.construct.net/en/animation-software/manual/plugin-reference/text-input), [Mouse](https://www.construct.net/en/animation-software/manual/plugin-reference/mouse) and [Touch](https://www.construct.net/en/animation-software/manual/plugin-reference/touch), as the Construct 3 pages wouldn't open. Array, Dictionary, Timer, Text and the shared "common" pages wouldn't open in either.

Our side was checked against App Builder 2.16.0's catalog and formula functions.
