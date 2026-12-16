// Standalone play-only entry point bundled by tools/build.mjs into player-shell.html (ROADMAP §17).
// Uses ONLY player.js (core/ + ui/stage.js), never the editor, CodeMirror, or templates.
import { h } from './ui/dom.js';
import { Player, localStore, projectMedia } from './player.js';
import { checkProject } from './core/project.js';

const SOUND_BASE = 'https://tools.learningwaypoints.com/app-builder/sounds/';
const TRAINER_BASE = 'https://tools.learningwaypoints.com/trainer';
const HOME_URL = 'https://tools.learningwaypoints.com/app-builder/';

// Convert inlined data:text/html pages to Blob URLs so sandboxed Embed iframes load reliably.
function preparePages(project) {
  for (const pg of project.pages || []) {
    if (typeof pg.data === 'string' && pg.data.startsWith('data:text/html')) {
      try {
        const comma = pg.data.indexOf(',');
        const meta = pg.data.slice(0, comma);
        const body = pg.data.slice(comma + 1);
        const html = /;base64/i.test(meta) ? atob(body) : decodeURIComponent(body);
        pg.data = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
      } catch { /* keep data URL fallback */ }
    }
  }
}

function boot() {
  const root = document.getElementById('app');
  root.className = 'play-page standalone-page';
  const raw = window.__AB_PROJECT__;
  if (!raw || typeof raw !== 'object') {
    root.replaceChildren(h('div', { class: 'play-error' }, h('h1', {}, 'No app data found'),
      h('p', {}, 'This standalone file is missing its embedded App Builder project.')));
    return;
  }
  const project = checkProject(raw);
  preparePages(project);
  const title = project.name || 'App';
  document.title = title;

  const host = h('div', { class: 'stage-host' });
  const area = h('div', { class: 'play-stage' }, host);
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'app';

  root.replaceChildren(
    h('div', { class: 'top play-bar' },
      h('strong', { class: 'brand' }, title),
      h('span', { class: 'spacer' }),
      h('button', { class: 'btn', type: 'button', 'data-ab': 'play-restart', onclick: () => start() }, '↻ Restart'),
      h('a', { class: 'play-made play-made-link', href: HOME_URL, target: '_blank', rel: 'noopener' }, 'Made with App Builder')),
    area);

  const player = new Player(host, {
    store: localStore('appbuilder.standalone.' + slug),
    media: projectMedia(() => project, { soundBase: SOUND_BASE }),
    trainerBase: TRAINER_BASE,
  });
  player.stage.fitTo(area, () => innerHeight - 88);
  const start = () => { player.start(project); player.focus(); };
  start();
}

boot();
