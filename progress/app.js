// My progress: the page. A helpful convenience for the student, not a way of watching them: nothing here tracks what
// a student does, writes sentences about them, or sends anything anywhere. The record stays in this browser
// (localStorage `wpp-record`, readable text) and leaves only when the student exports or shares it.
//
// Simple core (21 Dec 2026, Matthew): a light home (pick up where you left off, stops grouped by subject, chips),
// and the detail only inside a stop (last time's next step, one How's it going? row, a two-line check-in, a stuck
// panel). Laptop first; phones get the same in one column.
import * as R from './record.js';
import * as L from './link.js';

const KEY = 'wpp-record';
const STUCK_CARD = 'https://tutorials.learningwaypoints.com/learning/how-you-learn/reference/#when-youre-stuck';
const app = document.getElementById('app');
let memory = null; // used when the browser keeps nothing (storage blocked)
let pending = null; // context from a #c= link, written with the first thing the student saves
let filter = 'all'; // home chips; not saved
let open = {}; // which folds are open on this page
const draft = {}; // what is typed, kept across re-renders on the same page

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
function when(d) {
  const dt = new Date(String(d).replace(' ', 'T'));
  if (isNaN(dt)) return d;
  const days = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(dt).setHours(0, 0, 0, 0)) / 864e5);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return dt.toLocaleDateString(undefined, { weekday: 'long' });
  return dt.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}
function unitHref(key) { return '?u=' + encodeURIComponent(key); }
function go(href) { history.pushState(null, '', href); open = {}; render(); scrollTo(0, 0); }
function link(href, attrs, ...kids) { return h('a', { href, ...attrs, onclick: (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); go(href); } }, ...kids); }

// Where a stop belongs. From its key: unit:<site>/<subject>/… (tutorials), app-builder → Code, my-unit → My own.
const SUBJECTS = { code: 'Code', science: 'Science', maths: 'Maths', systems: 'How computers work', english: 'English', ict: 'ICT skills', ai: 'Learning with AI', engineering: 'Engineering', learning: 'Learning skills' };
function subjectOf(key) {
  if (key.startsWith('my-unit:')) return 'Outside the lessons';
  const parts = key.replace(/^[a-z]+:/, '').split('/');
  if (parts[0] === 'tutorials' && SUBJECTS[parts[1]]) return SUBJECTS[parts[1]];
  if (/app-builder|tools/.test(parts[0])) return 'Code';
  return 'Other';
}
function slug(name) { return name.toLowerCase().replace(/[^a-z]+/g, '-'); }
const ORDER = ['Code', 'Science', 'Maths', 'How computers work', 'English', 'ICT skills', 'Learning with AI', 'Engineering', 'Learning skills', 'Other', 'Outside the lessons'];

const LIGHTS = [['ready', 'Got it'], ['practice', 'Getting there'], ['stuck', 'Stuck']];
function lightLabel(u) {
  const l = R.stopLight(u);
  if (!l) return h('span', { class: 'wpp-state wpp-none' }, 'Not checked in yet');
  return h('span', { class: 'wpp-state wpp-' + l.state }, h('span', { class: 'wpp-dot', 'aria-hidden': 'true' }), LIGHTS.find((x) => x[0] === l.state)[1], l.state === 'stuck' && u.openHelp ? ' · asked for help' : '');
}

// ---- routes

async function render() {
  const hash = location.hash;
  if (hash.startsWith('#c=') && !pending) {
    try { pending = L.cleanContext(await L.decode(hash.slice(3))); } catch (e) { pending = null; }
    if (!pending || !pending.unit.key) { app.replaceChildren(h('p', {}, 'That link didn’t open properly. It may have been cut short. '), h('a', { href: location.pathname }, 'Open My progress')); return; }
  }
  if (hash.startsWith('#s=')) return renderSnapshot(hash.slice(3));
  const key = pending ? pending.unit.key : new URLSearchParams(location.search).get('u');
  document.body.classList.toggle('wpp-in-stop', !!key);
  if (key) return renderStop(key);
  renderHome();
}

function topBar() {
  return h('header', { class: 'wpp-bar' }, h('div', { class: 'wpp-bar-in' },
    link(location.pathname, { class: 'wpp-brand' }, 'Learning Waypoints', h('span', { class: 'wpp-muted' }, ' · My progress')),
    h('a', { href: '#keep', onclick: (e) => { e.preventDefault(); if (document.body.classList.contains('wpp-in-stop')) { go(location.pathname); } setTimeout(() => document.getElementById('keep')?.scrollIntoView(), 0); } }, 'Save a copy')));
}

// ---- home: light, only what you need to pick up

function renderHome() {
  document.title = 'My progress';
  const us = units();
  const kids = [topBar()];
  const main = h('main', { class: 'wpp-wrap wpp-home' });
  main.append(h('div', { class: 'wpp-intro' }, h('h1', {}, 'My progress'),
    h('p', {}, 'Keep track of what you’re learning, what you’ll try next, and where you’d like some help. It’s private: it’s saved on this computer, and your teacher only sees it if you show them.')));
  if (!storageWorks()) main.append(h('p', { class: 'wpp-banner' }, 'Heads up: this browser won’t remember your progress (maybe it’s a private window). Save a copy before you close it.'));

  const latest = us.find((u) => u.lastNext) || us[0];
  if (latest) main.append(h('div', { class: 'wpp-pickup' },
    h('div', {}, h('p', { class: 'wpp-kicker' }, `Carry on with ${latest.title}`),
      h('p', { class: 'wpp-pickup-next' }, latest.lastNext && latest.follow.get(latest.lastNext.id) !== 'did' ? latest.lastNext.next.split('\n')[0] : 'What will you try next?')),
    link(unitHref(latest.key), { class: 'wpp-btn wpp-primary wpp-big' }, 'Check in')));
  else main.append(h('div', { class: 'wpp-card' }, h('p', {}, h('b', {}, 'Nothing here yet, and that’s fine.')),
    h('p', { class: 'wpp-muted' }, 'At the end of a lesson, press Check in to save how it went. You can also add something you’re learning outside the lessons.')));

  // Groups by subject, always; chips on top when there's more than one group or anything stuck.
  const groups = new Map();
  for (const u of us) { const s = subjectOf(u.key); if (!groups.has(s)) groups.set(s, []); groups.get(s).push(u); }
  if (!groups.has('Outside the lessons')) groups.set('Outside the lessons', []);
  const names = ORDER.filter((n) => groups.has(n));
  const anyStuck = us.some((u) => (R.stopLight(u) || {}).state === 'stuck' || u.openHelp);
  if (!names.includes(filter) && filter !== 'all' && filter !== 'stuck') filter = 'all';
  if (us.length && (names.length > 2 || anyStuck)) {
    const chip = (id, label) => h('button', { type: 'button', class: 'wpp-chip', 'aria-pressed': filter === id ? 'true' : 'false', onclick: () => { filter = id; render(); } }, label);
    main.append(h('div', { class: 'wpp-chips', role: 'group', 'aria-label': 'Show' }, chip('all', 'All'), names.filter((n) => groups.get(n).length).map((n) => chip(n, n)), anyStuck ? chip('stuck', 'Stuck') : null));
  }
  for (const name of names) {
    if (filter !== 'all' && filter !== 'stuck' && filter !== name) continue;
    let list = groups.get(name);
    if (filter === 'stuck') list = list.filter((u) => (R.stopLight(u) || {}).state === 'stuck' || u.openHelp);
    if (!list.length && !(name === 'Outside the lessons' && filter === 'all')) continue;
    const cards = list.map((u) => link(unitHref(u.key), { class: 'wpp-stop-card' }, lightLabel(u), h('span', { class: 'wpp-stop-title' }, u.title || 'Untitled'), h('span', { class: 'wpp-muted wpp-small' }, when(u.last))));
    if (name === 'Outside the lessons') cards.push(addOwnCard());
    main.append(h('section', { class: 'wpp-group wpp-s-' + slug(name) }, h('h2', {}, name), h('div', { class: 'wpp-grid' }, cards)));
  }

  const ms = R.moments(blocks());
  if (ms.length) main.append(h('div', { class: 'wpp-moments' }, h('span', { class: 'wpp-muted wpp-small' }, 'Things you’ve done'),
    ms.slice(-6).map((m) => h('span', { class: 'wpp-moment wpp-m-' + m.kind, title: `${{ unstuck: 'You were stuck, then you got it', hand: 'You asked for help, and it got sorted', back: 'You came back and did what you planned' }[m.kind]} · ${m.title}` },
      { unstuck: 'Got unstuck', hand: 'Asked for help', back: 'Did what I planned' }[m.kind], h('span', { class: 'wpp-muted' }, ` · ${m.title}`)))));

  main.append(h('section', { class: 'wpp-keep', id: 'keep' }, h('h2', {}, 'Save a copy'),
    h('p', { class: 'wpp-muted wpp-small' }, 'Save everything here as a file, in case this browser forgets it, or to carry on at another computer. Open the file there to add your check-ins back.'),
    h('div', { class: 'wpp-row' }, h('button', { class: 'wpp-btn', type: 'button', onclick: exportFile, disabled: !us.length }, 'Save a copy'),
      h('button', { class: 'wpp-btn', type: 'button', onclick: importFile }, 'Open a saved copy'))));
  kids.push(main);
  app.replaceChildren(...kids);
}

function addOwnCard() {
  if (!open.own) return h('button', { type: 'button', class: 'wpp-add-card', onclick: () => { open.own = true; render(); } }, '+ Add something I’m learning');
  const input = h('input', { type: 'text', placeholder: 'What are you learning? For example: ukulele, my first song', 'aria-label': 'What are you learning? For example: ukulele, my first song' });
  const submit = () => { const t = input.value.trim(); if (!t) return input.focus(); const u = { key: 'my-unit:' + R.newId(), title: t }; add(u, 'me', []); open.own = false; go(unitHref(u.key)); };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); if (e.key === 'Escape') { open.own = false; render(); } });
  setTimeout(() => input.focus(), 0);
  return h('div', { class: 'wpp-add-card wpp-adding' }, input, h('div', { class: 'wpp-row' }, h('button', { class: 'wpp-btn wpp-primary', type: 'button', onclick: submit }, 'Add'),
    h('button', { class: 'wpp-link', type: 'button', onclick: () => { open.own = false; render(); } }, 'Cancel')));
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
    if (!incoming.length) { toast('That file isn’t a saved copy of My progress.'); return; }
    const have = blocks(); const merged = R.merge(have, incoming);
    saveText(R.serialize(merged));
    const n = merged.length - have.length;
    toast(n ? `Added ${n} thing${n === 1 ? '' : 's'} from your saved copy.` : 'Everything in that copy is already here.');
    render();
  });
  input.click();
}

// ---- inside a stop: the detail lives here

function renderStop(key) {
  const all = units();
  const saved = all.find((u) => u.key === key);
  if (!saved && !pending) { app.replaceChildren(topBar(), h('main', { class: 'wpp-wrap' }, h('p', {}, 'This browser doesn’t have that one saved. '), link(location.pathname, {}, 'Open My progress'))); return; }
  const u = saved || { key, title: pending.unit.title, aims: new Map(), lights: new Map(), items: new Map(), checkins: [], follow: new Map(), lessons: [], openHelp: 0, openNext: 0, lastNext: null, from: null, last: '' };
  if (pending) for (const a of pending.aims) if (!u.aims.has(a.key)) u.aims.set(a.key, { key: a.key, text: a.text, ican: a.ican, mine: false });
  const unit = { key: u.key, title: u.title };
  document.title = `${u.title} · My progress`;
  const lastLesson = pending && pending.lesson ? pending.lesson : u.lessons[u.lessons.length - 1];
  const back = lastLesson && lastLesson.url ? { url: lastLesson.url, name: lastLesson.title } : (pending ? pending.from : u.from);
  const d = draft[u.key] || (draft[u.key] = {});
  const light = R.stopLight(u);

  const side = h('aside', { class: 'wpp-side' }, link(location.pathname, { class: 'wpp-back' }, '← Back to My progress'),
    h('nav', { class: 'wpp-side-list', 'aria-label': 'Everything I’m working on' }, all.map((x) => link(unitHref(x.key), { class: 'wpp-side-card', 'aria-current': x.key === key ? 'page' : null },
      h('span', { class: 'wpp-side-title' }, x.title), lightLabel(x)))));

  const head = h('div', { class: 'wpp-stop-head' }, h('h1', {}, u.title),
    h('p', { class: 'wpp-muted' }, [subjectOf(u.key) === 'Outside the lessons' ? 'Outside the lessons' : lastLesson && lastLesson.title, back && back.url ? h('a', { href: back.url }, `Back to ${back.name || 'the lesson'} ↗`) : null].filter(Boolean).flatMap((x, i) => (i ? [' · ', x] : [x]))));
  const left = h('div', { class: 'wpp-col-main' });
  const right = h('div', { class: 'wpp-col-side' });

  if (pending) left.append(h('p', { class: 'wpp-banner wpp-small' }, `You came from ${pendingSource()}. Nothing is saved until you choose how it’s going or save a check-in.`));

  // Last time's next step
  if (u.lastNext) {
    const did = u.follow.get(u.lastNext.id);
    left.append(h('div', { class: 'wpp-last' },
      h('div', {}, h('p', { class: 'wpp-kicker' }, 'Last time, you planned to'), h('p', { class: 'wpp-last-next' }, u.lastNext.next)),
      did ? h('p', { class: 'wpp-small wpp-muted' }, did === 'did' ? 'Done. Nice work.' : 'Still working on it.')
        : h('div', { class: 'wpp-row' },
          h('button', { class: 'wpp-btn wpp-primary', type: 'button', onclick: () => { add(unit, 'me', [R.field.follow(u.lastNext.id, 'did')]); toast('Nice. What will you try next?'); render(); setTimeout(() => document.getElementById('ci-next')?.focus(), 0); } }, 'I did it'),
          h('button', { class: 'wpp-btn', type: 'button', onclick: () => { add(unit, 'me', [R.field.follow(u.lastNext.id, 'still')]); render(); } }, 'Still working on it'))));
  }

  // How's it going? One row for the stop.
  left.append(h('div', { class: 'wpp-card' }, h('h2', { id: 'wpp-h-how' }, 'How’s it going?'),
    h('div', { class: 'wpp-lights', role: 'group', 'aria-labelledby': 'wpp-h-how' }, LIGHTS.map(([s, label]) =>
      h('button', { type: 'button', class: `wpp-light wpp-${s}`, 'aria-pressed': light && light.state === s ? 'true' : 'false', onclick: () => { if (!light || light.state !== s) { add(unit, 'me', [R.field.light(u.key, s)]); render(); } } }, label))),
    h('p', { class: 'wpp-muted wpp-small' }, 'Pick Got it if you could do it again without hints, and explain how.')));

  // Stuck: say what's blocking, ask for a hand
  if (light && light.state === 'stuck') {
    const ta = h('textarea', { id: 'stuck-text', rows: 3, 'aria-label': 'What I’m stuck on, and what I’ve tried', placeholder: 'What I’m stuck on, and what I’ve tried' }); ta.value = d.stuck || '';
    ta.addEventListener('input', () => { d.stuck = ta.value; });
    const help = [...u.items.values()].filter((i) => i.kind === 'help' && i.status === 'open');
    left.append(h('div', { class: 'wpp-card wpp-stuck' }, h('h2', {}, 'Getting stuck is normal. What’s got you stuck?'),
      help.map((i) => h('div', { class: 'wpp-help' }, h('p', {}, h('span', { class: 'wpp-kind' }, 'Asked for help'), i.text),
        h('button', { class: 'wpp-btn wpp-small', type: 'button', onclick: () => { add(unit, 'me', [R.field.status(i.id, 'sorted')]); toast('Great, it’s sorted.'); render(); } }, 'It’s sorted now'))),
      h('label', { for: 'stuck-text', class: 'wpp-label' }, help.length ? 'Stuck on something else?' : 'What I’m stuck on, and what I’ve tried'), ta,
      h('a', { href: STUCK_CARD, class: 'wpp-small' }, 'What kind of stuck is this? ↗'),
      h('div', { class: 'wpp-row' },
        h('button', { class: 'wpp-btn wpp-primary', type: 'button', onclick: () => { const t = (d.stuck || '').trim(); if (!t) { ta.focus(); toast('First, write what you’re stuck on.'); return; } add(unit, 'me', [R.field.item(R.newId(), 'help', t), R.field.text('stuck', t)]); d.stuck = ''; toast('Saved. Show your teacher when you’re ready.'); render(); } }, 'Ask for help'),
        h('button', { class: 'wpp-btn', type: 'button', onclick: () => showTeacher(snapshotOf(saved || u, true)) }, 'Show my teacher')),
      h('p', { class: 'wpp-muted wpp-small' }, 'Your teacher only sees this if you show them.')));
  }

  // Check in: two lines
  const field = (id, name, label, rows) => { const t = h('textarea', { id, rows, 'aria-label': label }); t.value = d[name] || ''; t.addEventListener('input', () => { d[name] = t.value; }); return [h('label', { for: id, class: 'wpp-label' }, label), t]; };
  const fin = pending && pending.finished.length ? h('button', { class: 'wpp-link wpp-small', type: 'button', onclick: () => { d.where = ((d.where || '').trim() ? d.where.trim() + '\n' : '') + 'Finished: ' + pending.finished.join('; '); render(); } }, 'Add the steps I finished') : null;
  left.append(h('div', { class: 'wpp-card' }, h('h2', {}, 'Check in'),
    h('div', { class: 'wpp-two' }, h('div', {}, field('ci-where', 'where', 'What I did today', 3), fin), h('div', {}, field('ci-next', 'next', 'What I’ll try next', 3))),
    open.notes ? h('div', {}, field('ci-notes', 'notes', 'Private notes', 2)) : null,
    h('div', { class: 'wpp-row wpp-between' },
      open.notes ? h('span') : h('button', { class: 'wpp-link wpp-small', type: 'button', onclick: () => { open.notes = true; render(); } }, '+ Private notes'),
      h('button', { class: 'wpp-btn wpp-primary', type: 'button', onclick: () => {
        const fields = ['where', 'next', 'notes'].filter((k) => (d[k] || '').trim()).map((k) => R.field.text(k, d[k]));
        if (!fields.length) { toast('Write something first, even one line.'); return; }
        add(unit, null, fields); draft[u.key] = {}; open.notes = false; toast('Check-in saved.'); render();
      } }, 'Save check-in'))));

  // What it's aiming for (folded)
  if (u.aims.size) left.append(h('details', { class: 'wpp-fold' }, h('summary', {}, 'What you’re aiming for'),
    h('ul', {}, [...u.aims.values()].map((a) => h('li', {}, a.text, a.ican && a.ican.length ? h('ul', {}, a.ican.map((c) => h('li', { class: 'wpp-muted' }, c))) : null)))));

  // Earlier check-ins
  const list = [...u.checkins].reverse();
  right.append(h('h2', {}, 'Earlier check-ins'));
  if (!list.length) right.append(h('p', { class: 'wpp-muted wpp-small' }, 'Your check-ins will show up here.'));
  else right.append(h('ol', { class: 'wpp-history' }, (open.all ? list : list.slice(0, 5)).map((c) => h('li', {},
    h('p', { class: 'wpp-muted wpp-small' }, when(c.date), c.source && c.source !== 'me' ? ` · ${c.source}` : ''),
    c.where ? h('p', {}, c.where) : null, c.next ? h('p', {}, h('span', { class: 'wpp-muted' }, 'Planned: '), c.next) : null,
    c.stuck ? h('p', {}, h('span', { class: 'wpp-muted' }, 'Stuck: '), c.stuck) : null,
    c.notes ? h('p', { class: 'wpp-muted' }, c.notes) : null,
    h('button', { class: 'wpp-link wpp-small', type: 'button', onclick: () => { if (confirm('Remove this check-in? Copies you saved before now still have it.')) { add(unit, 'me', [R.field.remove(c.id)]); render(); } } }, 'Remove')))));
  if (list.length > 5) right.append(h('button', { class: 'wpp-link wpp-small', type: 'button', onclick: () => { open.all = !open.all; render(); } }, open.all ? 'Show fewer' : `Show older (${list.length - 5})`));
  if (saved) right.append(shareBox(saved));

  app.replaceChildren(topBar(), h('main', { class: 'wpp-wrap wpp-stop' }, side, h('div', { class: 'wpp-stop-main' }, head, h('div', { class: 'wpp-cols' }, left, right))));
}

// ---- sharing (always the student's choice)

function snapshotOf(u, stuckOnly) {
  const l = R.stopLight(u);
  const items = [...u.items.values()];
  return L.cleanSnapshot({ at: R.stamp().slice(0, 16), title: u.title, stuckOnly,
    aims: [{ text: 'How it’s going', light: l ? l.state : '' }],
    help: items.filter((i) => i.kind === 'help' && i.status === 'open').map((i) => i.text),
    next: [],
    checkins: u.checkins.slice(stuckOnly ? -1 : -3).map((c) => ({ date: c.date.slice(0, 16), where: c.where, next: c.next, stuck: c.stuck })) });
}

function shareBox(u) {
  const copy = async (text, msg) => { try { await navigator.clipboard.writeText(text); toast(msg); } catch (e) { window.prompt('Copy this:', text); } };
  return h('details', { class: 'wpp-fold wpp-share' }, h('summary', {}, 'Show your teacher'),
    h('p', { class: 'wpp-muted wpp-small' }, 'Only if you want to. Your private notes are never included.'),
    h('div', { class: 'wpp-row' },
      h('button', { class: 'wpp-btn', type: 'button', onclick: () => showTeacher(snapshotOf(u, false)) }, 'Show my teacher'),
      h('button', { class: 'wpp-btn', type: 'button', onclick: () => copy(R.unitAsText(u, { noNotes: true }), 'Copied. Paste it wherever your teacher asked.') }, 'Copy the words'),
      h('button', { class: 'wpp-btn', type: 'button', onclick: async () => {
        try { copy(await L.snapshotLink(snapshotOf(u, false), location.origin + location.pathname), 'Link copied. It shows this page as it is right now.'); } catch (e) { toast(e.message); }
      } }, 'Copy a link')));
}

function snapshotView(s, { shared }) {
  const kids = [h('h1', {}, s.title || 'My progress')];
  if (shared) kids.push(h('p', { class: 'wpp-banner' }, `Shared on ${when(s.at)}. This is how it looked then, and opening it doesn’t save anything.`));
  const light = s.aims.find((a) => a.light);
  if (light) kids.push(h('p', {}, 'How it’s going: ', h('span', { class: 'wpp-state wpp-' + light.light }, R.lightWord(light.light))));
  if (s.help.length) kids.push(h('h2', {}, 'Asked for help'), h('ul', {}, s.help.map((t) => h('li', {}, t))));
  for (const c of [...s.checkins].reverse()) kids.push(h('div', { class: 'wpp-snap-ci' }, h('p', { class: 'wpp-muted wpp-small' }, when(c.date)),
    h('dl', {}, [['where', 'What I did today'], ['next', 'Next'], ['stuck', 'Stuck on']].filter(([n]) => c[n]).map(([n, l]) => [h('dt', {}, l), h('dd', {}, c[n])]))));
  if (!light && !s.help.length && !s.checkins.length) kids.push(h('p', { class: 'wpp-muted' }, 'Nothing to show yet.'));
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
  app.replaceChildren(topBar(), h('main', { class: 'wpp-wrap' }, h('p', {}, h('a', { href: location.pathname }, 'Open my own My progress')), ...snapshotView(s, { shared: true })));
}

addEventListener('popstate', () => { if (!location.hash.startsWith('#c=')) pending = null; open = {}; render(); });
addEventListener('hashchange', () => { pending = null; open = {}; render(); });
addEventListener('storage', (e) => { if (e.key === KEY && !document.querySelector('textarea:focus, input:focus')) render(); });
render();
