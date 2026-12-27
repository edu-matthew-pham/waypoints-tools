// The play-only page for a shared link (index.html#play=…): just the working app, full size, no editor. A small bar
// says what it is and offers "Open a copy in App Builder" (the viewer's copy; the original stays the maker's).
// Uses only the Player (core plus the stage), like any page could.
import { h } from './ui/dom.js';
import { Player, localStore, projectMedia } from './player.js';
import { checkProject } from './core/project.js';
import { decodeApp, linkKey } from './core/share-link.js';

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
  const player = new Player(host, { store: localStore('appbuilder.play.' + linkKey(code)), media: projectMedia(() => project, { soundBase }), signIn: false });
  player.stage.fitTo(area, () => innerHeight - 100);
  const start = () => { player.start(project); player.focus(); };
  start();
}
