// My progress: the page. A helpful convenience for the student, not a way of watching them: nothing here tracks what
// a student does, writes sentences about them, or sends anything anywhere. The record stays in this browser
// (localStorage `wpp-record`, readable text) and leaves only when the student exports or shares it.
import * as R from './record.js';
import * as L from './link.js';

const KEY = 'wpp-record';
const UI_KEY = 'wpp-ui'; // which optional prompts were skipped, so they are never asked twice. Not part of the record.
const app = document.getElementById('app');
let memory = null; // used when the browser keeps nothing (storage blocked)
let pending = null; // context from a #c= link, written with the first thing the student saves
let open = {}; // per render: which inline forms are open

// ---- storage

function loadText() {
  try { const t = localStorage.getItem(KEY); return t == null ? (memory || '') : t; } catch (e) { return memory || ''; }
}
function saveText(t) {
  try { localStorage.setItem(KEY, t); memory = null; return true; } catch (e) { memory = t; return false; }
}
function storageWorks() { try { localStorage.setItem('wpp-test', '1'); localStorage.removeItem('wpp-test'); return true; } catch (e) { return false; } }
function blocks() { return R.parse(loadText()); }
function units() { return R.state(blocks()); }
function ui() { try { return JSON.parse(localStorage.getItem(UI_KEY)) || {}; } catch (e) { return {}; } }
function setUi(k, v) { const u = ui(); u[k] = v; try { localStorage.setItem(UI_KEY, JSON.stringify(u)); } catch (e) { /* ignore */ } }

function add(unit, source, fields) {
  if (pending && pending.unit.key === unit.key) { fields = [...R.contextFields(pending), ...fields]; source = source || pendingSource(); pending = null; afterPendingSaved(unit.key); }
  const b = R.block(unit, source || 'me', fields);
  saveText(R.serialize(blocks().concat(b)));
  return b;
}
function pendingSource() { return [pending.from && pending.from.name, pending.lesson && pending.lesson.title].filter(Boolean).join(' › ') || 'link'; }
function afterPendingSaved(key) { history.replaceState(null, '', location.pathname + '?u=' + encodeURIComponent(key)); }

// ---- tiny DOM helpers (text only: nothing from a record or a link is ever parsed as HTML)

function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v; else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat(Infinity)) if (k != null && k !== false) el.append(k.nodeType ? k : document.createTextNode(String(k)));
  return el;
}
function toast(msg) { const t = document.getElementById('wpp-toast'); t.textContent = msg; t.classList.add('wpp-on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('wpp-on'), 2200); }
function niceDate(d) {
  const dt = new Date(d.replace(' ', 'T'));
  if (isNaN(dt)) return d;
  return dt.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }) + ', ' + dt.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}
function unitHref(key) { return '?u=' + encodeURIComponent(key); }
function go(href) { history.pushState(null, '', href); render(); }
function inlineForm(id, placeholder, label, onAdd, value = '') {
  const input = h('input', { type: 'text', placeholder, 'aria-label': placeholder, value });
  const submit = () => { const v = input.value.trim(); if (!v) { input.focus(); return; } open[id] = false; onAdd(v); };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); if (e.key === 'Escape') { open[id] = false; render(); } });
  setTimeout(() => input.focus(), 0);
  return h('div', { class: 'wpp-row' }, input, h('button', { class: 'wpp-btn wpp-primary', type: 'button', onclick: submit }, label),
    h('button', { class: 'wpp-link', type: 'button', onclick: () => { open[id] = false; render(); } }, 'Cancel'));
}

// ---- routes

async function render() {
  const hash = location.hash;
  if (hash.startsWith('#c=') && !pending) {
    try { pending = L.cleanContext(await L.decode(hash.slice(3))); } catch (e) { pending = null; }
    if (!pending || !pending.unit.key) { app.replaceChildren(h('p', {}, 'That check-in link is broken or cut short. '), h('a', { href: location.pathname }, 'Open My progress')); return; }
  }
  if (hash.startsWith('#s=')) return renderSnapshot(hash.slice(3));
  const key = pending ? pending.unit.key : new URLSearchParams(location.search).get('u');
  if (key) return renderUnit(key);
  renderHome();
}

// ---- home

function renderHome() {
  document.title = 'My progress';
  const us = units();
  const kids = [
    h('h1', {}, 'My progress'),
    h('p', {}, 'A quick way to keep track of your own learning: what you got done, what’s next, and what you need help with. It takes about a minute.'),
    h('ul', { class: 'wpp-muted wpp-small wpp-how' },
      h('li', {}, 'At the end of a lesson, press Check in. Or add something of your own below.'),
      h('li', {}, 'Pick how it’s going: ready, need practice, or stuck.'),
      h('li', {}, 'It stays in this browser on this computer. Your teacher only sees it if you share it. Export a copy to keep it safe.')),
  ];
  if (!storageWorks()) kids.push(h('p', { class: 'wpp-banner' }, 'This browser isn’t keeping anything right now (private window or school settings?). Export a copy before you leave.'));
  if (!us.length) kids.push(h('div', { class: 'wpp-card' }, h('p', {}, 'Nothing here yet.'), h('p', { class: 'wpp-muted' }, 'Press Check in at the end of a lesson, or add something you’re working on below.')));
  else kids.push(h('div', { class: 'wpp-units' }, us.map((u) => h('a', { class: 'wpp-card wpp-unit', href: unitHref(u.key), onclick: (e) => { e.preventDefault(); go(unitHref(u.key)); } },
    h('b', {}, u.title || 'Untitled'),
    h('div', { class: 'wpp-small' }, h('span', { class: u.openHelp ? 'wpp-help-on' : 'wpp-muted' }, R.openLine(u)), h('span', { class: 'wpp-muted' }, ` · last ${niceDate(u.last)}`)),
    u.lastNext ? h('div', { class: 'wpp-small' }, 'Next: ', h('q', {}, u.lastNext.next.split('\n')[0])) : null))));
  kids.push(h('div', { class: 'wpp-card' },
    h('h2', {}, 'Add your own'),
    h('p', { class: 'wpp-muted wpp-small' }, 'For anything: a class project, an instrument, a skill outside school.'),
    open.unit ? inlineForm('unit', 'What are you working on?', 'Add', (t) => { const u = { key: 'my-unit:' + R.newId(), title: t }; add(u, 'me', []); go(unitHref(u.key)); })
      : h('button', { class: 'wpp-btn', type: 'button', onclick: () => { open.unit = true; render(); } }, '+ Something I’m working on')));
  kids.push(h('div', { class: 'wpp-card' },
    h('h2', {}, 'Keep a copy'),
    h('p', { class: 'wpp-muted wpp-small' }, 'Export saves everything as a text file: a backup, or a way to move to another computer. Import adds a file’s check-ins to this browser.'),
    h('div', { class: 'wpp-row' }, h('button', { class: 'wpp-btn', type: 'button', onclick: exportFile, disabled: !us.length }, 'Export a copy'),
      h('button', { class: 'wpp-btn', type: 'button', onclick: importFile }, 'Import a file'))));
  app.replaceChildren(...kids);
}

function exportFile() {
  const blob = new Blob([loadText() || R.HEADER], { type: 'text/plain' });
  const a = h('a', { href: URL.createObjectURL(blob), download: `my-progress-${R.stamp().slice(0, 10)}.txt` });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function importFile() {
  const input = h('input', { type: 'file', accept: '.txt,text/plain' });
  input.addEventListener('change', async () => {
    const f = input.files && input.files[0]; if (!f) return;
    const incoming = R.parse(await f.text());
    if (!incoming.length) { toast('That file doesn’t look like a My progress file.'); return; }
    const have = blocks(); const merged = R.merge(have, incoming);
    saveText(R.serialize(merged));
    const n = merged.length - have.length;
    toast(n ? `Added ${n} change${n === 1 ? '' : 's'} from the file.` : 'Everything in that file is already here.');
    render();
  });
  input.click();
}

// ---- unit page

function renderUnit(key) {
  const saved = units().find((u) => u.key === key);
  const u = saved || { key, title: pending ? pending.unit.title : 'Not found', aims: new Map(), lights: new Map(), items: new Map(), checkins: [], lessons: [], openHelp: 0, openNext: 0, lastNext: null, from: null };
  if (!saved && !pending) { app.replaceChildren(h('p', {}, 'That isn’t in this browser’s My progress. '), h('a', { href: location.pathname }, 'Open My progress')); return; }
  // A link's aims show straight away (not saved until the student does something).
  if (pending) for (const a of pending.aims) if (!u.aims.has(a.key)) u.aims.set(a.key, { key: a.key, text: a.text, ican: a.ican, check: a.check, buildup: a.buildup, mine: false });
  const unit = { key: u.key, title: u.title };
  document.title = `${u.title} · My progress`;
  const back = pending ? (pending.lesson && pending.lesson.url ? { url: pending.lesson.url, name: pending.lesson.title } : pending.from) : (u.lessons.length && u.lessons[u.lessons.length - 1].url ? { url: u.lessons[u.lessons.length - 1].url, name: u.lessons[u.lessons.length - 1].title } : u.from);

  const kids = [
    h('nav', { class: 'wpp-top' }, h('a', { href: location.pathname, onclick: (e) => { e.preventDefault(); pending = null; go(location.pathname); } }, '← My progress'),
      back && back.url ? h('a', { href: back.url }, `Back to ${back.name || 'the lesson'} ↗`) : null),
    h('h1', {}, u.title),
    h('div', { class: 'wpp-small ' + (u.openHelp ? 'wpp-help-on' : 'wpp-muted') }, saved ? R.openLine(u) : `From ${pendingSource()}`),
  ];
  if (u.lastNext) kids.push(h('div', { class: 'wpp-last' }, 'Last time you said next: ', h('q', {}, u.lastNext.next), h('span', { class: 'wpp-muted wpp-small' }, ` (${niceDate(u.lastNext.date)})`)));
  kids.push(h('div', { class: 'wpp-grid' },
    h('section', { class: 'wpp-card wpp-a-checkin', 'aria-labelledby': 'wpp-h-ci' }, checkInBox(unit)),
    h('section', { class: 'wpp-card wpp-a-where', 'aria-labelledby': 'wpp-h-where' }, whereIAm(u, unit, !!saved)),
    h('section', { class: 'wpp-card wpp-a-items', 'aria-labelledby': 'wpp-h-items' }, openItems(u, unit)),
    h('section', { class: 'wpp-card wpp-a-history', 'aria-labelledby': 'wpp-h-hist' }, historyBox(u, unit)),
    h('section', { class: 'wpp-card wpp-a-share', 'aria-labelledby': 'wpp-h-share' }, shareBox(u, !!saved))));
  app.replaceChildren(...kids);
}

const PROMPTS = [['where', 'What I did or got working…'], ['next', 'Next time I’ll… (and how)'], ['stuck', 'Stuck on anything? What have I tried?'], ['notes', 'Notes to self']];
const draft = {}; // keeps what is typed across re-renders on the same page

function checkInBox(unit) {
  const d = draft[unit.key] || (draft[unit.key] = {});
  const areas = PROMPTS.map(([n, p]) => {
    const t = h('textarea', { rows: n === 'notes' ? 1 : 2, placeholder: p, 'aria-label': p, 'data-f': n });
    t.value = d[n] || '';
    t.addEventListener('input', () => { d[n] = t.value; btn.disabled = !PROMPTS.some(([k]) => (d[k] || '').trim()); });
    return t;
  });
  const btn = h('button', { class: 'wpp-btn wpp-primary', type: 'button', disabled: !PROMPTS.some(([k]) => (d[k] || '').trim()), onclick: () => {
    const fields = PROMPTS.filter(([k]) => (d[k] || '').trim()).map(([k]) => R.field.text(k, d[k]));
    if (!fields.length) return;
    add(unit, null, fields); delete draft[unit.key]; toast('Check-in saved.'); render();
  } }, 'Save check-in');
  const fin = pending && pending.finished.length ? h('button', { class: 'wpp-link wpp-small', type: 'button', onclick: () => {
    d.where = ((d.where || '').trim() ? d.where.trim() + '\n' : '') + 'Finished: ' + pending.finished.join('; '); render();
  } }, 'Fill in what I finished') : null;
  return [h('h2', { id: 'wpp-h-ci' }, 'Check in'), h('div', { class: 'wpp-box' }, areas),
    h('div', { class: 'wpp-row', style: 'margin-top:8px;justify-content:space-between' }, h('span', { class: 'wpp-muted wpp-small' }, 'Just the first two is plenty.', fin ? ' ' : '', fin), btn)];
}

const LIGHT_BTNS = [['ready', '🟢', 'Ready to move on'], ['practice', '🟡', 'Need more practice'], ['stuck', '🔴', 'Stuck, need help']];

function whereIAm(u, unit, saved) {
  const kids = [h('h2', { id: 'wpp-h-where' }, 'Where I am')];
  const aims = [...u.aims.values()];
  if (aims.length) kids.push(h('p', { class: 'wpp-rule' }, 'How’s it going? Ready means you could do it without hints, on a new example, and explain it.'));
  else kids.push(h('p', { class: 'wpp-muted wpp-small' }, 'Nothing to aim for here yet. Add a goal of your own if you like.'));
  // Light goal prompt at the start of a unit: once, easy to skip.
  const hasGoal = aims.some((a) => a.mine);
  if (!hasGoal && !ui()['start:' + u.key] && !open.goal) kids.push(h('div', { class: 'wpp-banner wpp-small' }, 'Anything you want to be able to do by the end of this? ',
    h('button', { class: 'wpp-link', type: 'button', onclick: () => { open.goal = true; setUi('start:' + u.key, 1); render(); } }, 'Add a goal'), ' · ',
    h('button', { class: 'wpp-link', type: 'button', onclick: () => { setUi('start:' + u.key, 1); render(); } }, 'Skip')));
  for (const a of aims) kids.push(aimRow(u, unit, a));
  kids.push(open.goal ? inlineForm('goal', open.goalText ? 'A smaller or stretch goal' : 'Something I want to be able to do', 'Add goal', (t) => { add(unit, 'me', [R.field.goal('my:' + R.newId(), t)]); open.goalText = ''; render(); }, open.goalText || '')
    : h('button', { class: 'wpp-btn', type: 'button', style: 'margin-top:8px', onclick: () => { open.goal = true; render(); } }, '+ My own goal'));
  return kids;
}

function aimRow(u, unit, a) {
  const cur = u.lights.get(a.key);
  const set = (s, part) => { add(unit, 'me', [R.field.light(a.key, s, part)]); render(); };
  const row = h('div', { class: 'wpp-aim' },
    h('div', { class: 'wpp-aim-text' }, a.text, a.mine ? h('span', { class: 'wpp-tag' }, 'my goal') : null),
    h('div', { class: 'wpp-lights', role: 'group', 'aria-label': `What do you need now: ${a.text}` }, LIGHT_BTNS.map(([s, dot, label]) =>
      h('button', { type: 'button', class: `wpp-light wpp-${s}`, 'aria-pressed': cur && cur.state === s ? 'true' : 'false', onclick: () => { if (!cur || cur.state !== s) set(s); } }, h('span', { 'aria-hidden': 'true' }, dot), label))));
  if (a.ican && a.ican.length && !(cur && cur.state !== 'ready')) row.append(h('details', { class: 'wpp-fold' }, h('summary', {}, 'What you should be able to do'), h('ul', {}, a.ican.map((c) => h('li', {}, c)))));
  if (cur) row.append(nextMove(u, unit, a, cur, set));
  return row;
}

function nextMove(u, unit, a, cur, set) {
  const out = h('div', { class: 'wpp-move' });
  const seen = ui();
  if (cur.state === 'ready') {
    out.append(h('span', {}, 'Nice. Next step, or try a harder example?'));
    if (!seen['stretch:' + a.key]) out.append(h('button', { class: 'wpp-link', type: 'button', onclick: () => { setUi('stretch:' + a.key, 1); open.goal = true; open.goalText = 'Stretch: '; render(); } }, 'Want a stretch goal?'));
    return out;
  }
  if (cur.state === 'practice') {
    out.append(h('span', {}, 'Practise this.'));
    if (a.check) out.append(h('a', { href: a.check }, 'Check yourself ↗'));
  } else {
    out.append(h('span', {}, 'Write what you’ve tried, then ask.'));
    out.append(h('button', { class: 'wpp-link', type: 'button', onclick: () => { open.help = true; open.helpText = a.text; render(); document.querySelector('.wpp-a-items')?.scrollIntoView({ block: 'nearest' }); } }, 'Add a help request'));
    if (a.buildup) out.append(h('a', { href: a.buildup }, 'Build up to this ↗'));
    if (!seen['smaller:' + a.key]) out.append(h('button', { class: 'wpp-link', type: 'button', onclick: () => { setUi('smaller:' + a.key, 1); open.next = true; render(); } }, 'Break it into smaller steps?'));
  }
  // "Which part?": optional and folded; the chips come from the aim's "I can" lines.
  if (a.ican && a.ican.length) {
    const d = h('details', { class: 'wpp-fold' }, h('summary', {}, cur.part ? `Which part: ${cur.part}` : 'Which part? (optional)'),
      h('div', { class: 'wpp-chips' }, a.ican.map((c) => h('button', { type: 'button', class: 'wpp-chip', 'aria-pressed': cur.part === c ? 'true' : 'false', onclick: () => set(cur.state, c) }, c))));
    out.append(d);
  }
  return out;
}

function openItems(u, unit) {
  const items = [...u.items.values()];
  const live = items.filter((i) => (i.kind === 'help' ? i.status === 'open' : i.status !== 'done'));
  const done = items.filter((i) => !live.includes(i));
  const status = (i, s) => { add(unit, 'me', [R.field.status(i.id, s)]); render(); };
  const li = (i) => h('li', {}, h('div', {}, h('span', { class: 'wpp-kind' + (i.kind === 'help' ? ' wpp-help' : '') }, i.kind === 'help' ? 'Help needed' : 'Next step'), i.text),
    i.kind === 'help'
      ? h('div', { class: 'wpp-seg' }, [['open', 'Help needed'], ['sorted', 'Sorted']].map(([s, l]) => h('button', { type: 'button', 'aria-pressed': i.status === s ? 'true' : 'false', onclick: () => i.status !== s && status(i, s) }, l)))
      : h('div', { class: 'wpp-seg' }, [['todo', 'To do'], ['doing', 'Doing'], ['done', 'Done']].map(([s, l]) => h('button', { type: 'button', 'aria-pressed': i.status === s ? 'true' : 'false', onclick: () => i.status !== s && status(i, s) }, l))));
  const kids = [h('h2', { id: 'wpp-h-items' }, 'To do and help')];
  if (live.length) kids.push(h('ul', { class: 'wpp-items' }, live.map(li)));
  else kids.push(h('p', { class: 'wpp-muted wpp-small' }, 'Nothing here yet. Add a next step, or a help request when you’re stuck.'));
  if (open.help) kids.push(inlineForm('help', 'What do you need help with?', 'Add', (t) => { add(unit, 'me', [R.field.item(R.newId(), 'help', t)]); open.helpText = ''; render(); }, open.helpText ? `${open.helpText}: ` : ''));
  else if (open.next) kids.push(inlineForm('next', 'A next step (small is good)', 'Add', (t) => { add(unit, 'me', [R.field.item(R.newId(), 'next', t)]); render(); }));
  else kids.push(h('div', { class: 'wpp-row' }, h('button', { class: 'wpp-btn', type: 'button', onclick: () => { open.next = true; render(); } }, '+ Next step'),
    h('button', { class: 'wpp-btn', type: 'button', onclick: () => { open.help = true; open.helpText = ''; render(); } }, '+ Help request')));
  kids.push(h('p', { class: 'wpp-muted wpp-small', style: 'margin:8px 0 0' }, 'Help requests don’t go to your teacher by themselves. Share them below when you want help.'));
  if (done.length) kids.push(h('details', { class: 'wpp-fold', style: 'margin-top:10px' }, h('summary', {}, `Finished (${done.length})`), h('ul', { class: 'wpp-items' }, done.map(li))));
  return kids;
}

function historyBox(u, unit) {
  const list = [...u.checkins].reverse();
  const kids = [h('h2', { id: 'wpp-h-hist' }, 'Check-ins')];
  if (!list.length) { kids.push(h('p', { class: 'wpp-muted wpp-small' }, 'Your check-ins will show here.')); return kids; }
  const show = open.all ? list : list.slice(0, 3);
  for (const c of show) kids.push(h('article', { class: 'wpp-ci' },
    h('div', { class: 'wpp-ci-head' }, h('span', {}, niceDate(c.date), c.source && c.source !== 'me' ? ` · ${c.source}` : ''),
      h('button', { class: 'wpp-link wpp-small', type: 'button', onclick: () => { if (confirm('Remove this check-in? It stays in exported copies made before now.')) { add(unit, 'me', [R.field.remove(c.id)]); render(); } } }, 'Remove')),
    h('dl', {}, PROMPTS.filter(([n]) => c[n]).map(([n]) => [h('dt', {}, { where: 'What I did', next: 'Next', stuck: 'Stuck on', notes: 'Notes' }[n]), h('dd', {}, c[n])]))));
  if (list.length > 3) kids.push(h('button', { class: 'wpp-link wpp-small', type: 'button', onclick: () => { open.all = !open.all; render(); } }, open.all ? 'Show fewer' : `Show older (${list.length - 3})`));
  return kids;
}

// ---- sharing (always the student's choice)

function snapshotOf(u, stuckOnly) {
  const aims = [...u.aims.values()].map((a) => ({ text: a.text, mine: a.mine, light: (u.lights.get(a.key) || {}).state || '', part: (u.lights.get(a.key) || {}).part || '' }))
    .filter((a) => !stuckOnly || a.light === 'stuck');
  const items = [...u.items.values()];
  return L.cleanSnapshot({ at: R.stamp().slice(0, 16), title: u.title, stuckOnly, aims,
    help: items.filter((i) => i.kind === 'help' && i.status === 'open').map((i) => i.text),
    next: stuckOnly ? [] : items.filter((i) => i.kind === 'next' && i.status !== 'done').map((i) => i.text),
    checkins: u.checkins.slice(stuckOnly ? -1 : -3).map((c) => ({ date: c.date.slice(0, 16), where: c.where, next: c.next, stuck: c.stuck })) });
}

function shareBox(u, saved) {
  const only = !!ui().stuckOnly;
  const copy = async (text, msg) => { try { await navigator.clipboard.writeText(text); toast(msg); } catch (e) { window.prompt('Copy this:', text); } };
  return [h('h2', { id: 'wpp-h-share' }, 'Share with your teacher'),
    h('p', { class: 'wpp-muted wpp-small' }, 'Only if you want to. Notes to self are never shared.'),
    h('label', { class: 'wpp-small' }, h('input', { type: 'checkbox', checked: only, onchange: (e) => { setUi('stuckOnly', e.target.checked ? 1 : 0); render(); } }), ' Only what I’m stuck on'),
    h('div', { class: 'wpp-row', style: 'margin-top:8px' },
      h('button', { class: 'wpp-btn', type: 'button', disabled: !saved, onclick: () => copy(R.unitAsText(u, { stuckOnly: only, noNotes: true }), 'Copied. Paste it where your teacher asked.') }, 'Copy as text'),
      h('button', { class: 'wpp-btn', type: 'button', disabled: !saved, onclick: () => showTeacher(snapshotOf(u, only), false) }, 'Show my teacher'),
      h('button', { class: 'wpp-btn', type: 'button', disabled: !saved, onclick: async () => {
        try { copy(await L.snapshotLink(snapshotOf(u, only), location.origin + location.pathname), 'Link copied. It holds a copy of this page as it is now.'); } catch (e) { toast(e.message); }
      } }, 'Copy a share link'))];
}

function snapshotView(s, { shared }) {
  const kids = [h('h1', {}, s.title || 'My progress')];
  if (shared) kids.push(h('p', { class: 'wpp-banner' }, `A copy shared on ${niceDate(s.at)}. It doesn’t change as they keep working, and opening it saves nothing.`));
  if (s.aims.length) kids.push(h('h2', {}, s.stuckOnly ? 'Stuck on' : 'Where I am'), h('ul', {}, s.aims.map((a) => h('li', {}, a.text, a.mine ? h('span', { class: 'wpp-tag' }, 'my goal') : null,
    a.light ? [': ', h('span', { class: 'wpp-state wpp-' + a.light }, R.lightWord(a.light))] : null, a.part ? ` (${a.part})` : ''))));
  if (s.help.length) kids.push(h('h2', {}, 'Help needed'), h('ul', {}, s.help.map((t) => h('li', {}, t))));
  if (s.next.length) kids.push(h('h2', {}, 'Next steps'), h('ul', {}, s.next.map((t) => h('li', {}, t))));
  for (const c of [...s.checkins].reverse()) kids.push(h('div', { class: 'wpp-ci' }, h('div', { class: 'wpp-ci-head' }, niceDate(c.date)),
    h('dl', {}, [['where', 'What I did'], ['next', 'Next'], ['stuck', 'Stuck on']].filter(([n]) => c[n]).map(([n, l]) => [h('dt', {}, l), h('dd', {}, c[n])]))));
  if (!s.aims.length && !s.help.length && !s.checkins.length) kids.push(h('p', { class: 'wpp-muted' }, 'Nothing to show yet.'));
  return kids;
}

function showTeacher(s) {
  const close = h('button', { class: 'wpp-btn', type: 'button', onclick: () => { layer.remove(); document.removeEventListener('keydown', esc); } }, 'Close');
  const layer = h('div', { class: 'wpp-show', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Show my teacher' }, h('div', { class: 'wpp-inner' }, h('div', { class: 'wpp-row', style: 'justify-content:flex-end' }, close), snapshotView(s, { shared: false })));
  const esc = (e) => { if (e.key === 'Escape') close.click(); };
  document.addEventListener('keydown', esc); document.body.append(layer); close.focus();
}

async function renderSnapshot(data) {
  let s; try { s = L.cleanSnapshot(await L.decode(data)); } catch (e) { s = null; }
  document.title = 'A shared copy · My progress';
  if (!s) { app.replaceChildren(h('p', {}, 'That share link is broken or cut short.')); return; }
  app.replaceChildren(h('nav', { class: 'wpp-top' }, h('a', { href: location.pathname }, 'Open my own My progress')), ...snapshotView(s, { shared: true }));
}

addEventListener('popstate', () => { if (!location.hash.startsWith('#c=')) pending = null; open = {}; render(); });
addEventListener('hashchange', () => { pending = null; open = {}; render(); });
addEventListener('storage', (e) => { if (e.key === KEY && !document.querySelector('textarea:focus, input:focus')) render(); });
render();
