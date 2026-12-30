// Text view: the open screen as event text, beside the screen itself, with the parts people are meant to change picked out
// (2.87.0; rules: core/screen-text.js). It's one more way to edit the same screen, so what's selected stays selected.
import { EditorState, StateEffect, StateField } from '@codemirror/state';
import { EditorView, Decoration, keymap } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, undoDepth, redoDepth } from '@codemirror/commands';
import { h } from './dom.js';
import { copyText } from './copy-text.js';
import { S, SUPABASE, hooks, screen, showText } from '../state.js';
import { findInstance } from '../core/project.js';
import { addColumn } from '../core/form-match.js';
import { addsFor, keepBlanks, lineAs, newBox, objectLine, picksFor, plainLines, readScreenText, screenText, spots } from '../core/screen-text.js';

// a lesson says how to make things itself, and a guided tutorial points at Design
const offered = () => showText() && !S.locked && !S.rf?.custom && !hooks.guided();
export const viewNow = () => (offered() && S.selId !== SUPABASE ? S.designView : 'design'); // 'design', 'objects' (objects-view.js) or 'text'
export function viewSwitch() {
  if (!offered()) return null;
  const now = viewNow(), seg = (id, label, title) => h('button', { class: 'seg' + (now === id ? ' on' : ''), type: 'button', 'data-ab': 'as:' + id, 'aria-pressed': String(now === id), title,
    onclick: () => { if (S.selId === SUPABASE) S.selId = null; S.designView = id; hooks.refresh(); } }, label);
  return h('div', { class: 'view-switch as-switch', role: 'group', 'aria-label': 'Edit this screen as' }, seg('design', 'Design', 'Move things about, and change one in Properties'), seg('objects', 'Objects', 'A line for each thing on this screen, to fill in like a table'), seg('text', 'Text view', 'The same screen as text, with what you can change underlined'));
}

const MINE = Decoration.mark({ class: 'st-mine' }), NEED = Decoration.mark({ class: 'st-mine st-need' }), ON = Decoration.line({ class: 'st-on' }), BAD = Decoration.line({ class: 'st-bad' });
const setLook = StateEffect.define(); // { on: [line numbers], bad: [line numbers] }
const look = StateField.define({ create: () => ({ on: [], bad: [] }), update: (v, tr) => tr.effects.reduce((x, e) => (e.is(setLook) ? { ...x, ...e.value } : x), v) });
const drawn = EditorView.decorations.compute(['doc', look], (state) => {
  const out = [], { on, bad } = state.field(look), doc = state.doc;
  for (const { n, text, words } of plainLines(doc.toString().split('\n'))) {
    const at = doc.line(n + 1).from;
    if (on.includes(n)) out.push(ON.range(at));
    if (bad.includes(n)) out.push(BAD.range(at));
    if (!words) for (const s of spots(text)) if (s.b > s.a) out.push((s.need ? NEED : MINE).range(at + s.a, at + s.b));
  }
  return Decoration.set(out, true);
});
const theme = EditorView.theme({
  '&': { fontSize: '16px', background: '#fff', border: '1px solid var(--line)', borderRadius: '10px' },
  '.cm-scroller': { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', lineHeight: '1.6', padding: '8px 0' },
  '.cm-content': { caretColor: 'var(--accent)', color: 'var(--muted)' }, '.cm-line': { padding: '1px 10px' },
  '&.cm-focused': { outline: 'none', borderColor: 'var(--accent)', boxShadow: '0 0 0 3px var(--accent-soft)' },
});

export function createScreenText() {
  const host = h('div', { class: 'st-ed', 'data-ab': 'screen-text' }), bar = h('div', { class: 'st-bar', 'data-ab': 'screen-text-picks', role: 'group', 'aria-label': 'What fits here' }), wrong = h('div', { class: 'st-wrong', role: 'status', 'data-ab': 'screen-text-wrong', hidden: true });
  const sizes = h('button', { class: 'btn', type: 'button', 'data-ab': 'st-sizes', onclick: toggleSizes });
  const pane = h('section', { class: 'screen-text', 'aria-label': 'This screen as text' },
    h('p', { class: 'st-key' }, h('span', {}, h('span', { class: 'st-mine' }, 'Underlined'), ' is yours to change.'), ' ', h('span', {}, h('span', { class: 'st-mine st-need' }, 'A dashed box'), ' still needs filling in.')),
    bar, host, wrong,
    h('div', { class: 'btn-row' }, h('button', { class: 'btn', type: 'button', 'data-ab': 'st-add', onclick: addBox }, '+ Add a box'), sizes,
      h('button', { class: 'btn', type: 'button', 'data-ab': 'st-copy', title: 'This screen’s text, with a line saying what it is', onclick: async () => hooks.notify((await copyText('This is one screen of an App Builder app, in its event text. Change it as I ask, and give me back the whole text in the same style.\n\n' + text())) ? 'Copied. Paste it into your AI chat, then paste its answer back here.' : 'Couldn’t copy. Select the text and press Ctrl+C.') }, 'Copy for an AI chat')));
  let view = null, places = false, at = null, timer = 0, base = '', errors = [], following = false;
  const drafts = new Map(); // by screen: the text as it was left, and the app's own text then
  const text = () => view.state.doc.toString(), printed = () => screenText(S.project, screen(), { places }), lines = () => text().split('\n');
  const fresh = (doc) => EditorState.create({ doc, extensions: [history(), keymap.of([...defaultKeymap, ...historyKeymap]), theme, look, drawn, EditorView.lineWrapping, EditorView.contentAttributes.of({ 'aria-label': 'This screen as text' }),
    EditorView.updateListener.of((u) => {
      if (following) return;
      if (u.docChanged) { clearTimeout(timer); timer = setTimeout(read, 250); }
      if (u.docChanged || u.selectionSet || u.focusChanged) { follow(); drawBar(); }
    })] });
  const quietly = (fn) => { following = true; try { fn(); } finally { following = false; } };

  // ---- the text into the app ----
  function read() {
    clearTimeout(timer); timer = 0;
    const got = readScreenText(S.project, screen(), text(), { places });
    if (!got.errors.length && !got.apply) return;
    errors = got.errors;
    if (got.apply && printed() !== text()) { got.apply(); base = printed(); drafts.set(screen().id, { text: text(), base, places }); hooks.commit('screen-text'); }
    follow(); drawWrong(got.notes); drawBar();
  }
  const flush = () => { if (timer) read(); };
  // a press anywhere else (Run, another screen, a button) finds what was just typed already in the app
  document.addEventListener('click', (e) => { if (timer && !host.contains(e.target)) flush(); }, true);
  document.addEventListener('keydown', (e) => { if (timer && (e.ctrlKey || e.metaKey) && /^[so]$/i.test(e.key)) flush(); }, true);

  function drawWrong(notes = []) {
    const say = (list, cls) => list.map((e) => h('li', { class: cls }, h('button', { type: 'button', onclick: () => goTo(e.line - 1) }, `Line ${e.line}`), ' ', e.message));
    wrong.hidden = !errors.length && !notes.length;
    wrong.replaceChildren(...(errors.length ? [h('p', {}, 'The screen stays as it was until this is put right.')] : []), h('ul', {}, say(errors, 'bad'), say(notes, 'note')));
    quietly(() => view.dispatch({ effects: setLook.of({ bad: errors.map((e) => e.line - 1) }) }));
  }

  // ---- which object a line is about ----
  const owner = (n) => { const all = plainLines(lines()); while (n > 0 && (all[n]?.words || !objectLine(all[n]?.text ?? '')) && /^\s/.test(all[n]?.text || (all[n]?.words ? ' ' : ''))) n--; return n; };
  const cursorLine = () => view.state.doc.lineAt(view.state.selection.main.head).number - 1;
  function idAt(n) {
    const all = lines(), from = owner(n), o = screen().objects.find((x) => x.name === objectLine(all[from] ?? ''));
    return o ? (o.instances[all.slice(from + 1, n + 1).filter((l) => /^\s+-\s*copy\b/.test(l)).length] || o.instances[0]).id : null;
  }
  // the lines of what's selected, picked out
  function mark() {
    const hit = S.selId && S.selId !== SUPABASE && findInstance(screen(), S.selId), all = lines(), from = hit ? all.findIndex((l) => objectLine(l) === hit.obj.name) : -1, on = [];
    if (from >= 0) { on.push(from); const words = plainLines(all); for (let n = from + 1; n < all.length && (words[n].words || /^\s+\S/.test(all[n])); n++) on.push(n); }
    quietly(() => view.dispatch({ effects: setLook.of({ on }) }));
    return on[0] ?? -1;
  }
  function follow() { // the cursor chooses
    if (!view.hasFocus) return;
    const id = idAt(cursorLine());
    if (id && id !== S.selId) hooks.select(id); else mark();
  }
  function goTo(n, a = null, b = a) {
    const l = view.state.doc.line(Math.min(view.state.doc.lines, Math.max(1, n + 1))), sel = a == null ? { anchor: l.to } : { anchor: l.from + a, head: l.from + b };
    view.focus(); view.dispatch({ selection: sel, effects: EditorView.scrollIntoView(l.from, { y: 'nearest', yMargin: 90 }) });
  }

  // ---- what fits where the cursor is ----
  const put = (from, to, insert, cursor) => { view.dispatch({ changes: { from, to, insert }, selection: { anchor: cursor ?? from + insert.length } }); view.focus(); read(); };
  function drawBar() {
    const doc = view.state.doc, line = doc.line(cursorLine() + 1), col = view.state.selection.main.head - line.from, words = plainLines(lines()), here = words[line.number - 1]?.words ? [] : spots(line.text), spot = view.hasFocus && here.find((s) => col >= s.a && col <= s.b);
    const id = idAt(line.number - 1), obj = id && findInstance(screen(), id)?.obj, need = words.flatMap(({ n, text: t, words: w }) => (w ? [] : spots(t).filter((s) => s.need).map((s) => ({ n, s }))));
    let title = '', picks = [];
    if (spot) {
      const fits = picksFor(S.project, screen(), obj, spot);
      title = fits.title + (fits.say ? `: ${fits.say[0].toLowerCase()}${fits.say.slice(1)}` : '');
      picks = fits.picks.map((p) => ({ label: p.label, on: p.on, go: () => {
        if (spot.key === 'kind') { const next = lineAs(line.text, p.value); return put(line.from, line.to, next, line.from + spot.a); }
        if (p.value == null) { const from = line.text.lastIndexOf(';', spot.a); return put(line.from + from, line.from + spot.b, ''); }
        if (p.add && !addColumn(S.project, p.add.table, p.add.column, p.add.type)) return undefined;
        return put(line.from + spot.a, line.from + spot.b, p.value, line.from + spot.a + (p.value[0] === '"' ? 1 : 0));
      } }));
    } else if (view.hasFocus && here.length) {
      const adds = addsFor(line.text, obj);
      title = adds.length ? 'Add to this line' : 'Tap an underlined part to change it';
      picks = adds.map((a) => ({ label: a.label, go: () => put(line.to, line.to, a.text, a.under ? line.to : line.to + a.text.length - 1) }));
    }
    const left = need.filter(({ n, s }) => !(spot && n === line.number - 1 && s.a === spot.a)), next = left.find(({ n, s }) => n > line.number - 1 || (n === line.number - 1 && s.a > col)) || left[0];
    const onwards = next && { label: `${need.length} still needed: go to ${need.length === 1 ? 'it' : 'the next'}`, go: () => goTo(next.n, next.s.a + 1, next.s.b - 1) };
    // a press keeps the cursor, and a phone's keyboard, where they are
    const press = (p, cls) => h('button', { type: 'button', class: cls, 'aria-pressed': p.on === undefined ? null : String(p.on), onpointerdown: (e) => e.preventDefault(), onmousedown: (e) => e.preventDefault(), onclick: p.go }, p.label);
    bar.replaceChildren(h('div', { class: 'st-say' }, title || !onwards ? h('b', {}, title || 'Tap an underlined part to see what fits there') : null, onwards ? press(onwards, 'st-next') : null), h('div', { class: 'st-picks' }, picks.map((p) => press(p, 'st-pick'))));
  }

  function addBox() {
    flush();
    if (errors.length) return hooks.notify('Put the lines under the text right first.');
    const box = newBox(S.project, screen(), S.selId), all = lines(), from = all.findIndex((l) => box.after && objectLine(l) === box.after), words = plainLines(all);
    let n = from; if (n >= 0) while (n + 1 < all.length && (words[n + 1].words || /^\s+\S/.test(all[n + 1]))) n++; else { n = all.length - 1; while (n > 0 && !all[n].trim()) n--; }
    const end = view.state.doc.line(n + 1).to, first = !/^\s*-/.test(all[n]), insert = (first ? '\n\n' : '\n') + box.line;
    return put(end, end, insert, end + insert.indexOf('""') + 1);
  }
  function toggleSizes() {
    flush();
    if (errors.length) return hooks.notify('Put the lines under the text right first.');
    const old = text(); places = !places; show(keepBlanks(old, printed())); view.focus();
    return undefined;
  }
  function show(doc) {
    base = printed(); errors = [];
    quietly(() => view.setState(fresh(doc)));
    sizes.textContent = places ? 'Hide sizes and positions' : 'Show sizes and positions';
    mark(); drawWrong(); drawBar();
  }

  return {
    pane,
    // keys pressed here are the text's own. Undo steps through what was typed here, then the app's own changes
    typing: (e) => !!view?.hasFocus && !(e.key.toLowerCase() === 'z' && (e.ctrlKey || e.metaKey) && !(e.shiftKey ? redoDepth(view.state) : undoDepth(view.state))),
    render() {
      pane.hidden = viewNow() !== 'text';
      if (pane.hidden) { if (view && at) { clearTimeout(timer); timer = 0; drafts.set(at, { text: text(), base, places }); } at = null; return; }
      view ||= new EditorView({ parent: host, state: fresh('') });
      const id = screen().id, now = printed();
      if (at !== id) {
        if (at) drafts.set(at, { text: text(), base, places });
        clearTimeout(timer); timer = 0; at = id;
        const left = drafts.get(id);
        show(!left ? now : left.base === now && left.places === places ? left.text : keepBlanks(left.text, now));
        if (left?.base === now && left.text !== now) { errors = readScreenText(S.project, screen(), text(), { places }).errors; drawWrong(); }
      } else if (now !== base) show(keepBlanks(text(), now)); // changed some other way: Undo, Properties, the form button
      else { mark(); drawBar(); }
    },
    select() {
      if (pane.hidden || !view) return;
      const n = mark();
      if (n >= 0 && !view.hasFocus) quietly(() => view.dispatch({ selection: { anchor: view.state.doc.line(n + 1).from }, effects: EditorView.scrollIntoView(view.state.doc.line(n + 1).from, { y: 'nearest', yMargin: 90 }) }));
      drawBar();
    },
  };
}
