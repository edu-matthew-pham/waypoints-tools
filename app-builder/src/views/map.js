// Map tab: every screen as a small picture, with arrows for the ways between them.
// Read-only for links: arrows come only from "Go to screen" actions in the events (core/map.js), so the map
// can never disagree with the app. Click a screen to open it; Add screen makes a new, empty one.
// A tool, not a method: it shows what exists, whether a class plans screens first or builds one at a time.
// Data (2.8.0): the same tab can show the app's data flow diagram instead, drawn from its tests (views/data-flow-view.js).
import { h } from '../ui/dom.js';
import { Stage } from '../ui/stage.js';
import { screenItems } from '../ui/screen-items.js';
import { screenMap, mapProblems, menuSays, linkSummary } from '../core/map.js';
import { sizeOf } from '../core/project.js';
import { addScreen } from '../panels/side.js';
import { S, hooks } from '../state.js';
import { readPlan, checkPlan } from '../core/app-plan.js';
import { planJobs } from '../edu/plan-howto.js';
import { openAiCreateDialog } from '../ui/ai-create-dialog.js';
import { drawDataFlow } from './data-flow-view.js';

const SVG = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}, ...kids) => {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  el.append(...kids);
  return el;
};
const THUMB_W = 180, THUMB_H = 150;
const short = (s, n = 22) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

export function initMap(root) {
  const bar = h('div', { class: 'map-bar' });
  const board = h('div', { class: 'map-board' });
  const arrows = svg('svg', { class: 'map-arrows', 'aria-hidden': 'true' });
  const labels = svg('svg', { class: 'map-arrows map-labels', 'aria-hidden': 'true' });
  root.append(bar, board);
  let active = false, map = null;
  // S.mapMode: 'screens' | 'data' (the Tests tab's "In the whole app" opens Data, with S.dfdFocus: that test's events)
  const dataBoard = h('div', { class: 'map-data', 'data-ab': 'map-data', hidden: true });
  root.append(dataBoard);
  const modeBtns = h('div', { class: 'map-mode', role: 'group', 'aria-label': 'Show' },
    ...[['screens', 'Screens'], ['data', 'Data']].map(([m, label]) => h('button', { class: 'btn', type: 'button', 'data-ab': 'map-mode:' + m, onclick: () => { S.mapMode = m; S.dfdFocus = null; render(); } }, label)));
  const cards = new Map(); // screen id -> card element
  const colOf = new Map(); // screen id -> which column it is drawn in

  const open = (id) => { S.screenId = id; S.selId = null; hooks.setTab('design'); };
  // Pressing on a screen can finish a rename in the side panel, which redraws the map under the pointer,
  // so a plain click would be lost: remember which screen was pressed and open it when the press ends there.
  let pressed = null;
  board.addEventListener('pointerdown', (e) => { pressed = e.button === 0 ? e.target.closest('.map-thumb')?.dataset.id : null; });
  board.addEventListener('pointerup', (e) => {
    const id = e.target.closest('.map-thumb')?.dataset.id;
    if (id && id === pressed) open(id);
    pressed = null;
  });

  function thumb(sc) {
    const size = sizeOf(S.project);
    const host = h('div', { class: 'stage-host map-thumb-stage', inert: true, 'aria-hidden': 'true' }); // a picture: its boxes and buttons aren't for using
    const stage = new Stage(host, { design: true });
    stage.setSize(size);
    stage.sync(screenItems(S.project, sc));
    const s = Math.min(THUMB_W / size.w, THUMB_H / size.h);
    stage.el.style.transform = `scale(${s})`;
    host.style.width = size.w * s + 'px';
    host.style.height = size.h * s + 'px';
    return host;
  }

  function card(info, sc) {
    const nameOf = (id) => S.project.screens.find((x) => x.id === id)?.name ?? '?';
    const flags = [
      info.first ? h('span', { class: 'map-flag start', title: 'The app starts here (the first screen in the list)' }, 'Start') : null,
      !info.reachable && info.deadEnd ? h('span', { class: 'map-flag warn', title: 'No Go to screen action leads here, and nothing here goes to another screen' }, 'Not linked yet')
        : !info.reachable ? h('span', { class: 'map-flag warn', title: 'No chain of Go to screen actions leads here from the start screen' }, 'Can’t be reached') : null,
      info.deadEnd && info.reachable ? h('span', { class: 'map-flag warn', title: 'Nothing on this screen goes to another screen' }, 'No way out') : null,
      info.broken.length ? h('span', { class: 'map-flag warn', title: 'A Go to screen action points at a screen that was deleted' }, 'Goes to a deleted screen') : null,
    ];
    const ways = info.links.filter((l) => l.to !== info.id);
    const el = h('div', { class: 'map-card' + (info.reachable ? '' : ' unreached') + (sc.id === S.screenId ? ' current' : ''), 'data-ab': 'map-card:' + sc.name },
      h('div', { class: 'map-card-head' }, h('strong', {}, sc.name), ...flags),
      h('button', { class: 'map-thumb', type: 'button', 'data-id': sc.id, 'data-ab': 'map-open:' + sc.name, title: 'Open ' + sc.name, 'aria-label': 'Open ' + sc.name }, thumb(sc)),
      ways.length
        ? h('ul', { class: 'map-ways' }, ways.map((l) => h('li', {}, '→ ', h('strong', {}, nameOf(l.to)), h('span', { class: 'muted' }, ' \u00b7 ' + l.label))))
        : h('p', { class: 'muted small map-ways' }, map.menus.some((m) => m.on.includes(info.id)) ? 'Uses the menu.' : 'Doesn’t go anywhere yet.'));
    el.querySelector('.map-thumb').addEventListener('click', (e) => { if (e.detail === 0) open(sc.id); }); // keyboard; pointers below
    return el;
  }

  function renderData() {
    board.hidden = true; dataBoard.hidden = false;
    const focus = S.dfdFocus;
    const { svg, model } = drawDataFlow(S.project, { focus: focus ? new Set(focus.events) : null });
    const none = !model.processes.length;
    bar.replaceChildren(
      h('p', { class: 'hint' }, 'How data moves in your app: what the user puts in, which events use it, the data they keep, and what they show. It is drawn from what happened when your tests ran, so it grows as you add tests.'),
      h('div', { class: 'map-tools' }, modeBtns,
        h('span', { class: 'muted' }, 'User = a rectangle, each event a circle, each variable, list or table that changes a data store. Dashed: no test runs that event yet.')),
      focus ? h('p', { class: 'map-focus', 'data-ab': 'dfd-focus' }, 'Picked out: what the test ', h('strong', {}, focus.name), ' runs. ',
        h('button', { class: 'btn', type: 'button', 'data-ab': 'dfd-focus-clear', onclick: () => { S.dfdFocus = null; render(); } }, 'Show all'),
        ' ', h('button', { class: 'btn', type: 'button', 'data-ab': 'dfd-focus-back', onclick: () => hooks.setTab('tests') }, '← Back to the test')) : '');
    dataBoard.replaceChildren(none
      ? h('div', { class: 'tests-empty' }, h('p', {}, h('strong', {}, 'No data flow yet.'), ' It is drawn from your tests: write or record one in the Tests tab, and come back.'),
        h('button', { class: 'btn', type: 'button', 'data-ab': 'map-data-tests', onclick: () => hooks.setTab('tests') }, 'Open Tests'))
      : svg);
  }

  // An app made from a plan (core/app-plan.js) that doesn't do everything in it yet: what's next
  function planNext() {
    if (!S.project.plan || S.locked || !(S.rf?.level >= 4)) return '';
    const plan = readPlan(S.project.plan), check = checkPlan(plan, S.project), { found, missing } = check, { jobs, next, rest } = planJobs(plan, S.project, check);
    if (!missing.length && !next) return '';
    const left = [...jobs.filter((j) => !j.done).map((j) => j.name), ...rest], list = h('ul', { hidden: true }, jobs.filter((j) => j.done).map((j) => h('li', {}, `✓ ${j.name}`)), left.map((m) => h('li', {}, m)));
    return h('div', { class: 'map-plan', 'data-ab': 'map-plan' },
      h('p', {}, ...(found.some((f) => /: (saves to|removes from) /.test(f)) ? [h('strong', {}, 'Some of your plan isn’t there yet. '), next ? `Try what’s there. When you’re happy with it, the next part is “${next}”.` : 'Your AI can add the rest.']
        : [h('strong', {}, 'These screens came from your plan. '), 'Press Run to try moving around, and change anything you like. ', jobs.length > 1 ? 'Then add the logic one part at a time: your AI adds a part, you try it, then you do the next.' : 'Next comes the logic: saving, removing and adding things up.'])),
      h('button', { class: 'btn primary', type: 'button', 'data-ab': 'map-plan-logic', onclick: () => openAiCreateDialog({ project: S.project, mode: 'logic', notify: hooks.notify, onMake: hooks.madeApp }) }, next && jobs.length > 1 ? `Next: ${next}` : 'Add the logic with my AI'),
      S.project.howto ? h('button', { class: 'btn', type: 'button', 'data-ab': 'map-plan-watch', title: 'Watch the steps from your plan play on these screens', onclick: () => hooks.setTab('howto') }, 'Watch it being used') : null,
      h('button', { class: 'btn', type: 'button', 'data-ab': 'map-plan-left', 'aria-expanded': 'false', onclick: (e) => { list.hidden = !list.hidden; e.currentTarget.setAttribute('aria-expanded', String(!list.hidden)); } }, `What’s left (${left.length})`),
      h('button', { class: 'btn', type: 'button', 'data-ab': 'map-plan-done', title: 'Stop checking this app against its plan', onclick: () => { delete S.project.plan; hooks.commit(); render(); } }, 'Forget the plan'), list);
  }

  function render() {
    if (!active) return;
    for (const b of modeBtns.children) b.setAttribute('aria-pressed', String(b.dataset.ab === 'map-mode:' + (S.mapMode || 'screens')));
    if (S.mapMode === 'data') { renderData(); return; }
    board.hidden = false; dataBoard.hidden = true;
    map = screenMap(S.project);
    const problems = mapProblems(map);
    const one = map.screens.length === 1;
    bar.replaceChildren(
      planNext(),
      h('p', { class: 'hint' }, 'Every screen in your app. The arrows come from your events: each Go to screen action makes one. Click a screen to open it.'),
      h('div', { class: 'map-tools' }, modeBtns,
        h('button', { class: 'btn', type: 'button', 'data-ab': 'map-add-screen', title: 'Add a new, empty screen. You can name it now and fill it in later.', onclick: () => addScreen() }, '+ Add screen'),
        h('span', { class: 'muted' }, one ? 'Only one screen so far.'
          : problems.length ? '' : 'Every screen can be reached, and each one has a way out.')),
      ...menuSays(map).map((t) => h('p', { class: 'hint', 'data-ab': 'map-menu' }, t)),
      problems.length ? h('ul', { class: 'map-problems' }, problems.map((p) => h('li', {}, p))) : '');

    // columns: how many steps from the start screen; screens nothing leads to go last
    const cols = [];
    for (const info of map.screens) {
      const c = info.reachable ? info.depth : 'none';
      let col = cols.find((x) => x.key === c);
      if (!col) cols.push(col = { key: c, items: [] });
      col.items.push(info);
    }
    cols.sort((a, b) => (a.key === 'none') - (b.key === 'none') || a.key - b.key);
    cards.clear();
    colOf.clear();
    cols.forEach((col, i) => col.items.forEach((info) => colOf.set(info.id, i)));
    board.replaceChildren(arrows, labels, ...cols.map((col) => h('div', { class: 'map-col' + (col.key === 'none' ? ' none' : '') },
      col.key === 'none' ? h('div', { class: 'map-col-head' }, 'Not reached from Start') : null,
      col.items.map((info) => {
        const el = card(info, S.project.screens.find((s) => s.id === info.id));
        cards.set(info.id, el);
        return el;
      }))));
    requestAnimationFrame(draw);
  }

  // where the line from the middle of box r towards (x, y) leaves the box
  const edge = (r, x, y) => {
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2, dx = x - cx, dy = y - cy;
    const t = Math.min(dx ? r.w / 2 / Math.abs(dx) : Infinity, dy ? r.h / 2 / Math.abs(dy) : Infinity, 1);
    return [cx + dx * t, cy + dy * t];
  };

  function draw() {
    if (!active || !map || S.mapMode === 'data') return;
    const base = board.getBoundingClientRect();
    arrows.setAttribute('width', board.scrollWidth);
    arrows.setAttribute('height', board.scrollHeight);
    const box = (id) => {
      const r = cards.get(id)?.getBoundingClientRect();
      return r && { x: r.left - base.left + board.scrollLeft, y: r.top - base.top + board.scrollTop, w: r.width, h: r.height };
    };
    const kids = [svg('defs', {}, svg('marker', { id: 'map-head', viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '7', markerHeight: '7', orient: 'auto-start-reverse' },
      svg('path', { d: 'M0,0 L10,5 L0,10 z', class: 'map-head' })))];
    let lane = 0;
    const texts = [];
    // lowest card in the columns from i to j, so a route underneath clears them
    const bottomOf = (i, j) => Math.max(...[...cards.keys()].filter((id) => colOf.get(id) >= Math.min(i, j) && colOf.get(id) <= Math.max(i, j)).map((id) => { const r = box(id); return r.y + r.h; }));
    for (const l of map.links) {
      const a = box(l.from), b = box(l.to);
      if (!a || !b) continue;
      // one label as it reads, or "6 ways" over "4 clicks, 1 timer, 1 condition"; every event is listed on the card
      const summary = linkSummary(l);
      const [head, tail] = l.labels.length > 1 ? summary.split(': ') : [summary];
      const g = (d) => svg('g', { class: 'map-link', 'data-from': l.from, 'data-to': l.to },
        svg('title', {}, l.labels.join('\n')),
        svg('path', { d, 'marker-end': 'url(#map-head)' }));
      // labels go in a layer above the cards, so a long one may overlap a card's edge rather than hide behind it
      const label = (x, y, lines) => svg('text', { class: 'map-label', x, y: y - (lines.length - 1) * 7, 'text-anchor': 'middle', 'dominant-baseline': 'middle' },
        svg('title', {}, l.labels.join('\n')),
        ...lines.map((t, i) => svg('tspan', { x, dy: i ? 14 : 0 }, t)));
      if (Math.abs(colOf.get(l.from) - colOf.get(l.to)) > 1) {
        // would pass behind the screens in between: go down under all of them, across, and back up
        const low = bottomOf(colOf.get(l.from), colOf.get(l.to)) + 26 + lane++ * 22;
        const sx = a.x + a.w / 2 + 12, ex = b.x + b.w / 2 - 12;
        kids.push(g(`M${sx},${a.y + a.h} C${sx},${low} ${sx},${low} ${(sx + ex) / 2},${low} S${ex},${low} ${ex},${b.y + b.h}`));
        texts.push(label((sx + ex) / 2, low - 9, [summary])); // room for the whole label down here
        continue;
      }
      const ax = a.x + a.w / 2, ay = a.y + a.h / 2, bx = b.x + b.w / 2, by = b.y + b.h / 2;
      const len = Math.hypot(bx - ax, by - ay) || 1;
      // bend to one side, so A → B and B → A are two separate curves
      const bend = Math.min(60, 20 + len * 0.12);
      const cx = (ax + bx) / 2 + ((by - ay) / len) * bend, cy = (ay + by) / 2 - ((bx - ax) / len) * bend;
      const [sx, sy] = edge(a, cx, cy), [ex, ey] = edge(b, cx, cy);
      const mx = 0.25 * sx + 0.5 * cx + 0.25 * ex, my = 0.25 * sy + 0.5 * cy + 0.25 * ey;
      kids.push(g(`M${sx},${sy} Q${cx},${cy} ${ex},${ey}`));
      texts.push(label(mx, my, tail ? [head, tail] : [short(head)]));
    }
    arrows.replaceChildren(...kids);
    labels.setAttribute('width', board.scrollWidth);
    labels.setAttribute('height', board.scrollHeight);
    labels.replaceChildren(...texts);
  }
  new ResizeObserver(() => requestAnimationFrame(draw)).observe(board);

  return {
    render,
    activate() { active = true; render(); },
    deactivate() { active = false; },
  };
}
