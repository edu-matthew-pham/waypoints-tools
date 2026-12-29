// How consistent and predictable are the saved apps inside? No AI is run: this only reads the replies already here and in ../plans.
//   node tests/evals/changes/alike.mjs            both tables, as in RESULTS.md
//   node tests/evals/changes/alike.mjs sonnet-app 3   the changed lines themselves, to read by hand
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { readEventText } from '../../../src/core/event-text-read.js';
import { eventText } from '../../../src/core/event-text.js';
import { extractEmbedBlocks } from '../../../src/core/ai-prompt.js';

const here = path.dirname(new URL(import.meta.url).pathname);
const page = (reply) => /```html\s*\n([\s\S]*?)\n```/.exec(reply)[1];
const appOf = (reply) => { const r = readEventText(extractEmbedBlocks(reply).text); return r.errors.length ? null : r.project; };

// ---- Predictable: which lines that were already there did each change touch? App Builder text is written out by App Builder on both sides, so spacing never counts.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'alike-'));
function changed(version, n) {
  const files = [n - 1, n].map((i) => {
    const reply = fs.readFileSync(path.join(here, 'replies', version, `${i}.md`), 'utf8');
    const file = path.join(tmp, `${i}.txt`);
    fs.writeFileSync(file, (version.endsWith('-app') ? eventText(appOf(reply)) : page(reply)).trimEnd() + '\n');
    return file;
  });
  const diff = spawnSync('diff', ['-U0', ...files], { encoding: 'utf8' }).stdout;
  const lines = diff.split('\n').slice(2);
  return { diff, was: fs.readFileSync(files[0], 'utf8').split('\n').length - 1, old: lines.filter((l) => l[0] === '-').length, added: lines.filter((l) => l[0] === '+').length };
}

// ---- Consistent: how many of the names each AI made up are the same?
const names = {
  app: (reply) => { const p = appOf(reply); return p && { variables: p.variables.filter((v) => !v.table).map((v) => v.name), functions: p.functions.map((f) => f.name) }; },
  html: (reply) => { const h = page(reply); const all = (re) => [...h.matchAll(re)].map((m) => m[1]); return { ids: all(/\bid="([\w-]+)"/g), functions: [...all(/function (\w+)\s*\(/g), ...all(/(?:const|let|var) (\w+) = (?:\([^)]*\)|\w+) =>/g)] }; },
};
const shared = (a, b) => { const [A, B] = [a, b].map((x) => new Set(x.map((n) => n.toLowerCase()))); return `${[...A].filter((x) => B.has(x)).length} of ${new Set([...A, ...B]).size}`; };
const plans = (dir, idea, kind) => names[kind](fs.readFileSync(path.join(here, '../plans/replies', dir, `${idea}.${kind}.md`), 'utf8'));
const compare = (label, a, b) => console.log(`  ${label}: ${a && b ? Object.keys(a).map((k) => `${k} ${shared(a[k], b[k])}`).join(', ') : "one doesn't open as it was sent"}`);

const [version, n] = process.argv.slice(2);
if (version) console.log(changed(version, +n).diff);
else {
  console.log('Lines already there that each change touched');
  for (const v of ['haiku-app', 'haiku-html', 'sonnet-app', 'sonnet-html']) console.log(`  ${v}: ${[1, 2, 3, 4, 5].map((i) => { const c = changed(v, i); return `${c.old} of ${c.was} (+${c.added})`; }).join(' | ')}`);
  for (const idea of ['cafe-vague', 'staff-hours', 'tool-hire-late']) {
    console.log(`\n${idea}: names in common`);
    for (const kind of ['app', 'html']) compare(`Haiku and Sonnet, ${kind}`, plans('haiku-2.70.0', idea, kind), plans('sonnet-2.70.0', idea, kind));
    for (const m of ['haiku', 'sonnet']) compare(`${m} twice, same plan, app`, plans(`${m}-2.67.0`, idea, 'app'), plans(`${m}-2.70.0`, idea, 'app'));
  }
}
fs.rmSync(tmp, { recursive: true });
