// The App Builder player on its own: plays one app (its project JSON) in a box on any page, with nothing of the editor.
// Uses ONLY player.js (event-core/ and core/ plus the stage) and the media store, for recordings. Used by:
//   - the standalone web app export (standalone-player.js, inside player-shell.html), which adds a bar on top;
//   - app-player.js, the one-file build of this (tools/build.mjs), for pages that frame an app: later Site Builder's
//     exported sites (apps/app-player.js beside apps/<name>/app.json).
// The editor's Run view wraps the same Player (run-engine.js), adding live values and the Problems panel.
import { h } from './ui/dom.js';
import { Player, localStore, projectMedia } from './player.js';
import { exportBase } from './records.js';
import { checkProject } from './core/project.js';
import { partFiles } from './core/ready-made.js';
import { collectRefs } from './core/media.js';
import { keepNow, load as loadMedia } from './media-store.js';
import { connectToPage, followScreen } from './core/web-page.js';
import { fittedSize } from '../../shared/app-size.js';

export const SOUND_BASE = 'https://tools.learningwaypoints.com/app-builder/sounds/';
export const TRAINER_BASE = 'https://tools.learningwaypoints.com/trainer';
export const PART_BASE = 'https://tools.learningwaypoints.com/app-builder/';
export const HOME_URL = 'https://tools.learningwaypoints.com/app-builder/';

// a name safe for a storage key or a file: "My Plant App" → "my-plant-app"
export const slugOf = (title) => String(title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'app';

// Convert inlined data:text/html pages to Blob URLs so sandboxed Embed iframes load reliably.
export function preparePages(project) {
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

// Play an app in `area` (an element; it gets the class play-stage). raw: the project JSON (an object).
//   store       where "Remember between visits" keeps values (default: this browser, under the app's name)
//   maxHeight   () => the most height the app may use (default: the area's own height, or the window's)
//   google      drive/google-picker.js, for Import form answers (only where people can sign in to Google)
//   grow        the page gives it a big space (Site Builder's Wide or Whole page), so it may be bigger than its own size
// → { player, project, restart() }. Throws if raw isn't an app project.
export function playApp(area, raw, { store, maxHeight, soundBase = SOUND_BASE, trainerBase = TRAINER_BASE, partBase = PART_BASE, grow = false, google = null } = {}) {
  const project = checkProject(raw);
  partFiles.base = partBase; // big ready-made components, unless the app carries them
  preparePages(project);
  area.classList.add('play-stage');
  const host = h('div', { class: 'stage-host' });
  area.replaceChildren(host);
  let storage = null;
  try { storage = localStorage; } catch { /* storage blocked */ }
  const kept = store || localStore(exportBase(storage, project, slugOf(project.name)));
  const player = new Player(host, {
    store: kept,
    // A recording is a file: it goes in this browser's media store, so a remembered one still plays after a reload.
    // A picture stays as text beside the other remembered values, so a backup has it too
    keepMedia: (d) => (d instanceof Blob ? keepNow(d) : d),
    media: projectMedia(() => project, { soundBase }),
    trainerBase,
    google,
  });
  // Fitted: the app is one part of a page, only as tall as what's in it. It fills the width, up to 4 times its own size
  const fit = project.fit != null, size = fit ? fittedSize(project) : null;
  area.classList.toggle('play-fit', fit);
  let full = false;
  const room = maxHeight || (() => area.clientHeight || innerHeight);
  if (fit) player.afterDraw = () => { area.style.background = getComputedStyle(player.stage.el).backgroundColor; host.style.setProperty('--scale', player.stage.scale); };
  player.stage.fitTo(area, fit ? () => room() * size.h / (size.h + size.foot) : room, () => (fit || grow || full ? 4 : 1));
  // Full screen on the page: it says so, and the app grows to fit, keeping its layout
  followScreen((on) => { full = on; dispatchEvent(new Event('resize')); }, () => player.stage.size);
  if (fit) new ResizeObserver(() => player.afterDraw()).observe(host);
  const restart = () => { player.start(project); player.focus(); };
  // A fitted app doesn't take the keyboard as the page opens
  const begin = () => { if (fit) player.start(project); else restart(); connectToPage(player, project); };
  // Remembered recordings are read first, as events can't wait for them. Nothing recorded: it starts straight away
  const recordings = collectRefs(project.variables.filter((v) => v.remember).map((v) => player.storeFor(project).load(v.name)));
  if (recordings.size) loadMedia([...recordings]).catch(() => {}).then(begin); else begin();
  return { player, project, restart };
}
