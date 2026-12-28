// A student's own behaviour tests (the Tests tab; Project doc claude/use-cases-and-dfd-proposal.md, 21 Dec 2026).
// They are saved in the app as project.tests: plain text in the same form as a lesson's ```test blocks
// (edu/behaviour-tests.js), so a test written here could go into a lesson as it is, and the use cases and data flow
// diagram can later be built from the same tests. Lesson tests stay in lesson.md: these are the student's.
import { parseTests, runTests, explain } from './behaviour-tests.js';

const EMPTY = { text: '', tests: [], errors: [], results: [], passed: 0, sketches: [] };
let cache = { key: null, value: EMPTY };

// Parse and run the app's tests, cached by the whole project (its tests included), so the Tests tab and the Events
// tab's badge share one run. { text, tests, errors: [{ line, message }], results: [{ name, pass, lines }], passed,
// sketches: [{ name, notes }] } (a sketch is a test in words only: planned, not run)
export function appTests(project) {
  const text = String(project?.tests || '');
  if (!text.trim()) return EMPTY;
  const key = JSON.stringify(project);
  if (cache.key === key) return cache.value;
  const { tests, errors, sketches } = parseTests(text); // sketches: planned in words, not run yet
  const { tests: _t, ...app } = project; // the run doesn't need the tests themselves
  const results = runTests(app, tests).map((r) => ({ name: r.name, pass: r.pass, lines: r.pass ? [] : explain(r), raw: r }));
  const value = { text, tests, errors, results, passed: results.filter((r) => r.pass).length, sketches };
  cache = { key, value };
  return value;
}

// The names a test can use, for the Tests tab's help: things to click or type into, and the app's data.
const USE = { button: 'click', input: 'type', toggle: 'switch', dropdown: 'choose', ticklist: 'tick', menu: 'choose', list: 'row', table: 'row', gallery: 'row', map: 'row', calendar: 'row', repeater: 'copy', grid: 'click' };
export function testNames(project) {
  const objects = [], seen = new Set();
  for (const s of project?.screens || []) for (const o of s.objects || []) {
    if (!USE[o.kind] || seen.has(o.name)) continue;
    seen.add(o.name);
    objects.push({ name: o.name, kind: o.kind, use: USE[o.kind], screen: s.name });
  }
  const data = (project?.variables || []).map((v) => ({ name: v.name, kind: v.table ? 'table' : Array.isArray(v.value) ? 'list' : typeof v.value === 'number' ? 'number' : 'text' }));
  const texts = [...new Set((project?.screens || []).flatMap((s) => (s.objects || []).filter((o) => o.kind === 'text').map((o) => o.name)))]; // for X shows "…"
  return { objects, data, texts };
}

// The step a test would write for an object: Click SaveButton, Type "25" in MinutesInput …
export function stepFor(o) {
  if (o.use === 'type') return `Type "25" in ${o.name}`;
  if (o.use === 'switch') return `Switch ${o.name} on`;
  if (o.use === 'choose') return `Choose "…" in ${o.name}`;
  if (o.use === 'tick') return `Tick "…" in ${o.name}`;
  if (o.use === 'row') return `Click ${o.name} row 0`;
  if (o.use === 'copy') return `Click ${o.name} copy 0`;
  return `Click ${o.name}`;
}

// A first test to change, made from the app's own names where it has them.
export function starterTest(project) {
  const { objects, data } = testNames(project);
  const input = objects.find((o) => o.use === 'type'), button = objects.find((o) => o.use === 'click' && o.kind === 'button');
  const num = data.find((d) => d.kind === 'number');
  const steps = [input && `- ${stepFor(input)}`, `- Click ${button?.name || 'SaveButton'}`].filter(Boolean);
  const expect = num ? `- ${num.name} == 25` : '- The screen shows "25"';
  return [`Test: ${button ? `Clicking ${button.name} does what it should` : 'Describe what the user does'}`, ...steps, 'Expect:', expect].join('\n');
}

// A sketch to start from: the plan in words, refined into steps and checks once the app is built (not mandated:
// a hint at what a useful sketch says)
export const SKETCH = 'Test: What the user does\nI … (what I do in the app), and then … (what I should see, or what the app should remember).';
