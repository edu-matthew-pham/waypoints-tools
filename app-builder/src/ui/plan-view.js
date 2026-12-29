// A plan drawn before anything is built (core/app-plan.js): rough screens side by side, an arrow over the top for going on and one
// underneath for going back, and what's saved. Rough on purpose, so people talk about what's there and not how it looks.
import { h } from './dom.js';
import { planLinks, planUses } from '../core/app-plan.js';

const SVG = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs, ...kids) => { const el = document.createElementNS(SVG, tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); el.append(...kids); return el; };
const W = 190, GAP = 74, H = 300;
const same = (a, b) => a.toLowerCase() === b.toLowerCase();
const listed = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);

function rough(i, plan, go) {
  if (i.kind === 'button' || i.kind === 'tap') {
    const words = i.kind === 'tap' ? `Tap ${i.name}` : i.name;
    return i.go ? h('button', { class: 'plan-item plan-go', type: 'button', onclick: () => go(i.go) }, `${words} →`) : h('div', { class: 'plan-item plan-go' }, words);
  }
  if (i.kind === 'list') {
    const t = plan.saved.find((x) => same(x.name, i.name)), at = listed(i.note).map((c) => t?.columns.findIndex((x) => same(x, c))).filter((n) => n >= 0);
    const rows = (t?.rows || []).slice(0, 2).map((r) => (at.length ? at.map((n) => r[n]) : r).filter(Boolean));
    return (rows.length ? rows : [[i.name, i.note || t?.columns.join(', ')]]).map((r) => h('div', { class: 'plan-item' }, r[0], h('small', {}, r.slice(1).join(', '))));
  }
  return h('div', { class: 'plan-item' }, i.name, i.kind === 'choice' ? ' ▾' : '', i.kind === 'box' ? h('small', {}, 'type here') : null);
}

function drawScreens(plan) {
  const at = (n) => plan.screens.findIndex((s) => same(s.name, n));
  const links = planLinks(plan).map((l) => ({ ...l, a: at(l.from), b: at(l.to) })).filter((l) => l.a >= 0 && l.b >= 0);
  const far = (on) => Math.max(1, ...links.filter((l) => (l.b > l.a) === on).map((l) => Math.abs(l.b - l.a)));
  const top = 30 + 30 * far(true), width = plan.screens.length * (W + GAP) - GAP + 16, height = top + H + 30 + 30 * far(false), mid = (n) => n * (W + GAP) + W / 2 + 8;
  const lines = [], words = [];
  for (const l of links) {
    const on = l.b > l.a, y = on ? top : top + H, rise = (on ? -1 : 1) * (12 + 28 * Math.abs(l.b - l.a)), x1 = mid(l.a) + (on ? 22 : -22), x2 = mid(l.b) + (on ? -22 : 22), said = l.by.join(' or ');
    lines.push(svg('path', { d: `M${x1} ${y}C${x1} ${y + rise * 1.1} ${x2} ${y + rise * 1.1} ${x2} ${y + (on ? -4 : 4)}`, class: 'plan-line', 'marker-end': 'url(#plan-tip)' }));
    words.push(svg('text', { x: (x1 + x2) / 2, y: y + rise * 0.83 + (on ? -6 : 17), 'text-anchor': 'middle' }, said.length > 34 ? said.slice(0, 33) + '…' : said));
  }
  const picture = svg('svg', { width, height, 'aria-hidden': 'true' },
    svg('defs', {}, svg('marker', { id: 'plan-tip', viewBox: '0 0 8 8', refX: 6, refY: 4, markerWidth: 6, markerHeight: 6, orient: 'auto' }, svg('path', { d: 'M0 0L8 4L0 8Z', class: 'plan-tip' }))), ...lines, ...words);
  const go = (name) => cards.forEach((c, n) => { const on = same(plan.screens[n].name, name); c.classList.toggle('lit', on); if (on) { c.focus({ preventScroll: true }); c.scrollIntoView({ inline: 'center', block: 'nearest' }); } });
  const cards = plan.screens.map((s, n) => h('div', { class: 'plan-screen', role: 'group', tabindex: '-1', 'aria-label': `${s.name} screen`, 'data-ab': 'plan-screen:' + s.name, style: `left:${n * (W + GAP) + 8}px;top:${top}px;width:${W}px;height:${H}px` },
    h('strong', {}, s.name), s.items.map((i) => rough(i, plan, go))));
  const flow = h('div', { class: 'plan-flow', style: `width:${width}px;height:${height}px` }, ...cards);
  flow.prepend(picture);
  return h('div', { class: 'plan-scroll' }, flow);
}

function drawSaved(plan) {
  const line = (words, list, none) => [h('dt', {}, words), h('dd', {}, list.length ? list.map((x) => h('div', {}, x)) : none)];
  return h('div', { class: 'plan-saved' }, plan.saved.map((t) => { const u = planUses(plan, t); return h('div', {}, h('strong', {}, t.name), h('p', {}, t.columns.join(', ')),
    h('dl', {}, line('Goes in from', u.put, 'Nothing yet'), line('Shows on', u.show, 'No screen yet'), line('Taken out by', u.out, 'Nothing'))); }));
}

const drawUses = (plan) => h('div', { class: 'plan-uses' }, plan.uses.map((u) => h('div', {}, h('strong', {}, u.name), h('ol', {}, u.steps.map((s) => h('li', {}, s.text))))));

export function planView(plan, gaps) {
  if (!plan.screens.length) return h('p', { class: 'paste-bad', 'data-ab': 'plan-view' }, 'This plan has no screens yet. Ask your AI to send the whole plan again.');
  const views = { screens: drawScreens(plan), saved: drawSaved(plan), ...(plan.uses.length ? { uses: drawUses(plan) } : {}) };
  for (const k of Object.keys(views)) views[k].hidden = k !== 'screens';
  const btns = [['screens', 'Screens'], ['saved', 'What’s saved'], ...(views.uses ? [['uses', 'How people use it']] : [])].map(([id, words]) => h('button', { class: 'btn' + (id === 'screens' ? ' primary' : ''), type: 'button', 'aria-pressed': String(id === 'screens'), 'data-ab': 'plan-show:' + id, onclick: () => {
    for (const k of Object.keys(views)) views[k].hidden = k !== id;
    btns.forEach((b) => { const on = b.dataset.ab === 'plan-show:' + id; b.classList.toggle('primary', on); b.setAttribute('aria-pressed', String(on)); });
  } }, words));
  return h('div', { class: 'plan-view', 'data-ab': 'plan-view' },
    h('p', {}, h('strong', {}, `Your plan for “${plan.name}”. `), 'It’s only a sketch, so change whatever you like: ask your AI, or edit the words above and press Read it again.'),
    plan.does.length ? h('div', { class: 'plan-does', 'data-ab': 'plan-does' }, h('strong', {}, 'What it does for you'), h('ul', {}, plan.does.map((d) => h('li', {}, h('b', {}, d.name), d.how ? `: ${d.how}` : '')))) : null,
    h('div', { class: 'plan-tabs', role: 'group', 'aria-label': 'Show' }, btns), Object.values(views),
    gaps.length ? h('div', { class: 'plan-gaps', 'data-ab': 'plan-gaps' }, h('strong', {}, 'Worth sorting out first'), h('ul', {}, gaps.map((g) => h('li', {}, g))))
      : h('p', { class: 'paste-ok', 'data-ab': 'plan-ok' }, 'Every screen joins up, and everything saved has a way in. Is it what you had in mind?'));
}

// One job was asked for: whether it's in, and what comes after it
export function planPieceView(piece, { missing, later }) {
  return h('div', { class: missing.length ? 'plan-gaps' : 'plan-view', 'data-ab': 'plan-check' },
    missing.length ? [h('strong', {}, `“${piece}” isn’t right yet`), h('ul', {}, missing.map((m) => h('li', {}, m)))]
      : h('p', { class: 'paste-ok' }, `“${piece}” can be done from start to finish. Make the app, then try it yourself.`),
    later.length ? h('p', { class: 'muted', 'data-ab': 'plan-later' }, `Still to come: ${later.join(', ')}.`) : null);
}

export function planCheckView({ found, missing }) {
  const all = found.length + missing.length;
  return h('div', { class: missing.length ? 'plan-gaps' : 'plan-view', 'data-ab': 'plan-check' },
    missing.length
      ? [h('strong', {}, `${missing.length} of the ${all} things in your plan ${missing.length === 1 ? 'isn’t' : 'aren’t'} there yet`), h('ul', {}, missing.map((m) => h('li', {}, m)))]
      : h('p', { class: 'paste-ok' }, `Everything in your plan is there (${all} things).`),
    h('p', { class: 'muted' }, 'This looks for the parts, and for the answers in your plan’s steps. Try the app yourself too, with your own numbers.'));
}
