# Filters for Cards and Tables

## Where it's up to (31 December 2026, Sydney time)
**Built** on branch `app-builder-filters` (App Builder 2.89.0). Unit tests (`row-filters.test.js`, `event-language.test.js`, `standalone-export.test.js`, `ai-coverage.test.js`) and Playwright browser tests (`row-filters.test.mjs`, `table-view.test.mjs`) pass locally. Both GitHub Actions runs passed on 801b3e12 (52850713944 and 52850714068); Matthew approved the merge and Stage 2. Bringing in Site Builder 0.75.0 and rerunning both full workflows before merging. Next: Stage 2 (`rules-in-the-sheet/PLAN.md`).
Mock-up: `filters-mockup/index.html` (open it in a browser).

## What he said
- "The fourth one is like filter helper?"
- "the UI would typically include buttons or toggles or something to apply one or more filters which can then also combine with search?"

## What the mock-up suggests (an assistant's ideas, not his)
- **Two kinds.** A filter the maker sets is always on, with its conditions picked from lists, as an If is. The other kind is for people using the app, who switch it on and off.
- **People can filter by:** the maker ticks columns, and each control is an object App Builder already has.
- **How they combine:** inside one filter, any choice counts. Between filters, all have to match, and so does the search.
- **"Showing 4 of 7" and Clear all** are drawn by the list itself, like its search box. The total counts only rows the maker's filter lets in.
- **On phones,** the filters can sit in a pop-up panel behind a Filters button.
- **As text:** `shows: hires where row.status != "Returned"` on the list, and `filters: "HiresCards.type"` on a control, as `savesTo` works. A date box has `filters: "HiresCards.dueBack >="`. A Filter line in events still works on top.
- **Also new:** search on Cards (a Table has it), and `look: "buttons"` on a Tick list.

## Watch out for
- The newer rules mock-up, `rules-in-the-sheet/PLAN.md`, writes `lists:` where this one has `shows:`. Matthew said yes to that change of word there. Older apps with `shows:` must still open.
- The value of `shows` is used as the table's name in many places. When reading the text, split off `where` and keep it as a setting of its own.
- `../HANDOFF.md` says there's no built-in table filter, because students learn by building one with *For each*. Keep that for lessons. Adults making prototypes are a different use.
