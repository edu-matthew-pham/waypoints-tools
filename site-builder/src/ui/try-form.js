// Trying a form out, in Preview and beside code being typed. The page's frame runs nothing and can't send, so a real box is laid over
// each one on the page, as with sounds. Send only pretends: a note says so, and shows what a server would get.
import { h } from './dom.js';
import { say } from '../state.js';

const CONTROLS = 'input, textarea, select, button', FIELDS = 'input, textarea, select';
const LOOK = ['color', 'backgroundColor', 'fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'lineHeight', 'letterSpacing', 'textTransform', 'textAlign', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'accentColor', 'cursor',
  ...['Top', 'Right', 'Bottom', 'Left'].flatMap((s) => [`border${s}Width`, `border${s}Style`, `border${s}Color`]), 'borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius'];
const NOT_COPIED = /^(on.*|id|class|style|form|form.+|autofocus|list|tabindex|src|data-.*)$/i;

const layer = h('div', { class: 'live-apps live-forms' });
layer.addEventListener('keydown', (e) => { // undoing words in a box isn't undoing the site
  if ((e.ctrlKey || e.metaKey) && /^[zy]$/i.test(e.key)) e.stopPropagation();
});
let note = null, groups = []; // { key, sign, el, pairs: [[box on the page, real box]] }
export const formLayer = () => layer;
const closeNote = () => { note?.remove(); note = null; };

// doc: the page in the frame. key: which page it is, as another page's answers aren't this one's
export function drawForms(doc, on, key) {
  const wanted = new Map();
  if (on) for (const c of doc.querySelectorAll(CONTROLS)) { if (c.type !== 'image' && !c.closest('a[href]') && (c.form || !c.matches('button'))) wanted.set(c.form, [...(wanted.get(c.form) || []), c]); }
  const had = groups; groups = [];
  let i = 0;
  for (const [form, controls] of wanted) {
    const id = `${key} ${i++}`, sign = (form?.noValidate ? '!' : '') + controls.map((c) => c.outerHTML).join(''), old = had.find((g) => g.key === id);
    const g = old?.sign === sign ? { ...old, pairs: old.pairs.map(([, real], n) => [controls[n], real]) } : make(id, sign, form, controls, old);
    if (g !== old && old && old.el !== g.el) { old.el.remove(); if (note?.group === id) closeNote(); }
    if (!g.el.isConnected) layer.append(g.el);
    groups.push(g);
    for (const [c, real] of g.pairs) lay(c, real);
  }
  for (const g of had) if (!groups.some((n) => n.key === g.key)) { g.el.remove(); if (note?.group === g.key) closeNote(); }
  if (note) placeNote(groups.find((g) => g.key === note.group));
}
function make(key, sign, form, controls, old) {
  const pairs = controls.map((c) => [c, copy(c)]);
  const el = h(form ? 'form' : 'div', { oninput: closeNote }, ...pairs.map(([, real]) => real));
  if (form) {
    el.noValidate = form.noValidate;
    el.addEventListener('submit', (e) => { e.preventDefault(); sent(key, el, e.submitter); });
    el.addEventListener('reset', closeNote);
  }
  for (const [, real] of old?.pairs || []) { // the code changed: keep what was typed in the boxes that are still there
    const same = real.name && pairs.find(([, r]) => r.name === real.name && r.type === real.type && r.matches(FIELDS) && (!/^(radio|checkbox)$/.test(r.type) || r.value === real.value))?.[1];
    if (!same || real.type === 'file' || real.type === 'hidden') continue;
    if (/^(radio|checkbox)$/.test(real.type)) same.checked = real.checked; else if (real.value !== real.defaultValue) same.value = real.value;
  }
  return { key, sign, el, pairs };
}
function copy(c) {
  const real = document.importNode(c, true), label = c.matches('button') ? '' : (c.labels?.[0]?.textContent || '').replace(/\s+/g, ' ').trim();
  // these are in the builder's own page, so only words come across: no styles, links or pictures typed inside a button
  if (c.matches('button')) real.textContent = c.textContent; else real.querySelectorAll(':not(option, optgroup)').forEach((x) => x.remove());
  for (const x of [real, ...real.querySelectorAll('*')]) for (const a of [...x.attributes]) if (NOT_COPIED.test(a.name)) x.removeAttribute(a.name);
  if (label && !real.hasAttribute('aria-label')) real.setAttribute('aria-label', label);
  return real;
}
function lay(c, real) {
  if (c.type === 'hidden') return;
  c.style.visibility = '';
  const r = c.getBoundingClientRect(), look = c.ownerDocument.defaultView.getComputedStyle(c), s = real.style;
  real.hidden = !r.width || look.visibility === 'hidden';
  for (const k of LOOK) s[k] = look[k];
  Object.assign(s, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  c.style.visibility = 'hidden';
}
// An app filled in a box on the page: the real box over it says the same
export function filledIn(el) {
  const real = groups.flatMap((g) => g.pairs).find(([c]) => c === el)?.[1];
  if (real) { real.value = el.value; closeNote(); }
}
// A click on a box's label, which is on the page and not over it
export function labelAt(el) {
  const c = el?.closest('label')?.control, real = c && groups.flatMap((g) => g.pairs).find(([x]) => x === c)?.[1];
  if (!real) return false;
  real.focus(); if (/^(radio|checkbox)$/.test(real.type)) real.click();
  return true;
}

function answers(form, button) {
  const data = [...new FormData(form)];
  if (button?.name) data.push([button.name, button.value]);
  return data.map(([name, value]) => [name, typeof value === 'string' ? value : value.name]);
}
function sent(key, form, button) {
  closeNote(); say(''); // (an older message would sit under the note)
  const boxes = groups.find((g) => g.key === key).pairs.map(([, real]) => real); // (not form.elements: a box called “elements” would hide it)
  const list = answers(form, button), nameless = boxes.filter((x) => x.matches(FIELDS)).filter((x) => !x.name && !/^(submit|reset|button)$/.test(x.type)).length;
  const secret = (name) => boxes.some((x) => x.name === name && x.type === 'password');
  note = h('div', { class: 'sent-note', role: 'status' }, h('button', { type: 'button', 'aria-label': 'Close', onclick: () => { closeNote(); button?.focus(); } }, '×'));
  note.group = key; note.button = button;
  layer.append(note); // (there first, so a screen reader hears what goes in)
  const page = groups.find((g) => g.key === key).pairs[0][0].form, google = /^https:\/\/docs\.google\.com\/forms\//.test(page?.getAttribute('action') || ''), ours = page?.getAttribute('method') === 'dialog'; // (as generate.js writes them)
  const labelled = (name) => boxes.find((x) => x.name === name)?.getAttribute('aria-label') || name; // entry.123 says nothing to anyone
  note.append(h('strong', {}, 'Sent! (pretend)'),
    h('p', {}, google ? 'Preview never sends. On your finished website this goes to your Google Form, and the visitor then sees Google’s page.' + (list.length ? ' This is what Google would get:' : '')
      : ours ? 'Nothing was really sent, and your finished website only pretends too. To get answers, choose where they go in the form’s settings.' + (list.length ? ' This is what would be sent:' : '')
        : 'Nothing was really sent. A real form needs a server to receive the answers.' + (list.length ? ' This is what it would get:' : '')),
    list.length ? h('dl', {}, ...list.map(([name, value]) => h('div', {}, h('dt', {}, google ? labelled(name) : name), h('dd', {}, secret(name) ? '•'.repeat(value.length) : value || h('em', {}, 'nothing typed'))))) : '',
    nameless && google ? h('p', {}, `${nameless === 1 ? 'One box has' : nameless + ' boxes have'} no question in the Google Form, so Google wouldn’t get what’s in ${nameless === 1 ? 'it' : 'them'}.`)
      : nameless ? h('p', {}, `${nameless === 1 ? 'One box has' : nameless + ' boxes have'} no name="…" in the code, so a server wouldn’t get what’s in ${nameless === 1 ? 'it' : 'them'}.`) : '');
  placeNote(groups.find((g) => g.key === key));
  note.scrollIntoView({ block: 'nearest' });
}
// Beside the form where there's room, or else under the button
function placeNote(g) {
  const boxes = g.pairs.map(([, real]) => real).filter((x) => x.type !== 'hidden' && !x.hidden), s = note.style, room = layer.clientWidth;
  const right = Math.max(...boxes.map((x) => x.offsetLeft + x.offsetWidth)), b = note.button || boxes.at(-1), low = b.offsetTop + b.offsetHeight;
  const beside = room - right >= 340;
  s.width = Math.min(430, beside ? room - right - 44 : room - 16) + 'px';
  s.left = (beside ? right + 28 : Math.max(8, Math.min(b.offsetLeft, room - note.offsetWidth - 8))) + 'px';
  s.top = (beside ? Math.max(8, low - note.offsetHeight) : low + 10) + 'px';
}
