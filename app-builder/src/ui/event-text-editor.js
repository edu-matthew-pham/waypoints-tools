// Editable Event Text view (ROADMAP §14 step 3): CodeMirror 6 with live red/amber underlines,
// context-aware autocomplete from the app's own names, syntax colouring matching the blocks, and a block snippet bar.
import { EditorState } from '@codemirror/state';
import { EditorView, Decoration, ViewPlugin, keymap, placeholder } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { autocompletion } from '@codemirror/autocomplete';
import { linter, lintGutter } from '@codemirror/lint';
import { readSheetEventText, nameKinds } from '../core/event-text-read.js';
import { BEHAVIOUR_VALUES } from '../core/behaviours.js';
import { readableProps, COMPONENTS } from '../core/components.js';
import { h } from './dom.js';

// Decorate lines and tokens with the same classes as drawEventText (.et-section, .et-cond, .et-act, .et-mark, .et-str, .et-val)
// so colours match the blocks and existing selectors keep working.
const decoMark = Decoration.mark({ class: 'et-mark' });
const decoCond = Decoration.mark({ class: 'et-cond' });
const decoStr = Decoration.mark({ class: 'et-str' });
const decoVal = Decoration.mark({ class: 'et-val' });
const decoSection = Decoration.line({ class: 'et-line et-section' });
const decoEvent = Decoration.line({ class: 'et-line et-event' });
const decoAct = Decoration.line({ class: 'et-line et-act' });
const decoRule = Decoration.line({ class: 'et-line et-rule' });
const decoComment = Decoration.line({ class: 'et-line et-comment' });
const decoCode = Decoration.line({ class: 'cm-et-code' });

function decorateStrings(from, text, add) {
  const re = /"(?:[^"\\]|\\.)*"|\{[^{}]*\}/g;
  let m;
  while ((m = re.exec(text))) {
    const a = from + m.index, b = a + m[0].length;
    if (m[0][0] === '{') add(a, b, decoVal);
    else {
      add(a, b, decoStr);
      const inner = /\{[^{}]*\}/g;
      let im;
      while ((im = inner.exec(m[0]))) add(a + im.index, a + im.index + im[0].length, decoVal);
    }
  }
}

function buildDecorations(view) {
  const ranges = [];
  const add = (from, to, d) => { if (from <= to) ranges.push(d.range(from, to)); };
  const doc = view.state.doc;
  let depth = -1, fence = ''; // inside a code part's ~~~, # and - are the code's own
  for (let i = 1; i <= doc.lines; i++) {
    const line = doc.line(i);
    const t = line.text;
    const f = /^\s*(~{3,})/.exec(t)?.[1];
    if (fence || f) { fence = fence ? (f && f.length >= fence.length && t.trim() === f ? '' : fence) : f; add(line.from, line.from, decoCode); continue; }
    const head = /^(#+) (.*)$/.exec(t);
    if (head) {
      const n = head[1].length;
      depth = n === 1 ? -1 : n - 2;
      add(line.from, line.from, n === 1 ? decoSection : decoEvent);
      add(line.from, line.from + head[1].length + 1, decoMark);
      if (n > 1 && head[2]) add(line.from + head[1].length + 1, line.to, decoCond);
      decorateStrings(line.from + head[1].length + 1, head[2], add);
      continue;
    }
    if (t.trimStart().startsWith('//')) { depth = -1; add(line.from, line.from, decoComment); continue; }
    if (t === '---') { add(line.from, line.from, decoRule); continue; }
    const item = /^(\s*)- (.*)$/.exec(t);
    if (item) {
      const action = depth >= 0 && !item[1];
      if (action) add(line.from, line.from, decoAct);
      const dashAt = line.from + item[1].length;
      add(dashAt, dashAt + 2, decoMark);
      decorateStrings(dashAt + 2, item[2], add);
    }
  }
  ranges.sort((a, b) => a.from - b.from || a.to - b.to);
  return Decoration.set(ranges, true);
}

const eventTextHighlight = ViewPlugin.fromClass(class {
  constructor(view) { this.decorations = buildDecorations(view); }
  update(u) { if (u.docChanged) this.decorations = buildDecorations(u.view); }
}, { decorations: (v) => v.decorations });

// Autocomplete from the app's own names: Obj.prop, action/condition starters, variables, lists, tables, functions.
function makeCompleter(getCtx) {
  return (context) => {
    const ctx = getCtx();
    if (!ctx?.project) return null;
    const names = nameKinds(ctx.project, ctx.target);
    const line = context.state.doc.lineAt(context.pos);
    const before = line.text.slice(0, context.pos - line.from);
    if (line.text.trimStart().startsWith('//')) return null;

    // 1. After "Name." → offer that object's readable properties + object variables
    const dot = /([A-Za-z_]\w*)\.(\w*)$/.exec(before);
    if (dot) {
      const [, objName, typed] = dot;
      const from = context.pos - typed.length;
      if (objName === 'Screen') return { from, options: [{ label: 'background', type: 'property' }] };
      if (objName === 'Key') return { from, options: [{ label: 'last', type: 'property' }] };
      if (BEHAVIOUR_VALUES[objName] && before.slice(0, dot.index).endsWith('.')) return { from, options: BEHAVIOUR_VALUES[objName].map((p) => ({ label: p, type: 'property' })) };
      if (objName === 'Pointer') return { from, options: ['x', 'y'].map((p) => ({ label: p, type: 'property' })) };
      if (objName === 'MIDI') return { from, options: ['note', 'velocity', 'channel', 'cc', 'value', 'device', 'input'].map((p) => ({ label: p, type: 'property' })) };
      if (objName === 'Location') return { from, options: ['lat', 'lon', 'accuracy'].map((p) => ({ label: p, type: 'property' })) };
      if (objName === 'Model') return { from, options: ['label', 'confidence', 'scores', 'classes', 'probs'].map((p) => ({ label: p, type: 'property' })) };
      if (objName === 'Pictures') return { from, options: [...names.pictures].map((p) => ({ label: p, type: 'constant' })) };
      if (objName === 'Sounds') return { from, options: [...names.sounds].map((s) => ({ label: s, type: 'constant' })) };
      const props = names.exprScope?.objects?.get(objName);
      if (props) {
        return { from, options: [...props].map((p) => ({ label: p, type: 'property' })) };
      }
      const fields = names.scope?.tableFields?.[objName];
      if (fields) return { from, options: [...fields].map((f) => ({ label: f, type: 'property' })) };
      return null;
    }

    const word = context.matchBefore(/[A-Za-z_]\w*/);
    if (!word && !context.explicit) return null;
    const from = word ? word.from : context.pos;
    const options = [];
    const push = (label, type, detail, apply) => options.push({ label, type, detail, ...(apply ? { apply } : {}) });

    // 2. Event heading line (## ...)
    if (/^#{2,}\s+\w*$/.test(before)) {
      for (const s of ['Screen starts', 'Every 1 seconds', 'After 3 seconds', 'Every tick', 'Once while ', 'not ', 'Key Space pressed', 'Repeat 3 times', 'Else', 'Else if ', 'Always']) {
        push(s, 'keyword');
      }
      for (const [o, obj] of names.objects) push(`${o} clicked`, 'event', obj.kind);
      for (const t of names.scope.tables) push(`For each row in ${t}`, 'keyword', 'table');
      for (const l of names.scope.lists) push(`For each item in ${l}`, 'keyword', 'list');
    }

    // 3. Action line (- ...)
    if (/^-\s+\w*$/.test(before)) {
      for (const s of ['Show ', 'Hide ', 'Create ', 'Destroy ', 'Filter ', 'Classify ', 'Play ', 'Stop ', 'Go to ', 'Add ', 'Remove ', 'Clear ', 'Sort ', 'Shuffle ', 'Reset variables', 'Return ', 'Screen.background = ']) {
        push(s, 'keyword');
      }
    }

    // 4. General app names
    for (const n of [...names.scope.params, ...names.scope.locals]) push(n, 'variable', 'this function');
    for (const [o, obj] of names.objects) push(o, 'variable', obj.kind);
    for (const v of names.scope.variables) push(v, 'variable', 'variable');
    for (const l of names.scope.lists) push(l, 'variable', 'list');
    for (const t of names.scope.tables) push(t, 'variable', 'table');
    for (const f of names.scope.functions) push(`${f.name}(${f.code ? f.params.map((p) => `${p} = `).join(', ') : ''})`, 'function', f.code ? 'code' : 'function');
    for (const c of names.scope.codes) for (const w of [`${c} finished`, `${c} failed`, `${c}.result`, `${c}.problem`, `${c}.printed`]) push(w, 'property', 'code');
    push('Pictures', 'namespace');
    push('Sounds', 'namespace');
    return { from, options };
  };
}

// Live red/amber underlines from readSheetEventText
function makeLinter(getCtx, onStatus) {
  return linter((view) => {
    const ctx = getCtx();
    if (!ctx?.project || ctx.readonly) { onStatus?.(null); return []; }
    const text = view.state.doc.toString();
    const res = readSheetEventText(ctx.project, ctx.target, text);
    onStatus?.(res, text);
    const doc = view.state.doc;
    const diags = [];
    const add = (lineNum, severity, message) => {
      const n = Math.max(1, Math.min(doc.lines, lineNum));
      const ln = doc.line(n);
      diags.push({ from: ln.from, to: ln.to || ln.from, severity, message });
    };
    for (const e of res.errors) add(e.line, 'error', e.message);
    for (const note of res.notes) add(note.line, 'warning', note.message);
    return diags;
  }, { delay: 250 });
}

export function createEventTextEditor(host, { getCtx, onApply, onStatus }) {
  let suppress = false;
  let lastValidText = '';

  const theme = EditorView.theme({
    '&': { fontSize: '13.5px', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', background: '#fff', border: '1px solid var(--line)', borderRadius: '10px', minHeight: '260px' },
    '.cm-scroller': { padding: '8px 0', overflow: 'auto', maxHeight: '62vh' },
    '.cm-content': { padding: '0 6px', caretColor: 'var(--accent)' },
    '.cm-line': { padding: '1px 6px', lineHeight: '1.6' },
    '.cm-focused': { outline: 'none' },
    '&.cm-focused': { borderColor: 'var(--accent)', boxShadow: '0 0 0 3px var(--accent-soft)' },
    '.cm-gutters': { background: '#f8fafc', borderRight: '1px solid var(--line)', color: 'var(--muted)' },
  });

  const view = new EditorView({
    state: EditorState.create({
      doc: '',
      extensions: [
        history(),
        keymap.of([...defaultKeymap, ...historyKeymap]),
        theme,
        eventTextHighlight,
        lintGutter(),
        makeLinter(getCtx, (res, text) => {
          onStatus?.(res, text);
          if (!suppress && res && res.errors.length === 0 && text !== lastValidText) {
            lastValidText = text;
            onApply?.(res, text);
          }
        }),
        autocompletion({ override: [makeCompleter(getCtx)] }),
        placeholder('## Button1 clicked\n- Message.text = "Hello"'),
        EditorView.lineWrapping,
      ],
    }),
    parent: host,
  });

  return {
    view,
    getText: () => view.state.doc.toString(),
    setText(text) {
      if (view.state.doc.toString() === text) return;
      suppress = true;
      lastValidText = text;
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } });
      suppress = false;
    },
    insertSnippet(snippet) {
      const sel = view.state.selection.main;
      const line = view.state.doc.lineAt(sel.from);
      const prefix = line.text.trim() === '' ? '' : '\n';
      const insert = prefix + snippet;
      view.dispatch({ changes: { from: sel.to, to: sel.to, insert }, selection: { anchor: sel.to + insert.length } });
      view.focus();
    },
    destroy() { view.destroy(); },
  };
}

// Compact snippet palette beside/above the editable Text view (ROADMAP §14 step 3).
export function buildSnippetPalette(onInsert) {
  const items = [
    ['When clicked', '## Button1 clicked\n- '],
    ['When starts', '## Screen starts\n- '],
    ['Every 1 s', '## Every 1 seconds\n- '],
    ['If / Else', '### Score >= 10\n- \n### Else\n- '],
    ['Set text', '- Text1.text = ""'],
    ['Change var', '- Score += 1'],
    ['Show / Hide', '- Show Object1'],
    ['Go to screen', '- Go to Home'],
  ];
  return h('div', { class: 'et-palette', 'aria-label': 'Insert event text snippet' },
    h('span', { class: 'et-pal-lbl' }, 'Insert:'),
    ...items.map(([label, code]) => h('button', { class: 'et-chip', type: 'button', onclick: () => onInsert(code) }, label)));
}
