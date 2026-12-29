// What App Builder can already say about a finished app, in the shape the mock-up compares with a plan.
//   node facts.mjs        prints it for both example replies, and what App Builder's own check says about each
import { readFileSync } from 'node:fs';
import { readEventText } from '../../src/core/event-text-read.js';
import { screenMap } from '../../src/core/map.js';
import { tryApp, problemsIn } from '../../src/core/try-app.js';

export function factsOf(text) {
  const read = readEventText(text), p = read.project;
  if (read.errors.length) return { errors: read.errors };
  const map = screenMap(p), name = (id) => p.screens.find((s) => s.id === id).name, does = [];
  const walk = (events, screen) => { for (const ev of events || []) { for (const a of ev.actions || []) if (a.table) does.push({ screen, type: a.type, table: a.table }); walk(ev.children, screen); } };
  for (const s of p.screens) walk(s.events, s.name);
  return {
    screens: p.screens.map((s) => s.name),
    links: map.links.map((l) => [name(l.from), name(l.to)]),
    saved: Object.fromEntries(p.variables.filter((v) => v.table).map((v) => [v.name, v.table.fields.map((f) => f.name)])),
    does, problems: problemsIn(tryApp(p), read),
  };
}
if (process.argv[1]?.endsWith('facts.mjs')) for (const f of ['first-reply.md', 'second-reply.md']) console.log(f, JSON.stringify(factsOf(readFileSync(new URL(f, import.meta.url), 'utf8'))));
