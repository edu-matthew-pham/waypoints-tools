// Where a code part is written (the Code extension, core/code-parts.js): its code, what it's given, and Try it, which runs it
// here without starting the app. The Events tab shows this in place of the sheet while a part is open.
import { EditorState, StateEffect, StateField, Compartment } from '@codemirror/state';
import { EditorView, Decoration, keymap, lineNumbers, highlightActiveLine } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { HighlightStyle, StreamLanguage, bracketMatching, indentUnit, syntaxHighlighting } from '@codemirror/language';
import { tags } from '@lezer/highlight';
import { evaluate, parse, isRecord } from '../../../event-core/expr.js';
import { LANGS, findCode, renameCode, signature } from '../core/code-parts.js';
import { explainError } from '../core/python-errors.js';
import { functionNamesTaken } from '../core/rename.js';
import { partFiles } from '../core/ready-made.js';
import { Runtime } from '../core/runtime.js';
import { CodeRunner } from '../code-runner.js';
import { S, hooks } from '../state.js';
import { h } from './dom.js';
import { renameInput } from './rename-input.js';

const WORDS = {
  python: new Set('and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield'.split(' ')),
  javascript: new Set('async await break case catch class const continue default delete do else export extends false finally for function if import in instanceof let new null of return super switch this throw true try typeof undefined var void while yield'.split(' ')),
};
// Enough colour to read by: words of the language, text, numbers and notes
const colours = (lang) => StreamLanguage.define({
  startState: () => ({ inside: null }),
  token(s, st) {
    if (st.inside) { if (s.skipTo(st.inside)) { s.match(st.inside); const note = st.inside === '*/'; st.inside = null; return note ? 'comment' : 'string'; } s.skipToEnd(); return st.inside === '*/' ? 'comment' : 'string'; }
    if (s.eatSpace()) return null;
    if (lang === 'python' ? s.match('#') : s.match('//')) { s.skipToEnd(); return 'comment'; }
    const open = lang === 'python' ? s.match('"""') || s.match("'''") : s.match('/*') || s.match('`');
    if (open) { const t = s.current(); st.inside = t === '/*' ? '*/' : t; return t === '/*' ? 'comment' : 'string'; }
    if (s.match(/^(["'])(?:\\.|(?!\1).)*\1?/)) return 'string';
    if (s.match(/^\d[\w.]*/)) return 'number';
    const w = s.match(/^[A-Za-z_$][\w$]*/);
    if (w) return WORDS[lang].has(w[0]) ? 'keyword' : null;
    s.next(); return null;
  },
});
const look = HighlightStyle.define([{ tag: tags.keyword, color: '#7c3aed' }, { tag: tags.string, color: '#166534' }, { tag: tags.number, color: '#b45309' }, { tag: tags.comment, color: '#5b6474', fontStyle: 'italic' }]);
const theme = EditorView.theme({
  '&': { fontSize: '13.5px', border: '1px solid var(--line-strong)', borderRadius: '8px', background: '#fff' },
  '.cm-scroller': { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', minHeight: '180px', maxHeight: '52vh', overflow: 'auto', lineHeight: '1.55' },
  '.cm-gutters': { background: '#f6f7fa', color: '#5b6474', borderRight: '1px solid var(--line)', borderRadius: '8px 0 0 8px' },
  '&.cm-focused': { outline: '2px solid var(--accent)', outlineOffset: '1px' },
  '.cm-badline': { background: '#fdecec' },
});
const mark = StateEffect.define();
const marked = StateField.define({
  create: () => Decoration.none,
  update(d, tr) {
    d = tr.docChanged ? Decoration.none : d;
    for (const e of tr.effects) if (e.is(mark)) d = e.value ? Decoration.set([Decoration.line({ class: 'cm-badline' }).range(tr.state.doc.line(Math.min(e.value, tr.state.doc.lines)).from)]) : Decoration.none;
    return d;
  },
  provide: (f) => EditorView.decorations.from(f),
});

const said = (v) => (v === null || v === undefined ? '' : typeof v === 'string' ? v : Array.isArray(v) || isRecord(v) ? JSON.stringify(v) : String(v));
function shown(v) {
  if (v === null) return h('p', { class: 'muted' }, 'It gave nothing back. Does it have a return?');
  if (!Array.isArray(v) || !v.length || !v.every(isRecord)) return h('pre', { class: 'code-out', 'data-ab': 'code-result' }, typeof v === 'string' ? `"${v}"` : said(v));
  const heads = [...new Set(v.slice(0, 200).flatMap((r) => Object.keys(r)))];
  return h('div', { class: 'code-table', tabindex: '0', role: 'group', 'aria-label': 'The rows it gave back', 'data-ab': 'code-result' }, h('table', {}, h('thead', {}, h('tr', {}, heads.map((x) => h('th', { scope: 'col' }, x)))),
    h('tbody', {}, v.slice(0, 50).map((r) => h('tr', {}, heads.map((x) => h('td', {}, said(r[x]))))))), v.length > 50 ? h('p', { class: 'muted' }, `and ${v.length - 50} more`) : null);
}

export function createCodePartEditor(host) {
  const runner = new CodeRunner({ base: partFiles.base });
  const tries = new Map(); // part id -> { param: what's typed to try it with }
  const language = new Compartment();
  let part = null, view = null, filling = false, renaming = false, later = 0, ticket = 0;

  const head = h('div', { class: 'code-head' }), given = h('p', { class: 'code-given', 'data-ab': 'code-given', role: 'status' }), box = h('div', { class: 'code-ed', 'data-ab': 'code-editor' });
  const boxes = h('div', { class: 'code-try-boxes' }), out = h('div', { class: 'code-try-out', 'data-ab': 'code-out', 'aria-live': 'polite' });
  const go = h('button', { class: 'btn primary', type: 'button', 'data-ab': 'code-try', onclick: () => tryIt() }, 'Try it');
  const use = h('div', { class: 'code-use' });
  host.append(head, given, box, h('section', { class: 'code-try', 'aria-label': 'Try it' }, h('h3', {}, 'Try it'), boxes, go, out), use);

  const langSet = (lang) => [colours(lang), indentUnit.of(lang === 'python' ? '    ' : '  ')];
  const make = () => {
    view = new EditorView({ parent: box, state: EditorState.create({ doc: '', extensions: [history(), lineNumbers(), highlightActiveLine(), bracketMatching(), syntaxHighlighting(look), marked, theme, language.of([]),
      keymap.of([{ key: 'Mod-Enter', run: () => { tryIt(); return true; } }, ...defaultKeymap, ...historyKeymap, indentWithTab]),
      EditorView.contentAttributes.of({ 'aria-label': 'Code. Press Escape then Tab to leave' }),
      EditorView.updateListener.of((u) => {
        if (!u.docChanged || filling || !part) return;
        part.code = u.state.doc.toString();
        drawGiven();
        clearTimeout(later); later = setTimeout(() => hooks.commit('code'), 400); // one Undo step for a burst of typing
      })] }) });
  };
  const flush = () => { if (later) { clearTimeout(later); later = 0; hooks.commit('code'); } };

  function drawHead() {
    const name = part.name;
    head.replaceChildren(
      renaming ? renameInput({ value: name, label: 'Name', notify: hooks.notify, taken: functionNamesTaken(S.project, name), onDone: () => { renaming = false; hooks.refresh(); },
        onSave: (v) => { renameCode(S.project, name, v); renaming = false; hooks.commit(); } })
        : h('button', { class: 'link-name code-name', type: 'button', 'data-ab': 'code-name', title: 'Click to rename (its code and your events are updated too)', onclick: () => { renaming = true; hooks.refresh(); } }, name),
      h('label', { class: 'code-lang' }, 'Written in ', h('select', { class: 'ctl', 'data-ab': 'code-lang', onchange: (e) => {
        const to = e.target.value, untouched = part.code.trim() === LANGS[part.lang].start(name).trim();
        if (untouched || !part.code.trim()) part.code = LANGS[to].start(name);
        part.lang = to; hooks.commit();
      } }, Object.entries(LANGS).map(([id, l]) => h('option', { value: id, selected: id === part.lang }, l.name)))));
  }
  // what the first line says it's given, and a box for each to try it with
  function drawGiven() {
    const { params, optional, problem } = signature(part);
    given.className = 'code-given' + (problem ? ' bad' : '');
    given.textContent = problem || (params.length ? `Your events give it ${params.join(', ')}.` : 'Your events give it nothing.') + ' What it returns is its answer.';
    const names = params.join('\n');
    if (boxes.dataset.names !== part.id + names) {
      boxes.dataset.names = part.id + names;
      const mine = tries.get(part.id) || {}; tries.set(part.id, mine);
      for (const p of params) mine[p] ??= S.project.variables.some((v) => v.name === p) ? p : '';
      boxes.replaceChildren(...params.map((p) => h('label', {}, h('span', {}, p, optional.includes(p) ? h('small', {}, ' (can be left out)') : null),
        h('input', { class: 'ctl expr', type: 'text', value: mine[p], 'data-ab': 'code-try:' + p, placeholder: 'a value, or a name from your app', spellcheck: 'false', autocomplete: 'off', oninput: (e) => { mine[p] = e.target.value; }, onkeydown: (e) => { if (e.key === 'Enter') tryIt(); } }))));
    }
    go.disabled = !!problem;
    const call = `${part.name}(${params.filter((p) => !optional.includes(p)).map((p) => `${p} = ${tries.get(part.id)?.[p] || '…'}`).join(', ')})`;
    use.replaceChildren(h('h3', {}, 'Use it in your events'), h('ol', {},
      h('li', {}, 'Run it with the action ', h('b', {}, `Call ${part.name}`), '. In event text that’s ', h('code', {}, `- ${call}`)),
      h('li', {}, 'Use its answer a moment later, under ', h('b', {}, `${part.name} finishes`), ', as ', h('code', {}, `${part.name}.result`)),
      h('li', {}, 'If it goes wrong, ', h('b', {}, `${part.name} fails`), ' runs, and ', h('code', {}, `${part.name}.problem`), ' says why')));
  }

  async function tryIt() {
    const p = part, { params, optional, problem } = signature(p), mine = tries.get(p.id) || {}, args = {}, my = ++ticket;
    const bad = (text) => out.replaceChildren(h('p', { class: 'code-bad' }, text));
    if (problem) return bad(problem);
    view.dispatch({ effects: mark.of(null) });
    try { // the values your app starts with
      const rt = new Runtime(structuredClone(S.project)); rt.start(S.screenId);
      const env = rt.exprEnv({ picked: new Map(), loop: [], clicked: null, fn: null });
      for (const n of params) {
        if (String(mine[n] ?? '').trim()) { try { args[n] = structuredClone(evaluate(parse(mine[n]), env)); } catch (e) { return bad(`${n}: ${e.message}`); } }
        else if (!optional.includes(n)) return bad(`Give it a value for ${n} first. Put text in quotes, like "Milk".`);
      }
    } catch (e) { return bad(e.message); }
    go.disabled = true; out.replaceChildren(h('p', { class: 'muted' }, p.lang === 'python' ? 'Running… (Python takes a moment to load the first time)' : 'Running…'));
    const started = performance.now(), r = await runner.run({ ...p, params, args });
    if (my !== ticket || part !== p) return;
    go.disabled = false;
    const printed = r.printed ? [h('h4', {}, 'It printed'), h('pre', { class: 'code-out', 'data-ab': 'code-printed' }, r.printed)] : [];
    if (r.ok) { out.replaceChildren(h('h4', {}, 'It gave back'), shown(r.value), ...printed, performance.now() - started > 4000 ? h('p', { class: 'muted' }, 'That took a while. An app stops code after 5 seconds.') : ''); return; }
    const help = p.lang === 'python' && r.line ? explainError(`${r.problem} on line ${r.line}`, p.code, { turtle: false }) : null, line = help?.line || r.line;
    out.replaceChildren(h('p', { class: 'code-bad', 'data-ab': 'code-problem' }, help ? help.hint.replace(/`/g, '') : line ? `Line ${line}: ${r.problem}` : r.problem),
      help ? h('p', { class: 'muted' }, `Python says: ${r.problem}`) : '',
      line ? h('button', { class: 'btn', type: 'button', 'data-ab': 'code-show-line', onclick: () => { const l = view.state.doc.line(Math.min(line, view.state.doc.lines)); view.dispatch({ selection: { anchor: l.to }, effects: EditorView.scrollIntoView(l.from, { y: 'center' }) }); view.focus(); } }, `Go to line ${line}`) : '', ...printed);
    if (line) view.dispatch({ effects: mark.of(line) });
  }

  return {
    show(next) {
      if (!view) make();
      const other = part?.id !== next.id, lang = other || part.lang !== next.lang || !language.get(view.state)?.length;
      if (other) { flush(); out.replaceChildren(); ticket++; renaming = false; }
      part = findCode(S.project, next.name); // after Undo the project is a new copy
      if (view.state.doc.toString() !== part.code) { filling = true; view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: part.code } }); filling = false; }
      if (lang) view.dispatch({ effects: language.reconfigure(langSet(part.lang)) });
      drawHead(); drawGiven();
    },
    hide() { if (part) { flush(); part = null; ticket++; go.disabled = false; runner.stop(); } },
  };
}
