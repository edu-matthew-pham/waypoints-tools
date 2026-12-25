# Every event line, checked against the six shapes

The shapes are in [event-language.md](event-language.md#the-shape-of-a-line). A script put all 108 of App Builder's blocks through them (26 Dec 2026). Site Builder's 7 blocks were checked by hand. All of this is *suggested*, and nothing has changed in either tool.

| App Builder's 108 blocks | Now | With the fixes below |
|---|---|---|
| 1. Something happens | 13 | 25 |
| 2. A check | 7 | 7 |
| 3. Timing and loops | 7 | 7 |
| 4. Change a value | 27 | 27 |
| 5. A command | 34 | 36 |
| 6. Run a function | 1 | 1 |
| **Don't fit** | **19** | **5, the named exceptions** |

## App Builder: fix
| Now | Use | Why |
|---|---|---|
| `Roll sends pos` | `Roll sends param pos` | Already agreed (26 Dec) |
| `Send pos = 5 to Roll` | `Send param pos = 5 to Roll` | Already agreed. It fits, but doesn't say what `pos` is |
| `Tabs tab changed` | `Tabs.tab changed` | A part of a thing goes after a dot |
| `Nav item clicked` | `Nav.item clicked` | The same. This is the one lessons are most likely to use: 33 times in the test files |
| `Camera photo taken` | `Camera.photo taken` | The same |
| `Mic recording finished` | `Mic.recording finished` | The same |
| `MIDI note pressed`, `MIDI note released` | `MIDI.note pressed`, `MIDI.note released` | The same, and `MIDI.note` is already how it's read |
| `MIDI control changed` | `MIDI.control changed` | The same |
| `Name.text changes` | `Name.text changed` | It fits, but the others say `changed` |
| `Enter in Name` | `Name submitted` | The name goes first. The screen's label can still say Enter |
| `Sketch drawn on` | `Sketch drawn` | One word for the trigger |
| `Songs has loaded` | `Songs loaded` | Filler |
| `Confirmed "delete"` | `Dialog "delete" confirmed` | Kind, name, trigger |
| `Open the form for Songs` | `Open form for Songs` | Filler |
| `Highlight Grid cell 2, 3 for 1 seconds` | `Highlight Grid[2][3] for 1` | Lists already use `[row][column]`, and both count from 0 |

**Old lines still read,** with the amber note and **Fix these**. Saved apps hold blocks, so they don't change. The guides, the AI prompt and the tests do.

## App Builder: named exceptions
| Line | Why it stays |
|---|---|
| `Key Space held` | A check with no operator. It pairs with `pressed` and `released` |
| `Play instrument "Piano" note 60 for 1` | Reads well, and a pairs form would be longer |
| `Hit MIDI drum 36 with kit "Acoustic" at velocity 100` | The same |
| `Create Card with contents at 10, 20` | One rare extra |
| `Sort Songs by title down` | `down` is a bare word at the end |

`Every 2 seconds`, `Repeat 3 times` and the other timing lines aren't exceptions. They're shape 3, which is a fixed list.

## Site Builder
Its text isn't built, so these two fixes cost nothing now.

| Line | Shape | |
|---|---|---|
| `## menu-button clicked`, `## class verse-chord clicked` | 1 | Fits |
| `## piano-chord-finder sends param chordChosen` | 1 | Fits |
| `- Send param showChord = button.text to piano-chord-finder` | 5 | Fits |
| `- Add class highlight to class beginner`, and Remove, Toggle and Clear | 5 | Fits |
| `- Match class chosen to button.text: "C" = class chord-c-use` | 5 | Fits |
| `- class chosen background = "gold"` | None | **Fix:** `- class chosen.background = "gold"`, the same as `Star.colour = "gold"` |
| `- Match class chosen background to …` | None | **Fix:** `- Match class chosen.background to …` |
| `- Show or hide menu` | None: "or" isn't a verb | **Fix:** `- Toggle menu`, beside App Builder's `Show` and `Hide` |
| `- Show or hide menu, open` | None | **Fix:** `- Toggle menu from open` |

Behaviour's screen can still say "Show or hide", which is clearer in a list of actions.

**Checked:** with both fixes, Learn Twinkle, the 0.51.0 site and a made-up page with every trigger and action went to text and back with nothing lost. App Builder's new lines were only checked for their shape. Its reader hasn't been changed or tried with them.
