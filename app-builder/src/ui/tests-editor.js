// The Tests tab's editor: CodeMirror 6 (as the Text view's), coloured so the two levels of a test read apart:
// sketch words like comments (grey, italic), the runnable lines like code (steps and Expect lines in their own
// colours, the app's names picked out). Mistakes are underlined on their line, and names autocomplete from the app.
import { EditorState } from '@codemirror/state';
import { EditorView, Decoration, ViewPlugin, keymap, placeholder } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { autocompletion } from '@codemirror/autocomplete';
import { linter, lintGutter } from '@codemirror/lint';
import { parseTests } from '../edu/behaviour-tests.js';
import { testNames, stepFor } from '../edu/app-tests.js';

const line = (cls) => Decoration.line({ class: cls });
const mark = (cls) => Decoration.mark({ class: cls });
const D = {
  test: line('tt-line tt-test'), head: line('tt-line tt-head'), note: line('tt-line tt-note'),
  step: line('tt-line tt-step'), expect: line('tt-line tt-expect'), data: line('tt-line tt-data'),
  kw: mark('tt-kw'), dash: mark('tt-dash'), str: mark('tt-str'), val: mark('tt-val'), name: mark('tt-name'), bar: mark('tt-dash'),
};
const TEST_RE = /^(\s*(?:#\s*)?Test:?)(\s+.*)$/i;
const HEAD_RE = /^\s*(?:##\s*)?(Steps|Expect|Test data):?\s*$/i;

// What each line is, as the parser reads it: { kind: test | head | note | step | expect | data | other }
export function lineKinds(text) {
  let part = null, steps = 0;
  return String(text).split('\n').map((l) => {
    const t = l.trim();
    if (!t) return { kind: 'blank' };
    if (TEST_RE.test(l) && !/^Test data:?$/i.test(t) && !t.startsWith('-')) { part = 'steps'; steps = 0; return { kind: 'test' }; }
    const hm = t.match(HEAD_RE);
    if (hm) { part = hm[1].toLowerCase(); return { kind: 'head' }; }
    if (part === 'test data' && t.startsWith('|')) return { kind: 'data' };
    if (t.startsWith('- ')) { if (part === 'steps') steps++; return { kind: part === 'expect' ? 'expect' : part === 'steps' ? 'step' : 'other' }; }
    if (part === 'steps' && !steps) return { kind: 'note' };
    return { kind: 'other' };
  });
}

function decorations(view, getNames) {
  const names = getNames();
  const ranges = [];
  const add = (a, b, d) => { if (a <= b) ranges.push(d.range(a, b)); };
  const doc = view.state.doc;
  const kinds = lineKinds(doc.toString());
  for (let i = 1; i <= doc.lines; i++) {
    const ln = doc.line(i), t = ln.text, k = kinds[i - 1].kind;
    if (k === 'test') { add(ln.from, ln.from, D.test); const m = t.match(TEST_RE); add(ln.from, ln.from + m[1].length, D.kw); continue; }
    if (k === 'head') { add(ln.from, ln.from, D.head); add(ln.from, ln.to, D.kw); continue; }
    if (k === 'note') { add(ln.from, ln.from, D.note); continue; }
    if (k === 'data') { add(ln.from, ln.from, D.data); for (let j = 0; j < t.length; j++) if (t[j] === '|') add(ln.from + j, ln.from + j + 1, D.bar); continue; }
    if (k === 'step' || k === 'expect') {
      add(ln.from, ln.from, k === 'step' ? D.step : D.expect);
      const dash = t.indexOf('- ');
      add(ln.from + dash, ln.from + dash + 2, D.dash);
      // strings, {test data}, and the app's own names
      const re = /"(?:[^"\\]|\\.)*"|\{\w+\}|\b[A-Za-z_]\w*\b/g;
      let m;
      while ((m = re.exec(t))) {
        const a = ln.from + m.index, b = a + m[0].length;
        if (m[0][0] === '"') { add(a, b, D.str); const inner = /\{\w+\}/g; let im; while ((im = inner.exec(m[0]))) add(a + im.index, a + im.index + im[0].length, D.val); }
        else if (m[0][0] === '{') add(a, b, D.val);
        else if (names.has(m[0])) add(a, b, D.name);
      }
    }
  }
  ranges.sort((a, b) => a.from - b.from || a.to - b.to);
  return Decoration.set(ranges, true);
}

// Offers, by where the cursor is: Test: / Expect: / Test data: at the start of a line, steps made from the app's
// own objects after "- " in steps, checks made from its data and texts after "- " under Expect:
function completer(getProject) {
  return (context) => {
    const project = getProject();
    if (!project) return null;
    const doc = context.state.doc, ln = doc.lineAt(context.pos);
    const before = ln.text.slice(0, context.pos - ln.from);
    let part = null;
    const heads = doc.sliceString(0, ln.from).split('\n').reverse().find((l) => TEST_RE.test(l) || HEAD_RE.test(l.trim()));
    if (heads && HEAD_RE.test(heads.trim())) part = heads.trim().match(HEAD_RE)[1].toLowerCase(); else if (heads) part = 'steps';
    const { objects, data, texts } = testNames(project);
    const item = before.match(/^\s*- (.*)$/);
    if (item) {
      const from = ln.from + before.indexOf('- ') + 2;
      if (part === 'expect') {
        const options = [
          ...data.map((d) => ({ label: d.kind === 'list' || d.kind === 'table' ? `count(${d.name}) == 1` : d.kind === 'number' ? `${d.name} == 0` : `${d.name} == ""`, type: 'variable', detail: 'check data' })),
          ...texts.map((t) => ({ label: `${t} shows ""`, type: 'property', detail: 'check a text' })),
          { label: 'The screen shows ""', type: 'keyword' }, { label: 'The screen doesn\'t show ""', type: 'keyword' },
          ...(project.screens || []).map((s) => ({ label: `The screen is ${s.name}`, type: 'keyword' })),
        ];
        return { from, options, validFor: /^[^"]*$/ };
      }
      const options = [
        ...objects.map((o) => ({ label: stepFor(o), type: 'function', detail: o.kind })),
        { label: 'Wait 2 seconds', type: 'keyword' }, { label: 'Press Space', type: 'keyword' }, { label: 'Close and reopen the app', type: 'keyword' },
      ];
      return { from, options, validFor: /^[^"]*$/ };
    }
    if (/^\s*\w*$/.test(before) && (context.explicit || before.trim())) {
      const word = context.matchBefore(/\w*/);
      return { from: word ? word.from : context.pos, options: ['Test: ', 'Expect:', 'Test data:'].map((label) => ({ label, type: 'keyword' })) };
    }
    return null;
  };
}

export function createTestsEditor(host, { getProject, onInput, onBlur, placeholderText = '' }) {
  let quiet = false;
  const nameSet = () => {
    const { objects, data, texts } = testNames(getProject() || {});
    return new Set([...objects.map((o) => o.name), ...data.map((d) => d.name), ...texts]);
  };
  const highlight = ViewPlugin.fromClass(class {
    constructor(view) { this.decorations = decorations(view, nameSet); }
    update(u) { this.decorations = decorations(u.view, nameSet); } // small text: colour it all again (names can change too)
  }, { decorations: (v) => v.decorations });
  const theme = EditorView.theme({
    '&': { fontSize: '13px', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 'var(--radius)', minHeight: '280px' },
    '.cm-scroller': { padding: '6px 0', overflow: 'auto', maxHeight: '60vh', fontFamily: 'inherit' },
    '.cm-content': { caretColor: 'var(--accent)' },
    '.cm-line': { padding: '0 8px', lineHeight: '1.55' },
    '&.cm-focused': { outline: 'none', borderColor: 'var(--accent)', boxShadow: '0 0 0 3px var(--accent-soft)' },
    '.cm-gutters': { background: 'transparent', border: 'none' },
  });
  const view = new EditorView({
    state: EditorState.create({
      doc: '',
      extensions: [
        history(), keymap.of([...defaultKeymap, ...historyKeymap]), theme, highlight, lintGutter(),
        linter((v) => {
          const d = v.state.doc;
          return parseTests(d.toString()).errors.map((e) => {
            const ln = d.line(Math.max(1, Math.min(d.lines, e.line || 1)));
            return { from: ln.from, to: ln.to || ln.from, severity: 'error', message: e.message };
          });
        }, { delay: 300 }),
        autocompletion({ override: [completer(getProject)], activateOnTyping: true }),
        placeholder(placeholderText),
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({ 'aria-label': 'Your tests', spellcheck: 'false' }),
        EditorView.updateListener.of((u) => { if (u.docChanged && !quiet) onInput?.(); }),
        EditorView.domEventHandlers({ blur: () => { onBlur?.(); } }),
      ],
    }),
    parent: host,
  });
  const api = {
    view,
    get value() { return view.state.doc.toString(); },
    // set from the app (undo, open): not an edit of the student's
    set value(text) { if (text === api.value) return; quiet = true; view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } }); quiet = false; },
    // replace as the student would (a button that adds a test): saved like typing
    edit(text, cursor = text.length) { view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text }, selection: { anchor: Math.min(cursor, text.length) }, userEvent: 'input' }); },
    get cursor() { return view.state.selection.main.head; },
    get hasFocus() { return view.hasFocus; },
    focus() { view.focus(); },
    redraw() { view.dispatch({}); }, // names changed in the app: colour them again
  };
  host.testsEditor = api; // for tests and debugging
  return api;
}
