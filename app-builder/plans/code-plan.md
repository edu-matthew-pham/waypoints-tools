# Code in App Builder: plan

**Where it's up to (29 Dec 2026):** Matthew tried the mock-up and chose "Build it, mixing code in first". **Steps 1 to 4 are finished and live:** the runner and code parts (2.50.0), the Code box, its checks, and web pages in it (2.53.0). Step 5 is only ideas for later. Matthew hasn't tried it yet.

- Plan: https://claude.ai/artifact/G8MmMouha7ZA1qkDNVxFnX (private to Matthew)
- Mock-up: https://claude.ai/artifact/UjQW6d5boAenfU7z5v5JLT (private to Matthew)

One extension, `code`, adds two things that share one runner:

- **Code box:** the person using the app writes code, and the app runs it and checks it against a table (`try`, `expect`).
- **Code part:** the maker writes one function in Python or JavaScript, and events do the rest.

## Proposed, with reasons

- **Called like a function, answered by a trigger.** `- OrderList(stock = stock)`, then `## OrderList finished` or `## OrderList failed`, with `OrderList.result` and `OrderList.problem`. The code runs outside the page, so its answer can't be ready on the same line. Turned down: making events wait, as it would hold up every other event.
- **`# Code OrderList` with the whole function between `~~~` lines.** The function's own first line says what it takes, so nothing is written twice. Turned down: three backticks, as an AI's answer already sits inside them and the reader skips those lines.
- **One new verb, `Run`,** for a Code box: `- Run AnswerBox`. It goes in `event-core/LANGUAGE.md` first. `For each row in OrderList.result` also needs adding, as that loop only takes a table today.
- **Values only,** in and out. Code never touches the screen.
- **Real Python (Pyodide), as the tutorials use.** Turned down: Skulpt, which is much smaller but isn't full Python. The mock-up uses Skulpt, only to load quickly.
- **The runner is `app-builder/src/code-runner.js`.** The plan was waypoints-components, to share it with tutorials. It moves there when tutorials needs it.

## The runner

A frame with `sandbox="allow-scripts"` and its own content security policy, holding a worker. Stop ends the worker, and so does 5 seconds of running.

    default-src 'none'; script-src 'unsafe-inline' blob: 'wasm-unsafe-eval' <Python's address>; worker-src blob:; connect-src <Python's address>

Tried on 29 Dec in headless Chromium with the tutorials' vendored Pyodide: Python started in under 2 seconds from the same computer and gave the right answer. `document`, `localStorage`, `indexedDB`, a fetch and a WebSocket to another address all failed, and no request got out. It has to be a classic worker that uses `import()`: a module worker didn't start in the sealed frame. Not tried: Safari, Firefox, a phone or an iPad.

`playground-py/worker.js` in the tutorials runs on the site's own address, so it can't be used here without the frame.

## Build order

1. The runner, with tests that try to break out of it.
2. Code parts, with event text and AI instructions.
3. Code box and checks.
4. Web pages in the Code box.
5. Later: SQL, `input()`, extra Python packages.

## Older notes

`ROADMAP.md` › Considered, not planned has code snippets as "speculative, probably never" (25 Nov), for a teaching reason. On 29 Dec Matthew said an extension like this is worth building. Its conditions are kept: Level 4 or above, a worker or sandboxed frame, values only.
