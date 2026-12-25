# Every event line, checked against the six shapes

The shapes are in [LANGUAGE.md](../../../event-core/LANGUAGE.md#the-shape-of-a-line). A script put all 108 of App Builder's blocks through them (26 Dec 2026). Site Builder's 7 blocks were checked by hand. All of this is *suggested*, and nothing has changed in either tool.

| App Builder's 108 blocks | Now | With the fixes below |
|---|---|---|
| 1. Something happens | 13 | 25 |
| 2. A check | 7 | 7 |
| 3. Timing and loops | 7 | 7 |
| 4. Change a value | 27 | 28 |
| 5. A command: Do | 23 | 32 |
| 5. A command: Put in, take out | 5 | 5 |
| 5. A command: Send | 0 | 1 |
| 5. A command: Go | 1 | 1 |
| 6. Run a function | 1 | 1 |
| **Don't fit** | **24** | **1, the named exception** |

Match is only in Site Builder. **24 lines would be reworded:** 23 that don't fit, and `Name.text changes`, which does.

## App Builder: fix
### Events, and three actions
| Now | Use | Why |
|---|---|---|
| `Roll sends pos` | `Roll sends param pos` | Already agreed (26 Dec) |
| `Send pos = 5 to Roll` | `Send to Roll: param pos = 5` | Already agreed |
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

### Commands with too many settings
| Now | Use |
|---|---|
| `Play instrument "Piano" note 60 for 1` | `Play note 60 for 1: instrument = "Piano"` |
| `Hit MIDI drum 36 with kit "Acoustic" at velocity 100` | `Hit MIDI.drum: note = 36, kit = "Acoustic", velocity = 100` |
| `Create Card with contents at 10, 20` | `Create Card at 10, 20: contents = true` |
| `Sort Songs by length, biggest first` | `Sort Songs by length: order = "down"` |
| `Filter Results: "artist" == "Bach"` | `Filter Results by "artist" == "Bach"`, as what follows a colon is always pairs |
| `Confirm "clear": "Clear all?"` | `Confirm "clear": message = "Clear all?"` |
| `Prompt "note": "Enter details:"` | `Prompt "note": message = "Enter details:"` |
| `Show rows [[1, 2]] in Grid Notes` | `Notes.rows = [[1, 2]]`, as it sets a value |

### Names longer than one word
Matthew spotted (26 Dec) that `MIDI drum 36` is three words. I looked through every line for a name with more than one word in front. `MIDI drum` was the only one left after the other fixes, and it's now `MIDI.drum`. The count stays at 24.

**`MIDI.note` can start an event and be a value.** They don't clash, as the word after it says which: `## MIDI.note pressed` or `## MIDI.note == 60`. App Builder's reader read both correctly.

**Old lines still read,** with the amber note and **Fix these**. Saved apps hold blocks, so they don't change. The guides, the AI prompt and the tests do.

## App Builder: one named exception
`Key Space held` is a check with no operator. It pairs with `pressed` and `released`.

`Every 2 seconds`, `Repeat 3 times` and the other timing lines aren't exceptions. They're shape 3, which is a fixed list.

## Site Builder
Its text isn't built, so these two fixes cost nothing now.

| Line | Shape | |
|---|---|---|
| `## menu-button clicked`, `## class verse-chord clicked` | 1 | Fits |
| `## piano-chord-finder sends param chordChosen` | 1 | Fits |
| `- Send to piano-chord-finder: param showChord = button.text` | 5, Send | Fits |
| `- Add class highlight to class beginner`, and Remove, Toggle and Clear | 5, Put in, take out | Fits |
| `- Match class chosen to button.text: "C" = class chord-c-use` | 5, Match | Fits |
| `- class chosen background = "gold"` | None | **Fix:** `- class chosen.background = "gold"`, the same as `Star.colour = "gold"` |
| `- Match class chosen background to …` | None | **Fix:** `- Match class chosen.background to …` |
| `- Show or hide menu` | None: "or" isn't a verb | **Fix:** `- Toggle menu`, beside App Builder's `Show` and `Hide` |
| `- Show or hide menu, open` | None | **Fix:** `- Toggle menu: open = true`, as a setting |

Behaviour's screen can still say "Show or hide", which is clearer in a list of actions.

**Checked:** with both fixes, Learn Twinkle, the 0.51.0 site and a made-up page with every trigger and action went to text and back with nothing lost. App Builder's new lines were put into its real reader in a scratch copy: all 117 examples from its guide went to text and back to the same kind of block. The new Sort line wasn't tried, as `order` needs a small change to the reader. The old MIDI drum line still read, as an older form.
