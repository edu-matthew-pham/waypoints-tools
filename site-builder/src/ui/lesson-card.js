// A lesson's steps beside the tool: a column down the right that folds to a strip. It's never over the page or the code. On a page
// typed by hand it takes the settings' place, as there's little to set there; folding it brings them back.
// Back and Next always work. Ticks are the student's own for now, and stay once made.
import { h } from './dom.js';
import { markdown } from '../../../shared/lesson-text.js';
import { buttonLook } from './lesson-buttons.js';
import { isWritten } from '../core/generate.js';
import { openSettings, page, state } from '../state.js';

let app, card, key, lesson = null, trouble = '', at = 0, done = new Set(), folded = false, again, hints = new Map(), hinting = false;
const keep = () => { try { localStorage.setItem(key, JSON.stringify({ step: lesson.steps[at].key, done: [...done], folded })); } catch { /* this visit only */ } };

export function mountLesson(root, id) {
  app = root; key = `site-builder.lesson.${id}.card`; app.classList.add('lesson');
  card = h('aside', { class: 'step', 'aria-label': 'Lesson' }); app.querySelector('.right').after(card);
  folded = innerWidth <= 900; draw();
}
export function showLesson(l, restart) {
  lesson = l; again = restart; trouble = '';
  try {
    const was = JSON.parse(localStorage.getItem(key) || '{}'); done = new Set((was.done || []).filter((k) => l.steps.some((s) => s.key === k)));
    at = Math.max(0, l.steps.findIndex((s) => s.key === was.step)); folded = was.folded ?? folded;
  } catch { /* from the start */ }
  draw();
}
// It couldn't be opened: say so, with a way to try again. The site is as it was
export function lessonTrouble(text, retry) { trouble = text; again = retry; draw(); }

function go(i) { at = i; hinting = false; keep(); draw(); card.querySelector('h2').focus({ preventScroll: true }); }
function fold(on) { folded = on; if (!on && covering()) openSettings('page'); if (lesson) keep(); draw(); card.querySelector('[data-do=fold-step]').focus(); }
const covering = () => isWritten(page()) && state.settings === 'site'; // they've asked for settings that the card is in place of
export function settingsWanted() { if (card && !folded && covering() && state.view === 'edit') { folded = true; if (lesson) keep(); draw(); } }

function draw() {
  app.classList.toggle('step-folded', folded); card.classList.toggle('folded', folded);
  const folder = h('button', { type: 'button', 'data-do': 'fold-step', 'aria-expanded': String(!folded), 'aria-label': folded ? 'Show the step' : 'Fold the step away', title: folded ? 'Show the step' : 'Fold the step away, for more room', onclick: () => fold(!folded) }, folded ? '◂' : '▸');
  if (!lesson) {
    return card.replaceChildren(h('header', {}, h('b', {}, 'Lesson'), folder), ...(folded ? [] : [h('main', {}, h('p', { role: 'status' }, trouble || 'Opening the lesson…'), trouble && again && h('button', { type: 'button', 'data-do': 'try-lesson', onclick: again }, 'Try again'), leave())].filter(Boolean)));
  }
  const { steps } = lesson, s = steps[at], count = `Step ${at + 1} of ${steps.length}`;
  const dots = h('div', { class: 'dots', role: 'group', 'aria-label': 'Steps' }, steps.map((x, i) => h('button', { type: 'button', class: done.has(x.key) ? 'ok' : '', 'aria-current': i === at ? 'step' : null, title: x.title, 'aria-label': `Step ${i + 1}: ${x.title}${done.has(x.key) ? ', done' : ''}`, onclick: () => { if (folded) folded = false; go(i); } })));
  if (folded) return card.replaceChildren(h('header', {}, folder), dots, h('span', {}, `${count}: ${s.title}`));
  const tick = h('input', { type: 'checkbox', name: 'step-done', checked: done.has(s.key), onchange: () => { if (tick.checked) done.add(s.key); else done.delete(s.key); keep(); draw(); card.querySelector('[name=step-done]').focus(); } });
  const was = card.querySelector('main')?.scrollTop, same = card.dataset.step === s.key; card.dataset.step = s.key;
  const main = h('main', {}, hinting && hintBox(s), s.part && h('p', { class: 'part' }, s.part), h('h2', { tabindex: '-1' }, s.title), dots, h('div', { class: 'words' }, markdown(s.body, { full: true, button: buttonLook })), startAgain(), leave());
  card.replaceChildren(h('header', {}, h('b', {}, count), s.hints.length ? h('button', { type: 'button', 'data-do': 'hint', 'aria-expanded': String(hinting), onclick: () => { hinting = !hinting; draw(); card.querySelector('[data-do=hint]').focus(); card.querySelector('main').scrollTop = 0; } }, '💡 Hint') : null, folder), main,
    h('label', { class: 'tick' }, tick, h('span', {}, s.done)), // always in view, however long the step is
    h('footer', {}, h('button', { type: 'button', 'data-do': 'step-back', disabled: !at, onclick: () => go(at - 1) }, 'Back'), at < steps.length - 1 ? h('button', { type: 'button', class: done.has(s.key) ? 'main-button' : '', 'data-do': 'step-next', onclick: () => go(at + 1) }, 'Next') : h('span', {}, done.size === steps.length ? 'All done' : 'Last step')));
  main.scrollTop = same ? was : 0;
}
// One at a time, as on the lesson's page
function hintBox(s) {
  const used = Math.min(hints.get(s.key) || 1, s.hints.length);
  return h('div', { class: 'hints', role: 'status' }, s.hints.slice(0, used).map((t) => h('div', {}, markdown(t, { full: true, button: buttonLook }))), used < s.hints.length && h('button', { type: 'button', 'data-do': 'another-hint', onclick: () => { hints.set(s.key, used + 1); draw(); card.querySelector('[data-do=hint]').focus(); } }, 'Another hint'));
}
function startAgain() {
  const b = h('button', { type: 'button', class: 'quiet', 'data-do': 'lesson-again', onclick: () => {
    if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Sure? Your work goes into Recent. Press again'; return; }
    done.clear(); hints.clear(); at = 0; again(); keep(); draw(); card.querySelector('h2').focus({ preventScroll: true });
  } }, 'Start the lesson again');
  return b;
}
const leave = () => h('a', { class: 'leave', href: location.pathname, title: 'Your work on the lesson stays in this browser' }, 'Leave the lesson');
