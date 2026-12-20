# Behaviour tests prototype (21 Dec 2026)

Throwaway prototype from the zoom-out / tests chat (issue log 26; Project doc claude/handoff-behaviour-tests.md). Kept on its own branch for reference: not for merging as is.

## Files
- `canteen.md`: Canteen Orders, a 4-screen app (Menu, Cart, Kitchen, Collect) as event text. Shared nav on All screens; event comments as use-case headings.
- `canteen-tests.md`: four tests in the Markdown format (`# Test name`, `## Steps`, `## Expect`). Steps: `Click X`, `Click X row N`, `Type "text" in X`. Expect lines are App Builder expressions, `a == b`.
- `runtests.mjs`: headless runner. Parses the tests, runs each from a fresh `Runtime`, uses the runtime's `hooks.onEventRan` to record which events (and which sub-event/Else branch) ran per step, diffs `rt.globals` before/after each step, then evaluates expect lines with `rt.evalExpr`.
- `test-results.json`: its output (all 4 pass).
- `analyse.mjs`: static analysis used by the other prototype views (per-trigger summary, data changed-by/read-by, objects, screen links with shared-nav detection).
- `page.html`: the prototype page (Tests → use cases, Text summary, Annotated screen, Data diagram, Screen map). Data is inlined at build time as `const APPS = ...`.

## Run
From waypoints-tools/app-builder (2.5.0 at the time):

    # event text -> project JSON
    node --input-type=module -e "import {readFileSync,writeFileSync} from 'node:fs'; const {readEventText}=await import(process.cwd()+'/src/core/event-text-read.js'); const r=readEventText(readFileSync('PATH/canteen.md','utf8')); if(r.errors.length) console.log(r.errors); else writeFileSync('PATH/canteen.json', JSON.stringify(r.project));"
    # run the tests
    node PATH/runtests.mjs "$PWD" PATH/canteen.json PATH/canteen-tests.md PATH/test-results.json

Notes: the step parser and the change summaries are deliberately rough; `Compare` text is cleaned up only in the page. Tests start from a fresh app (no remembered data).
