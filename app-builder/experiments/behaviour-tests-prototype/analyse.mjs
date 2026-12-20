const [root, ...ids] = process.argv.slice(2);
const { buildTemplate } = await import(root + '/src/templates.js');
const { itemText } = await import(root + '/src/core/sheet-text.js');
const { screenMap, linkSummary } = await import(root + '/src/core/map.js');
const { functionsOf } = await import(root + '/src/core/functions.js');
const { allScreensEvents } = await import(root + '/src/core/shared.js');
const { readFileSync, writeFileSync } = await import('node:fs');
const boxes = JSON.parse(readFileSync(new URL('./shots/boxes.json', import.meta.url), 'utf8'));

const READONLY = /^(compare|on|forEach|export|print|filterView)/;
function analyse(p) {
  const screens = p.screens;
  const dataNames = (p.variables || []).map((v) => v.name);
  const data = Object.fromEntries((p.variables || []).map((v) => [v.name, { kind: v.table ? 'table' : Array.isArray(v.value) ? 'list' : 'variable', remembered: !!v.remember, changedBy: [], readBy: [], shownBy: [] }]));
  const groups = Object.fromEntries((p.groups || []).map((g) => [g.name, g.members || []]));
  const objs = {};
  const sections = [];
  const strs = (o) => Object.entries(o).filter(([k]) => k !== 'type' && k !== 'var' && k !== 'target').flatMap(([, v]) => typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).map(String) : []);
  const namesIn = (s) => dataNames.filter((n) => new RegExp('(^|[^\\w.])' + n + '\\b').test(s.replace(/"[^"{]*"/g, '""')));
  const touchObj = (name, role, label) => { for (const n of groups[name] || [name]) { (objs[n] ??= { triggers: [], changedBy: [] })[role].push(label); } };
  const sheet = (title, events, kind) => {
    const sec = { title, kind, events: [] };
    let heading = null;
    for (const top of events || []) {
      if (top.comment != null) { heading = top.comment; sec.events.push({ heading }); continue; }
      const label = kind === 'function' ? title.replace(/^Function /, '').replace(/\(.*/, '') : (top.conds || []).map((c) => itemText('cond', c, screens)).join(top.or ? ' or ' : ' and ') || 'Always';
      const where = (kind === 'screen' ? title.replace(/^Screen /, '') + ' screen' : kind === 'all' ? 'Every screen' : 'Function') + (heading ? ' · ' + heading : '');
      const tag = JSON.stringify({ t: label, where });
      const e = { label, lines: [], changes: new Set(), reads: new Set(), calls: new Set(), goes: new Set(), says: false, checks: 0 };
      const walk = (ev, depth) => {
        const cond = [...(ev.else ? ['else'] : []), ...(ev.conds || []).map((c) => itemText('cond', c, screens))].join(' and ') || 'always';
        if (depth) e.checks++;
        e.lines.push({ depth, cond, acts: (ev.actions || []).map((a) => itemText('act', a, screens)) });
        for (const c of ev.conds || []) {
          if (c.target && /^on/.test(c.type)) touchObj(c.target, 'triggers', label);
          if (c.var) e.reads.add(c.var); if (c.table) e.reads.add(c.table);
          for (const s of strs(c)) namesIn(s).forEach((n) => e.reads.add(n));
        }
        for (const a of ev.actions || []) {
          if (a.var && !READONLY.test(a.type)) e.changes.add(a.var);
          if (a.table && /^(table|list)/.test(a.type)) e.changes.add(a.table);
          if (a.table && READONLY.test(a.type)) e.reads.add(a.table);
          if (a.list && !READONLY.test(a.type)) e.changes.add(a.list);
          if (a.fn) e.calls.add(a.fn);
          if (a.type === 'goToScreen') e.goes.add(screens.find((s) => s.id === a.screen)?.name ?? a.screen);
          if (/toast|ask|message/i.test(a.type)) e.says = true;
          if (a.target && !/^on/.test(a.type)) touchObj(a.target, 'changedBy', label);
          for (const s of strs(a)) namesIn(s).forEach((n) => e.reads.add(n));
        }
        for (const ch of ev.children || []) walk(ch, depth + 1);
      };
      walk(top, 0);
      for (const n of e.changes) data[n]?.changedBy.push(tag);
      for (const n of e.reads) if (!e.changes.has(n)) data[n]?.readBy.push(tag);
      sec.events.push({ ...e, heading, changes: [...e.changes].filter((n) => data[n]), reads: [...e.reads].filter((n) => data[n] && !e.changes.has(n)), calls: [...e.calls], goes: [...e.goes] });
    }
    if (sec.events.length) sections.push(sec);
  };
  if (allScreensEvents(p).length) sheet('All screens', allScreensEvents(p), 'all');
  for (const s of screens) sheet('Screen ' + s.name, s.events, 'screen');
  for (const f of functionsOf(p)) sheet(`Function ${f.name}(${f.params.join(', ')})`, f.events, 'function');
  for (const s of screens) for (const o of s.objects) { const src = o.instances[0]?.source; if (src && data[src]) data[src].shownBy.push(o.name); if (src) (objs[o.name] ??= { triggers: [], changedBy: [] }).shows = src; }
  for (const d of Object.values(data)) { d.changedBy = [...new Set(d.changedBy)].map((x) => JSON.parse(x)); d.readBy = [...new Set(d.readBy)].map((x) => JSON.parse(x)); }
  for (const o of Object.values(objs)) { o.triggers = [...new Set(o.triggers)]; o.changedBy = [...new Set(o.changedBy)]; }
  const m = screenMap(p);
  const names = Object.fromEntries(m.screens.map((s) => [s.id, s.name]));
  const links = m.links.map((l) => ({ from: names[l.from], to: names[l.to], why: linkSummary(l), shared: l.labels.every((x) => /all screens/.test(x)) }));
  return { name: p.name, sections, data, objs, screens: m.screens.map((s) => ({ name: s.name, first: s.first, depth: s.depth })), links, shot: boxes[p.__id] };
}
const out = {};
for (const id of ids) { const p = id==='canteen' ? JSON.parse(readFileSync('/home/claude/scratch/canteen.json','utf8')) : buildTemplate(id); p.__id = id; out[id] = analyse(p); }
writeFileSync('/home/claude/scratch/analysis.json', JSON.stringify(out));
for (const [id, a] of Object.entries(out)) console.log(id, a.sections.length, Object.keys(a.data).length, Object.keys(a.objs).length, a.links.length, a.links.filter(l=>l.shared).length);
console.log(JSON.stringify(out['loan-tracker'].data.Loans), JSON.stringify(out['loan-tracker'].objs.ReturnAllBtn));
console.log(JSON.stringify(out['story-guide'].links));
