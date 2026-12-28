#!/usr/bin/env node
// Draft behaviour tests for open App Builder steps that have none yet (issue log 26, decision 5). For each step it
// pokes the app the way a student would (types into the boxes, clicks what the step's events listen to, switches
// toggles, waits), on the step's starter and on its solution, and keeps the pokes whose results differ: those are what
// the step adds. Each becomes a draft test whose Expect lines are what the solution does that the starter doesn't.
//
// Drafts are a start, not tests to publish: they test what the solution happens to do, wording included. Read each
// one, keep the behaviour the step asks for, and swap exact wording for the part that matters ("The screen shows "8 of 8""
// not the whole sentence). Every draft passes on the solution and fails on the starter, by how it is made.
//
//   node tools/draft-tests.mjs --content ../../waypoints-tutorials/content [filter] [--out drafts.md]
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import yaml from 'js-yaml';
import { parseLesson, region } from '../src/edu/tutorial.js';
import { lessonTests, parseTests, runTest, isDark } from '../src/edu/behaviour-tests.js';
import { triggerOf } from '../src/core/runtime.js';
import { CONDITIONS } from '../src/core/catalog.js';
import { allScreensEvents } from '../src/core/shared.js';

const args = process.argv.slice(2);
const content = args.includes('--content') ? args[args.indexOf('--content') + 1] : null;
const out = args.includes('--out') ? args[args.indexOf('--out') + 1] : null;
const filter = args.filter((a, i) => !a.startsWith('--') && !['--content', '--out'].includes(args[i - 1]))[0] || '';
if (!content) { console.log('Usage: node tools/draft-tests.mjs --content <waypoints-tutorials/content> [filter] [--out file.md]'); process.exit(2); }

const lessonsIn = (dir) => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? lessonsIn(p) : f === 'lesson.md' ? [p] : []; });
const allEvents = (p) => [...allScreensEvents(p), ...(p.screens || []).flatMap((s) => s.events || [])];
const startScreen = (p) => p.screens?.[0];

// What a student can do: the objects the solution's events listen to (clicked, an item clicked, switched), on any
// screen; a poke on another screen only works in a pair after one that goes there (stateAfter drops the rest)
const LISTISH = new Set(['list', 'table', 'repeater', 'gallery', 'grid']);
function pokesOf(p) {
  const objs = new Map((p.screens || []).flatMap((sc) => sc.objects || []).map((o) => [o.name, o]));
  const pokes = [];
  for (const ev of allEvents(p)) {
    const c = triggerOf(ev);
    const t = c && CONDITIONS[c.type]?.trigger;
    const o = c && objs.get(c.target);
    if (!o) continue;
    if (t === 'itemClicked' || (t === 'clicked' && LISTISH.has(o.kind))) pokes.push(`Click ${o.name} row 0`);
    else if (t === 'clicked') {
      const copies = o.instances?.length || 1;
      for (let i = 0; i < Math.min(copies, 2); i++) pokes.push(copies > 1 ? `Click ${o.name} copy ${i}` : `Click ${o.name}`);
    } else if (t === 'changed' && o.kind === 'toggle') pokes.push(`Switch ${o.name} on`);
  }
  return [...new Set(pokes)].slice(0, 8);
}
// What to type into each box: a number where the app reads it as one, else a value from the app's tables
function typing(p) {
  const text = JSON.stringify(p);
  const tableWord = (() => {
    for (const v of Object.values(p.vars || {})) if (Array.isArray(v?.rows)) for (const r of v.rows) for (const x of Object.values(r)) if (typeof x === 'string' && x) return x;
    for (const v of p.variables || []) if (Array.isArray(v.rows)) for (const r of v.rows) for (const x of Object.values(r)) if (typeof x === 'string' && x) return x;
    return 'Test';
  })();
  return (startScreen(p)?.objects || []).filter((o) => o.kind === 'input').map((o) => {
    const own = o.instances?.[0]?.text; // the box's own example text ("Fri", "9") is what a student would try first
    const asNumber = new RegExp(`(int|float|number|num)\\(\\s*${o.name}\\.text`).test(text);
    return `Type "${own ? own : asNumber ? 30 : tableWord}" in ${o.name}`;
  });
}

// The app as a test leaves it: variables, visible texts, the screen, the sounds played
function stateAfter(p, steps) {
  const t = parseTests(`Test: probe\n${steps.map((s) => '- ' + s).join('\n')}\nExpect:\n- 1 == 1`).tests[0];
  let st = null;
  const r = runTest(p, t, {
    inspect: (rt, plays) => {
      st = {
        vars: Object.fromEntries([...rt.globals].map(([k, v]) => [k, structuredClone(v)])),
        texts: rt.allInstances.filter((i) => i.kind !== 'input' && rt.isEffectivelyVisible(i) && typeof i.props?.text === 'string' && i.props.text.trim()).map((i) => i.props.text),
        screen: rt.screen?.name, plays: { ...plays }, background: rt.background || null,
      };
    },
  });
  return r.error || r.steps.some((s) => s.error) ? null : st;
}
const lit = (v) => (typeof v === 'string' ? JSON.stringify(v) : String(v));
function expectsFor(sol, start) {
  const ex = [];
  const moved = sol.screen !== start?.screen;
  if (moved) ex.push(`The screen is ${sol.screen}`); // then the texts are just the new screen's own: left out
  for (const [k, v] of Object.entries(sol.vars)) {
    if (JSON.stringify(v) === JSON.stringify(start?.vars[k])) continue;
    if (Array.isArray(v)) ex.push(`count(${k}) == ${v.length}`);
    else if (v !== null && typeof v === 'object') continue;
    else ex.push(`${k} == ${lit(v)}`);
  }
  if (!moved) for (const t of new Set(sol.texts)) if (!start?.texts.includes(t)) ex.push(`The screen shows ${JSON.stringify(t)}`);
  for (const [k, n] of Object.entries(sol.plays)) if (n !== (start?.plays[k] || 0)) ex.push(`${k} played ${n} ${n === 1 ? 'time' : 'times'}`);
  const dark = (bg) => !!bg && isDark(bg);
  if (dark(sol.background) !== dark(start?.background)) ex.push(`The background is ${dark(sol.background) ? 'dark' : 'light'}`);
  return ex;
}
let lines = [`# Draft behaviour tests (${new Date().toISOString().slice(0, 10)})`, '', 'Drafted from each step\'s starter and solution apps by tools/draft-tests.mjs. Read before using: keep what the step asks for, cut wording the step leaves to the student, and add one test on changed data (Do:) for data steps.', ''];
let drafted = 0, skipped = 0;
for (const file of lessonsIn(content).sort()) {
  const raw = readFileSync(file, 'utf8');
  if (!/playground: appbuilder/.test(raw)) continue;
  const slug = relative(content, dirname(file));
  if (filter && !slug.includes(filter)) continue;
  let lesson; try { lesson = parseLesson(raw); } catch { continue; }
  const dir = dirname(file);
  let solutions = {}; try { solutions = yaml.load(readFileSync(join(dir, 'teacher.yml'), 'utf8'))?.solutions || {}; } catch { /* none */ }
  const load = (ref) => { const [f, n] = String(ref).split('#'); const p = join(dir, f); return existsSync(p) ? JSON.parse(region(readFileSync(p, 'utf8'), n)) : null; };
  const have = new Set(lessonTests(raw).map((b) => b.key));
  const steps = lesson.steps.filter((s) => s.guide === 'open' && s.check && !have.has(s.key));
  if (!steps.length) continue;
  lines.push(`## ${slug}`, '');
  for (const s of steps) {
    const solRef = solutions[s.key] || 'app.json#sol-' + s.key.replace('#', '-');
    let sol, start;
    try { sol = load(solRef); start = load(s.start); } catch { /* below */ }
    if (!sol || !start) { lines.push(`### ${s.key} ${s.title}`, '', `No draft: can't load ${!sol ? solRef : s.start}.`, ''); skipped++; continue; }
    const type = typing(sol), pokes = pokesOf(sol);
    const tries = [[]];
    for (const pk of pokes) { tries.push([...type, pk]); tries.push([...type, pk.replace(/^Click (\w+)$/, 'Click $1 3 times')]); }
    for (const a of pokes) for (const b of pokes) if (a !== b) tries.push([...type, a, b]); // add then remove, go then come back
    tries.push([...type, 'Wait 3 seconds']);
    // three in a row (go there, do it, come back) when there aren't too many to try
    if (pokes.length <= 6) for (const a of pokes) for (const b of pokes) for (const c of pokes) if (a !== b && b !== c) tries.push([...type, a, b, c]);
    const tests = [], seen = new Set(), seenLines = new Set();
    for (const steps2 of tries) {
      const a = stateAfter(sol, steps2);
      if (!a) continue;
      const b = stateAfter(start, steps2); // null: the starter can't do these steps (an object it doesn't have yet)
      // what the solution does that the starter doesn't; where the starter can't even do the steps, what the steps
      // themselves change in the solution (the test fails on the starter anyway: its object isn't there)
      const ex = b ? expectsFor(a, b) : expectsFor(a, stateAfter(sol, steps2.slice(0, -1))); // what the last step did
      if (!ex.length) continue;
      const sig = ex.join('|');
      if (seen.has(sig) || ex.every((x) => seenLines.has(x))) continue; // nothing new to check
      seen.add(sig); ex.forEach((x) => seenLines.add(x));
      const name = steps2.length ? steps2.filter((x) => !x.startsWith('Type')).join(', then ') : 'When the app opens';
      tests.push(`Test: ${name}\n${steps2.map((x) => '- ' + x).join('\n')}${steps2.length ? '\n' : ''}Expect:\n${ex.slice(0, 6).map((x) => '- ' + x).join('\n')}`);
    }
    lines.push(`### ${s.key} ${s.title}`, '', `Check: ${s.check.text}`, '');
    if (!tests.length) { lines.push('No draft: nothing a click, a switch, typing or waiting does differs from the starter. Keep the text rule, or write a test by hand.', ''); skipped++; continue; }
    lines.push('```test', tests.slice(0, 4).join('\n\n'), '```', '');
    drafted++;
  }
}
lines.push('', `Drafted ${drafted} step(s); ${skipped} with no draft.`);
if (out) { writeFileSync(out, lines.join('\n')); console.log(`Wrote ${out}: drafted ${drafted} step(s); ${skipped} with no draft.`); } else console.log(lines.join('\n'));
