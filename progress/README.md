# My progress (pilot)

Students check in on what they're working on: where they're at, what's next, and whether they're ready, need practice or are stuck. It's optional and student-owned. Teachers facilitate by making a minute for it, and have no extra work.

Status: pilot on the `progress-pilot` branch, not linked from the tools homepage. Not yet tried with a class. The plan is in the Learning Waypoints Project (`claude/plan-progress-check-ins.md`); the reasons are in waypoints-tutorials › `roadmap/shared.md` › "a coaching log…".

## Intent: a helpful convenience, not surveillance

Default test for any feature: does it save the student effort, or does it watch them? These are defaults with their reasons, not blanket rules:

- **Nothing tracks behaviour** (hints opened, time, clicks). Reason: a record the student keeps for themselves stays honest; one that watches them gets performed.
- **The page never writes sentences about the student.** A link brings only the lesson's own details (which lesson, what it aims for, the "I can" lines). Finished steps come in only if the student presses *Fill in what I finished*.
- **Nothing is sent anywhere.** The record is in this browser (localStorage `wpp-record`). It leaves only when the student exports it or presses a share button. Notes to self stay out of shared copies.
- **No ranking.** Nothing compares students: no points, counts against others or class views.
- **Optional prompts are asked once** (goal at the start of a unit, stretch goal, smaller steps), and skipping is one tap. Skips are kept in `wpp-ui`, which is not part of the record.

## Files

| File | What it does |
|---|---|
| `index.html`, `app.js`, `style.css` | The page, laptop first. Home: pick up where you left off, stops grouped by subject (chips when there are several groups or anything stuck), moments, keep a copy. Inside a stop: last time's next step (I did it / Still on it), one How's it going? row, a stuck panel (ask for a hand, show my teacher), a two-line check-in, earlier check-ins, share |
| `record.js` | The record format, adding, merging and working out the current state. No DOM, so Node tests use it |
| `link.js` | The link contract for feeders (below). Copy this file into a feeder; it has no dependencies |
| `tests/record.test.mjs` | `cd progress && npm test` |
| `tests/browser.e2e.mjs` | Headless walk-through, desktop and phone, light and dark: `node progress/tests/browser.e2e.mjs` from the repo root (screenshots in `tests/shots/`, not committed) |

## The record

Plain text, so the export file reads fine in Notepad or a drive preview. Entries are only ever added, each with a date, an id and a source. Changing anything (a light, a status, removing a check-in) adds an entry; the current state comes from reading them in order. Importing merges entries by id, so importing the same file twice is safe.

```
-- 2026-12-21 10:42:05 · k3f9a1 · Waypoints tutorials › Your first app
unit: unit:tutorials/code/apps/screens | Screens and buttons
lesson: lesson:tutorials/code/apps/first-app | https://tutorials.learningwaypoints.com/code/apps/first-app/ | Your first app
aim: lesson:tutorials/code/apps/first-app#1 | Make a button change what a label says
ican: lesson:tutorials/code/apps/first-app#1 | I can write a when-clicked event
where: Button shows up. Label does not change yet.
next: Check the event uses the right label name
light: lesson:tutorials/code/apps/first-app#1 | stuck | I can write a when-clicked event
item: h7x2k1 | help | The label name in my event
status: h7x2k1 | sorted
light: unit:tutorials/code/apps/screens | ready
follow: k3f9a1 | did
goal: my:q81bz0 | Make an app my little brother can use
remove: <entry id>
```

The stop's overall light uses the stop's own key; `follow` says whether last time's next step happened. A field that runs over several lines continues on lines that start with two spaces. Keys: `node:<Kit id>` where a lesson has a Kit node, otherwise `lesson:<site>/<course>/<lesson>#<n>`; units `unit:<site>/<course>/<unit>`; the student's own goals and units use `my:` and `my-unit:`. The site name is part of the key, so feeders can't clash.

## The link contract (for feeders)

Any part of the suite adds a check-in with a link. The link carries everything after `#`, so nothing goes to a server and My progress fetches nothing:

```js
import { checkInLink } from './link.js'; // a copy of progress/link.js
const { href } = await checkInLink({
  from:   { name: 'App Builder', url: 'https://tools.learningwaypoints.com/app-builder/' },  // the return link
  unit:   { key: 'unit:app-builder/tutorials', title: 'App Builder tutorials' },
  lesson: { key: 'lesson:app-builder/tutorials/quiz', title: 'Quiz app', url: '…' },
  aims: [{ key: 'node:AC9TDI8P05', text: 'What this is aiming for', ican: ['I can …'], check: 'https://… (optional)', buildup: 'https://… (optional)' }],
  finished: ['Step titles, only used if the student presses Fill in what I finished'],
});
```

- `#c=<data>` opens a check-in with that context; `#s=<data>` is a shared snapshot (read-only). `<data>` is JSON compressed with the browser's own deflate (`z…`) or plain (`j…`) where a browser can't compress.
- **Size:** aim for under 2,000 characters, so the link survives pasting into OneNote, Teams and email; above 8,000 it is refused. If a link is too long, `checkInLink` drops detail in this order: finished steps beyond 5, then all of them; "I can" lines beyond 3 per aim, then beyond 1; aim text shortened to 120 characters. Keys, titles and the return link are never dropped.
- **Safety:** link content is someone else's text. It is cleaned (plain strings, `http(s)` links only) and shown as text, never HTML. **Nothing from a link is saved until the student saves something** (a check-in, a light, an item or a goal).

## Not in the pilot

Drive saving; badges and collectables; views, filters and search; "ready to explore"; any class view. These are later layers in the roadmap note.
