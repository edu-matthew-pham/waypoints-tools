// Standalone play-only entry point bundled by tools/build.mjs into player-shell.html (ROADMAP §17): the app from
// window.__AB_PROJECT__, played by app-player.js under a bar with Restart and "Made with App Builder".
// Uses ONLY the player (event-core/, core/ and the stage), never the editor, CodeMirror, or templates.
import { h } from './ui/dom.js';
import { playApp, slugOf, HOME_URL } from './app-player.js';
import { localStore } from './player.js';

function boot() {
  const root = document.getElementById('app');
  root.className = 'play-page standalone-page';
  const raw = window.__AB_PROJECT__;
  if (!raw || typeof raw !== 'object') {
    root.replaceChildren(h('div', { class: 'play-error' }, h('h1', {}, 'No app data found'),
      h('p', {}, 'This standalone file is missing its embedded App Builder project.')));
    return;
  }
  const title = raw.name || 'App';
  document.title = title;

  const area = h('div', { class: 'play-stage' });
  let app = null;
  root.replaceChildren(
    h('div', { class: 'top play-bar' },
      h('strong', { class: 'brand' }, title),
      h('span', { class: 'spacer' }),
      h('button', { class: 'btn', type: 'button', 'data-ab': 'play-restart', onclick: () => app?.restart() }, '↻ Restart'),
      h('a', { class: 'play-made play-made-link', href: HOME_URL, target: '_blank', rel: 'noopener' }, 'Made with App Builder')),
    area);
  app = playApp(area, raw, { store: localStore('appbuilder.standalone.' + slugOf(title)), maxHeight: () => innerHeight - 88 });
}

boot();
