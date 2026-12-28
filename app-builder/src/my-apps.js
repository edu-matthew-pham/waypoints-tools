// My apps (my-apps.html): where someone uses the apps they've saved in their own OneDrive or Google Drive, on any
// device. No editor. An app's records are a file of their own beside it (drive/home-records.js), so saving a new
// version of the app from App Builder leaves them alone. Plan: plans/private-home-plan.md.
import { h } from './ui/dom.js';
import { DRIVE, configured } from './drive/config.js';
import { createOneDrive } from './drive/onedrive.js';
import { createGoogleDrive } from './drive/gdrive.js';
import * as google from './drive/google-picker.js';
import { HomeRecords, driveFile } from './drive/home-records.js';
import { readProjectFile } from './project-file.js';
import { load as loadMedia } from './media-store.js';
import { collectRefs } from './core/media.js';
import { playApp } from './app-player.js';

const RETRY = 10000; // how long until a change that couldn't be saved is tried again
const root = document.getElementById('app');
root.className = 'my-apps';
const drives = configured().map((id) => (id === 'microsoft' ? createOneDrive({ clientId: DRIVE.microsoft.clientId }) : createGoogleDrive({ clientId: DRIVE.google.clientId })));
const shown = (name) => name.replace(/\.app\.(json|zip)$/i, '').replace(/-/g, ' ');
const when = (t) => new Date(t).toLocaleString(undefined, { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
const thisDevice = /iPad|Tablet/i.test(navigator.userAgent) ? 'tablet' : /Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'phone' : 'computer';
const btn = (text, ab, fn, look = '') => h('button', { class: 'btn ' + look, type: 'button', 'data-ab': ab, onclick: fn }, text);
const show = (...kids) => root.replaceChildren(...kids.filter(Boolean));
let current = null; // the app that's open: { home, retry, leave }

// A question over the page -> which button was pressed (its place)
function ask(title, text, buttons) {
  return new Promise((done) => {
    const pick = (i) => { box.remove(); done(i); };
    const box = h('div', { class: 'ab-dlg-wrap my-ask', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      h('div', { class: 'ab-dlg' }, h('h2', {}, title), h('p', {}, text),
        h('div', { class: 'ab-dlg-btns' }, buttons.map((b, i) => btn(b, 'answer:' + i, () => pick(i), i ? '' : 'primary')))));
    document.body.append(box);
    box.querySelector('button').focus();
  });
}

function problemText(e, d) {
  if (e?.code === 'closed' || e?.code === 'popup_closed') return `The sign-in window closed before it finished. If this is a work or school account, someone there may need to allow App Builder first.`;
  if (/consent|admin|AADSTS65001|AADSTS90094|access_denied|org_internal/i.test(`${e?.code} ${e?.message}`)) return `${d.company} didn’t let App Builder in. If this is a work or school account, someone there may need to allow it first.`;
  return e?.message || 'Something went wrong. Please try again.';
}

// ---------------- signing in ----------------
const signInButton = (d, look, onProblem) => btn(`Sign in with ${d.company}`, 'signin:' + d.id, async (ev) => {
  const b = ev.currentTarget; b.disabled = true;
  try { await d.signIn(); list(); } catch (e) { b.disabled = false; onProblem(problemText(e, d)); }
}, look);
function welcome(note = '') {
  document.title = 'My apps';
  const said = h('p', { class: 'my-problem', role: 'alert' }, note);
  show(h('main', { class: 'my-welcome' }, h('h1', {}, 'My apps'),
    h('p', {}, 'Your apps and everything you add to them live in your own drive. Sign in and carry on where you left off, on any device.'),
    said, drives.map((d) => signInButton(d, 'primary', (t) => { said.textContent = t; })),
    h('p', { class: 'muted small' }, 'We don’t keep any of it. ', h('a', { href: 'privacy.html' }, 'How your privacy works'))));
}

// ---------------- the list ----------------
function list() {
  const mine = drives.filter((d) => d.signedIn()), others = drives.filter((d) => !d.signedIn());
  if (!mine.length) { welcome(); return; }
  document.title = 'My apps';
  const said = h('p', { class: 'my-problem', role: 'alert' });
  show(h('header', { class: 'my-bar' }, h('h1', {}, 'My apps'), mine.map((d) => btn(mine.length > 1 ? `Sign out of ${d.name}` : 'Sign out', 'signout:' + d.id, () => { d.signOut(); list(); }))),
    h('main', { class: 'my-list' }, said, mine.map((d) => section(d)),
      h('p', { class: 'muted' }, 'To add an app, open it in ', h('a', { href: './' }, 'App Builder'), `, press Save and choose ${mine.map((d) => d.name).join(' or ')}.`),
      others.map((d) => signInButton(d, '', (t) => { said.textContent = t; }))));
}
function section(d) {
  const rows = h('div', { class: 'my-cards' }, h('p', { class: 'muted', role: 'status' }, 'Finding your apps…'));
  const who = d.account();
  d.list().then((items) => {
    rows.replaceChildren(...(items.length ? items.map((it) => h('div', { class: 'my-card' }, h('div', {}, h('strong', {}, shown(it.name)), h('span', { class: 'muted small' }, `App last changed ${when(it.modified)}`)),
      btn('Open', 'open-app', (ev) => { ev.currentTarget.disabled = true; open(d, it); }, 'primary'))) : [h('p', {}, 'No apps here yet.')]));
  }, (e) => {
    if (e?.code === 'signin') { d.signOut(); list(); return; }
    // this account won't give App Builder a folder of its own (onedrive.js): it can ask for one by name
    rows.replaceChildren(h('p', { role: 'alert' }, e?.needFiles ? `Your account needs one more yes, so App Builder can use its “App Builder” folder in your ${d.name}.` : problemText(e, d)),
      e?.needFiles ? btn('Sign in again', 'allow', async () => { try { await d.signIn({ files: true }); list(); } catch (x) { rows.replaceChildren(h('p', { role: 'alert' }, problemText(x, d))); } }) : btn('Try again', 'list-again', () => list()));
  });
  return h('section', {}, h('h2', {}, d.name, who?.email ? h('span', { class: 'muted small' }, ' ' + who.email) : null), rows);
}

// ---------------- using an app ----------------
async function open(d, it) {
  const email = d.account()?.email || '', name = shown(it.name);
  const status = h('span', { class: 'my-status', role: 'status', 'data-ab': 'my-status' }, 'Opening…'), again = h('span');
  const area = h('div', { class: 'my-app' });
  show(h('header', { class: 'my-bar' }, btn('← My apps', 'back', () => leave()), h('h1', {}, name), status, again), area);
  document.title = name;
  let playing = null, retry = 0, asking = false;
  const signAgain = async () => {
    try { await d.signIn({ hint: email }); } catch (e) { status.textContent = problemText(e, d); return; }
    if (email && d.account()?.email && d.account().email !== email) { d.signOut(); status.textContent = `That’s a different account. Please sign in as ${email}.`; return; }
    again.replaceChildren();
    if (!playing) { open(d, it); return; }
    status.textContent = 'Checking…';
    if (home.unsaved) await home.save(); else await home.check();
    if (!home.unsaved && status.textContent === 'Checking…') status.textContent = `Saved in your ${d.name}`;
  };
  const needsSignIn = () => again.replaceChildren(btn('Sign in again', 'sign-again', signAgain, 'primary'));
  const home = new HomeRecords({ file: driveFile(d, it), app: it.id, by: thisDevice, pause: 1500, say(s) {
    clearTimeout(retry);
    if (s.phase === 'saved' || s.phase === 'newer') { status.textContent = `Saved in your ${d.name}`; again.replaceChildren(); }
    if (s.phase === 'saving') status.textContent = 'Saving…';
    if (s.phase === 'newer') playing?.restart();
    if (s.phase === 'unsaved') {
      if (s.problem?.code === 'signin') { status.textContent = home.unsaved ? 'Not saved yet. Your sign-in ran out.' : 'Your sign-in ran out.'; needsSignIn(); return; }
      status.textContent = home.unsaved ? 'Not saved yet. Keep this page open and we’ll keep trying.' : 'Can’t reach your drive right now.';
      retry = setTimeout(() => home.check(), RETRY);
    }
    if (s.phase === 'clash') choose(s);
  } });
  async function choose({ names, by }) {
    if (asking) return;
    asking = true; status.textContent = 'Not saved yet';
    const i = await ask('Which one should we keep?', `You changed ${names.join(' and ')} here, and on your ${by === thisDevice ? 'other ' + by : by || 'other device'} too. We’ll save a copy of the other one in your ${d.name}.`,
      ['Keep what’s here', 'Keep the other one']);
    asking = false;
    await home.choose(i === 0);
    if (home.clash) choose({ names, by }); // the copy couldn't be saved, so nothing has been let go
  }
  const back = () => { if (!playing) return; if (document.visibilityState === 'hidden') { if (home.unsaved) home.save(); } else if (!asking) home.check(); };
  const online = () => home.check();
  const closing = (e) => { if (home.unsaved) { home.save(); e.preventDefault(); } };
  document.addEventListener('visibilitychange', back); addEventListener('online', online); addEventListener('beforeunload', closing);
  async function leave() {
    if (home.unsaved && !(await home.save()) && await ask('Your last changes aren’t saved', 'If you leave now, they’ll be lost.', ['Stay here', 'Leave anyway']) === 0) return;
    done(); list();
  }
  function done() {
    clearTimeout(retry); playing?.player.stop();
    document.removeEventListener('visibilitychange', back); removeEventListener('online', online); removeEventListener('beforeunload', closing);
  }
  try {
    const { project, remembered } = await readProjectFile(new Uint8Array(await d.open(it.id)));
    // The first time: rows typed while making the app may be made up, so ask
    await home.open(async () => (remembered && Object.keys(remembered).length && await ask(`Start using ${name}`, 'Shall we start with what you added while you were making it, or with the app as it first opens?',
      ['Keep what I added', 'Start fresh']) === 0 ? remembered : {}));
    const refs = collectRefs([project, home.values]);
    if (refs.size) await loadMedia([...refs]).catch(() => {});
    if (!area.isConnected) { done(); return; }
    playing = playApp(area, project, { store: home.store, google, grow: true, maxHeight: () => area.clientHeight - 16 });
    if (project.screens.some((s) => s.objects.some((o) => o.kind === 'recorder'))) area.after(h('p', { class: 'my-note' }, 'Recordings you make stay on this device. Everything else goes with you.'));
  } catch (e) {
    done();
    if (e?.code === 'signin') { status.textContent = 'Your sign-in ran out.'; needsSignIn(); return; }
    status.textContent = '';
    area.replaceChildren(h('div', { class: 'my-welcome', role: 'alert' }, h('h2', {}, 'We couldn’t open this app'), h('p', {}, problemText(e, d)), btn('Try again', 'open-again', () => open(d, it), 'primary')));
  }
}

list();
