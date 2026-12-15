// Lightweight CodeMirror 6 code editor for student-written Embed HTML/JS modules (Phase 3).
import { EditorState } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';

export function createEmbedCodeEditor(host, initialCode = '') {
  const theme = EditorView.theme({
    '&': { fontSize: '13px', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', background: '#0f172a', color: '#e2e8f0', border: '1px solid var(--line)', borderRadius: '8px', height: '320px' },
    '.cm-scroller': { overflow: 'auto', padding: '8px 0' },
    '.cm-content': { padding: '0 8px', caretColor: '#38bdf8' },
    '.cm-line': { lineHeight: '1.5' },
    '&.cm-focused': { outline: '2px solid var(--accent)' },
  });

  const view = new EditorView({
    state: EditorState.create({
      doc: initialCode,
      extensions: [history(), keymap.of([...defaultKeymap, ...historyKeymap]), theme, EditorView.lineWrapping],
    }),
    parent: host,
  });

  return {
    getCode: () => view.state.doc.toString(),
    setCode(code) {
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: code } });
    },
    focus: () => view.focus(),
    destroy: () => view.destroy(),
  };
}
