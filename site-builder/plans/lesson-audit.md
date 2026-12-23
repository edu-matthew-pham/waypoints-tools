# Site Builder lesson audit and clips

## Where it's up to

23 December 2026. Both walkthroughs finished on 0.40.0. Matthew approved fixing the seven findings. Checks, lesson wording and guide changes are built and tested on top of 0.40.1 (200 unit tests, 17 lesson browser tests passed). The tutorial edits are on tutorials main (`c63103e`), not published. The full skip walkthrough finished all 31 in-tool steps; remaining findings are nine scroll observations and two guide markers that appear after scrolling/opening Code. Matthew approved the merge; included in 0.40.2. The tutorial wording needs a manual publish once the compatible builder is live. Clips stay separate.

## Audit the current lessons

Use the built editor and a sibling tutorials checkout. Discover all six lessons and their assets under content/code/site-builder. Record both revisions. Account for all 39 steps, including 31 marked for the tool. Identify paper, discussion and other outside activities separately.

App Builder follows the ring from each starter, distinguishes a handover from getting stuck and can report slips, errors and unstable guidance. Borrow its local content option, filtering, time limits, reports and failure evidence. Site Builder never locks and its guide may only point at a code box. A ring alone cannot tell us what to type.

1. Reuse the actions in lesson-first-two, lesson-three and lesson-five-six browser tests. Those already walk the six lessons from saved copies. Keep the guide, ticks, card and menu regression tests for general behaviour, including existing skip and missing-project examples. Share helpers where practical.
2. Keep a short list of learner actions outside the lessons, keyed by lesson and step, tied to the actual instruction and example. Flag changed wording and unmapped actions for review. Never generate the answer from the completion check. Use real clicks and keystrokes. Compare preview or saved result with the promised outcome and check Done after typing settles. Test unfinished and placeholder work too.
3. Resolve every named control by visible wording in context, including menu paths, level and selected page. Check confusing references manually. At 1366 × 650 check instructions fit without scrolling and each active guide singles out the intended visible, unobscured target with matching words. Allow deliberate free work.
4. Skip each step in turn. Try the next task, follow any prerequisite message back, finish and resume. Check the final unfinished list and return links. Try carry-over lessons with and without saved work.
5. Report blocked learners first, then misleading ticks or guidance, then layout and wording. Include the step, exact words, reproduction, expected and observed outcomes and screenshot. Distinguish untested actions from failures. Test the audit against deliberately broken in-memory cases. Use the lesson review checklist for human judgement about purpose, accuracy, prior knowledge, question answers and fading help.

## Later, one sample

Try Type a heading. Click the code box, type a complete heading at a readable pace with the caret visible, pause for the preview and tick, then verify both. Respect the step's end-tag setting. Use a clean example project and the same actions as the audit. Try the tutorials recorder's caption, click, type, press and expect actions with a Site Builder starter. Check editor selection and preview frame targeting before proposing any recorder changes.

Aim for 10 to 25 seconds on screen. At one clip per tool step, 31 clips would take 5 min 10 s to 12 min 55 s of serial playback plus setup and encoding. Time the sample before estimating actual publishing time. Prefer clips for new moves. Use changed-lessons.mjs and render.mjs --lesson with --seed to reuse matching live clips. Include the relevant builder version, starting state and actions in cache dependencies. A builder-only change needs a separate stale-clip check because the lesson files may be unchanged. Full publishes already divide recording across jobs.

## Verification before handover

Run the audit on the six current sources and account for each step by name. Include both repository revisions in the report. Flag new or missing steps rather than silently skipping them. A broken button label, a hidden ring and a missing way back must each be detected in controlled tests. Keep test changes in memory so the original lessons stay untouched.

After each push, fetch the branch and compare its files with the local work. Rebuild index.html and check for any difference. Check the Site Builder workflow on the exact commit before reporting a pass.

## How to run it

Use sibling checkouts of waypoints-tools and waypoints-tutorials. In site-builder run `npm ci` and `npm run build`. Use Playwright Chromium or set CHROMIUM_PATH. The export check uses unzip. Browser requests use the local build, lesson text and assets.

- `node tools/lesson-audit.mjs` checks the six lessons, skipping ahead and coming back. Separate sessions test missing work, return links and different page names.
- `node tools/lesson-audit.mjs --straight` does the same course in order without skipping. Compare the two before reporting.
- `--lesson improve-a-page` isolates one walkthrough. This cannot verify carry-over from earlier lessons.
- `--names-only` and `--recovery-only` isolate those checks. `--self-test` checks detection of a changed label, a hidden ring and a broken Back button in a disposable tab.
- `--content /path/to/waypoints-tutorials/content` selects the source. `--out /path/to/results` selects the output folder. By default each run prints its own temporary folder.

Read report.json alongside the screenshots. Findings including layout warnings return exit code 1. Check the next action before calling a missing guide a fault. For instance, a ring can appear after scrolling down to the target.

Learner actions are in lesson-actions.mjs. A source change prompts review even if the old walkthrough still works. After reviewing a change, update its actions and the SHA-256 in lesson-sources.json. The audit cannot judge whether an explanation is clear or what a real visitor would do.
