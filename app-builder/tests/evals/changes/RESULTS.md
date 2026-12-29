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
