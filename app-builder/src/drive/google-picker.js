// Google's own window for picking a file, and reading a picked sheet. Sign-in is App Builder's (gdrive.js), with the
// permission it already asks for: drive.file, which only covers files App Builder made and files the person picks.
// Reading a sheet uses the Drive API, so the picker is the only other Google service needed (Google Picker API).
import { createGoogleDrive, loadGis } from './gdrive.js';
import { session } from './oauth.js';
import { DRIVE } from './config.js';

const { clientId } = DRIVE.google;
const PROJECT = clientId.split('-')[0]; // Google's number for App Builder: a picked file is only shared with App Builder if the picker is given it
// The addresses Google lets App Builder sign in from (README › Your drive). Anywhere else, its window shows an error
const HOMES = ['https://tools.learningwaypoints.com', 'http://localhost:8765'];
export function signsInHere() {
  try { return HOMES.includes(location.origin) && window.top.location.origin === location.origin; } catch { return false; } // inside a page from somewhere else
}

const token = () => { const t = session.get('g'); return t?.access && Date.now() < t.expires ? t.access : null; };
export const signedIn = () => !!token();
export const account = () => session.get('g')?.email || '';
// straight from a press, so the browser lets the window open. hint: the account to offer first
export const signIn = (hint) => createGoogleDrive({ clientId }).signIn(hint ? { hint } : {});

let loading = null;
const loadPicker = () => (loading ??= new Promise((resolve, reject) => {
  const no = () => { loading = null; reject(new Error('Couldn’t reach Google. Check your internet, then try again.')); };
  const s = Object.assign(document.createElement('script'), { src: 'https://apis.google.com/js/api.js', async: true, onerror: no,
    onload: () => window.gapi.load('picker', { callback: resolve, onerror: no }) });
  document.head.append(s);
}));
// Fetched while the person reads the first window, so Google's opens straight away. A problem shows when it's needed
export const getReady = ({ picker = false } = {}) => { loadGis().catch(() => {}); if (picker) loadPicker().catch(() => {}); };

// → { id, name }, or null if they closed the window
export async function pickSheet(title) {
  await loadPicker();
  const P = window.google.picker;
  return new Promise((resolve) => {
    new P.PickerBuilder().setAppId(PROJECT).setOAuthToken(token()).setOrigin(location.origin)
      .addView(new P.DocsView(P.ViewId.SPREADSHEETS).setMode(P.DocsViewMode.LIST)).setTitle(title)
      .setCallback((d) => {
        if (d.action === P.Action.PICKED) resolve({ id: d.docs[0].id, name: d.docs[0].name });
        else if (d.action === P.Action.CANCEL) resolve(null);
      }).build().setVisible(true);
  });
}

// The sheet's first tab, as CSV. A problem has a code: signin (sign in, then ask again), pick (pick it again) or none
export async function readSheet(id) {
  const no = (message, code) => Object.assign(new Error(message), { code });
  let r;
  try { r = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}/export?mimeType=text%2Fcsv`, { headers: { Authorization: 'Bearer ' + token() }, cache: 'no-store' }); }
  catch { throw no('Couldn’t reach Google. Check your internet, then try again.'); }
  if (r.ok) return r.text();
  // only forgotten here: gdrive.js's signOut would also tell Google to forget which sheet was picked
  if (r.status === 401) { session.set('g', null); throw no('Your sign-in ran out.', 'signin'); }
  if (r.status === 404) throw no('We can’t open that sheet with this Google account. It may have been deleted, or it may belong to another account.', 'pick');
  if (r.status === 403) throw no('Google wouldn’t let the app open that sheet.', 'pick');
  throw no('Google had a problem. Wait a minute, then try again.');
}
