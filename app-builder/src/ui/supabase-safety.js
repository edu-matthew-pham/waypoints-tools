// The rules, seen working, and what they don't cover. A maker is looking after other people's rows, so they get to try to
// break the rules themselves, not only be told that they hold.
import { h } from './dom.js';
import { SupabaseProblem } from '../supabase-client.js';
import { tryRules, tryLinked } from '../rules-trial.js';

const b = (text) => h('strong', {}, text);
const link = (href, text) => h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text);

const SAYS = {
  read: { held: (a, x) => `${x} asked for everyone’s rows. None of ${a}’s came back.`, broke: (a, x) => `${x} could read other people’s rows.`, shared: (a, x) => `${x} could see ${a}’s row.` },
  change: { held: (a, x) => `${x} tried to change ${a}’s row. It stayed the same.`, broke: (a, x) => `${x} changed ${a}’s row.`, shared: (a, x) => `${x} could change ${a}’s row.` },
  take: { held: (a, x) => `${x} tried to make ${a}’s row their own. It’s still ${a}’s.`, broke: (a, x) => `${x} made ${a}’s row their own.` },
  delete: { held: (a, x) => `${x} tried to delete ${a}’s row. It’s still there.`, broke: (a, x) => `${x} deleted ${a}’s row.`, shared: (a, x) => `${x} could delete ${a}’s row.` },
  add: { held: (a, x) => `${x} tried to add a row in ${a}’s name. Supabase refused it.`, broke: (a, x) => `${x} added a row in ${a}’s name.` },
  photo: { held: (a, x) => `${x} asked for the picture in ${a}’s row. Supabase refused it.`, broke: (a, x) => `${x} could see the picture in ${a}’s row.`, shared: (a, x) => `${x} could see the picture in ${a}’s row.` },
  photocut: { held: (a, x) => `${x} tried to delete the picture in ${a}’s row. It’s still there.`, broke: (a, x) => `${x} deleted the picture in ${a}’s row.` },
  photokeep: { held: (a) => `${a} tried to delete a picture while the row still used it. It’s still there.`, broke: (a) => `${a} deleted a picture while the row still used it.` },
  photoout: { held: () => 'Someone who hasn’t signed in asked for the picture. Supabase refused it.', broke: () => 'Someone who hasn’t signed in could see the picture.' },
  promote: { held: (a, x) => `${x} tried to make themselves an organiser. Supabase refused it.`, broke: (a, x) => `${x} made themselves an organiser. Take them off the list: Supabase, then People, in Properties.` },
  sees: { held: (a, x, o) => `${o} couldn’t see ${a}’s row, so they aren’t an organiser yet. Add them under People in Supabase’s Properties.`, shared: (a, x, o) => `${o} could see ${a}’s row.` },
  answers: { held: (a, x, o) => `${o} couldn’t change ${a}’s row.`, shared: (a, x, o) => `${o} could change ${a}’s row.` },
  keeps: { held: (a, x, o) => `${o} tried to make ${a}’s row their own. It’s still ${a}’s.`, broke: (a, x, o) => `${o} made ${a}’s row their own.` },
  decide: { held: (a) => `${a} tried to approve their own row. Supabase refused it.`, broke: (a) => `${a} could set anything as the answer to their own row.` },
  sent: { held: (a) => `${a} sent the row, then tried to change it. It stayed the same.`, broke: (a) => `${a} changed a row after sending it.` },
  early: { held: (a, x, o) => `${o} looked for ${a}’s row before it was sent. Supabase showed nothing.`, broke: (a, x, o) => `${o} could see ${a}’s row before it was sent.` },
  rewrite: { held: (a, x, o) => `${o} tried to change what ${a} wrote. It stayed the same.`, broke: (a, x, o) => `${o} changed what ${a} wrote.` },
  erase: { held: (a, x, o) => `${o} tried to remove ${a}’s row. It’s still there.`, broke: (a, x, o) => `${o} removed ${a}’s row.` },
  slip: { held: (a, x) => `${x} tried to add a row to what’s ${a}’s. Supabase refused it.`, broke: (a, x) => `${x} added a row to what’s ${a}’s.` },
  fixed: { held: (a) => `${a} tried to change a row after adding it. It stayed the same.`, broke: (a) => `${a} changed a row after adding it.` },
  late: { held: (a) => `${a} sent it, then tried to change a row in it. It stayed the same.`, broke: (a) => `${a} changed a row in something they’d sent.` },
  stranger: { held: () => 'Someone who hasn’t signed in asked to read the table. Supabase refused.', broke: () => 'Someone who hasn’t signed in could read the table.' },
};

// Signs in as two made-up people, and has the second go after the first's row. source: the table's { table, columns, share }; field: one of its fields
export function breakRules(project, source, field) {
  const person = (legend, id, email) => {
    const at = h('input', { class: 'ctl', type: 'email', value: email, autocomplete: 'off', required: '', 'aria-label': `${legend}: email`, 'data-ab': `supa-${id}-email` });
    const password = h('input', { class: 'ctl', type: 'password', placeholder: 'Password', autocomplete: 'new-password', required: '', 'aria-label': `${legend}: password`, 'data-ab': `supa-${id}-password` });
    return { at, password, el: h('fieldset', {}, h('legend', {}, legend), at, password) };
  };
  const owner = person('Owns a row', 'owner', 'ana@example.com'), other = person('Tries to get at it', 'other', 'ben@example.com');
  const organiser = ['organiser', 'linked'].includes(source.share) ? person('An organiser', 'organiser', 'olive@example.com') : null, people = [owner, other, organiser].filter(Boolean);
  const say = h('p', { class: 'online-problem', role: 'alert', 'data-ab': 'supa-break-problem' }), out = h('div', { role: 'status', 'data-ab': 'supa-tries' });
  const go = h('button', { class: 'btn small', type: 'submit', 'data-ab': 'supa-break' }, 'Try to break them');
  const run = async (e) => {
    e.preventDefault();
    if (go.disabled) return;
    const who = people.map((p) => ({ email: p.at.value, password: p.password.value }));
    go.disabled = true; go.textContent = 'Trying…'; say.textContent = ''; out.replaceChildren();
    try {
      const { same, already, tries, left } = await (source.follow ? tryLinked : tryRules)(project, source, field, who[0], who[1], { organiser: who[2] });
      for (const p of people) p.password.value = '';
      if (same) { say.textContent = organiser ? 'Two of those are the same person. Use three.' : 'Those are the same person. Use two.'; return; }
      const names = who.map((p) => p.email.trim().split('@')[0]);
      if (already) { say.textContent = `${names[1]} is an organiser, so they’re meant to see everything. Use someone who isn’t.`; return; }
      out.replaceChildren(h('ul', { class: 'supa-tries' }, ...tries.map((t) => h('li', { class: t.allowed ? '' : t.held ? 'held' : 'broke' }, t.allowed
          ? `• ${t.held ? SAYS[t.what].held(...names) : SAYS[t.what].shared(...names)} ${organiser ? (t.held ? '' : 'That’s what an organiser is for.') : t.held ? 'This table is shared, so that should have worked.' : 'That’s what this kind of sharing allows.'}`.trim()
          : `${t.held ? '✓' : '✗'} ${SAYS[t.what][t.held ? 'held' : 'broke'](...names)}`))),
        h('p', {}, tries.every((t) => t.held || t.allowed) ? `${source.share || source.photos?.length ? 'Everything with a tick was' : 'All five were'} stopped by Supabase, not by your app.` : 'The rules aren’t holding. Don’t put real rows in this table.', left ? ` A blank row may be left in ${names[0]}’s rows.` : ''));
    } catch (err) {
      if (!(err instanceof SupabaseProblem)) throw err;
      say.textContent = err.message + (err.detail ? ` It said: “${err.detail}”` : '');
    } finally { go.disabled = false; go.textContent = 'Try to break them'; }
  };
  return h('details', { class: 'supa-more', 'data-ab': 'supa-break-rules' }, h('summary', {}, 'Try to break the rules'),
    h('p', {}, `Sign in as ${organiser ? 'three' : 'two'} made-up people you’ve added in Supabase. App Builder adds a blank row for the first, then goes after it as the second, ${organiser ? 'and checks what the third, an organiser, can do. It goes ' : ''}straight to Supabase and not through your app. It deletes the row${source.photos?.length ? ' and a tiny picture it puts there' : ''} afterwards, and doesn’t keep the passwords.`),
    h('form', { onsubmit: run }, h('div', { class: 'supa-pair' }, ...people.map((p) => p.el)), h('div', { class: 'btn-row' }, go)), say, out);
}

// What the rules don't cover. Checked on 28 Dec 2026 against the pages linked here (plans/supabase-plan.md)
export function whatCouldGoWrong(address) {
  const page = `https://supabase.com/dashboard/project/${encodeURIComponent(new URL(address).hostname.split('.')[0])}/advisors/security`;
  return h('details', { class: 'supa-more', 'data-ab': 'supa-risks' }, h('summary', {}, 'What could go wrong'),
    h('ul', {},
      h('li', {}, b('A secret key gets out.'), ' The rules don’t apply to it: whoever has it can read and change everything. Never paste it into an app, a chat or an AI tool. If it gets out, make a new one in Supabase and delete the old one. The publishable key is meant to be seen.'),
      h('li', {}, b('A table has no rules.'), ' Anyone with your app’s address and publishable key may be able to read it, and both are in the page. Early in 2026, security researchers found ', link('https://www.wiz.io/blog/exposed-moltbook-database-reveals-millions-of-api-keys', '35,000 email addresses open this way'), ' on one site. App Builder checks only the tables it made. For others, look at Supabase’s ', link(page, 'Security Advisor'), '.'),
      h('li', {}, b('An AI tool is connected to your project.'), ' It works with your access, not Ana’s, so these rules may not stop it. Words hidden in someone’s row can trick it into showing or changing other rows, and it can make mistakes. Supabase ', link('https://supabase.com/blog/defense-in-depth-mcp', 'warns against connecting one to real data'), '. Give it a separate project with made-up rows.'),
      h('li', {}, b('A picture is left behind.'), ' Pictures are kept in Supabase’s Storage, not in the table. If you delete a person or a table yourself, their pictures stay until you delete them there too. People who could see one may have saved a copy.'),
      h('li', {}, b('Something private goes in a shared table.'), ' Everyone who signs in can read it, so only add people you’d trust with what’s there.'),
      h('li', {}, b('The wrong person is an organiser.'), ' They can read and change every row in every table that has one. Take people off the list when they stop doing that job.'),
      h('li', {}, b('Someone gets into your Supabase account.'), ' You can see every row, so they could too. Use a password you don’t use anywhere else, and turn on ', link('https://supabase.com/dashboard/account/security', 'two-step sign-in'), '.'),
      h('li', {}, b('The rules are changed later.'), ' If you, or an AI tool, change anything in the SQL Editor, come back and press Check it.')));
}
