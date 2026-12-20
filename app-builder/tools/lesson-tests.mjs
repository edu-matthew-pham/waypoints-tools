#!/usr/bin/env node
// Lesson behaviour tests checker (issue log 26). For every ```test block in an App Builder lesson, with no browser:
//   1. every test passes on the step's solution app (teacher.yml solutions:, else app.json#sol-<step>);
//   2. at least one test of each step fails on the step's starter app, so the tests really check this step's work
//      (others may pass there: they guard what must keep working, like counting below the cap);
//   3. every test reads (no unknown steps) and belongs to a real step or task.
// Exit 1 on any failure.
//
//   node tools/lesson-tests.mjs --content ../../waypoints-tutorials/content [filter]
//   add --coverage to also list open steps with a code check and no tests yet
//   add --why to print what happened for each failing run
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import yaml from 'js-yaml';
import { parseLesson, region } from '../src/edu/tutorial.js';
import { lessonTests, runTest, explain } from '../src/edu/behaviour-tests.js';

const args = process.argv.slice(2);
const content = args.includes('--content') ? args[args.indexOf('--content') + 1] : null;
const coverage = args.includes('--coverage');
const why = args.includes('--why');
const filter = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--content')[0] || '';
if (!content) { console.log('Usage: node tools/lesson-tests.mjs --content <waypoints-tutorials/content> [filter] [--coverage] [--why]'); process.exit(2); }

const lessonsIn = (dir) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  if (statSync(p).isDirectory()) return lessonsIn(p);
  return f === 'lesson.md' ? [p] : [];
});

let fails = 0, checked = 0, open = 0, tested = 0;
const fail = (m) => { fails++; console.log('  ✗ ' + m); };

for (const file of lessonsIn(content).sort()) {
  const raw = readFileSync(file, 'utf8');
  if (!/playground: appbuilder/.test(raw)) continue;
  const slug = relative(content, dirname(file));
  if (filter && !slug.includes(filter)) continue;
  let lesson;
  try { lesson = parseLesson(raw); } catch { continue; } // no guided build steps
  const dir = dirname(file);
  let solutions = {};
  try { solutions = yaml.load(readFileSync(join(dir, 'teacher.yml'), 'utf8'))?.solutions || {}; } catch { /* none */ }
  const load = (ref) => {
    const [f, name] = String(ref).split('#');
    const p = join(dir, f);
    if (!existsSync(p)) throw new Error(`${ref}: no file`);
    return JSON.parse(region(readFileSync(p, 'utf8'), name));
  };
  const blocks = lessonTests(raw);
  const byKey = new Map(blocks.map((b) => [b.key, b]));
  if (coverage) for (const s of lesson.steps) {
    if (s.guide !== 'open' || !s.check) continue;
    open++;
    if (byKey.has(s.key)) tested++;
    else console.log(`  · ${slug} ${s.key} (${s.title}): no tests yet`);
  }
  if (!blocks.length) continue;
  console.log(slug);
  for (const b of blocks) {
    const step = lesson.steps.find((s) => s.key === b.key);
    if (!step) { fail(`${b.key}: tests sit in a section that isn't an App Builder build step`); continue; }
    for (const e of b.errors) fail(`${b.key}: ${e.message}`);
    const solRef = solutions[b.key] || 'app.json#sol-' + b.key.replace('#', '-');
    let sol, start;
    try { sol = load(solRef); } catch (e) { fail(`${b.key}: solution ${solRef}: ${e.message}`); continue; }
    try { start = load(step.start); } catch (e) { fail(`${b.key}: starter ${step.start}: ${e.message}`); continue; }
    let failsOnStart = 0;
    for (const t of b.tests) {
      checked++;
      const onSol = runTest(sol, t);
      const onStart = runTest(start, t);
      const label = `${b.key} "${t.name}"`;
      if (!onStart.pass) failsOnStart++;
      if (!onSol.pass) { fail(`${label} fails on the solution (${solRef})`); if (why) for (const l of explain(onSol)) console.log('      ' + l); }
      else console.log(`  ✓ ${label}${onStart.pass ? ' (passes on the starter too: a guard)' : ''}`);
    }
    if (b.tests.length && !failsOnStart) fail(`${b.key}: every test passes on the starter (${step.start}), so they don't check this step`);
  }
}
if (coverage) console.log(`\nOpen steps with a code check: ${open}, with tests: ${tested}`);
console.log(`\n${checked} tests, ${fails} problems`);
process.exit(fails ? 1 : 0);
