# shared

Small helpers more than one tool uses, kept here so no tool owns them and a fix reaches every tool. Something moves here
when a second tool needs it, not before. Plain JavaScript modules, no dependencies, nothing imported from any tool.

| File | What it does | Used by |
|---|---|---|
| `zip.js` | writes a zip (stored) and reads one (stored or deflated) | App Builder (Save and Open, exports), Site Builder (Save, Open, Export website) |
| `media.js` | `media:<id>` references, object URL registry, and `data:` URL <-> bytes helpers | Site Builder (uploads); App Builder to switch over next |
| `media-store.js` | IndexedDB file store factory with 24-hour tidy-up and `data:` URL fallback | Site Builder (uploads); App Builder to switch over next |
| `app-handoff.js` | passes an app between two tabs of this browser: a box in IndexedDB, and a BroadcastChannel to say something is waiting. Nothing is sent anywhere | Site Builder (Edit in App Builder, `ui/app-return.js`), App Builder (Update my site, `site-return.js`) |
| `lesson.js` | finds a Waypoints lesson from a link, and reads the lesson file: sections, settings, hints, goals, quiz. No DOM; pass in `js-yaml` | App Builder (guided tutorials), Site Builder (lesson card) |
| `lesson-text.js` | a lesson's words as elements, never as HTML. `{ full: true }` adds tables, code blocks and lists with more in them; `button` can draw bold button names as buttons | App Builder (guided tutorials), Site Builder (lesson card, `full`) |

`zip.js` is tested by `app-builder/tests/zip.test.js`, and `lesson.js` by `app-builder/tests/shared-lesson.test.js`. Changes here run both tools' checks.
