# Site Builder report 4 fixes

## Where it's up to

- Done. Faults 2, 3 and 4 are fixed. Brought in Pictures from the web from main and rebuilt as 0.40.1.
- Now. Approved for merging into main with the original report and screenshots. All 200 core and 192 Chromium browser tests passed, and GitHub passed on the fixes branch. The latest main update, a48fa46, only changed NOW.md.
- Fault 1 is fixed too, in 0.72.0: a form can send to the maker's Google Form (`google-form-plan.md`). Finished.

Each regression test failed on 0.39.1 before the fixes. Settings and export now flag links in Custom HTML without rewriting it. An app keeps its current state when the Preview width changes. A mistyped closing tag such as `</2>` gets a message on that line.

The [original report](site-builder-test-report-4.md) records the form choices and trade-offs. Form export still follows the 0.27.0 decision. Items 5 to 8 remain open. Tested in Chromium before merging.
