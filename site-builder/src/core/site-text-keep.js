// A site's text, changed and read back, is made of new parts. This matches them with the parts of the site that's open, so the ones
// that are still there keep their ids, and anything a line can't show exactly (a new line in a paragraph) stays as it was.
// Order: the same parts in the same order; then what's left between them, by kind; then parts moved somewhere else. No DOM.
import { isShared } from './tree.js';
import { oneLine, partLines } from './site-text.js';

const inOrder = (a, b, same) => { // the longest run of pairs that are the same, in order
  const n = a.length, m = b.length, best = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1)), out = [];
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) best[i][j] = same(a[i], b[j]) ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1]);
  for (let i = 0, j = 0; i < n && j < m;) if (same(a[i], b[j])) out.push([i++, j++]); else if (best[i + 1][j] >= best[i][j + 1]) i++; else j++;
  return out;
};
const tight = (v) => (typeof v === 'string' ? oneLine(v) : v);

export function keepFrom(base, project) {
  const owns = new Map(), wholes = new Map(), kept = new Set(), found = new Set();
  const own = (n, p) => { if (!owns.has(n)) owns.set(n, partLines(n, p, 0, true).join('\n')); return owns.get(n); };
  const whole = (n, p) => { if (!wholes.has(n)) wholes.set(n, own(n, p) + (n.children || []).map((c) => '\n>' + whole(c, p).replaceAll('\n', '\n>')).join('')); return wholes.get(n); };
  const same = (a, b) => whole(a, base) === whole(b, project);
  function keep(old, now) { // this part, not what's in it
    kept.add(old.id); found.add(now); now.id = old.id;
    if (own(old, base) === own(now, project)) { // but how big an app is only shows straight on the page
      const { size, keep: stay } = now.props; now.props = structuredClone(old.props); if (now.type === 'app') for (const [k, v] of [['size', size], ['keep', stay]]) if (v) now.props[k] = v; else if (now.top && now.props[k]) delete now.props[k];
    }
    else for (const [k, v] of Object.entries(now.props)) if (typeof v === 'string' && v === tight(old.props[k])) now.props[k] = old.props[k];
  }
  const keepAll = (old, now) => { keep(old, now); (now.children || []).forEach((c, i) => keepAll(old.children[i], c)); };
  function match(olds, nows) {
    const pairs = inOrder(olds, nows, same);
    pairs.forEach(([i, j]) => keepAll(olds[i], nows[j]));
    let from = [0, 0];
    for (const [i, j] of [...pairs, [olds.length, nows.length]]) {
      const left = olds.slice(from[0], i), right = nows.slice(from[1], j);
      const take = (fits) => { for (const now of [...right]) { const at = left.findIndex((old) => old.type === now.type && fits(old, now)); if (at < 0) continue; const [old] = left.splice(at, 1); right.splice(right.indexOf(now), 1); keep(old, now); match(old.children || [], now.children || []); } };
      take((old, now) => own(old, base) === own(now, project)); take((old, now) => !!now.props.anchor && old.props.anchor === now.props.anchor);
      take(() => left.length === right.length || !left.some((o) => nows.some((n) => same(o, n))));
      from = [i + 1, j + 1];
    }
  }
  const under = (list) => list.flatMap((n) => [n, ...under(n.children || [])]);

  // Pages first: by name and file, by file, by name, and what's left in order
  const pages = new Map(), olds = [...base.pages], nows = [...project.pages];
  const pair = (fits) => { for (const now of [...nows]) { const at = olds.findIndex((old) => fits(old, now)); if (at < 0) continue; pages.set(now, olds.splice(at, 1)[0]); nows.splice(nows.indexOf(now), 1); } };
  pair((a, b) => a.file === b.file && a.name === b.name); pair((a, b) => a.name === b.name); pair((a, b) => a.file === b.file); if (olds.length === nows.length) pair(() => true);
  const mine = (p) => p.children.filter((n) => !isShared(n));
  for (const p of project.pages) for (const n of mine(p)) Object.defineProperty(n, 'top', { value: true, configurable: true }); // (not saved)
  for (const [now, old] of pages) {
    now.id = old.id;
    for (const k of ['name', 'title']) if (now[k] === tight(old[k])) now[k] = old[k];
    match(mine(old), mine(now));
  }
  for (const k of ['navbar', 'footer']) if (base[k] && project[k]) match([base[k]], [project[k]]);
  if (project.name === tight(base.name)) project.name = base.name;

  // Moved to another page, or in or out of something
  const lost = under([...base.pages.flatMap(mine), base.navbar, base.footer].filter(Boolean)).filter((n) => !kept.has(n.id));
  for (const now of under([...project.pages.flatMap(mine), project.navbar, project.footer].filter(Boolean))) {
    if (found.has(now)) continue;
    const old = lost.find((o) => !kept.has(o.id) && o.type === now.type && same(o, now)) || lost.find((o) => !kept.has(o.id) && o.type === now.type && now.props.anchor && o.props.anchor === now.props.anchor);
    if (!old) continue;
    if (same(old, now) && !under(old.children || []).some((c) => kept.has(c.id)) && !under(now.children || []).some((c) => found.has(c))) keepAll(old, now); else keep(old, now);
  }
}
// An event that still says the same is the same event, with the names Behaviour kept for it
export function keepEvents(base, project) {
  const says = (row) => JSON.stringify({ ...row, id: 0 }, (k, v) => (k === 'name' ? undefined : v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));
  for (const p of project.pages) {
    const olds = [...(base.pages.find((o) => o.id === p.id)?.events || [])];
    p.events = p.events?.map((row) => { const at = olds.findIndex((o) => says(o) === says(row)); return at < 0 ? row : structuredClone(olds.splice(at, 1)[0]); });
    if (!p.events) delete p.events;
  }
}
