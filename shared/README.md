# shared

Small helpers more than one tool uses, kept here so no tool owns them and a fix reaches every tool. Something moves here
when a second tool needs it, not before. Plain JavaScript modules, no dependencies, nothing imported from any tool.

| File | What it does | Used by |
|---|---|---|
| `zip.js` | writes a zip (stored) and reads one (stored or deflated) | App Builder (Save and Open, exports), Site Builder (Export website) |

`zip.js` is tested by `app-builder/tests/zip.test.js`. Changes here run both tools' checks.
