// The Map tab's Data view: the app's data flow diagram (DFD), drawn by App Builder itself from what happened while
// the app's tests ran (edu/data-flow.js), so it grows as tests are added. Its own layout keeps arrows from crossing:
//   the User on the left (one tall box: data in above each arrow pair, what's shown below), the events as circles in
//   the middle, the data stores on the right, ordered by the events that use them.
// Yourdon/DeMarco shapes, as the Spec: rectangle, circles, open-ended store boxes; labelled arrows from and to the
// user, a store's arrows unlabelled (two-headed for read and write). Events no test ran are dashed and grey.
import { dataFlow } from '../edu/data-flow.js';

const SVG = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  n.append(...kids);
  return n;
};
const R = 52, ROW = 150, STORE_H = 40, STORE_W = 150, USER_W = 90;
const X_USER = 20, X_PROC = 330, X_STORE = 560;

// Positions for the model: processes top to bottom in the order they first ran; untested events after them; stores
// each at the average height of the events that use them (then spread so they don't overlap). Exported for tests.
export function layoutDataFlow(model) {
  const procs = [...model.processes.map((p) => ({ ...p, tested: true })), ...model.untested.map((name, i) => ({ id: 'untested:' + i, name, tested: false }))];
  procs.forEach((p, i) => { p.x = X_PROC; p.y = 70 + i * ROW; });
  const yOf = new Map(procs.map((p) => ['p:' + p.id, p.y]));
  const stores = model.stores.map((name) => {
    const ys = model.flows.filter((f) => f.from === 's:' + name || f.to === 's:' + name).map((f) => yOf.get(f.from.startsWith('p:') ? f.from : f.to)).filter((y) => y !== undefined);
    return { name, y: ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : 70 };
  }).sort((a, b) => a.y - b.y);
  for (let i = 1; i < stores.length; i++) stores[i].y = Math.max(stores[i].y, stores[i - 1].y + STORE_H + 30);
  stores.forEach((s) => { s.x = X_STORE; });
  const bottom = Math.max(70 + Math.max(procs.length - 1, 0) * ROW + R, ...stores.map((s) => s.y + STORE_H / 2)) + 30;
  return { procs, stores, height: Math.max(bottom, 160), width: X_STORE + STORE_W + 20, user: { x: X_USER, y: 20, w: USER_W, h: bottom - 40 } };
}

// Words that fit in a circle: up to 3 lines of about 13 characters
function wrap(text, width = 13, lines = 3) {
  const out = [];
  let cur = '';
  for (const w of String(text).split(/\s+/)) {
    if ((cur + ' ' + w).trim().length > width && cur) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim();
  }
  if (cur) out.push(cur);
  return out.length > lines ? [...out.slice(0, lines - 1), out.slice(lines - 1).join(' ').slice(0, width - 1) + '…'] : out;
}
const textLines = (x, y, lines, attrs = {}) => el('text', { x, y: y - ((lines.length - 1) * 15) / 2, 'text-anchor': 'middle', 'dominant-baseline': 'middle', ...attrs },
  ...lines.map((t, i) => el('tspan', { x, dy: i ? 15 : 0 }, t)));

// focus: the ids of the events one test ran: those and their arrows stay, the rest fade (from the Tests tab)
export function drawDataFlow(project, { focus = null } = {}) {
  const model = dataFlow(project);
  const dim = (id) => (focus && !focus.has(id) ? ' faded' : '');
  const L = layoutDataFlow(model);
  const svg = el('svg', { class: 'dfd', width: L.width, height: L.height, viewBox: `0 0 ${L.width} ${L.height}`, role: 'img', 'aria-label': 'Data flow diagram drawn from your tests' },
    el('defs', {},
      el('marker', { id: 'dfd-head', viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '7', markerHeight: '7', orient: 'auto-start-reverse' }, el('path', { d: 'M0,0 L10,5 L0,10 z', class: 'dfd-headmark' }))));
  const U = L.user;
  svg.append(el('g', { class: 'dfd-user', 'data-ab': 'dfd-user' }, el('rect', { x: U.x, y: U.y, width: U.w, height: U.h, rx: 4 }), textLines(U.x + U.w / 2, U.y + U.h / 2, ['User'])));
  const arrow = (d, cls, label, lx, ly, anchor = 'middle', key = '') => el('g', { class: 'dfd-flow ' + cls, 'data-ab': key },
    el('path', { d, 'marker-end': 'url(#dfd-head)', ...(cls.includes('both') ? { 'marker-start': 'url(#dfd-head)' } : {}) }),
    ...(label ? [el('text', { x: lx, y: ly, 'text-anchor': anchor, class: 'dfd-label' }, el('title', {}, label), label.length > 34 ? label.slice(0, 33) + '…' : label)] : []));
  const flowsFor = (p) => model.flows.filter((f) => f.from === 'p:' + p.id || f.to === 'p:' + p.id);
  for (const p of L.procs) {
    const flows = flowsFor(p);
    const inn = flows.find((f) => f.from === 'user'), out = flows.find((f) => f.to === 'user');
    const ux = U.x + U.w, px = p.x - R;
    if (inn) svg.append(arrow(`M${ux},${p.y - 12} L${px + 2},${p.y - 12}`, 'in' + dim(p.id), inn.labels.join(', '), (ux + px) / 2, p.y - 20, 'middle', 'dfd-in:' + p.name));
    if (out) svg.append(arrow(`M${px + 2},${p.y + 12} L${ux},${p.y + 12}`, 'out' + dim(p.id), out.labels.join(', '), (ux + px) / 2, p.y + 30, 'middle', 'dfd-out:' + p.name));
  }
  for (const s of L.stores) {
    for (const p of L.procs) {
      const reads = model.flows.some((f) => f.from === 's:' + s.name && f.to === 'p:' + p.id), writes = model.flows.some((f) => f.from === 'p:' + p.id && f.to === 's:' + s.name);
      if (!reads && !writes) continue;
      const len = Math.hypot(s.x - p.x, s.y - p.y), sx = p.x + ((s.x - p.x) / len) * R, sy = p.y + ((s.y - p.y) / len) * R;
      const d = writes ? `M${sx},${sy} L${s.x - 2},${s.y}` : `M${s.x - 2},${s.y} L${sx},${sy}`;
      svg.append(arrow(d, (reads && writes ? 'store both' : 'store') + dim(p.id), '', 0, 0, 'middle', `dfd-store:${p.name}:${s.name}`));
    }
  }
  for (const p of L.procs) {
    svg.append(el('g', { class: 'dfd-proc' + (p.tested ? '' : ' untested') + dim(p.id), 'data-ab': 'dfd-proc:' + p.name },
      el('title', {}, p.tested ? p.name : `${p.name}: no test runs this event yet`),
      el('circle', { cx: p.x, cy: p.y, r: R }), textLines(p.x, p.y, wrap(p.name))));
  }
  for (const s of L.stores) {
    const top = s.y - STORE_H / 2;
    svg.append(el('g', { class: 'dfd-store', 'data-ab': 'dfd-store:' + s.name },
      el('rect', { x: s.x, y: top, width: STORE_W, height: STORE_H, class: 'dfd-store-fill' }),
      el('path', { d: `M${s.x + STORE_W},${top} L${s.x},${top} L${s.x},${top + STORE_H} L${s.x + STORE_W},${top + STORE_H}` }),
      textLines(s.x + STORE_W / 2, s.y, [s.name])));
  }
  return { svg, model };
}
