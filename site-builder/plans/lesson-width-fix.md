# Lesson panel width regression

## Where it's up to
**Finished and live (0.40.3).** The note from the time: 0.40.3 approved by Matthew and full branch CI passed on c6321b3 (GitHub run 51325019766). Merging; verify live version and full main CI before publishing the approved lesson edits. Stop on any failure.

## Decision
At 1366 × 650, the 0.40.2 panel was 355 px wide, leaving 533 px of typed preview and 417 px of built preview scroller. Keep the wider lesson card but use `clamp(280px, 22vw, 340px)`: 301 px at this viewport, leaving 587 px of typed preview, 478 px of code, and 441 px of built preview scroller. Both the actual typed first lesson (Add a list) and built Improve a page (Fix the banner) were inspected in Chromium, with the card open. Longer instructions still scroll vertically. No change to the folded card (40 px).

The original minimum workspace sizes, separation, folding, Preview and Full screen assertions are retained. The exact open-panel assertions now expect 301 px and 1065 px of remaining workspace. The wider 355 px card was rejected because it failed both original workspace minima; reverting to 280 px was unnecessary.

## Verification
Local unit tests: 200 passed. Both affected browser suites passed (17 tests) against the rebuilt HTML. Full GitHub run required before any merge; recheck main after merging and ask Matthew before publishing tutorials.
