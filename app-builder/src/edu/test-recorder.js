// Recording a test by playing the app (the Tests tab's ● Record; Project doc claude/use-cases-and-dfd-proposal.md,
// step 3). What the student does becomes the test's steps, written in the same words a typed test uses; at Stop, what
// changed is offered as Expect lines, and the student ticks the ones that *should* happen (a recording only says what
// did happen: a bug can be recorded too, so the choosing is the student's).
import { parseTests, runTest } from './behaviour-tests.js';

// A step for something the user did in the running app, or { skip } with why it can't be a step yet.
// rt: the running app; what: click | row | change | key; inst: the runtime instance.
export function stepFor(rt, what, inst, value) {
  if (!inst) return null;
  const name = inst.object;
  const copies = name ? rt.instancesOf(name) : [];
  if (what === 'click') return copies.length > 1 ? `Click ${name} copy ${copies.indexOf(inst)}` : `Click ${name}`;
  if (what === 'row') return `Click ${name} row ${value}`;
  if (what === 'key') return value === ' ' ? 'Press Space' : /^\S+$/.test(value) ? `Press ${value}` : null;
  if (what === 'change') {
    if (inst.kind === 'input') return String(value).includes('"') ? { skip: 'text with " in it' } : `Type "${value}" in ${name}`;
    if (inst.kind === 'table') {
      const { edit, find } = value || {}, words = edit ? edit.text : find;
      if (words === undefined) return { skip: `the order of ${name}` };
      if (String(words).includes('"')) return { skip: 'text with " in it' };
      const at = edit && (Number.isInteger(edit.row) ? edit.row : rt.viewItems(inst).indexOf(edit.row));
      return edit ? `Type "${words}" in ${name} row ${at} ${edit.field}` : `Type "${words}" in ${name}`;
    }
    if (inst.kind === 'toggle') return `Switch ${name} ${value ? 'on' : 'off'}`;
    if (inst.kind === 'dropdown' && value === '') return { skip: `emptying ${name}` };
    if (inst.kind === 'dropdown' || inst.kind === 'menu') return `Choose "${value}" in ${name}`;
    if (inst.kind === 'ticklist') return `${value.on ? 'Tick' : 'Untick'} "${value.option}" in ${name}`;
    return { skip: `${inst.kind} ${name}` }; // sliders, drawing, photos, recorders: not a test step yet
  }
  return null;
}

// Listen to a running app and report each thing the user does as a step (the Tests tab's Record, and a how-to's Use the
// app once). onStep(line, inst); onSkip(what) for something no step can say yet.
export function listenForSteps(rt, { onStep, onSkip = () => {} }) {
  const down = new Set();
  const note = (line, inst) => { if (!line) return; if (typeof line === 'object') onSkip(line.skip); else onStep(line, inst); };
  const wrap = (name, before) => { const orig = rt[name].bind(rt); rt[name] = (...a) => { try { before(...a); } catch { /* recording never breaks the app */ } return orig(...a); }; };
  wrap('click', (id) => note(stepFor(rt, 'click', rt.byId.get(id)), rt.byId.get(id)));
  wrap('itemClick', (id, i) => note(stepFor(rt, 'row', rt.byId.get(id), i), rt.byId.get(id)));
  wrap('userChange', (id, v) => note(stepFor(rt, 'change', rt.byId.get(id), v), rt.byId.get(id)));
  wrap('gridClick', (id) => onSkip(`a grid click on ${rt.byId.get(id)?.object}`));
  wrap('key', (k, isDown) => { if (!isDown) { down.delete(k); return; } if (down.has(k)) return; down.add(k); note(stepFor(rt, 'key', { object: '' }, k), null); });
}

// Add a step to the list as a person would write it: typing again in the same box keeps only the last text, and
// clicking the same thing again counts up (Click AddButton 3 times).
export function addStep(steps, line) {
  if (typeof line !== 'string') return steps;
  const last = steps[steps.length - 1];
  const typed = (l) => l?.match(/^(Type|Choose) ".*" in (\w+)$/);
  if (last && typed(line) && typed(last) && typed(line)[2] === typed(last)[2] && typed(line)[1] === typed(last)[1]) { steps[steps.length - 1] = line; return steps; }
  const times = last?.match(/^Click (\w+)(?: (\d+) times)?$/);
  if (times && line === `Click ${times[1]}`) { steps[steps.length - 1] = `Click ${times[1]} ${(+times[2] || 1) + 1} times`; return steps; }
  steps.push(line);
  return steps;
}

const literal = (v) => (typeof v === 'number' ? String(v) : typeof v === 'boolean' ? String(v) : typeof v === 'string' && !v.includes('"') ? JSON.stringify(v) : null);

// Replay the recorded steps from a fresh start, as the test will, and offer what changed as Expect lines:
// { lines: [{ text, what }], error, start } — data first, then what's shown, the screen and sounds.
export function expectChoices(project, steps) {
  const { tests, errors } = parseTests(['Test: recorded', ...steps.map((s) => '- ' + s), 'Expect:', '- 1 == 1'].join('\n'));
  if (errors.length || !tests.length) return { lines: [], error: errors[0]?.message || 'Nothing recorded' };
  const r = runTest(project, tests[0]);
  const data = new Map(), shown = new Map(), played = new Map();
  let screen = null;
  for (const s of r.steps) {
    for (const d of s.data) { const first = data.get(d.name)?.from; data.set(d.name, { from: first === undefined ? d.from : first, to: d.to }); }
    for (const d of s.shown) shown.set(d.name, d.to);
    for (const n of s.played || []) played.set(n, (played.get(n) || 0) + 1);
    if (s.goes) screen = s.goes;
  }
  const lines = [];
  for (const [name, { to }] of data) { // changed at some step: offer its value at the end (back to 0 after Reset too)
    if (Array.isArray(to)) lines.push({ text: `count(${name}) == ${to.length}`, what: 'data' });
    else if (literal(to) !== null) lines.push({ text: `${name} == ${literal(to)}`, what: 'data' });
  }
  for (const [name, text] of shown) if (typeof text === 'string' && text.trim() && !text.includes('"')) lines.push({ text: `${name} shows "${text}"`, what: 'shown' }); // which text shows it
  if (screen) lines.push({ text: `The screen is ${screen}`, what: 'screen' });
  for (const [n, c] of played) lines.push({ text: `${n} played ${c} ${c === 1 ? 'time' : 'times'}`, what: 'sound' });
  const error = r.error || r.steps.find((s) => s.error)?.error || null;
  return { lines: [...new Map(lines.map((l) => [l.text, l])).values()], error };
}

// The finished test, as text for the Tests box
export function recordedTest(name, steps, expect) {
  return [`Test: ${name.trim() || 'My test'}`, ...steps.map((s) => '- ' + s), 'Expect:', ...expect.map((e) => '- ' + e)].join('\n');
}

// Refine a sketch: its steps and Expect lines go under its words (which stay, as the plan). text: the Tests box;
// line: the sketch's Test: line (from 1). Returns the new text.
export function refineSketch(text, line, steps, expect) {
  const lines = String(text).split('\n');
  let end = line; // the line after the sketch's last line
  while (end < lines.length && !/^\s*(?:#\s*)?Test:?\s+/i.test(lines[end])) end++;
  while (end > line && !lines[end - 1].trim()) end--; // before the blank lines that part it from the next test
  lines.splice(end, 0, ...steps.map((s) => '- ' + s), 'Expect:', ...expect.map((e) => '- ' + e));
  return lines.join('\n');
}
