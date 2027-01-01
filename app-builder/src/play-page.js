// The play-only page for a shared link (index.html#play=…): just the working app, full size, no editor. A small bar
// says what it is and offers "Open a copy in App Builder" (the viewer's copy; the original stays the maker's).
// Uses only the Player (core plus the stage), like any page could.
import { h } from './ui/dom.js';
import { Player, localStore, projectMedia } from './player.js';
import { keepNow, keepPdf, afterRemembered, setNotify } from './media-store.js';
import * as google from './drive/google-picker.js';
import { checkProject } from './core/project.js';
import { decodeApp, linkKey } from './core/share-link.js';
import { playBase, earlierLink, bringRecords, noteLink } from './records.js';

export async function startPlay(code, { soundBase } = {}) {
  document.title = 'App Builder: shared app';
  const root = document.getElementById('app');
  const embedded = window.self !== window.top;
  const compact = embedded || new URLSearchParams(location.search).get('embed') === '1';
  root.className = 'play-page' + (compact ? ' play-embedded' : '');
  let project;
  try { project = checkProject(await decodeApp(code)); } catch (e) {
    root.replaceChildren(h('div', { class: 'play-error' }, h('h1', {}, 'This link doesn’t open an app'),
      h('p', {}, 'It may have been cut short when it was copied. Ask for the link again.'), h('p', { class: 'muted' }, String(e.message || e))));
    return;
  }
  document.title = `${project.name || 'App'} (made with App Builder)`;
  const link = linkKey(code);
  const host = h('div', { class: 'stage-host' }), area = h('div', { class: 'play-stage' }, host);
  const playUrl = new URL(location.href);
  playUrl.searchParams.delete('embed');
  const copyUrl = new URL(playUrl);
  copyUrl.hash = 'open=' + code;
  const openCopy = copyUrl.href;
  const fullscreen = h('button', { class: 'btn', type: 'button', 'data-ab': 'play-fullscreen', hidden: !document.fullscreenEnabled || !root.requestFullscreen, 'aria-pressed': 'false' }, 'Full screen');
  const fullscreenStatus = h('span', { class: 'play-fullscreen-status', role: 'status' });
  const updateFullscreen = () => {
    const active = document.fullscreenElement === root;
    fullscreen.textContent = active ? 'Exit full screen' : 'Full screen';
    fullscreen.setAttribute('aria-pressed', String(active));
  };
  document.addEventListener('fullscreenchange', updateFullscreen);
  fullscreen.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement === root) await document.exitFullscreen();
      else await root.requestFullscreen();
      fullscreenStatus.textContent = '';
    } catch {
      fullscreenStatus.textContent = compact ? 'Full screen is unavailable here. Open app in a new tab instead.' : 'Full screen is unavailable in this browser.';
    }
    updateFullscreen();
  });
  root.replaceChildren(
    h('div', { class: 'top play-bar' },
      h('strong', { class: 'brand' }, h('span', { class: 'logo', 'aria-hidden': 'true' }, '⚡'), project.name || 'App'),
      h('span', { class: 'play-made' }, 'Made with App Builder'),
      h('span', { class: 'spacer' }),
      h('button', { class: 'btn', type: 'button', 'data-ab': 'play-restart', onclick: () => start() }, '↻ Restart'),
      fullscreen,
      compact ? h('a', { class: 'btn', href: playUrl.href, target: '_blank', rel: 'noopener', 'data-ab': 'play-open-app' }, 'Open app') : null,
      h('a', { class: compact ? 'btn play-copy' : 'btn primary', href: openCopy, target: '_blank', rel: 'noopener', 'data-ab': 'open-copy', title: 'Open your own copy to look inside or change it. The original stays as it is.' }, 'Open a copy in App Builder'), fullscreenStatus),
    area);
  const player = new Player(host, { store: localStore(playBase(link)), media: { ...projectMedia(() => project, { soundBase }), keepPdf }, signIn: false, google,
    keepMedia: (d) => (d instanceof Blob ? keepNow(d) : d) }); // a file goes in the media store, so it's still there after a reload; the rest as in app-player.js
  setNotify((words, lost) => { if (lost) player.sayNotSaved({ file: true }); });
  player.stage.fitTo(area, () => innerHeight - 100);
  const start = () => { player.start(project); player.focus(); };
  await askForRecords(project, link);
  afterRemembered(project, player.storeFor(project), start);
}

// A changed app has a new link, and each link keeps its own records. If this browser has some from the link before, offer them
function askForRecords(project, link) {
  let ls;
  try { ls = localStorage; } catch { return null; } // storage blocked: nothing kept
  const from = earlierLink(ls, project, link);
  if (!from) { noteLink(ls, project, link); return null; }
  return new Promise((done) => {
    const box = h('div', { class: 'ab-dlg-wrap', 'data-ab': 'earlier-records', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Records from an earlier version' });
    const finish = (opts) => { noteLink(ls, project, link, opts); box.remove(); done(); };
    const msg = h('p', { class: 'ab-dlg-msg' }, `You’ve used an earlier version of ${project.name || 'this app'} in this browser. Use the records you added there in this version too?`);
    const start = h('button', { class: 'btn', type: 'button', 'data-ab': 'earlier-no', onclick: () => finish({ no: true }) }, 'Start without them');
    const bring = h('button', { class: 'btn primary', type: 'button', 'data-ab': 'earlier-yes', onclick: () => {
      if (bringRecords(ls, project, from, link)) { finish(); return; }
      bring.remove();
      msg.textContent = 'There isn’t enough room in this browser for a second copy, so nothing was copied. Your records are still in the earlier version.';
      start.focus();
    } }, 'Use my records');
    box.append(h('div', { class: 'ab-dlg' }, msg,
      h('p', { class: 'muted small' }, 'Only do this if the link came from someone you trust. The earlier version keeps its own copy.'),
      h('div', { class: 'ab-dlg-btns' }, start, bring)));
    document.body.append(box);
    bring.focus();
  });
}
