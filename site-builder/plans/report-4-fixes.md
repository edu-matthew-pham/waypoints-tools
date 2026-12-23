# Site Builder report 4 fixes

## Where it's up to

- Done. Faults 2, 3 and 4 are fixed. Brought in Pictures from the web from main and rebuilt as 0.40.1.
- Now. Ready for review. All 200 core and 192 Chromium browser tests passed. The latest main update, 599f9cc, only changed NOW.md.
- Waiting for Matthew. Approval before merging.

Each regression test failed on 0.39.1 before the fixes. Settings and export now flag links in Custom HTML without rewriting it. An app keeps its current state when the Preview width changes. A mistyped closing tag such as `</2>` gets a message on that line.

The [original report](https://github.com/edu-matthew-pham/waypoints-tools/blob/site-builder-test-report-4/site-builder/plans/site-builder-test-report-4.md) records the form choices and trade-offs. Form export still follows the 0.27.0 decision. Items 5 to 8 remain open. Tested in Chromium, with no publish.
