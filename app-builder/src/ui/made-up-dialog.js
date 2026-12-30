// "Made-up rows": fill a table with test data, so nobody types real details into an app they're trying out
// (core/made-up-rows.js). Straight away, or by asking an AI somewhere else: copy a prompt, paste its answer back.
// onRows(rows, replace) puts them in the table; Copy for Google Sheets leaves the app alone.
import { typedFields } from '../../../event-core/computed.js';
import { h } from './dom.js';
import { modal } from './sheet-dialogs.js';
import { copyText } from './event-text-view.js';
import { madeUpRows, rowsToPaste, rowsPrompt, readRows } from '../core/made-up-rows.js';

export function openMadeUp({ table, project, onRows }) {
  let rows = [];
  const say = h('p', { class: 'online-problem', role: 'alert', 'data-ab': 'made-problem' });
  const look = h('div', { class: 'online-match', 'data-ab': 'made-preview' }), status = h('span', { class: 'muted', role: 'status', 'data-ab': 'made-status' });
  const btn = (label, name, fn, primary) => h('button', { class: 'btn' + (primary ? ' primary' : ''), type: 'button', 'data-ab': 'made-' + name, onclick: fn }, label);
  const copied = async (text, done) => { status.textContent = (await copyText(text)) ? done : 'Couldn’t copy. Your browser may be blocking it.'; };

  const many = h('input', { class: 'ctl', type: 'number', min: '1', max: '100', value: '6', id: 'made-count', 'data-ab': 'made-count', oninput: () => ask() });
  const count = () => Math.min(100, Math.max(1, Math.floor(Number(many.value)) || 6));
  const about = h('input', { class: 'ctl', id: 'made-about', placeholder: 'an under-14s netball club in winter', 'data-ab': 'made-about', oninput: () => ask() });
  const prompt = h('textarea', { class: 'ctl', rows: '6', readonly: true, 'aria-label': 'Prompt for an AI', 'data-ab': 'made-prompt' });
  const ask = () => { prompt.value = rowsPrompt(table, { count: count(), about: about.value }); };
  const back = h('textarea', { class: 'ctl', rows: '4', spellcheck: 'false', id: 'made-back', 'data-ab': 'made-back', oninput: () => {
    if (!back.value.trim()) { say.textContent = ''; show([]); return; }
    const r = readRows(table, back.value);
    say.textContent = r.error ? r.error + '.' : '';
    show(r.rows || [], r.missing);
  } });
  const uses = [btn('Copy for Google Sheets', 'copy', () => copied(rowsToPaste(table, rows), 'Copied. Click cell A1 in a new sheet and paste.')),
    btn('Replace the rows', 'replace', () => { onRows(rows, true); close(); }), btn('Add these rows', 'add', () => { onRows(rows, false); close(); }, true)];
  const show = (next, missing = []) => {
    rows = next; status.textContent = missing.length ? `No values for ${missing.join(', ')}, so those are blank.` : '';
    uses.forEach((b) => { b.disabled = !rows.length; });
    const fields = typedFields(table.table.fields).map((f) => f.name), text = (v) => (Array.isArray(v) ? v.join(', ') : String(v ?? ''));
    look.replaceChildren(...(rows.length ? [h('table', {}, h('thead', {}, h('tr', {}, fields.map((f) => h('th', { scope: 'col' }, f)))),
      h('tbody', {}, rows.slice(0, 5).map((r) => h('tr', {}, fields.map((f) => h('td', {}, text(r[f]))))))),
    ...(rows.length > 5 ? [h('p', { class: 'muted' }, `and ${rows.length - 5} more`)] : [])] : []));
  };

  const { dlg, close } = modal(`Made-up rows for ${table.name}`, h('div', { class: 'online-body' },
    h('p', {}, 'Use these to try your app without anyone’s real details.'),
    h('div', { class: 'made-row' }, h('label', { for: 'made-count' }, 'How many?'), many,
      btn('Make them up', 'make', () => { back.value = ''; say.textContent = ''; show(madeUpRows(table, count(), { project })); }, true)),
    h('details', { class: 'made-ai', 'data-ab': 'made-ai' }, h('summary', {}, 'Or ask an AI for rows that suit your app'),
      h('div', { class: 'online-body' },
        h('div', { class: 'online-field' }, h('label', { for: 'made-about' }, 'What are they about? (no real names or details)'), about),
        h('div', { class: 'online-field' }, prompt, btn('Copy the prompt', 'copy-prompt', () => copied(prompt.value, 'Copied. Paste it into an AI chat.'))),
        h('div', { class: 'online-field' }, h('label', { for: 'made-back' }, 'Paste its answer here'), back))),
    say, look, status), h('div', { class: 'online-foot' }, h('span', { class: 'spacer' }), ...uses));
  dlg.classList.add('online-dlg');
  ask(); show([]); many.focus();
  return { close };
}
