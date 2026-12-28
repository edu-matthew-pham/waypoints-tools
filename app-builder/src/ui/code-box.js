// How a Code box is drawn (core/code-box.js): a text box over its own coloured copy, with line numbers, and, unless its look
// is plain, Run, Start again and what happened. A plain text box keeps phones, screen readers and Undo working as usual.
import { h } from './dom.js';
import { colourCode } from '../core/code-colours.js';
import { pageDoc } from '../core/code-page.js';
import { BOX_LANGS, missed } from '../core/code-box.js';

const INDENT = { python: '    ', javascript: '  ', html: '  ' };
const OPENS = { python: /:\s*(#.*)?$/, javascript: /[{([]\s*$/, html: /[{([]\s*$|<(?!(?:area|br|hr|img|input|link|meta|source|wbr)\b)[a-z][^<>]*(?<!\/)>\s*$/i }; // a line that opens a block
const type = (box, text) => { if (!document.execCommand?.('insertText', false, text)) { box.setRangeText(text, box.selectionStart, box.selectionEnd, 'end'); box.dispatchEvent(new Event('input', { bubbles: true })); } }; // (this way, Undo still works)
let count = 0;

function paint(el) {
  const code = el._box.value, bad = el._bad;
  const key = `${el._lang}\0${bad}\0${code}`;
  if (el._painted === key) return;
  el._painted = key;
  const lines = colourCode(code, el._lang);
  el._colours.replaceChildren(...lines.map((parts, i) => h('div', { class: 'cbx-line' + (bad === i + 1 ? ' bad' : '') }, h('span', { class: 'cbx-n' }, String(i + 1)), parts.length ? parts.map(([kind, t]) => (kind ? h('span', { class: 'c-' + kind }, t) : t)) : '\u200b')));
  el.style.setProperty('--digits', String(Math.max(2, String(lines.length).length)));
}

// a web page's own frame, beside its code: drawn when the box is, and again each time it's run
function drawPage(el, p) {
  if (el._lang !== 'html') { el._page?.remove(); el._page = null; return; }
  const code = el._design ? p.text ?? '' : p.shown ?? '', key = `${p.runs || 0}\0${code}`;
  if (el._page && el._drawn === key) return;
  el._drawn = key;
  const page = h('iframe', { class: 'cbx-page', title: 'The page', sandbox: el._design ? '' : 'allow-scripts', tabindex: el._design ? '-1' : null });
  page.srcdoc = pageDoc(code);
  if (el._page) el._page.replaceWith(page); else el._box.closest('.cbx-main').append(page);
  el._page = page;
}

export const codeBoxUi = ({ report }) => ({
  make: (design) => {
    const id = `cbx${++count}`;
    const colours = h('div', { class: 'cbx-colours', 'aria-hidden': 'true' });
    const box = h('textarea', { class: 'cbx-text', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', wrap: 'soft', 'aria-describedby': `${id}h`, tabindex: design ? '-1' : null, readonly: design ? '' : null });
    const run = h('button', { type: 'button', class: 'cbx-run', disabled: design ? true : null, onclick: () => report(el, { run: true }) }, 'Run');
    const again = h('button', { type: 'button', class: 'cbx-again', disabled: design ? true : null, onclick: () => report(el, { again: true }) }, 'Start again');
    const out = h('div', { class: 'cbx-out', role: 'status' });
    const el = h('div', { class: 'cbx' }, h('div', { class: 'cbx-main' }, h('div', { class: 'cbx-code' }, h('div', { class: 'cbx-in' }, colours, box))), h('span', { id: `${id}h`, class: 'sr-only' }, 'Tab indents. To leave with the keyboard, press Escape, then Tab.'),
      h('div', { class: 'cbx-bar' }, run, again, h('span', { class: 'cbx-lang' })), out);
    Object.assign(el, { _box: box, _colours: colours, _run: run, _again: again, _out: out, _lang: 'python', _bad: null, _design: design });
    if (design) return el;
    let leaving = false;
    box.addEventListener('blur', () => { leaving = false; });
    box.addEventListener('input', () => { el._bad = null; paint(el); });
    box.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { leaving = true; return; }
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); report(el, { run: true }); return; }
      const { selectionStart: a, selectionEnd: b, value } = box, from = value.lastIndexOf('\n', a - 1) + 1, step = INDENT[el._lang];
      if (e.key === 'Tab' && !leaving) {
        e.preventDefault();
        if (a === b && !e.shiftKey) return void type(box, step);
        const block = value.slice(from, b), next = block.split('\n').map((l) => (e.shiftKey ? l.replace(new RegExp(`^ {1,${step.length}}`), '') : l && step + l)).join('\n');
        if (next === block) return;
        box.setSelectionRange(from, b); type(box, next);
        if (a === b) { const at = Math.max(from, a - (block.length - next.length)); box.setSelectionRange(at, at); } else box.setSelectionRange(from, from + next.length);
      } else if (e.key === 'Enter' && !e.shiftKey && !e.altKey) { // keeps the indent, and adds one after a line that opens a block
        e.preventDefault();
        const line = value.slice(from, a), lead = /^\s*/.exec(line)[0];
        type(box, '\n' + lead + (OPENS[el._lang].test(line) ? step : ''));
      }
      if (e.key !== 'Shift') leaving = false;
    });
    return el;
  },
  // buttons say { run } or { again }; typing says the text
  read: (t) => (t.matches('textarea') ? t.value : t._value),
  write: (el, p) => {
    el._lang = BOX_LANGS[p.language] ? p.language : 'python';
    el._bad = p.problemLine;
    if (el._box.value !== (p.text ?? '')) el._box.value = p.text ?? '';
    paint(el);
    drawPage(el, p);
    el.classList.toggle('plain', p.look === 'plain');
    el._run.disabled = el._design || !!p.running || !!p.disabled; el._again.disabled = el._design || !!p.disabled; el._run.textContent = p.running ? 'Running…' : 'Run';
    el.querySelector('.cbx-lang').textContent = BOX_LANGS[el._lang];
    const said = JSON.stringify([p.ran, p.problem, p.printed, p.results]);
    if (el._said === said) return;
    el._said = said;
    el._out.replaceChildren(...(!p.ran ? [] : [
      p.problem ? h('p', { class: 'cbx-problem' }, p.problem) : null,
      p.printed ? h('pre', { class: 'cbx-printed' }, p.printed) : null,
      p.results?.length ? h('p', { class: 'cbx-sum' }, p.passed === p.total ? `All ${p.total === 1 ? 'checks' : `${p.total} checks`} passed` : `${p.passed} of ${p.total} checks passed`) : null,
      p.results?.length ? h('ul', { class: 'cbx-checks' }, p.results.map((c, i) => h('li', { class: c.ok ? 'ok' : 'no' }, h('span', { 'aria-hidden': 'true' }, c.ok ? '✓ ' : '✗ '), h('span', { class: 'sr-only' }, c.ok ? 'Passed: ' : 'Not yet: '), c.ok ? c.try : c.slip && p.results.slice(0, i).some((x) => x.slip === c.slip && x.line === c.line) ? `${c.try} stopped there too.` : missed(c)))) : null,
      !p.problem && !p.printed && !p.results?.length && el._lang !== 'html' ? h('p', { class: 'cbx-sum' }, 'It ran, and printed nothing.') : null,
    ].filter(Boolean)));
  },
});
