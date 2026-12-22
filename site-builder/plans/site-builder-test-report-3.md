# Site Builder: third test report (23 Dec 2026)

Found in 0.28.0 with Lessons 1 to 3, by a script using Chrome as a beginner might, mostly at 1366 × 650. **Status checked against 0.31.0 and the tutorials
`main` on 23 Dec.** Fixed means in the code or the lesson. The lesson changes aren't published yet.

**Still open: 18, and part of 14.**

## Lost work, or looked like it
| # | What happened | Status |
|---|---|---|
| 1 | Looking through the templates pushed someone's own site out of Recent | **Fixed, 0.29.0.** A template, the example or a lesson's start goes in Recent only once it's changed |
| 2 | Opening your own site from Recent during a lesson moved it into the lesson | **Fixed, 0.29.0.** Each lesson has a Recent of its own |

## People got stuck or confused
| # | What happened | Status |
|---|---|---|
| 3 | On a typed page in a lesson, Preview and Full screen left most of the window blank | **Fixed, 0.29.0** |
| 4 | Nothing took people to the lesson panel: the lessons linked to plain Site Builder | **Fixed in the lessons.** Each links to its own `?lesson=` address |
| 5 | Lesson 3: double-clicking a sentence to add to it, then typing, replaced it all | **Fixed, 0.29.0.** Words are selected only while they're the ones the thing came with |
| 6 | Lesson 3's panel skipped the planning questions | **Fixed in the lesson.** They're in *Build yours* |
| 7 | Lesson 1, *Move the list*: it said something untrue if the main heading wasn't Level 1 | **Fixed in the lesson.** It asks for Level 1 first |
| 8 | "Click **Hero**" was drawn like the button that adds one | **Fixed, 0.31.0.** Part names have their icon, without a button round them |
| 9 | Lesson 2's questions had nowhere to be answered in the panel, and three ticks said only "I've done this step" | **Fixed in the lesson.** Each tick now says what was done |
| 10 | New during Lesson 1 left a blank page, and nothing said how to get the starter back | **Fixed, 0.29.0.** The message says to use Start the lesson again |
| 11 | A lesson's file opened and saved outside its lesson lost its ticks | **Fixed, 0.31.0.** They're kept, and there's a link to the lesson |

## Smaller
| # | What happened | Status |
|---|---|---|
| 12 | After adding a List, typing did nothing | **Fixed, 0.29.0.** Its first item opens for typing |
| 13 | "Cards side by side" were stacked beside the panel | **Fixed in the lesson.** It says to press Preview |
| 14 | Some instructions were out of sight, with little to show there was more | **Partly.** A shadow shows there's more (0.31.0). Lesson 2's *Behind the component* still has its table, and hasn't been measured again |
| 15 | A message the lesson asks people to read went away after 7 seconds | **Fixed, 0.31.0.** In a lesson, it waits for the next click or key |
| 16 | Code to copy had no Copy button in the panel | **Fixed, 0.31.0** |
| 17 | Every site was called "My site", so files and Recent looked alike | **Fixed for lessons, 0.29.0.** Their sites have the lesson's name. Your own sites still start as "My site" |
| 18 | There's no way to add a sound on a built page | **Open.** The Choose sound window is only on typed pages. The code is `src/ui/choose-sound.js`; it would open from `src/ui/props.js` |

## What worked
- A site with a navbar, gallery, uploaded photo, form, typed page and sounds opened in a second browser with everything there. Its export worked from a folder.
- Leaving a lesson halfway and coming back, and Start the lesson again followed by Undo.
- The same lesson open in two tabs: both said so, and nothing was lost.

## Not tested
Real beginners, Safari, Firefox, a tablet or trackpad, Chrome's own Save box, and the paper and partner steps in the lessons.
