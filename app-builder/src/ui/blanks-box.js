// A Text input with HasBlanks: its words, with a small box for each blank (core/blanks.js). Made by component-ui.js, beside the
// ordinary box, and only one of the two shows. read() gives the whole text, so the app hears one change to the Text input.
import { h } from './dom.js';
import { asAnswer, blanksIn, filledIn, partsOf } from '../core/blanks.js';

export function blanksBox(el, design) {
  const words = h('div', { class: 'blanks-words' }), swap = h('button', { type: 'button', class: 'blanks-swap', tabindex: design ? '-1' : null });
  const box = h('div', { class: 'blanks', role: 'group', hidden: true }, words);
  el.append(box, swap);
  let from = null, answers = new Map(), typing = false, last = null; // from: the words the boxes were made from

  const read = () => filledIn(from, answers);
  const fit = (i) => { i.style.width = `${Math.max(5, (i.value || i.placeholder).length + 3)}ch`; };
  const same = () => { for (const s of words.querySelectorAll('.blank-again')) s.textContent = answers.get(s.dataset.blank)?.trim() ? answers.get(s.dataset.blank) : s.dataset.blank; };
  const inputs = () => [...words.querySelectorAll('input')];

  function draw(text) {
    from = text; answers = new Map();
    const seen = new Set();
    words.replaceChildren(...partsOf(text).map((p) => {
      if (!p.blank) return p.text;
      if (seen.has(p.blank)) return h('span', { class: 'blank-again', 'data-blank': p.blank }, p.blank);
      seen.add(p.blank);
      const i = h('input', { type: 'text', class: 'blank', placeholder: p.blank, 'aria-label': p.blank, autocomplete: 'off', tabindex: design ? '-1' : null });
      i.dataset.blank = p.blank;
      fit(i);
      return i;
    }));
  }
  // before the stage hears of it, so read() has the answer in it
  words.addEventListener('input', (e) => {
    const i = e.target, at = i.selectionStart, clean = asAnswer(i.value);
    if (clean !== i.value) { i.value = clean; i.setSelectionRange(at, at); }
    answers.set(i.dataset.blank, i.value);
    i.classList.toggle('done', !!i.value.trim());
    fit(i); same();
  });
  // Enter goes to the next blank, and isn't "Enter is pressed" for the whole box
  words.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.isComposing) return;
    e.preventDefault(); e.stopPropagation();
    const all = inputs(); all[all.indexOf(e.target) + 1]?.focus();
  });
  swap.addEventListener('click', () => {
    typing = !typing;
    from = null; // the boxes are made again from the words as they are now
    const said = (typing ? box : el._box).getAttribute('aria-describedby');
    write(last);
    if (said) { (typing ? el._box : box).setAttribute('aria-describedby', said); if (typing) el._box.setAttribute('aria-invalid', 'true'); } // what the form found wrong goes with it
    (typing ? el._box : inputs()[0] || el._box).focus();
  });

  function write(p) {
    last = p;
    const text = String(p.text ?? ''), on = !!p._blanks && !['number', 'date', 'time'].includes(p.takes), can = on && p._blanks.canChange;
    // words the boxes didn't write, such as another comment from a table: start again with those
    const ours = from !== null && read() === text, typed = typing && el._box.value === text;
    if (!ours && !typed) { typing = false; from = null; }
    const show = on && !typing && (from !== null || !!blanksIn(text).length || !can);
    if (show && from === null) draw(text);
    if (!show) from = null;
    box.hidden = !show; el._box.hidden = show;
    box.setAttribute('aria-label', p.label || 'Words with blanks');
    for (const i of inputs()) i.disabled = !!p.disabled;
    const words2 = show ? 'Change the words' : 'Fill in the blanks';
    swap.hidden = !(can && (show || blanksIn(text).length));
    swap.disabled = !!p.disabled;
    if (swap.textContent !== words2) swap.textContent = words2;
  }
  return { write, read, focusFirst: () => { const i = inputs().find((x) => !x.value.trim()); i?.focus(); return !!i && !box.hidden; } };
}
