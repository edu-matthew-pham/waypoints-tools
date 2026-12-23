// Accessibility tips UI: a quiet foldable strip at the bottom of Outline, plus an inline tip in Settings for the picked part.
// Tips are friendly and never block anything. Shown by default; students can hide them here or in Options.
import { h } from './dom.js';
import { pageTips } from '../core/tips.js';
import { inLesson, page, pick, pickedNode, say, state } from '../state.js';

const KEY = 'site-builder.tips';
let on = true, lessonTips = false;
try { on = localStorage.getItem(KEY) !== 'off'; } catch { /* on */ }

let box, count, list, propArea = null;

export const tipsOffered = () => !inLesson || lessonTips;
export const tipsOn = () => on;
const active = () => on && tipsOffered();
export function allowLessonTips(allow) {
  lessonTips = !!allow;
  renderTips();
  if (propArea) syncPropTip(propArea, pickedNode()?.id ?? null);
}
export function setTipsOn(next, { quiet = false } = {}) {
  on = !!next;
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* this visit only */ }
  renderTips();
  if (propArea) syncPropTip(propArea, pickedNode()?.id ?? null);
  if (!quiet && !on) say('Tips hidden. Turn them back on in Options.');
}

export function mountTips(area) {
  count = h('span', { class: 'tips-title' });
  const hide = h('button', {
    type: 'button', class: 'quiet tips-hide', 'data-do': 'hide-tips',
    title: 'Hide accessibility tips (turn them back on in Options)',
    onclick: (e) => { e.preventDefault(); e.stopPropagation(); setTipsOn(false); },
  }, 'Hide');
  list = h('ul', { class: 'tips-list' });
  box = h('details', { class: 'tips-bar', open: true, hidden: true },
    h('summary', {}, h('span', { 'aria-hidden': 'true' }, '💡'), count, hide),
    list);
  area.append(box);
}

function focusTipField(kind) {
  const root = propArea || document.querySelector('.props');
  if (!root) return;
  const field = kind === 'image-alt' ? root.querySelector('[name=alt]')
    : kind === 'link-text' ? root.querySelector('[name=text]')
    : kind === 'heading-level' ? root.querySelector('[name=level]')
    : kind === 'form-label' ? ([...root.querySelectorAll('.form-ed-row input[type=text]')].find((i) => !i.value.trim()) || root.querySelector('.form-ed-row input[type=text]'))
    : null;
  if (field) { field.focus(); field.scrollIntoView({ block: 'nearest' }); }
}

export function renderTips() {
  if (!box) return;
  const tips = active() ? pageTips(page()) : [];
  box.hidden = !tips.length;
  if (!tips.length) return list.replaceChildren();
  count.textContent = tips.length === 1 ? '1 tip for this page' : `${tips.length} tips for this page`;
  list.replaceChildren(...tips.map((t) => h('li', {},
    h('button', {
      type: 'button',
      class: state.picked === t.id ? 'on' : null,
      'data-tip-id': t.id,
      'data-tip-kind': t.kind,
      onclick: () => { pick(t.id); focusTipField(t.kind); },
    }, h('b', {}, t.where + ': '), t.text))));
}

// Keep an inline 💡 tip at the top of Settings for the picked part, updated live even while typing in Settings.
export function syncPropTip(area, id) {
  propArea = area;
  const old = area.querySelector(':scope > .prop-tip');
  const tip = active() && id ? pageTips(page()).find((t) => t.id === id) : null;
  if (!tip) { old?.remove(); return; }
  if (old) {
    old.dataset.tipKind = tip.kind;
    old.lastChild.textContent = tip.text;
    return;
  }
  const el = h('p', { class: 'prop-tip', 'data-tip-kind': tip.kind }, h('span', { 'aria-hidden': 'true' }, '💡'), h('span', {}, tip.text));
  area.prepend(el);
}
