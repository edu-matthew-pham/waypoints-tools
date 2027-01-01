// "Goes with another table": the settings for a table whose rows each belong to a row in another, in its Supabase window
// (supabase-setup.js). The rules they make are in core/supabase.js, under rows that belong to a row.
import { typedFields } from '../../../event-core/computed.js';
import { h } from './dom.js';
import { hasOrganiser, list, soundTable } from '../core/supabase.js';

// fields: [{ name, type, to, column }], this table's. tables: the app's others. follow: the settings now, or null
//   -> { el, value(): the settings, problem(), parent(): the table it goes with }
export function linkedSettings(fields, tables, follow, changed) {
  const able = tables.filter((v) => hasOrganiser(v) && soundTable(v.source)), here = fields.filter((f) => f.type !== 'list');
  const keysOf = (v) => (v ? typedFields(v.table.fields).filter((f) => f.type !== 'list' && v.source.columns[f.name]).map((f) => ({ name: f.name, column: v.source.columns[f.name] })) : []);
  // a field that links to it, or is named after it: claims -> claimId, claimNo, claim
  const guess = (v) => {
    const one = v?.name.replace(/ies$/, 'y').replace(/s$/, '').toLowerCase(), f = v && (here.find((x) => x.type === 'link' && x.to === v.name) ?? here.find((x) => x.name.toLowerCase().startsWith(one)));
    const keys = keysOf(v), same = f && f.type !== 'link' && (keys.find((k) => k.name === f.name) ?? keys.find((k) => f.name.toLowerCase() === one + k.name.toLowerCase()));
    return { column: f?.column ?? '', key: (same || keys[0])?.column ?? '' };
  };
  const first = able.find((v) => v.source.table === follow?.table) ?? able.find((v) => guess(v).column) ?? able[0];
  const now = { only: [], log: false, ...guess(first), ...(follow && first?.source.table === follow.table ? follow : {}), table: first?.source.table ?? '' };
  const parent = () => able.find((v) => v.source.table === now.table);
  const at = (id) => 'supa-linked-' + id, b = (text) => h('strong', {}, text);
  const set = (what) => { Object.assign(now, what); now.only = now.only.filter((c) => c !== now.column); draw(); changed(); };
  const pick = (id, label) => { const el = h('select', { class: 'ctl', id: at(id), 'data-ab': at(id) }); return { el, row: h('div', { class: 'supa-lock-row' }, h('label', { for: at(id) }, label), el) }; };
  const fill = (el, options, value, none) => el.replaceChildren(...(options.some((o) => o.value === value) ? [] : [h('option', { value: '', selected: true, disabled: true }, none)]), ...options.map((o) => h('option', { value: o.value, selected: o.value === value }, o.name)));
  const which = pick('table', 'The table they go with'), column = pick('column', ''), key = pick('key', '');
  which.el.addEventListener('change', () => { const v = able.find((x) => x.source.table === which.el.value); set({ table: v.source.table, ...guess(v) }); });
  column.el.addEventListener('change', () => set({ column: column.el.value })); key.el.addEventListener('change', () => set({ key: key.el.value }));
  const only = h('div', { class: 'supa-lock-only' }), onlyBox = h('fieldset', {}, h('legend', {}, 'Fields only an organiser can fill in'), only), says = h('p', { class: 'muted small', 'data-ab': at('says') });
  const logs = h('label', {}, h('input', { type: 'checkbox', checked: now.log, 'data-ab': at('log'), onchange: (e) => set({ log: e.target.checked }) }),
    h('span', {}, b('Only add to it, like notes or a history'), h('span', { class: 'muted small' }, 'The person and an organiser can both add rows at any time, even after it’s sent. Nobody can change or remove one.')));
  const el = h('div', { class: 'supa-lock supa-share' }, which.row, column.row, key.row, logs, onlyBox, says);

  function draw() {
    const v = parent(), l = v?.source.lock, nameOf = (c) => fields.find((f) => f.column === c)?.name ?? c;
    el.hidden = !able.length;
    fill(which.el, able.map((x) => ({ name: x.name, value: x.source.table })), now.table, 'Choose…');
    fill(column.el, here.map((f) => ({ name: f.name, value: f.column })), now.column, 'Choose…'); fill(key.el, keysOf(v).map((k) => ({ name: k.name, value: k.column })), now.key, 'Choose…');
    column.row.firstChild.textContent = `The field here that says which row of ${v?.name ?? 'it'}`; key.row.firstChild.textContent = `The field in ${v?.name ?? 'it'} that it matches`;
    onlyBox.hidden = now.log;
    const others = fields.filter((f) => f.column !== now.column);
    if ([...only.querySelectorAll('input')].map((x) => x.value).join() !== others.map((f) => f.column).join()) only.replaceChildren(...others.map((f) => h('label', {}, h('input', { type: 'checkbox', value: f.column, checked: now.only.includes(f.column), 'data-ab': at('only:' + f.name),
      onchange: (e) => set({ only: others.map((x) => x.column).filter((c) => (c === f.column ? e.target.checked : now.only.includes(c))) }) }), f.name)));
    const may = l && !l.all ? (now.only.length ? `can change only ${list(now.only.map(nameOf))}` : 'can only look') : 'can add and change rows too';
    says.textContent = !v ? '' : `${now.log ? '' : l ? `The person can add, change and remove rows only while ${v.name} says ${l.open}. An organiser ${may}. ` : `The person can add, change and remove rows at any time, and an organiser ${may}. `}If a row of ${v.name} is removed, the rows that belong to it go too.`;
  }
  draw();
  const value = () => ({ table: now.table, key: now.key, column: now.column, only: now.only, log: now.log });
  const problem = () => (!able.length ? 'First keep the other table in Supabase, as “Private, with an organiser”. Then come back to this one.' : !now.column ? `Choose the field here that says which row of ${parent()?.name ?? 'it'} each one belongs to. If there isn’t one, add it to the table first.` : !now.key ? 'Choose the field it matches.' : '');
  return { el, value, problem, parent };
}
