const [root, projFile, testsFile, outFile] = process.argv.slice(2);
const { readFileSync, writeFileSync } = await import('node:fs');
const { Runtime } = await import(root + '/src/core/runtime.js');
const { itemText } = await import(root + '/src/core/sheet-text.js');
const { functionsOf } = await import(root + '/src/core/functions.js');
const { allScreensEvents } = await import(root + '/src/core/shared.js');
const project = JSON.parse(readFileSync(projFile, 'utf8'));
const screens = project.screens;

// event index: id -> where it sits
const idx = new Map();
const index = (events, where) => {
  let heading = null;
  const walk = (evs, parents, top) => {
    let prev = null;
    for (const ev of evs || []) {
      if (ev.comment != null) { if (!parents.length) heading = ev.comment; continue; }
      const conds = (ev.conds || []).map((c) => itemText('cond', c, screens)).join(ev.or ? ' or ' : ' and ');
      const t = top ?? ev;
      const topLabel = (t.conds || []).map((c) => itemText('cond', c, screens)).join(' and ') || 'Always';
      const guard = parents.length ? (ev.else ? 'otherwise (' + (prev?.condText ? 'not: ' + prev.condText : 'else') + ')' : conds) : null;
      ev.condText = conds;
      idx.set(ev.id, { where, heading, topLabel, guard, depth: parents.length });
      walk(ev.children, [...parents, ev], t);
      prev = ev;
    }
  };
  walk(events, [], null);
};
index(allScreensEvents(project), 'Every screen');
for (const s of screens) index(s.events, s.name + ' screen');
for (const f of functionsOf(project)) index(f.events, 'Function ' + f.name);

// tests
const tests = [];
let cur = null, part = null;
for (const raw of readFileSync(testsFile, 'utf8').split('\n')) {
  const l = raw.trim(); let m;
  if ((m = l.match(/^# Test (.+)/))) { cur = { name: m[1], steps: [], expect: [], start: [] }; tests.push(cur); continue; }
  if ((m = l.match(/^## (Steps|Expect|Start)/))) { part = m[1].toLowerCase(); continue; }
  if (cur && l.startsWith('- ')) cur[part].push(l.slice(2));
}

const clone = (v) => JSON.parse(JSON.stringify(v));
const show = (v) => Array.isArray(v) ? `${v.length} row${v.length === 1 ? '' : 's'}` : JSON.stringify(v);
function diff(before, after) {
  const out = [];
  for (const k of Object.keys(after)) {
    const a = before[k], b = after[k];
    if (JSON.stringify(a) === JSON.stringify(b)) continue;
    let what;
    if (Array.isArray(b)) {
      if (b.length > a.length) what = `added ${b.length - a.length} row${b.length - a.length > 1 ? 's' : ''}`;
      else if (b.length < a.length) what = b.length === 0 ? 'cleared' : `removed ${a.length - b.length} row`;
      else { const i = b.findIndex((r, j) => JSON.stringify(r) !== JSON.stringify(a[j])); const f = Object.keys(b[i]).filter((x) => JSON.stringify(b[i][x]) !== JSON.stringify(a[i][x])); what = `row ${i} ${f.map((x) => `${x}: ${JSON.stringify(a[i][x])} → ${JSON.stringify(b[i][x])}`).join(', ')}`; }
      what += ` (${show(a)} → ${show(b)})`;
    } else what = `${JSON.stringify(a)} → ${JSON.stringify(b)}`;
    out.push({ name: k, what });
  }
  return out;
}

const results = [];
for (const t of tests) {
  let fired = [];
  const noop = () => {};
  const rt = new Runtime(project, { hooks: { onEventRan: (id) => fired.push(id), synth: noop, sendToEmbed: noop, toast: noop, dialog: noop, download: noop, openLink: noop } });
  rt.start();
  const startFired = fired; fired = [];
  const steps = [];
  for (const s of t.steps) {
    const before = clone(Object.fromEntries(rt.globals)); const scrBefore = rt.screen?.name;
    fired = [];
    let m, err = null;
    const inst = (n) => { const o = rt.objects.get(n); if (!o?.instances?.length) throw new Error(`${n} isn't on the ${rt.screen?.name} screen`); return o.instances[0].id; };
    try {
      if ((m = s.match(/^Click (\w+) row (\d+)$/))) rt.itemClick(inst(m[1]), +m[2]);
      else if ((m = s.match(/^Click (\w+)$/))) rt.click(inst(m[1]));
      else if ((m = s.match(/^Type "(.*)" in (\w+)$/))) rt.typeInto(inst(m[2]), m[1]);
      else throw new Error('Unknown step');
      rt.advance(0);
    } catch (e) { err = e.message; }
    const after = clone(Object.fromEntries(rt.globals));
    const events = fired.map((id) => idx.get(id)).filter(Boolean);
    steps.push({ step: s, screen: scrBefore, goes: rt.screen?.name !== scrBefore ? rt.screen?.name : null, events, changes: diff(before, after), error: err || (rt.errors.length ? rt.errors.map((e) => e.message).join('; ') : null) });
  }
  const ctx = { picked: new Map(), loop: [], clicked: null };
  const expect = t.expect.map((e) => {
    try {
      const m = e.match(/^(.+?)\s*==\s*(.+)$/);
      const actual = rt.evalExpr(m ? m[1] : e, ctx);
      const want = m ? rt.evalExpr(m[2], ctx) : true;
      return { text: e, pass: JSON.stringify(actual) === JSON.stringify(want), actual: JSON.stringify(actual) };
    } catch (er) { return { text: e, pass: false, actual: 'error: ' + er.message }; }
  });
  results.push({ name: t.name, steps, expect, pass: expect.every((x) => x.pass) && steps.every((s) => !s.error) });
}
writeFileSync(outFile, JSON.stringify(results, null, 1));
for (const r of results) {
  console.log(`\n${r.pass ? 'PASS' : 'FAIL'}  ${r.name}`);
  for (const s of r.steps) console.log(`  ${s.step}  [${s.screen}${s.goes ? ' → ' + s.goes : ''}]  ${s.events.map((e) => e.guard ? `(${e.guard})` : e.topLabel).join(' / ')}  ${s.changes.map((c) => c.name + ': ' + c.what).join('; ')} ${s.error ? 'ERR ' + s.error : ''}`);
  for (const x of r.expect) console.log(`   ${x.pass ? '✓' : '✗'} ${x.text}${x.pass ? '' : '  (got ' + x.actual + ')'}`);
}
