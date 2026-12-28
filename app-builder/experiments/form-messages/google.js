// Google: signing in, the window where the owner picks their sheet, and reading it. Sign-in is App Builder's own
// (src/drive/gdrive.js), with the permission it already asks for: drive.file, which only ever covers files App Builder
// made and files the person picks. The sheet is read with the Drive API, which App Builder has on already, so the
// file picker is the only new Google service.
import { createGoogleDrive, loadGis } from '../../src/drive/gdrive.js';
import { session } from '../../src/drive/oauth.js';
import { DRIVE } from '../../src/drive/config.js';

const { clientId } = DRIVE.google;
const PROJECT = clientId.split('-')[0]; // Google's number for App Builder; a picked file is only shared with App Builder if the picker is given it
const drive = createGoogleDrive({ clientId });

let loading = null;
const loadPicker = () => (loading ??= new Promise((resolve, reject) => {
  const no = () => { loading = null; reject(new Error('Couldn’t reach Google. Check your internet, then try again.')); };
  const s = Object.assign(document.createElement('script'), { src: 'https://apis.google.com/js/api.js', async: true, onerror: no,
    onload: () => window.gapi.load('picker', { callback: resolve, onerror: no }) });
  document.head.append(s);
}));
// Loaded with the page, so the sign-in window opens straight from the press (a browser blocks one that comes late)
export const ready = () => Promise.all([loadGis(), loadPicker()]);

export async function signIn() {
  const t = session.get('g');
  if (t?.access && Date.now() < t.expires && drive.signedIn()) return;
  await drive.signIn();
}
const token = () => session.get('g')?.access;

// → { id, name }, or null if they closed the window
export async function pickSheet({ key = '' } = {}) {
  await loadPicker();
  const P = window.google.picker;
  return new Promise((resolve) => {
    const view = new P.DocsView(P.ViewId.SPREADSHEETS).setMode(P.DocsViewMode.LIST);
    const b = new P.PickerBuilder().setAppId(PROJECT).setOAuthToken(token()).setOrigin(location.origin).addView(view)
      .setTitle('Pick the sheet your form fills in')
      .setCallback((d) => {
        if (d.action === P.Action.PICKED) resolve({ id: d.docs[0].id, name: d.docs[0].name });
        else if (d.action === P.Action.CANCEL) resolve(null);
      });
    if (key) b.setDeveloperKey(key);
    b.build().setVisible(true);
  });
}

export async function readSheet(id) {
  let r;
  try { r = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}/export?mimeType=text%2Fcsv`, { headers: { Authorization: 'Bearer ' + token() }, cache: 'no-store' }); }
  catch { throw new Error('Couldn’t reach Google. Check your internet, then try again.'); }
  if (r.ok) return r.text();
  const said = (await r.json().catch(() => null))?.error?.message || '';
  if (r.status === 401) { session.set('g', null); drive.signOut(); }
  const words = { 401: 'Google has signed you out. Press the button again to sign back in.', 403: 'Google wouldn’t let the app open that sheet. Try picking it again.', 404: 'That sheet isn’t there any more, or this Google account can’t open it. Try picking it again.' };
  throw Object.assign(new Error(words[r.status] || 'Google had a problem. Wait a minute, then try again.'), { status: r.status, said });
}
