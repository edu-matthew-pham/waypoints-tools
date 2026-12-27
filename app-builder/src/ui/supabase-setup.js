// "Use my Supabase project": the window that connects a table to the maker's own project, in four steps
// (plans/supabase-plan.md). Core knowledge is in core/supabase.js; this only asks and shows.
//   1. what the maker takes on   2. the address and key   3. make the table and check its rules   4. add the people
// Nothing in the app changes until the last step: onDone gets { address, key, name, columns }. A table that's already connected
// opens at step 3, to add new fields or check the rules again.
import { h } from './dom.js';
import { modal } from './sheet-dialogs.js';
import { copyText } from './event-text-view.js';
import { Account, SupabaseProblem } from '../supabase-client.js';
import { ADDRESS_HELP, readProjectAddress, keyProblem, fieldsProblem, tableNameFor, tableNameProblem, setupText, newColumns, addFieldsText, rulesProblem, newPasswordText, madePassword } from '../core/supabase.js';

// shared: the project another table in this app already uses, or null
export function openSupabaseSetup({ table, shared = null, account = (p) => new Account(p), onDone }) {
  const connected = !!table.source?.address;
  let address = table.source?.address || shared?.address || '', key = table.source?.key || shared?.key || '';
  let name = table.source?.table || tableNameFor(table.name), checked = false, closed = false, adult = connected || !!shared;
  const say = h('p', { class: 'online-problem', role: 'alert', 'data-ab': 'supa-problem' });
  const head = h('div', { class: 'online-step' }), body = h('div', { class: 'online-body' }), foot = h('div', { class: 'online-foot' });
  const btn = (label, id, fn, primary) => h('button', { class: 'btn' + (primary ? ' primary' : ''), type: 'button', 'data-ab': 'supa-' + id, onclick: fn }, label);
  const show = (n, title, parts, buttons) => {
    say.textContent = '';
    head.replaceChildren(h('h3', { tabindex: '-1' }, title), h('span', { class: 'muted' }, `Step ${n} of 4`));
    body.replaceChildren(...parts.filter(Boolean)); foot.replaceChildren(h('span', { class: 'spacer' }), ...buttons);
    head.firstChild.focus();
  };
  const b = (text) => h('strong', {}, text);
  // a block of SQL and its Copy button
  const sql = (text, id) => {
    const copy = btn('Copy the setup text', id, async () => { copy.textContent = (await copyText(text())) ? 'Copied. Paste it into Supabase' : 'Couldn’t copy. Select it and press Ctrl+C'; });
    const pre = h('pre', { class: 'supa-sql', tabindex: '0', 'data-ab': id + '-text' }, text());
    return { pre, copy, again: () => { pre.textContent = text(); copy.textContent = 'Copy the setup text'; } };
  };

  // ---------- 1 ----------
  const start = () => {
    const tick = h('input', { type: 'checkbox', 'data-ab': 'supa-adult', checked: adult }), next = btn('Next', 'next', connect, true);
    const ready = () => { adult = tick.checked; next.disabled = !adult; };
    tick.onchange = ready;
    const problem = fieldsProblem(table);
    show(1, 'Before you start', [
      h('p', {}, 'People will sign in to your app. Each person sees and changes only their own rows, on any device. The rows live in your own Supabase project, so App Builder never has them.'),
      h('div', { class: 'online-warn' },
        h('p', {}, b('You’ll be looking after other people’s details.')),
        h('p', {}, 'You can see everything they save. If someone asks you to show or delete theirs, that’s your job.'),
        h('p', {}, 'Don’t use it for students, health details, or anything that would hurt someone if it got out.')),
      h('p', {}, b('Good to know: '), 'a free project can pause after about a week with little use. Your rows are kept, and you can start it again in Supabase.'),
      h('p', {}, 'People use your app from its exported web page (Share › Web app). A play link shows only the example rows.'),
      h('label', { class: 'online-sure' }, tick, h('span', {}, 'I’m an adult, and I’ll look after this data.')), say,
    ], [btn('Cancel', 'cancel', () => close()), next]);
    ready();
    if (problem) { say.textContent = problem; tick.disabled = next.disabled = true; }
  };

  // ---------- 2 ----------
  const connect = () => {
    const attrs = { class: 'ctl', autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'supa-say' };
    const at = h('input', { ...attrs, type: 'url', id: 'supa-address', value: address, 'data-ab': 'supa-address' });
    const k = h('input', { ...attrs, type: 'text', id: 'supa-key', value: key, placeholder: 'sb_publishable_…', 'data-ab': 'supa-key' });
    // a secret key goes as soon as it's pasted, before anything else can happen to it
    k.oninput = () => { const p = keyProblem(k.value); say.textContent = p?.secret ? p.message : ''; if (p?.secret) k.value = ''; };
    at.oninput = () => { say.textContent = ''; };
    if (shared) at.readOnly = k.readOnly = true;
    show(2, 'Connect your project', [
      shared ? h('p', {}, 'This app already uses this project for another table. One app signs in to one project.') : h('ol', { class: 'online-steps' },
        h('li', {}, 'In ', h('a', { href: 'https://supabase.com/dashboard', target: '_blank', rel: 'noopener noreferrer' }, 'Supabase'), ', make a project. Choose the region nearest the people using your app.'),
        h('li', {}, 'Copy your project’s address from the top of the browser.'),
        h('li', {}, 'Open ', b('Project Settings'), ', then ', b('API Keys'), '. Copy the ', b('publishable'), ' key, never a secret one.')),
      h('div', { class: 'online-field' }, h('label', { for: 'supa-address' }, 'Project address'), at),
      h('div', { class: 'online-field' }, h('label', { for: 'supa-key' }, 'Publishable key'), k), say,
    ], [btn('Back', 'back', start), btn('Next', 'next', () => {
      const a = readProjectAddress(at.value), p = keyProblem(k.value);
      if (!a) { say.textContent = ADDRESS_HELP; at.focus(); return; }
      if (p) { say.textContent = p.message; k.focus(); return; }
      if (a !== address) checked = false;
      address = a; key = k.value.trim(); make();
    }, true)]);
    say.id = 'supa-say';
  };

  // ---------- 3 ----------
  const make = () => {
    const extra = connected ? Object.keys(newColumns(table)) : [], stopped = fieldsProblem(table);
    const text = sql(() => (connected ? addFieldsText(table) : setupText(table, name)), 'supa-copy');
    const good = h('p', { class: 'supa-good', role: 'status', 'data-ab': 'supa-good' });
    const next = btn('Next', 'next', people, true);
    const ready = () => { next.disabled = !checked; good.textContent = checked ? '✓ Someone who hasn’t signed in is turned away. ✓ The rules match the ones App Builder wrote.' : ''; };
    const named = h('input', { class: 'ctl', id: 'supa-name', value: name, autocomplete: 'off', spellcheck: 'false', 'data-ab': 'supa-name', oninput: () => {
      checked = false; ready();
      say.textContent = tableNameProblem(named.value); check.disabled = !!say.textContent;
      if (!say.textContent) { name = named.value; text.again(); }
    } });
    const check = btn('Check the rules', 'check', async () => {
      say.textContent = ''; check.textContent = 'Checking…'; check.disabled = named.disabled = true;
      try {
        const a = account({ address, key }), columns = connected ? { ...table.source.columns, ...newColumns(table) } : Object.fromEntries(table.table.fields.map((f) => [f.name, f.name]));
        const problem = rulesProblem(await a.rules(name), name, Object.values(columns)) || (await a.refusesStrangers(name) ? '' : `People who haven’t signed in can read ${name}.`);
        if (closed) return;
        checked = !problem; say.textContent = problem;
      } catch (e) {
        if (!(e instanceof SupabaseProblem)) throw e;
        if (!closed) { checked = false; say.textContent = e.message + (e.detail ? ` It said: “${e.detail}”` : ''); }
      } finally { check.textContent = 'Check the rules'; check.disabled = named.disabled = false; ready(); if (!closed) (checked ? next : check).focus(); }
    });
    const steps = h('ol', { class: 'online-steps' },
      h('li', {}, 'Copy the setup text. ', text.copy),
      h('li', {}, 'In Supabase, open the ', b('SQL Editor'), ', paste it in and press ', b('Run'), '.'),
      h('li', {}, 'Come back and check it. ', check));
    text.copy.classList.add('small'); check.classList.add('small');
    show(3, connected ? (extra.length ? 'Add the new fields' : 'Check the rules') : 'Make the table and its rules', connected && !extra.length
      ? [h('p', {}, `${table.name} is kept in ${name}, and every field is there. Check that its rules are still the ones App Builder wrote.`), h('div', {}, check), good, say]
      : [h('p', {}, connected ? `Supabase doesn’t have ${extra.join(' or ')} yet, so nothing typed there is saved.` : 'App Builder has written this from your table’s fields. It makes one new table, where each person can reach only their own rows.'),
        connected ? null : h('div', { class: 'online-field' }, h('label', { for: 'supa-name' }, 'The table’s name in Supabase'), named),
        text.pre, steps, good, say,
        h('p', { class: 'muted small' }, 'App Builder checks again each time you run the app here. It can only compare the rules with the ones it wrote. It can’t see your other tables, or who has your secret key.')],
    [btn('Back', 'back', connect), next]);
    ready();
    if (stopped) { say.textContent = stopped; check.disabled = next.disabled = true; }
  };

  // ---------- 4 ----------
  const people = () => {
    const email = h('input', { class: 'ctl', type: 'email', id: 'supa-forgot', autocomplete: 'off', placeholder: 'ana@example.com', 'data-ab': 'supa-forgot' });
    const made = h('p', { class: 'muted small', role: 'status', 'data-ab': 'supa-made' });
    const line = btn('Copy a line that sets a new password', 'forgot-copy', async () => {
      if (!/^\S+@\S+$/.test(email.value.trim())) { made.textContent = 'Type their email first.'; email.focus(); return; }
      const password = madePassword();
      made.textContent = (await copyText(newPasswordText(email.value, password))) ? `Copied. Run it in the SQL Editor, then give them this password: ${password}` : 'Couldn’t copy.';
    });
    show(4, 'Add the people', [
      h('p', {}, 'Only people you add can sign in.'),
      h('ol', { class: 'online-steps' },
        h('li', {}, 'In Supabase, open ', b('Authentication'), ', then ', b('Sign In / Providers'), '. Turn off ', b('Allow new users to sign up'), '.'),
        h('li', {}, 'Under ', b('Users'), ', choose ', b('Add user'), ', then the option to create one. Type their email and a first password, and tick ', b('Auto Confirm User'), ' if it’s there.'),
        h('li', {}, 'Give them that password yourself. They can change it in your app.')),
      h('p', { class: 'muted small' }, 'If Supabase can’t add someone, wait a few minutes and try again.'),
      h('div', { class: 'online-warn' }, h('p', {}, b('Try it as two made-up people first.')), h('p', {}, 'Add ana@example.com and ben@example.com, then use Run to sign in as each one. Neither should see the other’s rows.')),
      h('details', { class: 'supa-forgot' }, h('summary', {}, 'Someone forgot their password'),
        h('p', {}, 'Supabase’s own email only reaches your project’s team, so you set a new one for them. Don’t delete them and add them again, because that deletes their rows.'),
        h('div', { class: 'online-field' }, h('label', { for: 'supa-forgot' }, 'Their email'), email), h('div', {}, line), made),
    ], [btn('Back', 'back', make), btn('Finish', 'finish', () => {
      onDone({ address, key, name, columns: connected ? { ...table.source.columns, ...newColumns(table) } : null }); close();
    }, true)]);
  };

  const { dlg, close } = modal(`Rows for ${table.name}`, [head, body], foot);
  dlg.classList.add('online-dlg');
  dlg.addEventListener('close', () => { closed = true; });
  if (connected) make(); else start();
  return { close };
}
