# Which is easier to keep changing? (App Builder 2.71.0, 29 Dec 2026)

The café app from `../plans`, already right in all four versions, was changed five times in a row, each time from what the last change left. Haiku and Sonnet each did it in App Builder and as one plain web page, with the same words from the owner. After every change a real browser tried the new thing, every earlier change, every job from the original plan, and the owner's own records: an ingredient (Butter) and a menu item (Buttered toast) typed in before the first change.

| Change | Haiku, App Builder | Haiku, web page | Sonnet, App Builder | Sonnet, web page |
|---|---|---|---|---|
| 1. 28% warning, not 30% | first go | first go | first go | first go |
| 2. Highest share at the top | first go | first go | first go | first go |
| 3. Suppliers, and a screen for them | first go | first go | first go | first go |
| 4. Daily sales and best earners | first go | first go | first go | first go |
| 5. Stock, 20 of everything to start | **not right after 3 goes** | first go | first go | first go |

App Builder: 9 of 10 changes right. Web pages: 10 of 10. No change broke anything that worked before, and nothing typed in was lost.

**What went wrong.** "Every ingredient starts with 20, including the ones I have now." The rows people had already added didn't have the new column at all, so App Builder stopped with an error, or showed `{row.stock}` as written. Haiku's third go did the right thing (fill in 20 where stock is blank) and still failed: that was App Builder's fault. Its first two goes didn't fill anything in, because it thought App Builder couldn't. Sonnet set every row to 20 once, which got round it.

**Fixed in App Builder 2.73.0:** kept rows, and rows in a backup, get a new column as a blank, and the instructions for changing an app say how to fill it in. Haiku's third go, unchanged, now passes everything. The first two still fail.

What this doesn't show:
- **Whether one lasts longer than the other.** Five changes weren't enough to break the web page. One app and one try each is small, too.
- **Whether a person can do it.** Everything here was changed by an AI. `by-hand.md` is a way to try that.
- Other AIs. Both of these are Claude, and each change was a new chat with the whole app in it.

22 model runs, about 1.8 million tokens. Three checks were put right before scoring, on all four versions alike: `2.5` counts as `$2.50`, "Type 30 in In stock" was misread, and a hint that mentions "Order more" isn't a warning. The replies are in `replies/`, with what failed in `*.check*.json`.

## Is what's inside consistent and predictable?

Worked out from the replies above and the first-try apps in `../plans`, with no new AI runs. `alike.mjs` prints the numbers; every line that a change touched was also read by hand.

**Predictable: does a change leave the rest alone? Yes, on both sides, and the web page a bit more tidily.** The AI had to send the whole app back each time, so it could have rewritten anything. This is how many of the lines already there it touched:

| Change | Haiku, App Builder | Haiku, web page | Sonnet, App Builder | Sonnet, web page |
|---|---|---|---|---|
| 1. 28% warning | 8 of 246 | 5 of 518 | 10 of 376 | 6 of 396 |
| 2. Highest share first | 8 of 246 | 1 of 518 | 6 of 376 | 1 of 396 |
| 3. Suppliers | 12 of 248 | 4 of 538 | 12 of 383 | 7 of 403 |
| 4. Daily sales | 0 of 300 | 2 of 634 | 4 of 430 | 2 of 464 |
| 5. Stock (first go) | 17 of 367 | 6 of 752 | 16 of 517 | 5 of 554 |

93 lines in App Builder, 39 in the web pages. The only touched lines the change didn't need were Haiku's example rows, put in a new order in change 2. App Builder's extra lines have three causes:
- **Rules written twice.** Both App Builder apps work out the over-30% warning once for the Item screen and again for the Menu. Both web pages do it in one function that both screens use. That is also a place for the two copies to drift apart.
- **Everything has a fixed place.** A new box on a screen means a new `y` for each button under it: 18 of the 93 lines. A web page moves them by itself.
- **Tables are written out in full.** A new column touches the heading, the line under it and every example row.

Names also go out of date: `Over30Text` now says 28%. The instructions ask the AI to keep names, so that is on purpose.

**Consistent: is it built the same way each time? Only where App Builder decides.** Every App Builder app has the same parts in the same order, and each screen's events sit under that screen. That comes from the format, not the AI. What the AI was free to choose varies as much as in the web pages:
- Haiku and Sonnet, three apps: 5 of 77 variable and function names in App Builder are the same, and 15 of 131 function names in the web pages (mostly plain ones such as `load` and `money`).
- The same model and plan, asked twice in App Builder: 8 of 66 variable names the same, and none of the 16 function names. The work is split differently too: Haiku's staff-hours app had four functions one time and none the other.
- Web pages differ in more basic ways. In the café page Haiku links a recipe to its ingredient by name, Sonnet by a number. Sonnet connects its buttons one way in two pages and another way in the third. Haiku kept to its own habits in all three.

What to be careful about:
- Haiku and Sonnet each built from their own plan, so some of the difference comes from the plans. That is equally so on both sides.
- App Builder's request came with starter screens, so its screen, table and most object names were given. They aren't counted above.
- No web page was made twice from one plan, so there's nothing to set beside "asked twice". App Builder's instructions also changed a little between the two (2.67.0 and 2.70.0), and two of the six older replies don't open as they were sent, so they're left out.
- Counting shared names is a rough measure. Two apps can be equally clear with different names.
- One try each, and tidy code isn't the same as code a person can follow. That needs a person.
