# shared

Small helpers more than one tool uses, kept here so no tool owns them and a fix reaches every tool. Something moves here
when a second tool needs it, not before. Plain JavaScript modules, no dependencies, nothing imported from any tool.

| File | What it does | Used by |
|---|---|---|
| `zip.js` | writes a zip (stored) and reads one (stored or deflated) | App Builder (Save and Open, exports), Site Builder (Save, Open, Export website) |
| `media.js` | `media:<id>` references, object URL registry, and `data:` URL <-> bytes helpers | Site Builder (uploads); App Builder to switch over next |
| `media-store.js` | IndexedDB file store factory with 24-hour tidy-up and `data:` URL fallback | Site Builder (uploads); App Builder to switch over next |

`zip.js` is tested by `app-builder/tests/zip.test.js`. Changes here run both tools' checks.
