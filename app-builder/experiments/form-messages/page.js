// The pottery owner's app, with its "Get new messages" button joined to Google (or to a pretend Google). App Builder
// itself isn't changed: the button is the app's own Import CSV, and this page answers it in place of "choose a file".
import { newMessages, saysAdded } from './messages.js';

const $ = (id) => document.getElementById(id);
const real = new URLSearchParams(location.search).get('with') === 'google';
const google = await import(real ? './google.js' : './pretend.js');
const SHEET = 'form-messages.sheet', KEY = 'form-messages.key';
const kept = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const keep = (k, v) => { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); };
let sheet = real ? kept(SHEET) : null, busy = false;

$(real ? 'real' : 'made-up').hidden = false;

// What happened, to pass on if something goes wrong. Never what's in a message, a name or a sheet's address
const log = (words) => { $('log').textContent += `${new Date().toLocaleTimeString('en-AU')}  ${words}\n`; };
const say = (words, bad = false) => { $('says').textContent = words; $('says').className = bad ? 'bad' : 'good'; };
const showSheet = () => { $('which').hidden = !(real && sheet); $('sheet-name').textContent = sheet?.name ?? ''; };

const project = await (await fetch('app.json')).json();
project.name += real ? ' (Google test)' : ' (made-up messages)'; // each remembers its own messages
const app = window.AppPlayer.play($('owner-app'), project, { maxHeight: () => 640 });

async function getMessages() {
  if (busy) return;
  busy = true; say('Looking for new messages…');
  let step = 'signing in';
  try {
    await google.signIn(); log('Signed in');
    if (!sheet) {
      step = 'picking a sheet';
      const picked = await google.pickSheet({ key: kept(KEY) || '' });
      if (!picked) { log('Closed without picking'); say('You didn’t pick a sheet, so nothing has changed.'); return; }
      sheet = picked; log('Picked a sheet');
    }
    step = 'reading the sheet';
    const csv = await google.readSheet(sheet.id), { rt } = app.player;
    log(`Read the sheet (${csv.length} characters)`);
    const got = newMessages({ csv, fields: rt.fieldsOf('messages').map((f) => f.name), rows: rt.tableOf('messages'), rest: 'anythingElse' });
    if (got.problem) { sheet = null; keep(SHEET, null); log('Not a form’s sheet'); say(got.problem, true); return; }
    if (real) keep(SHEET, sheet);
    if (got.add.length) { rt.tableChange('messages', (rows) => rows.unshift(...got.add.reverse())); rt.fire('imported', { table: 'messages' }); }
    log(`Added ${got.add.length}. Questions without their own place: ${got.unplaced.length}`);
    say(saysAdded(got.add.length));
  } catch (e) {
    log(`Stopped while ${step}: ${[e.code, e.status, e.said || e.message].filter(Boolean).join(', ')}`);
    if (e.status === 403 || e.status === 404) { sheet = null; keep(SHEET, null); }
    say(e.code === 'access_denied' ? 'Google didn’t get your OK, so nothing has changed.' : e.message, true);
  } finally { busy = false; showSheet(); }
}
// "Start again" makes a new running app, so the button is joined up each time
const join = () => { app.player.rt.hooks.pickCsv = getMessages; };
join(); showSheet();

$('send').onclick = () => { say(`${google.send()} just sent a message from the website. Now press Get new messages.`); };
$('again').onclick = () => {
  if (!confirm('Clear this test and start again? Your Google Sheet won’t change.')) return;
  for (const k of Object.keys(localStorage)) if (k === (real ? SHEET : 'form-messages.pretend') || k.includes(slug)) localStorage.removeItem(k);
  location.reload();
};
const slug = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
$('other').onclick = () => { sheet = null; keep(SHEET, null); showSheet(); getMessages(); };
$('copy').onclick = async () => { try { await navigator.clipboard.writeText($('log').textContent); $('copy').textContent = 'Copied'; } catch { $('copy').textContent = 'Select the words above and copy them'; } };
$('key').value = kept(KEY) || '';
$('key').onchange = () => { keep(KEY, $('key').value.trim() || null); };
google.ready().then(() => { if (real) log('Google is ready'); }, (e) => { log('Google didn’t load'); say(e.message, true); });
document.documentElement.dataset.ready = 'yes';
