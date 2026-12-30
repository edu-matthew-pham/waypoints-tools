// What just happened, under the preview in the Events tab: one recording (edu/history.js) shown as a list or as a
// trace table. The same moment has the same number, and is open or closed, in both.
import { h } from './dom.js';
import { traceTable, historyText, checkWords, say } from '../edu/history.js';
import { copyText } from './event-text-view.js';
import { S } from '../state.js';

const MARK = { check: '', data: '✎', worked: '=', gave: '↩', went: '→', did: '•', none: '○', problem: '⚠', screen: '▫', same: '•' };

export function historyView(history, { notify, onOpen }) {
  let as = 'list', due = 0;
  const open = new Map(); // moment number -> open? (the newest is open until something else happens)
  const fold = new Set(); // moments showing what changed on the screen
  const isOpen = (m) => open.get(m.n) ?? (as === 'list' && m === history.moments.at(-1));
  const toggle = (m) => { open.set(m.n, !isOpen(m)); draw(true); };
  const body = h('div', { class: 'past-body' });
  const seg = (id, label) => h('button', { class: 'seg', type: 'button', 'data-ab': 'past:' + id, onclick: () => { as = id; draw(true); } }, label);
  const segs = [seg('list', 'List'), seg('table', 'Trace table')];
  const copy = h('button', { class: 'btn', type: 'button', 'data-ab': 'past-copy', title: 'Copy this as words, to paste into your AI chat with what you expected instead',
    onclick: async () => notify((await copyText(historyText(history.moments, S.project?.name))) ? 'Copied. Paste it into your AI chat, and say what you expected instead.' : 'Couldn’t copy it.') }, 'Copy for AI');
  const clear = h('button', { class: 'btn', type: 'button', 'data-ab': 'past-clear', title: 'Empty this list. The app carries on', onclick: () => { history.clear(); draw(true); } }, 'Clear');
  // along the bottom of the Events tab: one line until it's opened, so it's there without being in the way
  let shut = true;
  try { shut = localStorage.getItem('appbuilder.past') !== 'open'; } catch { /* ignore */ }
  const latest = h('span', { class: 'past-latest' });
  const opener = h('button', { class: 'past-open', type: 'button', 'data-ab': 'past-open', onclick: () => {
    shut = !shut;
    try { localStorage.setItem('appbuilder.past', shut ? 'shut' : 'open'); } catch { /* ignore */ }
    draw(); dispatchEvent(new Event('resize')); // the preview makes room for it
  } }, h('span', { class: 'arrow', 'aria-hidden': 'true' }), h('strong', {}, 'What just happened'), latest);
  const tools = h('div', { class: 'past-tools' }, h('div', { class: 'past-views', role: 'group', 'aria-label': 'Show it as' }, segs), h('span', { class: 'past-gap' }), copy, clear);
  const el = h('section', { class: 'past', 'data-ab': 'past', 'aria-label': 'What just happened' }, h('div', { class: 'past-top' }, opener, tools), body);

  const place = (l) => { const p = l.id && history.places.get(l.id); return p ? { id: l.id, sheet: p.sheet, screen: p.screen } : null; };
  const words = (l) => {
    if (l.kind === 'check') return [h('code', {}, l.text), h('b', { class: l.yes ? 'yes' : 'no' }, ' ' + checkWords(l)), l.values.length ? h('small', {}, ` ${l.values.join(', ')}`) : null, l.because ? h('small', {}, ` because of ${l.because}`) : null];
    if (l.change) return [l.about, ' ', h('span', { class: 'from' }, say(l.change.from)), ' → ', h('b', {}, say(l.change.to))];
    return [l.text];
  };
  const line = (l) => {
    const at = place(l), inside = [h('span', { class: 'mark', 'aria-hidden': 'true' }, l.kind === 'check' ? (l.yes ? '✓' : '✗') : MARK[l.kind]), h('span', { class: 'said' }, l.fn && l.kind !== 'gave' ? h('small', { class: 'in-fn' }, `${l.fn} `) : null, words(l))];
    return h('li', { class: `past-line ${l.kind}${l.kind === 'check' ? (l.yes ? ' yes' : ' no') : ''}` }, at ? h('button', { type: 'button', title: 'Show me the event that did this', onclick: () => onOpen(at) }, inside) : h('div', {}, inside));
  };
  const brief = (v) => { const t = say(v); return t.length > 24 ? t.slice(0, 23) + '…' : t; }; // the whole of it is in the tooltip
  const head = (m, title = m.title) => h('button', { class: 'past-head', type: 'button', 'aria-expanded': String(isOpen(m)), 'data-ab': 'past-moment:' + m.n, onclick: () => toggle(m) },
    h('span', { class: 'num' }, String(m.n)), h('span', { class: 'ttl' }, title, m.tick && m.count > 1 ? h('small', {}, ` ×${m.count}`) : null), h('span', { class: 'arrow', 'aria-hidden': 'true' }, isOpen(m) ? '▾' : '▸'));
  // the main things a moment did; what it did to the screen folds into one line
  const lines = (m) => {
    const main = m.lines.filter((l) => l.kind !== 'screen'), shown = m.lines.filter((l) => l.kind === 'screen'), out = [];
    let worked = false;
    for (const l of main) { if (l.kind === 'worked' && !worked) { worked = true; out.push(h('li', { class: 'past-sub' }, 'Worked out again')); } out.push(line(l)); }
    if (shown.length) {
      const wide = fold.has(m.n) || !main.length;
      if (main.length) out.push(h('li', { class: 'past-line screen' }, h('button', { type: 'button', 'aria-expanded': String(wide), 'data-ab': 'past-screen:' + m.n, onclick: () => { if (!fold.delete(m.n)) fold.add(m.n); draw(true); } },
        h('span', { class: 'mark', 'aria-hidden': 'true' }, wide ? '▾' : '▸'), h('span', { class: 'said' }, `${shown.length} thing${shown.length === 1 ? '' : 's'} changed on the screen`))));
      if (wide) out.push(...shown.map(line));
    }
    return out;
  };
  const drawList = () => h('ol', { class: 'past-list' }, history.moments.map((m) => h('li', { class: 'past-moment' + (isOpen(m) ? ' open' : '') }, head(m), isOpen(m) ? h('ul', {}, lines(m)) : null)));
  const drawTable = () => {
    const t = traceTable(history.moments), groups = [];
    for (const c of t.columns) { if (groups.at(-1)?.name === c.group) groups.at(-1).n++; else groups.push({ name: c.group, n: 1 }); }
    if (!t.columns.length) return h('p', { class: 'muted' }, 'No values have changed yet.');
    const steps = (m) => m.lines.filter((l) => l.change || l.kind === 'check').map((l) => h('tr', { class: 'step' }, h('th', { scope: 'row' }, line(l)),
      t.columns.map((c) => h('td', { class: l.change?.key === c.key ? 'chg' : null }, l.change?.key === c.key ? brief(l.change.to) : ''))));
    return h('div', { class: 'past-scroll', tabindex: '0', role: 'region', 'aria-label': 'Trace table' }, h('table', { class: 'past-table' },
      h('thead', {}, h('tr', { class: 'groups' }, h('td'), groups.map((g) => h('th', { colspan: String(g.n), scope: 'colgroup' }, g.name))),
        h('tr', {}, h('th', { scope: 'col' }, 'What happened'), t.columns.map((c) => h('th', { scope: 'col', class: c.computed ? 'worked' : null, title: c.computed ? 'Worked out by the app' : null }, c.name)))),
      h('tbody', {}, h('tr', { class: 'start' }, h('th', { scope: 'row' }, 'Before'), t.start.map((v) => h('td', { title: say(v) }, brief(v)))),
        t.rows.map(({ moment: m, cells }) => [h('tr', {}, h('th', { scope: 'row' }, head(m, m.short || m.title)), cells.map((c) => h('td', { class: c.changed ? 'chg' : null, title: say(c.value) }, brief(c.value)))), isOpen(m) ? steps(m) : null]))));
  };
  const drawNow = () => {
    due = 0;
    const last = history.moments.at(-1);
    el.classList.toggle('shut', shut); opener.setAttribute('aria-expanded', String(!shut)); opener.firstChild.textContent = shut ? '▸' : '▾';
    body.hidden = tools.hidden = shut;
    latest.textContent = shut && last ? `${last.n}. ${last.title}` : '';
    if (shut) { body.replaceChildren(); return; }
    for (const [i, b] of segs.entries()) { const on = (i ? 'table' : 'list') === as; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
    copy.disabled = clear.disabled = !history.moments.length;
    const box = body.firstElementChild, top = box?.scrollTop, left = box?.scrollLeft;
    const next = !history.moments.length ? h('p', { class: 'muted' }, 'Use the app. Everything it does is listed here.') : as === 'list' ? drawList() : drawTable();
    body.replaceChildren(next);
    next.scrollLeft = left || 0;
    if (keep) next.scrollTop = top || 0;
    else { // the newest thing that happened, from its beginning
      const at = body.querySelector(`[data-ab='past-moment:${last?.n}']`);
      if (at) next.scrollTop += at.getBoundingClientRect().top - next.getBoundingClientRect().top - (as === 'table' ? next.clientHeight - 50 : 4);
    }
    keep = false;
  };
  let keep = false;
  function draw(now = false) { if (now) { keep = true; cancelAnimationFrame(due); drawNow(); } else if (!due) due = requestAnimationFrame(drawNow); }
  history.onChange = () => { if (!history.moments.length || history.moments.length === 1) { if (history.n <= 1) { open.clear(); fold.clear(); } } draw(); };
  drawNow();
  return { el, draw };
}
