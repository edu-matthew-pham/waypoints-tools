// "Lock rows once they're sent": the settings under Private, with an organiser, in a table's Supabase window
// (supabase-setup.js). The rules they make are in core/supabase.js, under locking. Agreed from plans/roles/lock-mockup.html.
import { h } from './dom.js';
import { list, lockProblem, showsDrafts } from '../core/supabase.js';

// fields: [{ name, type, column }], the table's fields and what each is called in Supabase
// lock: the settings now, or null. inUse: people may have rows there already. changed(): one was changed
//   -> { el, value(): the settings or null, problem(): what's wrong with them, or '' }
export function lockSettings(fields, lock, changed, inUse = false) {
  const texts = fields.filter((f) => f.type !== 'number' && f.type !== 'list');
  const now = { on: !!lock, open: 'Draft', sent: 'Submitted', back: true, all: false, remove: false, ...lock, hides: !!lock?.hide, hide: lock?.hide ?? 'Sent back',
    column: (lock ? texts.find((f) => f.column === lock.column) : texts.find((f) => /^(status|state|stage)$/i.test(f.name)))?.column ?? '',
    only: (lock?.only || []).filter((c) => fields.some((f) => f.column === c)) };
  const nameOf = (column) => fields.find((f) => f.column === column)?.name ?? column;
  const b = (text) => h('strong', {}, text), at = (id) => 'supa-lock-' + id;
  const set = (what) => { Object.assign(now, what); draw(); changed(); };
  const big = (attrs, title, says) => h('label', {}, h('input', attrs), h('span', {}, b(title), h('span', { class: 'muted small' }, says)));
  const tick = (id, key, title, says) => big({ type: 'checkbox', checked: now[key], 'data-ab': at(id), onchange: (e) => set({ [key]: e.target.checked }) }, title, says);

  const status = h('select', { class: 'ctl', id: at('field'), 'data-ab': at('field'), onchange: () => set({ column: status.value, only: now.only.filter((c) => c !== status.value) }) },
    now.column ? null : h('option', { value: '', selected: true, disabled: true }, texts.length ? 'Choose…' : 'No text fields yet'),
    ...texts.map((f) => h('option', { value: f.column, selected: f.column === now.column }, f.name)));
  const word = (key, label) => h('div', { class: 'supa-lock-row' }, h('label', { for: at(key) }, label),
    h('input', { class: 'ctl', id: at(key), value: now[key], maxlength: 60, autocomplete: 'off', 'data-ab': at(key), oninput: (e) => set({ [key]: e.target.value.trim() }) }));
  const blank = h('p', { class: 'muted small' }), only = h('div', { class: 'supa-lock-only' }), sum = h('tbody');
  const some = h('span', {}), radio = (all, title, says) => big({ type: 'radio', name: 'supa-lock-all', checked: now.all === all, 'data-ab': at(all ? 'all' : 'some'), onchange: () => set({ all }) }, title, says);
  const hideWord = word('hide', 'An organiser sends one back by changing it to');
  const settings = h('div', { class: 'supa-lock' },
    h('div', { class: 'supa-lock-row' }, h('label', { for: at('field') }, 'The field that says where a row is up to'), status),
    word('open', 'People can change a row while it says'), word('sent', 'They send it by changing that to'), blank,
    tick('back', 'back', 'People can take it back to fix a mistake', 'Until an organiser changes its status. They fix the same row and send it again, so there’s never a second copy.'),
    tick('hide-on', 'hides', 'Keep rows private until they’re sent', 'An organiser can’t see a row before it’s sent, or while its owner has taken it back. Once people use the table, this stays on.'), hideWord,
    h('fieldset', {}, h('legend', {}, 'Fields only an organiser can fill in'), only),
    h('fieldset', { class: 'supa-share' }, h('legend', {}, 'What an organiser can change in someone’s row'), radio(false, some, 'What the person sent stays as they wrote it.'), radio(true, 'Everything', 'Handy for fixing mistakes, but the person isn’t told.')),
    tick('remove', 'remove', 'An organiser can remove other people’s rows', 'Off, there’s always a record of what people sent. You can still remove one in Supabase.'),
    h('table', { class: 'supa-lock-sum', 'data-ab': at('sum') }, h('thead', {}, h('tr', {}, h('td', {}), h('th', { scope: 'col' }, 'The person'), h('th', { scope: 'col' }, 'An organiser'))), sum));
  const el = h('div', { class: 'supa-share' }, tick('on', 'on', 'Lock rows once they’re sent', 'People can’t change or remove a row after they send it, and only an organiser can approve one.'), settings);

  function draw() {
    const state = now.column ? nameOf(now.column) : 'its status', names = now.only.map(nameOf), open = now.open || '…', theirs = fields.filter((f) => f.column !== now.column && !now.only.includes(f.column)).map((f) => f.name);
    settings.hidden = !now.on; hideWord.hidden = !now.hides;
    if (now.column) status.querySelector('option[value=""]')?.remove();
    blank.textContent = `A blank counts as ${open}. Capital letters matter. Only an organiser can set anything else, such as Approved.`;
    some.textContent = names.length ? `Only ${list([state, ...names])}` : `Only ${state}`;
    const others = fields.filter((f) => f.column !== now.column), have = [...only.querySelectorAll('input')].map((x) => x.value);
    if (have.join() !== others.map((f) => f.column).join()) only.replaceChildren(...others.map((f) => h('label', {}, h('input', { type: 'checkbox', value: f.column, checked: now.only.includes(f.column), 'data-ab': at('only:' + f.name),
      onchange: (e) => set({ only: others.map((x) => x.column).filter((c) => (c === f.column ? e.target.checked : now.only.includes(c))) }) }), f.name)));
    const may = `Can change ${now.all ? 'everything' : list([state, ...names])}${now.remove ? ', or remove it' : ''}`;
    sum.replaceChildren(...[
      [`While it says ${open}`, `Can change ${list(theirs) || 'nothing'}, send it or remove it`, now.hides ? 'Can’t see it' : may],
      ['After it’s sent', now.back ? 'Can take it back, until an organiser changes its status' : 'Can only see it', now.hides ? `${may}. Changing ${state} to ${now.hide || '…'} sends it back` : `${may}. Changing ${state} back to ${open} sends it back`],
      ...(now.hides ? [[`While it says ${now.hide || '…'}`, `Can only change ${state} to ${open}, and then it’s private again`, may]] : []),
      ['Never', 'Can’t approve their own', `Can’t change who it belongs to${now.remove ? '' : ', remove it'}, or approve their own`],
    ].map(([when, person, organiser]) => h('tr', {}, h('th', { scope: 'row' }, when), h('td', {}, person), h('td', {}, organiser))));
  }
  draw();
  const value = () => (now.on ? { column: now.column, open: now.open, sent: now.sent, only: now.only, back: now.back, all: now.all, remove: now.remove, ...(now.hides ? { hide: now.hide } : {}) } : null);
  return { el, value, problem: () => (inUse && showsDrafts(lock, value()) ? `People wrote their rows knowing an organiser couldn’t see them until they were sent. So locking, “Keep rows private until they’re sent”, ${nameOf(lock.column)} and ${lock.open} have to stay as they are.` : now.on ? lockProblem(value()) : '') };
}
