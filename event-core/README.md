# event-core

The shared event-sheet engine, and the words both event sheets use. App Builder uses all of it. Site Builder's Events tab uses
the shape check, the shared words, and the runtime in its Preview only: an exported page has its own short script.
Neither tool owns it, so a fix here reaches both.

**The words are a standard: [`LANGUAGE.md`](LANGUAGE.md).** Read it before you add or change an event's words in either tool. The engine
alone didn't stop the words drifting apart (26 Dec 2026), so the dictionary and its tests do.

Plain JavaScript modules, no DOM, no dependencies: it runs in Node (tests, project checks) and in any browser page.

## What's in it

| File | What it does |
|---|---|
| `runtime.js` | `EventRuntime`, the interpreter: triggers, events checked every tick, picking copies, sub-events, Else, Or, For each and Repeat, Trigger once, functions (calls and return values), the All screens sheet, variables, lists and tables, timers on app time, keys, "remember between visits", problems reported without crashing |
| `events.js` | the shape of an event sheet; `validateSheet` (the editor's structural warnings); `uid`, `newEvent` |
| `expr.js` | formulas: a safe parser and evaluator (no `eval`) and the checker the editor uses |
| `functions.js` | functions: where one is called, whether it gives a value back, notes for objects a caller lacks |
| `shared.js` | the All screens sheet: which shared events apply on a screen (objects matched by name) |
| `LANGUAGE.md` | the standard: how a line is written, what it means, and forms kept for later |
| `dictionary.js` | what the parts of an event are called (`TERMS`), the shared words (`wordsFor` puts them in a tool's catalog), what each line needs, and the lists of verbs and nouns |
| `slots.js` | a line as JSON with named slots, a check of it, and App Builder's formulas as plain values |
| `tests/shapes.js` | which of the standard's line shapes a catalog entry is: each tool's tests run every entry through it |
| `event-text.js` | event text's shared parts: a block as a line from its template, a line read back against the same template, an event sheet as Markdown headings |
| `values.js` | values going into table fields (text, number, list) |
| `names.js` | "Did you mean …?" for a name that isn't there |

## What a tool provides

1. **A catalog**: `{ conditions: { type: entry }, actions: { type: entry } }`. Each entry has `params` (`[{ name, type }]`),
   a `label` and an event-text `text` template (`'{target}.text = {value}'`), and one function: a condition's
   `test(rt, ctx, item)` or an action's `run(rt, ctx, item)`. The engine reads a few flags (`trigger`, `object`,
   `keyed`, `timer`, `table`, `tag`, `message`, `loop`, `gives`, `once`, `always`); `events.js` lists them. If the tool offers
   functions, its call, return and name-a-value blocks are named `callFunction`, `setReturn` and `nameValue` (`CALL`,
   `RETURN`, `NAME_IT`).
2. **A runtime class** that extends `EventRuntime` and passes the catalog in. It adds what its objects do (the
   methods its catalog's functions call) and can change a few places, each with a plain default here:
   `instanceProps` (an object copy's starting props), `readObject` and `readSystem` (what `Name.prop` means in a
   formula), `exprEnv`, `shownIn`, `reportsUnheard`, `changed`, `clockMoved`, `leavingScreen`, `dropped`.
3. **How each type of param is written** in event text (a function given to `fillTemplate`), and its own sections
   (the app, screens, objects).
4. Its own **levels**, **UI** and **project extras**. The engine carries `project.features` without reading it.

The smallest example is the made-up "lamp" tool in `tests/tiny-catalog.js`. App Builder's is `app-builder/src/core/`
(`catalog.js` with `CATALOG`, `runtime.js` with `Runtime extends EventRuntime`, and small files that bind its catalog:
`shared.js`, `functions.js`).

**Rows from outside the app** (App Builder's online tables): the tool fetches them and calls `rt.loadRows(table, rows)`.
It replaces the table's rows and fires `tableLoaded`, for a trigger with `trigger: 'tableLoaded', table: 'table'`. When a tool can't get or save them, it can fire `tableFailed` the same way. The
engine itself never uses the network.

## Project data the engine reads

    { variables: [{ name, value, remember?, table?: { fields: [{ name, type }] } }],
      screens: [{ id, name, objects: [{ name, kind, instanceVars?, instances: [{ id, x, y, … }] }], events }],
      allScreens?: { events }, functions?: [{ id, name, params, copyPicked?, events }], groups?: [{ name, members }] }

An event is `{ id, else, or?, comment?, conds: [item], actions: [item], children: [event] }`; an item is
`{ type, …its params }`. This is App Builder's project format, unchanged.

## Tests

`npm test` here (or `node --test event-core/tests/*.test.js` from the top) runs the engine against the tiny made-up
catalog, so the tests prove it needs no tool. App Builder's own tests run it with App Builder's catalog. Both run in CI
on every change to `event-core/` or `app-builder/` (`.github/workflows/app-builder-tests.yml`). Site Builder's tests run on a change here too.

## Still App Builder's, inside the engine (to make pluggable when Site Builder needs it)

- `expr.js` knows App Builder's built-in names: the `Pictures` and `Sounds` collections and the `Screen`, `Key`,
  `Dialog`, `MIDI` and `Model` names its checker allows. A tool without them just doesn't use them.
- The engine's own messages use App Builder's words ("screen", "copy", "Set return value").
- Event text's whole-app reader and printer (sections for the app, screens and objects) stay in App Builder for now
  (`core/event-text.js`, `core/event-text-read.js`). They move here, as far as they're shared, when Site Builder's
  design text (two-way Markdown) is designed, so that spec can shape them (Project doc
  `claude/site-builder-proposal.md`).

## Licence

Same as App Builder for now (see the repository's LICENSE), subject to the Learning Waypoints IP discussion.
