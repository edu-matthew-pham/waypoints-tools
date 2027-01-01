// "Keep readingLog in Supabase": the window that makes one table there, or changes it, and checks its rules. The project
// itself is connected in Properties (supabase-props.js). Nothing in the app changes until Keep it there.
import { typedFields } from '../../../event-core/computed.js';
import { S, hooks } from '../state.js';
import { h } from './dom.js';
import { modal } from './sheet-dialogs.js';
import { copyText } from './event-text-view.js';
import { rememberStore } from '../run-engine.js';
import { forgetCopies } from '../online-loader.js';
import { Account, SupabaseProblem } from '../supabase-client.js';
import { lockSettings } from './supabase-lock.js';
import { linkedSettings } from './supabase-linked.js';
import { breakRules, whatCouldGoWrong } from './supabase-safety.js';
import { isOwn, projectOf, useSupabase, fieldsProblem, tableNameFor, tableNameProblem, setupParts, changeParts, newColumns, missingFields, photoColumns, rulesProblem, SHARES, shareOf, sameKind, lockOf, followOf, linkedTo } from '../core/supabase.js';

// share: open it with this choice of who can use the rows (core/supabase.js, SHARES)
export function openTableSetup(tableName, { share } = {}) {
  const table = S.project.variables.find((v) => v.name === tableName), on = projectOf(S.project);
  if (!on) { hooks.openSupabase(); hooks.notify('Connect your Supabase project first. Then choose the table.'); return; }
  const there = isOwn(table) && !!table.source.table, was = shareOf(table), extra = there ? missingFields(table) : [], stopped = fieldsProblem(table);
  let chosen = share ?? was, checked = false, closed = false, typed = '', parts = [], again = false, photosAgain = false;
  // Only the two shared kinds change into each other (sameKind says why), so that's a new table beside the old one
  const fresh = () => !there || !sameKind(chosen, was);
  const suggested = () => tableNameFor(table.name).slice(0, 42) + (there ? ({ '': '_private', organiser: '_organiser', linked: '_linked' }[chosen] ?? '_shared') : '');
  const name = () => (fresh() ? typed || suggested() : table.source.table);
  const columns = () => (fresh() ? Object.fromEntries(typedFields(table.table.fields).map((f) => [f.name, f.name])) : { ...table.source.columns, ...newColumns(table) });
  const fields = typedFields(table.table.fields), locking = lockSettings(fields.map((f) => ({ name: f.name, type: f.type, column: there ? { ...table.source.columns, ...newColumns(table) }[f.name] : f.name })), isOwn(table) && was === 'organiser' ? table.source.lock ?? null : null, () => { again = false; draw(); }, there && was === 'organiser');
  // when a table goes with another, the lock is that one's
  const following = linkedSettings(fields.map((f) => ({ name: f.name, type: f.type, to: f.to, column: there && was === 'linked' ? { ...table.source.columns, ...newColumns(table) }[f.name] : f.name })), S.project.variables.filter((v) => v !== table), there && was === 'linked' ? table.source.follow : null, () => { again = false; draw(); });
  const follow = () => (chosen === 'linked' ? followOf(following.value()) : null);
  const kids = () => (there && was === 'organiser' ? linkedTo(S.project, table) : []);
  // a new table names its columns after the fields, whatever the old one called them
  const photos = () => photoColumns(table, columns(), fresh() ? [] : table.source.photos);
  const lock = () => {
    if (chosen === 'linked') return following.parent()?.source.lock ?? null;
    const l = chosen === 'organiser' ? locking.value() : null;
    if (!l || !there || !fresh()) return l;
    const all = { ...table.source.columns, ...newColumns(table) }, now = (c) => Object.keys(all).find((f) => all[f] === c) ?? c;
    return { ...l, column: now(l.column), only: l.only.map(now) };
  };
  const b = (text) => h('strong', {}, text);
  const btn = (label, id, fn, cls = '') => h('button', { class: 'btn ' + cls, type: 'button', 'data-ab': 'supa-' + id, onclick: fn }, label);
  const say = h('p', { class: 'online-problem', role: 'alert', 'data-ab': 'supa-problem' }), good = h('p', { class: 'supa-good', role: 'status', 'data-ab': 'supa-good' });
  const intro = h('p', {}), beside = h('p', { class: 'online-warn', 'data-ab': 'supa-new-table' }), attack = h('div', { hidden: '' });

  const pick = h('fieldset', { class: 'supa-share' }, h('legend', {}, 'Who can use the rows'), ...Object.entries(SHARES).map(([value, s]) => h('label', {},
    h('input', { type: 'radio', name: 'supa-share', value, checked: value === chosen, 'data-ab': `supa-share:${value || 'private'}`, onchange: () => { chosen = value; again = false; typed = ''; named.value = name(); draw(); } }),
    h('span', {}, b(s.label), h('span', { class: 'muted small' }, s.says)))));
  const lockBox = h('fieldset', { class: 'supa-lockbox', 'data-ab': 'supa-lock' }, locking.el), linkBox = h('fieldset', { class: 'supa-lockbox', 'data-ab': 'supa-linked' }, following.el);
  const named = h('input', { class: 'ctl', id: 'supa-name', value: name(), autocomplete: 'off', spellcheck: 'false', 'data-ab': 'supa-name', oninput: () => {
    const bad = tableNameProblem(named.value);
    if (!bad) typed = named.value;
    draw(); if (bad) { say.textContent = bad; check.disabled = copy.disabled = true; }
  } });
  const nameField = h('div', { class: 'online-field' }, h('label', { for: 'supa-name' }, 'The table’s name in Supabase'), named);

  // each part of the text beside what it does. The whole text shows only if copying fails, to be copied by hand
  const shown = h('div', { class: 'supa-parts', 'data-ab': 'supa-parts' }), whole = h('pre', { class: 'supa-sql', tabindex: '0', hidden: '', 'data-ab': 'supa-copy-text' });
  const copy = btn('Copy the setup text', 'copy', async () => {
    const ok = await copyText(whole.textContent);
    whole.hidden = ok; copy.textContent = ok ? 'Copied. Paste it into Supabase' : 'Couldn’t copy. Select it below and press Ctrl+C';
  }, 'small');
  const check = btn('Check it', 'check', async () => {
    const asked = { name: name(), columns: columns(), chosen, lock: lock(), follow: follow(), parent: following.parent()?.source, photos: photos() };
    say.textContent = ''; check.textContent = 'Checking…'; hold(true);
    try {
      const a = new Account(on), [answer, organisers, pictures] = await a.rulesFor(asked.name, asked.chosen, asked.photos);
      const problem = rulesProblem(answer, asked.name, Object.values(asked.columns), asked.chosen, organisers, asked.lock, asked.follow, { columns: asked.photos, answer: pictures }) || (await a.refusesStrangers(asked.name) ? '' : `People who haven’t signed in can read ${asked.name}.`);
      if (closed) return;
      // the rows aren't locked the way these settings say, and nothing here has changed: offer that part of the text again
      if (problem && !fresh() && !parts.length && ['organiser', 'linked'].includes(asked.chosen) && / lock(s|ing)? rows | hide rows | go by the rules /.test(problem)) { again = true; draw(); }
      if (problem && !fresh() && !parts.length && /pictures/.test(problem) && /setup text/.test(problem)) { photosAgain = true; draw(); }
      checked = !problem; say.textContent = problem;
      if (checked) attack.replaceChildren(breakRules(on, { table: asked.name, columns: asked.columns, share: asked.chosen, lock: asked.lock, photos: asked.photos, ...(asked.follow ? { follow: asked.follow, parent: asked.parent } : {}) }, fields.find((f) => f.type !== 'picture' && (asked.follow || asked.lock) && ![(asked.follow || asked.lock).column, ...(asked.follow || asked.lock).only].includes(asked.columns[f.name])) ?? fields.find((f) => f.type !== 'picture') ?? fields[0]));
    } catch (e) {
      if (!(e instanceof SupabaseProblem)) throw e;
      if (!closed) { checked = false; say.textContent = e.message + (e.detail ? ` It said: “${e.detail}”` : ''); }
    } finally { check.textContent = 'Check it'; hold(false); ready(); if (!closed) (checked ? done : check).focus(); }
  }, 'small');
  const hold = (on) => { check.disabled = named.disabled = pick.disabled = lockBox.disabled = linkBox.disabled = on; };
  const already = h('span', {}, ' If you’ve already made this table, start here.');
  const steps = h('ol', { class: 'online-steps' },
    h('li', {}, copy),
    h('li', {}, 'Paste it into Supabase’s ', h('a', { href: `https://supabase.com/dashboard/project/${encodeURIComponent(new URL(on.address).hostname.split('.')[0])}/sql/new`, target: '_blank', rel: 'noopener noreferrer' }, 'SQL Editor'), ' and press ', b('Run'), '.'),
    h('li', {}, 'Come back and press ', b('Check it'), '.', already));

  const done = btn('', 'keep', () => {
    const t = S.project.variables.find((v) => v.name === tableName);
    if (t && (fresh() || parts.length)) {
      forgetCopies({ variables: [t] }, rememberStore());
      useSupabase(t, { name: name(), columns: columns(), share: chosen, lock: chosen === 'linked' ? null : lock(), follow: follow() }); hooks.commit();
      hooks.notify(chosen === 'organiser' && fresh() ? `${tableName} is now kept in Supabase. To choose an organiser, select Supabase, then look under People.` : !fresh() ? `${tableName} is up to date in Supabase.` : `${tableName} is now kept in Supabase. Use Run to sign in and try it.`);
    }
    close();
  }, 'primary');
  const ready = () => { done.disabled = !checked; attack.hidden = !checked; good.textContent = checked ? '✓ Someone who hasn’t signed in is turned away. ✓ The rules match the ones App Builder wrote.' : ''; };

  // everything that depends on the choice or the name. What was checked was for the old ones
  function draw() {
    checked = false; say.textContent = '';
    lockBox.hidden = chosen !== 'organiser'; linkBox.hidden = chosen !== 'linked';
    const bad = stopped || (chosen === 'organiser' ? locking.problem() : chosen === 'linked' ? following.problem() : ''), changes = !fresh() && (again || (chosen === 'linked' ? JSON.stringify(follow()) !== JSON.stringify(followOf(table.source.follow)) : JSON.stringify(lockOf(lock())) !== JSON.stringify(lockOf(table.source.lock))));
    parts = bad ? [] : fresh() ? setupParts(table, name(), chosen, lock(), follow()) : changeParts(table, chosen, lock(), again, { follow: follow(), linked: kids(), photos: photosAgain });
    whole.textContent = parts.map((p) => p.sql).join('\n'); whole.hidden = true; copy.textContent = 'Copy the setup text';
    shown.replaceChildren(...parts.map((p, n) => h('section', { class: 'supa-part' },
      h('div', {}, h('h4', {}, `${n + 1}. ${p.title}`), h('p', {}, p.says)),
      h('pre', { class: 'supa-sql', tabindex: '0', 'aria-label': `The SQL for: ${p.title}` }, p.sql.trim()))));
    shown.hidden = steps.hidden = !parts.length; nameField.hidden = already.hidden = !fresh();
    intro.textContent = fresh() ? `App Builder has written this from your table’s fields. It makes one new table in your project${chosen === 'organiser' ? ', and a list of who the organisers are if there isn’t one' : ''}. You don’t need to know SQL, the language on the right: each part says what it does.`
      : [extra.length ? `Supabase doesn’t have ${extra.join(' or ')} yet, so nothing typed there is saved.` : '', chosen !== was ? 'The rules in Supabase need to change too. This does it, and the rows stay as they are.' : '', photosAgain ? 'The rules on its pictures need putting back. This does it, and the pictures already there stay.' : '', changes ? `Supabase needs to know about ${chosen === 'linked' ? 'this too. The rows stay as they are' : lock() ? 'the locking. This does it, and the rows stay as they are. Any row already past ' + lock().open + ' is locked straight away' : 'this too. The rows stay as they are'}.` : ''].filter(Boolean).join(' ')
        || `${table.name} is kept in ${table.source.table}, and every field is there. Check that its rules are still the ones App Builder wrote.`;
    beside.hidden = !there || !fresh();
    beside.textContent = beside.hidden ? '' : `This makes a new, empty table. ${{ '': `People saved their rows in ${table.source.table} privately, so they stay private`, organiser: `What’s in ${table.source.table} stays there, for its owners and the organisers`, linked: `What’s in ${table.source.table} stays there, with the rows it belongs to` }[was] ?? 'What’s in the shared one stays shared'}, and this app stops using ${table.source.table}. To have both, close this and add another table to your app instead.`;
    done.textContent = fresh() ? 'Keep it there' : 'Done';
    check.disabled = copy.disabled = !!bad; say.textContent = bad;
    ready();
  }
  const body = h('div', { class: 'online-body' }, pick, lockBox, linkBox, beside, nameField, intro, shown, steps, whole, h('div', {}, check), good, say, attack, whatCouldGoWrong(on.address),
    h('p', { class: 'muted small' }, 'App Builder checks the rules again each time you run the app here. It can’t see your other tables, or who has your secret key.'));
  const { dlg, close } = modal(there ? `${table.name} in Supabase` : `Keep ${table.name} in Supabase`, [body], h('div', { class: 'online-foot' }, h('span', { class: 'spacer' }), btn('Cancel', 'close', () => close()), done));
  dlg.classList.add('online-dlg', 'supa-dlg');
  dlg.addEventListener('close', () => { closed = true; });
  draw();
  if (stopped) named.disabled = pick.disabled = lockBox.disabled = linkBox.disabled = true;
}
