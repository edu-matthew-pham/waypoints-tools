// Properties for Supabase, the item in the Project list that belongs to the whole app (the Supabase extension). One place for
// the project's address and key, which tables are kept there, and the people. Each table's own setup is supabase-setup.js.
import { S, hooks } from '../state.js';
import { h } from './dom.js';
import { copyText } from './event-text-view.js';
import { Account, SupabaseProblem } from '../supabase-client.js';
import { isOnline } from '../core/online-source.js';
import { isOwn, projectOf, ownTables, disconnect, readProjectAddress, ADDRESS_HELP, keyProblem, newColumns, SHARES, shareOf, newPasswordText, madePassword, hasOrganiser, isLinked, parentOf, makeOrganiserText, stopOrganiserText } from '../core/supabase.js';
import { openTableSetup } from './supabase-setup.js';
import { whatCouldGoWrong } from './supabase-safety.js';

const b = (text) => h('strong', {}, text), muted = (...text) => h('p', { class: 'muted small' }, ...text);
const link = (href, text, id) => h('a', { href, target: '_blank', rel: 'noopener noreferrer', 'data-ab': id }, text);
const button = (text, id, onclick, cls = 'small') => h('button', { class: 'btn ' + cls, type: 'button', 'data-ab': 'supa-' + id, onclick }, text);
const page = (address, rest = '') => `https://supabase.com/dashboard/project/${encodeURIComponent(new URL(address).hostname.split('.')[0])}${rest}`;

// What's being typed, kept while Properties is redrawn. changing: a connected project's address or key is being changed
let draft = { address: '', key: '', adult: false, changing: false, of: null };
const signUps = new Map(); // address -> can anyone make themselves an account? (null: asking)

export function supabaseProps() {
  if (draft.of !== S.storeKey + S.project.name) draft = { address: '', key: '', adult: false, changing: false, of: S.storeKey + S.project.name };
  const on = projectOf(S.project);
  return [h('h4', { class: 'supa-title' }, 'Supabase'),
    muted('People sign in to your app, and their rows are kept on any device. You choose whether each table is private or shared. Supabase isn’t shown on the screen.'),
    ...(on && !draft.changing ? connected(on) : connect(on))];
}

// ---------- not connected: the address and key ----------
function connect(on) {
  const attrs = { class: 'ctl', autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'supa-say' };
  const say = h('p', { class: 'online-problem', role: 'alert', id: 'supa-say', 'data-ab': 'supa-problem' });
  const at = h('input', { ...attrs, type: 'url', value: draft.address || on?.address || '', 'data-ab': 'supa-address', oninput: () => { draft.address = at.value; say.textContent = ''; } });
  // a secret key goes as soon as it's pasted, before anything else can happen to it
  const key = h('input', { ...attrs, type: 'text', value: draft.key || on?.key || '', placeholder: 'sb_publishable_…', 'data-ab': 'supa-key', oninput: () => {
    const p = keyProblem(key.value); say.textContent = p?.secret ? p.message : ''; if (p?.secret) key.value = ''; draft.key = key.value;
  } });
  const tick = h('input', { type: 'checkbox', checked: draft.adult || !!on, 'data-ab': 'supa-adult', onchange: () => { draft.adult = tick.checked; go.disabled = !tick.checked; } });
  const go = button('Connect', 'connect', async () => {
    const address = readProjectAddress(at.value), bad = keyProblem(key.value);
    if (!address) { say.textContent = ADDRESS_HELP; at.focus(); return; }
    if (bad) { say.textContent = bad.message; key.focus(); return; }
    const chosen = { address, key: key.value.trim() }, project = S.project;
    go.textContent = 'Connecting…'; go.disabled = true; say.textContent = '';
    try { signUps.set(address, (await new Account(chosen).check()).signUps); } catch (e) {
      if (!(e instanceof SupabaseProblem)) throw e;
      say.textContent = e.message; go.textContent = 'Connect'; go.disabled = false; return;
    }
    if (S.project !== project) return; // another app was opened meanwhile
    draft = { ...draft, address: '', key: '', changing: false };
    S.project.supabase = chosen; hooks.commit();
    hooks.notify('Connected. Now choose which tables to keep there.');
  }, 'primary');
  go.disabled = !tick.checked;
  return [
    h('ol', { class: 'online-steps' },
      h('li', {}, 'In ', link('https://supabase.com/dashboard', 'Supabase'), ', open or make a project. Copy the address from the top of the browser.'),
      h('li', {}, 'In its ', b('Project Settings'), ', open ', b('API Keys'), ' and copy the ', b('publishable'), ' key.')),
    h('label', { class: 'f wide' }, h('span', {}, 'Project address'), at),
    h('label', { class: 'f wide' }, h('span', {}, 'Publishable key'), key),
    on ? null : h('div', { class: 'online-warn small' }, h('p', {}, b('You’ll be looking after other people’s details.'), ' You can see everything they save, and showing or deleting it when they ask is your job. Don’t use it for students, health details, or anything that would hurt someone if it got out.')),
    on ? null : h('label', { class: 'f check wide' }, tick, h('span', {}, 'I’m an adult, and I’ll look after this data')),
    say,
    h('div', { class: 'btn-row' }, go, on ? button('Cancel', 'cancel', () => { draft = { ...draft, address: '', key: '', changing: false }; hooks.refresh(); }, '') : null),
  ].filter(Boolean);
}

// ---------- connected: tables and people ----------
function connected(on) {
  const tables = S.project.variables.filter((v) => v.table);
  const row = (v) => {
    const there = ownTables(S.project).includes(v), missing = there ? Object.keys(newColumns(v)) : [];
    const says = !there ? (isOnline(v) && !isOwn(v) ? 'Reads a Google Sheet' : 'Not kept in Supabase') : missing.length ? `${missing.join(' and ')} not in Supabase yet` : SHARES[shareOf(v)].label + (v.source.lock ? '. Rows lock once they’re sent' : '') + (isLinked(v) ? `: ${parentOf(S.project, v)?.name ?? 'but that table isn’t in Supabase now'}` : '');
    return h('div', { class: 'supa-table' + (there && !missing.length ? ' on' : ''), 'data-ab': `supa-table:${v.name}` },
      h('span', { class: 'supa-name' }, v.name), h('span', { class: 'muted small' }, says),
      isOnline(v) && !isOwn(v) ? null : button(!there ? 'Keep it there…' : missing.length ? 'Add…' : 'Check…', `keep:${v.name}`, () => openTableSetup(v.name), 'small' + (there && !missing.length ? '' : ' primary')));
  };
  return [
    h('p', { class: 'supa-good', 'data-ab': 'supa-connected' }, `✓ Connected to ${new URL(on.address).hostname}`),
    h('div', { class: 'btn-row' }, h('a', { class: 'btn small', href: page(on.address), target: '_blank', rel: 'noopener noreferrer' }, 'Open the project'),
      button('Change', 'change', () => { draft.changing = true; hooks.refresh(); }),
      button('Disconnect', 'disconnect', () => { disconnect(S.project); hooks.commit(); hooks.notify('Disconnected. Nothing in Supabase was deleted. Undo connects it again.'); })),
    h('h4', {}, 'Tables'),
    ...(tables.length ? tables.map(row) : [muted('This app has no tables yet. Add one on the left, under Tables.')]),
    ...people(on),
    h('h4', {}, 'Keeping it safe'), whatCouldGoWrong(on.address),
    h('h4', {}, 'Sharing'),
    muted('People use your app from its exported page: Share › Web app. A play link shows only the example rows.'),
    muted('A free project can pause after about a week with little use. Your rows are kept, and you can start it again in Supabase.'),
  ];
}

function people(on) {
  const open = h('div', { class: 'online-warn small', 'data-ab': 'supa-signups' });
  const draw = () => {
    const now = signUps.get(on.address); open.hidden = !now;
    if (now) open.replaceChildren(h('p', {}, b('Anyone can make themselves an account just now.'), ' In Supabase, open ', link(page(on.address, '/auth/providers'), 'Sign In / Providers'), ' and turn off ', b('Allow new users to sign up'), '.'), h('div', {}, button('Check again', 'signups-again', ask)));
  };
  const ask = async () => {
    try { signUps.set(on.address, (await new Account(on).check()).signUps); } catch (e) { if (!(e instanceof SupabaseProblem)) throw e; signUps.delete(on.address); hooks.notify(e.message); }
    draw();
  };
  if (!signUps.has(on.address)) { signUps.set(on.address, null); new Account(on).check().then((r) => signUps.set(on.address, r.signUps), () => signUps.delete(on.address)).then(draw); }
  draw();
  const email = h('input', { class: 'ctl', type: 'email', autocomplete: 'off', placeholder: 'ana@example.com', 'aria-label': 'Their email', 'data-ab': 'supa-forgot' });
  const made = h('p', { class: 'muted small', role: 'status', 'data-ab': 'supa-made' });
  const reset = button('Copy a line that sets a new password', 'forgot-copy', async () => {
    if (!/^\S+@\S+$/.test(email.value.trim())) { made.textContent = 'Type their email first.'; email.focus(); return; }
    const password = madePassword();
    made.textContent = (await copyText(newPasswordText(email.value, password))) ? `Copied. Run it in Supabase’s SQL Editor, then give them this password: ${password}` : 'Couldn’t copy.';
  });
  const who = h('input', { class: 'ctl', type: 'email', autocomplete: 'off', placeholder: 'olive@example.com', 'aria-label': 'The organiser’s email', 'data-ab': 'supa-organiser' });
  const told = h('p', { class: 'muted small', role: 'status', 'data-ab': 'supa-organiser-say' });
  const copyLine = (text, does) => async () => {
    if (!/^\S+@\S+$/.test(who.value.trim())) { told.textContent = 'Type their email first.'; who.focus(); return; }
    told.textContent = (await copyText(text(who.value))) ? `Copied the text to ${does}` : 'Couldn’t copy.';
  };
  const organisers = !ownTables(S.project).some(hasOrganiser) ? null : h('details', { class: 'supa-forgot', 'data-ab': 'supa-organisers' }, h('summary', {}, 'Choose an organiser'),
    muted('An organiser sees and can change everyone’s rows in ', b(ownTables(S.project).filter(hasOrganiser).map((v) => v.name).join(' and ')), ', and in any other app’s tables in this project that have an organiser. Add them as a user first.'),
    muted('Supabase has to do this, so type their email, copy the text, paste it into Supabase’s ', link(page(on.address, '/sql/new'), 'SQL Editor'), ' and press ', b('Run'), '.'),
    who, h('div', { class: 'btn-row' }, button('Copy text to add them', 'organiser-make', copyLine(makeOrganiserText, 'add them. When you run it in Supabase, it answers with their email. They then press Refresh in the app.')),
      button('Copy text to remove them', 'organiser-stop', copyLine(stopOrganiserText, 'remove them. It works as soon as you run it in Supabase, but rows already on their screen stay until they refresh.'))), told,
    muted('To see who the organisers are, open ', b('waypoints_organisers'), ' in Supabase’s Table Editor.'));
  return [
    h('h4', {}, 'People'), open,
    h('p', { class: 'small' }, 'Only people you add can sign in. In Supabase, open ', link(page(on.address, '/auth/users'), 'Users', 'supa-users'), ', choose ', b('Add user'), ', and type their email and a first password. They can change it in your app.'),
    muted('Try it first with two made-up people, such as ana@example.com and ben@example.com. Neither should see the other’s rows in a private table. If Supabase can’t add someone, wait a few minutes and try again.'),
    organisers,
    h('details', { class: 'supa-forgot' }, h('summary', {}, 'Someone forgot their password'),
      muted('Set a new one for them. Don’t delete them and add them again, because that deletes their rows.'), email, h('div', {}, reset), made),
  ].filter(Boolean);
}
