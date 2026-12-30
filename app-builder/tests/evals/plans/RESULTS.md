# Plan it first: results

29 December 2026. Eight of the ideas, one try each, on Claude Haiku and Claude Sonnet, with the instructions in App Builder 2.65.0 and then
2.67.0. Each reply came from a fresh helper that saw only the prompt, inside Claude Code, so it isn't quite the same as someone's own chat. One
try is too few to compare close scores. Replies: `replies/`. `replies/first-*` are plans from two real AI chats, not Claude.

**Plans** (16 with each version)

| | 2.65.0 | 2.67.0 |
|---|---|---|
| Plans with at least one failed check | 8 | 4 |
| Never tried its own warning | 3 | 0 |
| Too many screens | 2 | 0 |
| First line wasn't `# Plan`, so App Builder couldn't tell it was one | 2 | 0 |
| Didn't try the numbers the person gave | 4 | 4 |

Every AI asked first when an idea was vague, and said what couldn't be done.

**Finished apps** (three ideas from 2.67.0's plans, on each model, first try, all the logic at once): 1 of 6 was right first time, Haiku's late hires.

| App | What went wrong |
|---|---|
| Sonnet, late hires | Example rows had `(empty)` for a blank date. App Builder kept it as words, and the dates broke. With blanks, everything passes |
| Sonnet, café | One stray Else. With it fixed, every answer is right |
| Sonnet, bakery | Single quotes inside `{if(...)}`. With it fixed, one job still stops, because the Time screen can't be found |
| Haiku, café | Tapping an item does nothing: its event says `ShareCheckTable clicked`, not `ShareCheckTable.item clicked` |
| Haiku, bakery | `if(ownerOk, ...)` with a true or false variable isn't accepted |

What App Builder could do about it:
- **A screen or column called Item or Time** becomes Item2 or Time2, and then App Builder's own check says it's missing. In 3 of the 6 apps.
- **`(empty)` in an example row** should be a blank.
- **`if(ownerOk, ...)`** could be accepted, or the message could say to write `ownerOk == true`.
- **Dates.** There's no way to count the days between two dates or add days to one, so four of the six AIs worked round it.
- **Removing every row that matches** isn't one action, so three wrote their own.
- **Reading plans.** A worked-out list isn't matched to the saved things it shows ("there's no Avocado toast on Menu"), and `Choice Supplier: from stock` offers the items, not the suppliers.

For the instructions: ask for the person's own example, with their numbers, as one of the jobs. `# Plan` has to stay when a plan is sent again.

## The same six apps, checked again (29 Dec 2026)

No AI was run: these are the saved apps, with App Builder's own gaps filled.

- **`if(ownerOk, ...)` reads now,** so Haiku's bakery opens as it was written, and passes 3 of 4 checks. The one left has two causes. It needed a Code function to add days to a date, which an app can't be tested with. And `filter(shifts, "finish", "")` gives every shift, not the unfinished ones. The app instructions now say so.
- **With `daysBetween` in place of its own sum, and `(empty)` made blank,** Sonnet's late hires passes everything. Its own sum took a function of four lines.
- **With `addDays` in place of the Code function,** the bakery's pay job gives the right answers.
- **`Remove rows from hires where row.id == chosenId`** does the same as Haiku's loop.

Whether an AI picks these up from the instructions hasn't been tried.

## App Builder beside plain web pages (App Builder 2.70.0, 29 Dec 2026)

Is an AI any better at a plain web page than at App Builder's text? Haiku and Sonnet each built the same three plans both ways, one try each. `browser.mjs` followed every step of every plan in a real browser, the same way for both, and everything marked wrong was then looked at by hand.

| | App Builder | Plain web page |
|---|---|---|
| Haiku, café | right | right |
| Haiku, bakery | shift cards don't show the day, so you can't tell which to tap | right, unless you finish in the same minute you started: "Finish is before start" |
| Haiku, late hires | cards don't show the tool | right |
| Sonnet, café | right | right |
| Sonnet, bakery | right | right |
| Sonnet, late hires | doesn't open: one `#` too many inside its functions | right |
| **Every step right first time** | **3 of 6** | **5 of 6** |

No sum was wrong in any of the twelve. App Builder was 1 of 6 on 2.67.0, but that was scored without a browser, so the two scores aren't quite alike.

All three App Builder failures come from two things App Builder could be kinder about:
- **Cards with something put inside them stop showing `titleField` and `bodyField`,** and nothing says so. `run.mjs` passed both apps, as it doesn't look at the screen. When the right card is tapped anyway, every answer in both apps is right.
- **`###` straight under `# Function`** is refused. With one `#` taken off, Sonnet's app passes every step.

What this doesn't show:
- Six apps and one try each is small: one app either way changes the picture.
- The plans were written in App Builder's own format, by the same models, for 2.67.0. That may help either side.
- The request for a web page was about 4 KB. App Builder's was about 70 KB, as the AI has to be taught its text first.
- Only the plan's steps were tried, not how easy each one is to change afterwards.

The replies are in `replies/haiku-2.70.0` and `replies/sonnet-2.70.0`: `.app.md` for App Builder and `.html.md` for the web page. One stray last line (`REPLY-GOES-HERE`, from how the replies were saved) was taken off Haiku's café page.

**Both fixed in App Builder 2.71.0.** The same six saved replies, with no AI run again and not a word changed, now pass every step: 6 of 6. That shows these two causes are gone, not what an AI would score on new ideas.

## With small slips put right (App Builder 2.72.0, 29 Dec 2026)

App Builder now puts right a slip that can only mean one thing (`../../../README.md` › Small slips put right). No AI was run: these are the saved replies, read again.

- **The six apps from 2.67.0:** all six open, where two didn't before (Sonnet's café, with its stray Else, and its bakery, with single quotes). Haiku's café now opens an item when its row is tapped.
- **The six from 2.70.0:** nothing to put right, and nothing changed.
- **Still the AI's to fix:** functions it never wrote, `sends` and `listens` the wrong way round, and several actions after an If with nothing to say which are inside it. That last one is offered as a change.

`run.mjs` now reads an app the way the window does, so later scores aren't quite alike with earlier ones. `gradeReply(reply, { strict: true })` reads it as it was written.

## Computed values (App Builder 2.76.0, 30 Dec 2026)

Two plans (late hires and the café), Haiku and Sonnet, one try each, with the instructions that ask for computed values.

- **All four apps used them.** Three opened and passed every step of their plan first time.
- **Hard-to-read formulas went from 7 to 2** beside the same models' earlier apps for these ideas.
- **One didn't open:** Haiku's late hires named values inside a function (`until = …`), which only computed values could do.

**Fixed in App Builder 2.77.0:** a function can name values too. The same saved reply, not a word changed, now opens and passes every step, so all four pass. The replies are in `replies/haiku-2.76.0` and `replies/sonnet-2.76.0`. Four apps is small, as before.
