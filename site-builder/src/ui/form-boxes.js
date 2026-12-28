// What a form's box needs besides its name and kind, in the Form part's settings: the choices to pick from, and an app that fills it in.
import { h } from './dom.js';
import { commit, page, state } from '../state.js';
import { cleanOptions, find } from '../core/tree.js';
import { talkingApps } from '../core/behaviour-messages.js';

const box = (id, i) => find(page(), id).node.props.fields[i];

export function boxExtras({ id, i, item, renderProps }) {
  const name = item.label || 'this box', parts = [];
  if (item.kind === 'choice') {
    parts.push(h('label', { for: `box-${i}-choices` }, 'Choices, one on each line'),
      h('textarea', { id: `box-${i}-choices`, 'data-sb': 'box-choices', rows: Math.min(8, Math.max(3, (item.options || []).length + 1)), value: (item.options || []).join('\n'),
        oninput: (e) => { const options = cleanOptions(e.target.value.split('\n')); commit(() => { box(id, i).options = options; }, { key: `${id}-ff-${i}-options` }); } }));
  }
  const apps = [...new Map(talkingApps(state.project, page()).filter((a) => a.messages.sends.length).map((a) => [a.app.slug, a])).values()], { from } = item;
  if (apps.length || from) {
    const all = apps.flatMap((a) => a.messages.sends.map((message) => ({ app: a.app.slug, message, words: `${a.name}: ${message}` }))), now = from && all.findIndex((o) => o.app === from.app && o.message === from.message);
    const pick = h('select', { id: `box-${i}-from`, 'data-sb': 'box-from', 'aria-label': `Who fills in ${name}`, onchange: () => {
      const o = all[pick.value];
      commit(() => { if (o) box(id, i).from = { app: o.app, message: o.message }; else delete box(id, i).from; }, { message: o ? `An app fills in “${name}” now.` : `Visitors fill in “${name}” themselves now.` });
      renderProps(true);
    } }, h('option', { value: '', selected: !from }, 'The visitor'), ...all.map((o, n) => h('option', { value: String(n), selected: n === now }, o.words)),
    now === -1 ? h('option', { value: 'gone', selected: true }, `${from.app}: ${from.message} (missing)`) : '');
    parts.push(h('label', { for: `box-${i}-from` }, 'Filled in by'), pick,
      now === -1 ? h('p', { class: 'g-note warn', role: 'status' }, 'That app isn’t on this page, or doesn’t send this any more. Pick again, or visitors fill it in themselves.')
        : from ? h('p', { class: 'hint' }, 'When the app sends this, it goes in the box. Visitors can still change it.') : '');
  }
  return parts.length ? h('div', { class: 'form-ed-more' }, ...parts) : '';
}
