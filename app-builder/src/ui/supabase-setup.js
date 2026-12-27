// "Keep readingLog in Supabase": the window that makes one table there, or adds fields to it, and checks its rules. The project
// itself is connected in Properties (supabase-props.js). Nothing in the app changes until Keep it there.
import { S, hooks } from '../state.js';
import { h } from './dom.js';
import { modal } from './sheet-dialogs.js';
import { copyText } from './event-text-view.js';
import { rememberStore } from '../run-engine.js';
import { forgetCopies } from '../online-loader.js';
import { Account, SupabaseProblem } from '../supabase-client.js';
import { isOwn, projectOf, useSupabase, fieldsProblem, tableNameFor, tableNameProblem, setupText, newColumns, addFieldsText, rulesProblem } from '../core/supabase.js';

export function openTableSetup(tableName) {
  const table = S.project.variables.find((v) => v.name === tableName), on = projectOf(S.project);
  if (!on) { hooks.openSupabase(); hooks.notify('Connect your Supabase project first. Then choose the table.'); return; }
  const there = isOwn(table) && !!table.source.table, extra = there ? Object.keys(newColumns(table)) : [], stopped = fieldsProblem(table);
  let name = there ? table.source.table : tableNameFor(table.name), checked = false, closed = false;
  const b = (text) => h('strong', {}, text);
  const btn = (label, id, fn, cls = '') => h('button', { class: 'btn ' + cls, type: 'button', 'data-ab': 'supa-' + id, onclick: fn }, label);
  const say = h('p', { class: 'online-problem', role: 'alert', 'data-ab': 'supa-problem' }), good = h('p', { class: 'supa-good', role: 'status', 'data-ab': 'supa-good' });
  const text = () => (there ? addFieldsText(table) : setupText(table, name));
  const pre = h('pre', { class: 'supa-sql', tabindex: '0', 'data-ab': 'supa-copy-text' }, stopped ? '' : text());
  const copy = btn('Copy the setup text', 'copy', async () => { copy.textContent = (await copyText(text())) ? 'Copied. Paste it into Supabase' : 'Couldn’t copy. Select it and press Ctrl+C'; }, 'small');
  const done = btn(there ? 'Done' : 'Keep it there', 'keep', () => {
    if (!there || extra.length) {
      const t = S.project.variables.find((v) => v.name === tableName);
      if (t) {
        forgetCopies({ variables: [t] }, rememberStore());
        useSupabase(t, { name, columns: there ? { ...t.source.columns, ...newColumns(t) } : null }); hooks.commit();
        hooks.notify(there ? `Supabase now has every field of ${tableName}.` : `${tableName} is now kept in Supabase. Use Run to sign in and try it.`);
      }
    }
    close();
  }, 'primary');
  const ready = () => { done.disabled = !checked; good.textContent = checked ? '✓ Someone who hasn’t signed in is turned away. ✓ The rules match the ones App Builder wrote.' : ''; };
  const named = h('input', { class: 'ctl', id: 'supa-name', value: name, autocomplete: 'off', spellcheck: 'false', 'data-ab': 'supa-name', oninput: () => {
    checked = false; ready();
    say.textContent = tableNameProblem(named.value); check.disabled = !!say.textContent;
    if (!say.textContent) { name = named.value; pre.textContent = text(); copy.textContent = 'Copy the setup text'; }
  } });
  const check = btn('Check it', 'check', async () => {
    say.textContent = ''; check.textContent = 'Checking…'; check.disabled = named.disabled = true;
    try {
      const a = new Account(on), columns = there ? { ...table.source.columns, ...newColumns(table) } : Object.fromEntries(table.table.fields.map((f) => [f.name, f.name]));
      const problem = rulesProblem(await a.rules(name), name, Object.values(columns)) || (await a.refusesStrangers(name) ? '' : `People who haven’t signed in can read ${name}.`);
      if (closed) return;
      checked = !problem; say.textContent = problem;
    } catch (e) {
      if (!(e instanceof SupabaseProblem)) throw e;
      if (!closed) { checked = false; say.textContent = e.message + (e.detail ? ` It said: “${e.detail}”` : ''); }
    } finally { check.textContent = 'Check it'; check.disabled = named.disabled = false; ready(); if (!closed) (checked ? done : check).focus(); }
  }, 'small');
  const paste = [
    pre,
    h('ol', { class: 'online-steps' },
      h('li', {}, copy),
      h('li', {}, 'Paste it into Supabase’s ', h('a', { href: `https://supabase.com/dashboard/project/${encodeURIComponent(new URL(on.address).hostname.split('.')[0])}/sql/new`, target: '_blank', rel: 'noopener noreferrer' }, 'SQL Editor'), ' and press ', b('Run'), '.'),
      h('li', {}, check, there ? null : ' If you’ve already made this table, start here.')),
  ];
  const body = h('div', { class: 'online-body' }, ...(there && !extra.length
    ? [h('p', {}, `${table.name} is kept in ${name}, and every field is there. Check that its rules are still the ones App Builder wrote.`), h('div', {}, check)]
    : [h('p', {}, there ? `Supabase doesn’t have ${extra.join(' or ')} yet, so nothing typed there is saved.` : 'App Builder has written this from your table’s fields. It makes one new table in your project, where each person can reach only their own rows.'),
      there ? null : h('div', { class: 'online-field' }, h('label', { for: 'supa-name' }, 'The table’s name in Supabase'), named), ...paste]),
  good, say,
  h('p', { class: 'muted small' }, 'App Builder checks the rules again each time you run the app here. It can’t see your other tables, or who has your secret key.'));
  const { dlg, close } = modal(there ? `${table.name} in Supabase` : `Keep ${table.name} in Supabase`, [body], h('div', { class: 'online-foot' }, h('span', { class: 'spacer' }), btn('Cancel', 'close', () => close()), done));
  dlg.classList.add('online-dlg');
  dlg.addEventListener('close', () => { closed = true; });
  ready();
  if (stopped) { say.textContent = stopped; check.disabled = copy.disabled = named.disabled = true; }
}
