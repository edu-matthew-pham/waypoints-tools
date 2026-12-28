// Use cases and a data flow diagram (DFD) from a student's own tests (Project doc claude/use-cases-and-dfd-proposal.md,
// decisions 21 Dec 2026). Both come from the tests, not from reading the events:
// - a use case is a test: its name, the user's steps, the starting state and the result it expects;
// - the DFD is what actually happened while the tests ran (behaviour-tests.js records, for each top-level event that
//   ran, what started it, what it read and what it wrote). A flow on the diagram really happens; parts of the app that
//   no test uses aren't on it, and are listed under it, which is the point: more tests, a fuller diagram.
// Notation: Yourdon/DeMarco, as in school courses (VCAA's sample DFD): the user is a rectangle, each event a circle,
// each variable, list or table a data store, arrows labelled with the data (a store's arrows carry the store's own
// data, so they go unlabelled; reads and writes of one store are one two-headed arrow). Mermaid has no open-ended
// store box, so the Spec draws stores as cylinders.
import { appTests } from './app-tests.js';
import { eventLabels, show } from './behaviour-tests.js';

// objects whose values come from the user: reading them is data from the user
const USER_KINDS = new Set(['input', 'toggle', 'dropdown', 'ticklist', 'slider', 'drawing', 'photo', 'recorder', 'piano']);
const OP_WORDS = { click: 'clicks', row: 'clicks a row of', type: 'types into', switch: 'switches', choose: 'chooses in', tick: 'ticks in', press: 'presses', sends: 'sends from' };

// "when SaveButton is clicked" → "SaveButton clicked"; "always" → "every tick"
// an event's path ("when A > when B > else"): split only where a sub-event starts, not at a > comparison
const segments = (label) => String(label || '').split(/ > (?=when |else|always)/);
export function processName(label) {
  const first = segments(label)[0];
  if (first === 'always') return 'every tick';
  const parts = first.split(/ (and|or) /).filter((x, i) => i % 2 === 0)
    .map((c) => c.replace(/^when /, '').replace(/^(not )?(Variable|Compare) /, '$1').replace(/ is clicked$/, ' clicked').replace(/ is pressed$/, ' pressed'))
    .filter((c) => !/^Trigger once while true$/i.test(c));
  const joins = first.match(/ (and|or) /g) || [];
  return parts.map((c, i) => (i ? (joins[i - 1] || ' and ') : '') + c).join('') || 'every tick';
}
const prop = (k) => { const [o, p] = k.split('.'); return { o, p }; };
const PROP_WORDS = { text: 'text', play: 'sound', picture: 'picture', visible: 'shown/hidden', value: 'value', on: 'on/off', disabled: 'enabled/disabled', enabled: 'enabled/disabled' };

// { processes: [{ id, name }], stores: [name], flows: [{ from, to, labels: [..] }], untested: [label] }
// from/to: 'user', 'p:<event id>' or 's:<store name>'
export function dataFlow(project, run = appTests(project)) {
  const kinds = new Map();
  for (const s of project.screens || []) for (const o of s.objects || []) kinds.set(o.name, o.kind);
  const vars = new Set((project.variables || []).map((v) => v.name));
  const procs = new Map(), stores = new Set(), flows = new Map();
  const flow = (from, to, label) => {
    const k = from + '>' + to;
    if (!flows.has(k)) flows.set(k, { from, to, labels: [] });
    if (label && !flows.get(k).labels.includes(label)) flows.get(k).labels.push(label);
  };
  for (const r of run.results) for (const f of r.raw?.flow || []) {
    const p = 'p:' + f.id;
    if (!procs.has(f.id)) procs.set(f.id, { id: f.id, name: processName(f.label) });
    for (const via of f.from) {
      const [op, target] = via.split(':');
      if (op === 'type' || op === 'switch' || op === 'choose' || op === 'tick') continue; // the value goes in through what the event reads
      flow('user', p, `${OP_WORDS[op] || op} ${target}`.trim());
    }
    for (const k of f.reads) {
      if (vars.has(k)) { stores.add(k); flow('s:' + k, p, k); continue; }
      const { o, p: pr } = prop(k);
      if (pr && USER_KINDS.has(kinds.get(o))) flow('user', p, `${o} ${PROP_WORDS[pr] || pr}`);
    }
    for (const k of f.writes) {
      if (vars.has(k)) { stores.add(k); flow(p, 's:' + k, k); continue; }
      const { o, p: pr } = prop(k);
      if (pr && kinds.has(o)) flow(p, 'user', `${o} ${PROP_WORDS[pr] || pr}`);
    }
  }
  // top-level events no test ran
  const roots = new Map();
  const labels = eventLabels(project, roots);
  const untested = [...roots].filter(([id, root]) => id === root && !procs.has(id)).map(([id]) => processName(labels.get(id)));
  // a store no event writes is a fixed value (like Goal = 8), not a data store: leave it off
  const written = new Set([...flows.values()].filter((f) => f.to.startsWith('s:')).map((f) => f.to));
  const kept = [...flows.values()].filter((f) => !f.from.startsWith('s:') || written.has(f.from));
  return { processes: [...procs.values()], stores: [...stores].filter((x) => written.has('s:' + x)), flows: kept, untested: [...new Set(untested)] };
}

const esc = (s) => String(s ?? '').replace(/"/g, "'").replace(/[\r\n]+/g, ' ').trim();
// The level-1 DFD as a Mermaid flowchart (Yourdon/DeMarco shapes, stores as cylinders)
export function dataFlowMermaid(model) {
  if (!model.processes.length) return '';
  const id = new Map([['user', 'U']]);
  model.processes.forEach((p, i) => id.set('p:' + p.id, 'P' + (i + 1)));
  model.stores.forEach((s, i) => id.set('s:' + s, 'D' + (i + 1)));
  // The user is drawn twice, as textbooks allow for an external entity: data in on the left, what the app shows on
  // the right, so the arrows back to the user don't cross the whole diagram.
  const out = model.flows.some((f) => f.to === 'user');
  const lines = ['flowchart LR', '  U["User"]'];
  model.processes.forEach((p, i) => lines.push(`  P${i + 1}(("${esc(p.name)}"))`));
  model.stores.forEach((s, i) => lines.push(`  D${i + 1}[("${esc(s)}")]`));
  if (out) lines.push('  U2["User"]');
  // A store's arrows go unlabelled (the store is named), and read-and-write is one two-headed arrow, to keep it readable
  const has = new Set(model.flows.map((f) => f.from + '>' + f.to));
  for (const f of model.flows) {
    const a = id.get(f.from), b = f.to === 'user' ? 'U2' : id.get(f.to);
    if (!a || !b) continue;
    const store = f.from.startsWith('s:') || f.to.startsWith('s:');
    if (store && f.to.startsWith('s:') && has.has(f.to + '>' + f.from)) continue; // drawn once, from the store's side
    if (store) lines.push(has.has(f.to + '>' + f.from) ? `  ${a} <--> ${b}` : `  ${a} --> ${b}`);
    else lines.push(f.labels.length ? `  ${a} -->|"${esc(f.labels.join(', '))}"| ${b}` : `  ${a} --> ${b}`);
  }
  return lines.join('\n');
}

// ---------- use cases: a step flow and a test table for each (decided 21 Dec 2026) ----------
// Each use case is one test. Its visual is a step flow of one real run (user input → event → data and what's shown,
// step by step), with the test data marked; its table is the same steps, then expected against actual. With a Test
// data table, every row is run: rows that go the same way share a flow, and a row that goes another way gets its own,
// with the steps where the paths differ highlighted.

// "minutes == 0" reads as "minutes is 0"
const plain = (t) => t.replace(/\s*==\s*/, ' is ').replace(/\s*!=\s*/, ' is not ');
const value = (v) => (v === true ? 'yes' : v === false ? 'no' : show(v));
const pathName = (label) => segments(label).map((seg) => {
  const m = seg.match(/^else \(not (.*)\)$/); // else (not when Glasses < Goal) → else (not Glasses < Goal)
  return m ? `else (not ${processName(m[1])})` : processName(seg);
}).join(' › ');
const cell = (t) => String(t).replace(/\|/g, '\\|').replace(/\n/g, ' ');

// A step as the user did it, the test data marked: bold in a table, "(test data)" in a diagram
function inputOf(step, row, mark) {
  if (!row) return step.text;
  return String(step.given).replace(/\{(\w+)\}/g, (all, k) => (k in row ? mark(row[k]) : all));
}
// The steps of a run, ready to show: typing that runs no event joins the step after it, and the test's own
// changes (Do:) are the starting state, not a step.
export function stepRows(result) {
  const rows = [];
  let pending = [];
  for (const s of result.steps) {
    if (s.op === 'do') continue;
    const quiet = !s.ran.length && !s.data.length && !s.shown.length && !s.played.length && !s.goes && !s.error;
    if (quiet && (s.op === 'type' || s.op === 'switch' || s.op === 'choose' || s.op === 'tick')) { pending.push(s); continue; }
    rows.push({
      steps: [...pending, s],
      process: s.ran.length ? s.ran.map(pathName) : s.data.length || s.shown.length || s.played.length ? ['every tick'] : [],
      data: s.data.map((d) => `${d.name} ${value(d.from)} → ${value(d.to)}`),
      output: [...s.shown.map((d) => `${d.name}: ${value(d.to)}`), ...s.played.map((n) => `${n} plays`), ...(s.goes ? [`goes to ${s.goes}`] : [])],
      error: s.error,
    });
    pending = [];
  }
  if (pending.length) rows.push({ steps: pending, process: [], data: [], output: [], error: null });
  return rows;
}
const words = (st, row, mark, lower = false) => st.steps.map((s) => { const w = inputOf(s, row, mark); return lower ? w[0].toLowerCase() + w.slice(1) : w; }).join(', then ');
const pathKey = (r) => stepRows(r).map((x) => x.process.join('+') + (x.error ? '!' : '')).join(' | ');

// The step flow of one run, as a Mermaid flowchart. differs: step indexes where this path differs from another.
export function stepFlowMermaid(result, { differs = new Set() } = {}) {
  const rows = stepRows(result);
  const lines = [`flowchart ${rows.length > 2 ? 'TB' : 'LR'}`];
  const mark = (v) => `${v} (test data)`;
  const diff = [], bad = [];
  rows.forEach((x, i) => {
    const n = i + 1;
    lines.push(`  I${n}["User: ${esc(words(x, result.row, mark, true))}"]`);
    const proc = x.process.length ? x.process.join(', ') : 'no event ran';
    lines.push(`  P${n}(("${esc(proc)}"))`, `  I${n} --> P${n}`);
    if (!x.process.length) bad.push(`P${n}`);
    if (differs.has(i)) diff.push(`P${n}`);
    if (x.data.length) { lines.push(`  D${n}[("${esc(x.data.join(', '))}")]`, `  P${n} --> D${n}`); if (differs.has(i)) diff.push(`D${n}`); }
    if (x.output.length) { lines.push(`  O${n}[/"${esc(x.output.join(', '))}"/]`, `  P${n} --> O${n}`); if (differs.has(i)) diff.push(`O${n}`); }
    if (x.error) { lines.push(`  E${n}["✗ ${esc(x.error)}"]`, `  P${n} --> E${n}`); bad.push(`E${n}`); }
    if (i < rows.length - 1) lines.push(`  P${n} -.-> I${n + 1}`);
  });
  const fails = result.expect.filter((e) => !e.pass);
  if (fails.length && rows.length) {
    lines.push(`  X["${esc(fails.map((e) => '✗ ' + e.message).join(' · '))}"]`, `  P${rows.length} -.-> X`);
    bad.push('X');
  }
  if (result.error) { lines.push(`  X0["✗ ${esc(result.error)}"]`); bad.push('X0'); }
  if (diff.length) lines.push('  classDef differs fill:#fff3c4,stroke:#b7791f,stroke-width:2px', `  class ${diff.join(',')} differs`);
  if (bad.length) lines.push('  classDef bad fill:#fdecea,stroke:#c0392b,stroke-width:2px', `  class ${bad.join(',')} bad`);
  return lines.join('\n');
}

function stepTable(result) {
  const out = ['| Step | Input | Process (event) | Data | Output |', '|---|---|---|---|---|'];
  stepRows(result).forEach((x, i) => out.push(`| ${i + 1} | ${cell(words(x, result.row, (v) => `**${v}**`))} | ${cell(x.process.join(', ') || 'no event ran')} | ${cell(x.data.join(', ') || '—')} | ${cell([...x.output, ...(x.error ? ['✗ ' + x.error] : [])].join(', ') || '—')} |`));
  return out;
}
function expectTable(result) {
  const out = ['| Expected | Actual | |', '|---|---|---|'];
  for (const e of result.expect) out.push(`| ${cell(plain(e.text))} | ${cell(e.pass ? value(e.actual) : e.message)} | ${e.pass ? '✓' : '✗'} |`);
  if (result.error) out.push(`| (the test ran) | ${cell(result.error)} | ✗ |`);
  return out;
}
const failNote = (r) => (r.pass ? '✓' : '✗ ' + (r.error || r.steps.find((s) => s.error)?.error || r.expect.find((e) => !e.pass)?.message || ''));

// Markdown for the Spec: "Use Cases" and "Data Flow", or nothing when the app has no tests
export function testSpecLines(project) {
  const run = appTests(project);
  if (!run.tests.length && !run.sketches.length) return [];
  const out = ['', '## Use Cases', '', '_From the app\'s tests. Each test is a use case: what the user does, what happens, and whether that is what should happen._'];
  const groups = [];
  run.tests.forEach((t, i) => {
    const g = t.group ?? t.name;
    let grp = groups.find((x) => x.name === g && (t.group ? x.data : !x.data && x.results.length === 0));
    if (!grp) groups.push(grp = { name: g, test: t, data: !!t.group, results: [] });
    grp.results.push(run.results[i].raw);
  });
  groups.forEach((g, n) => {
    const t = g.test, first = g.results[0];
    const before = t.steps.filter((s) => s.op === 'do').map((s) => s.text.replace(/^do:\s*/i, ''));
    const reopen = t.steps.some((s) => s.op === 'reopen');
    out.push('', `### ${n + 1}. ${g.name}`, '', ...(t.notes?.length ? [`- **Plan:** ${t.notes.join(' ')}`] : []), '- **Actor:** User',
      `- **Starting state:** the app opens fresh${before.length ? `, then: ${before.join('; ')}` : ''}${reopen ? ' (the user closes and reopens it partway: what it remembers matters)' : ''}`);
    if (g.data) {
      const cols = first.columns || Object.keys(first.row || {});
      out.push('', '**Test data** (each row is a run of this test; **bold** values in the steps are test data):', '',
        `| ${cols.map(cell).join(' | ')} | Result |`, `|${cols.map(() => '---|').join('')}---|`,
        ...g.results.map((r) => `| ${cols.map((c) => cell(r.row?.[c] ?? '')).join(' | ')} | ${cell(failNote(r))} |`));
    }
    // rows that went the same way share a flow
    const paths = [];
    for (const r of g.results) { const k = pathKey(r); let p = paths.find((x) => x.key === k); if (!p) paths.push(p = { key: k, results: [] }); p.results.push(r); }
    const sigs = paths.map((p) => stepRows(p.results[0]).map((x) => x.process.join('+') + '|' + x.data.map((d) => d.split(' ')[0]).join('+') + '|' + x.output.map((o) => o.split(':')[0]).join('+') + (x.error ? '!' : '')));
    paths.forEach((p, k) => {
      const r = p.results[0];
      const differs = new Set(paths.length > 1 ? sigs[k].map((sig, i) => (sigs.some((o) => o[i] !== sig) ? i : -1)).filter((i) => i >= 0) : []);
      if (paths.length > 1) out.push('', `#### Path ${k + 1}: ${p.results.map((x) => Object.entries(x.row || {}).map(([c, v]) => `${c} ${v}`).join(', ')).join('; ')}`, '', '_Highlighted: where this path differs from the other path' + (paths.length > 2 ? 's' : '') + '._');
      out.push('', '```mermaid', stepFlowMermaid(r, { differs }), '```', '', ...stepTable(r), '', ...expectTable(r));
    });
  });
  run.sketches.forEach((k, i) => out.push('', `### ${groups.length + i + 1}. ${k.name} (planned)`, '', ...(k.notes.length ? [`- **Plan:** ${k.notes.join(' ')}`] : []), '- _Not runnable yet: no steps or expected results._'));
  const model = dataFlow(project, run);
  out.push('', '## Data Flow', '');
  if (!model.processes.length) out.push('_No event ran while the tests ran, so there is no data flow to draw yet._');
  else {
    out.push('_The whole app, drawn from what happened when the tests ran (Yourdon/DeMarco: the user is a rectangle, drawn twice, data in on the left and out on the right; each event a circle; each variable, list or table that changes a data store). A part of the app no test uses isn\'t on it._',
      '', '```mermaid', dataFlowMermaid(model), '```');
  }
  if (model.untested.length) out.push('', '**Not in any test yet:**', ...model.untested.map((u) => `- ${u}`));
  return out;
}

// One test, ready for the Tests tab's own views (the layers: table and step flow, concrete; the Map's Data view,
// abstract). rows: [{ input: [{ text, data }], process, data, output, error }] (data: a test-data value), expect:
// [{ expected, actual, pass }], events: the ids of the top-level events it ran (to pick them out on the DFD).
export function testLayers(result) {
  const parts = (x) => {
    const marked = words(x, result.row, (v) => `\u0001${v}\u0002`);
    return marked.split(/(\u0001[^\u0002]*\u0002)/).filter(Boolean).map((t) => (t[0] === '\u0001' ? { text: t.slice(1, -1), data: true } : { text: t, data: false }));
  };
  return {
    rows: stepRows(result).map((x) => ({ input: parts(x), process: x.process, data: x.data, output: x.output, error: x.error })),
    expect: [...result.expect.map((e) => ({ expected: plain(e.text), actual: e.pass ? value(e.actual) : e.message, pass: e.pass })), ...(result.error ? [{ expected: '(the test ran)', actual: result.error, pass: false }] : [])],
    events: (result.flow || []).map((f) => f.id),
  };
}
