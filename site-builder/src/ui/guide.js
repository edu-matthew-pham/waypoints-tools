// The ring: round the place the lesson names for the part of the step they're on, and that part is lit in the lesson panel.
// It only points. It never changes the site or scrolls anything, and locks nothing. If the place isn't on the screen (another
// page, Preview, scrolled away, under a window), there's no ring. Nothing is remembered: which part they're on is read from the
// site each time, so Undo or deleting something puts the ring back where it should be.
import { h } from './dom.js';
import { isWritten } from '../core/generate.js';
import { PLACES } from '../core/lesson-guide.js';
import { onChange, page, state } from '../state.js';

const PAUSE = 1500;
let ring, panel, isSo, parts = null, now = -1, stale = true, changed = 0;

// met(check): is it so on the site?
export function mountGuide(met) {
  isSo = met; ring = h('div', { class: 'guide-ring', 'aria-hidden': 'true', hidden: true }); document.body.append(ring);
  onChange((what) => { if (what === 'project') { stale = true; changed = Date.now(); } });
  addEventListener('scroll', place, true); addEventListener('resize', place);
  setInterval(() => { if (parts) place(); }, 200); // the screen changes in more ways than there are events for
}
// A step's guide, or null for no ring. el: the lesson panel, just drawn
export function guide(list, el) { parts = list; panel = el; now = -1; stale = true; place(); }

const isKind = (p, kind) => isWritten(p) === (kind === 'typed');
function over(g) {
  const pages = state.project.pages.filter((p) => isKind(p, g.page));
  if (g.until === 'made') return pages.length > 0;
  if (g.until !== 'named') return isSo(g.until);
  if (document.activeElement?.name === 'page-name' && Date.now() - changed < PAUSE) { stale = true; return false; } // still typing it: look again
  return pages.some((p) => p.name.trim() && !/^Page \d+$/.test(p.name.trim()));
}

function place() {
  ring.hidden = true; if (!parts) return;
  if (stale) { stale = false; now = parts.findIndex((g) => !over(g)); light(); }
  const g = parts[now], spot = g && (g.until === 'made' || isKind(page(), g.page)) && g.at.map(seen).find(Boolean);
  if (!spot) return;
  Object.assign(ring.style, { left: spot.left - 6 + 'px', top: spot.top - 6 + 'px', width: spot.right - spot.left + 12 + 'px', height: spot.bottom - spot.top + 12 + 'px' }); ring.hidden = false;
}
// Where the place is on the screen, if at least half of it can be seen and nothing is over it
function seen(name) {
  const el = [...document.querySelectorAll(PLACES[name])].find((e) => e.checkVisibility()); if (!el) return null;
  const all = el.getBoundingClientRect(), box = { left: all.left, top: all.top, right: all.right, bottom: all.bottom };
  const cut = (x) => { box.left = Math.max(box.left, x.left); box.top = Math.max(box.top, x.top); box.right = Math.min(box.right, x.right); box.bottom = Math.min(box.bottom, x.bottom); };
  for (let p = el.parentElement; p; p = p.parentElement) if (getComputedStyle(p).overflowY !== 'visible') cut(p.getBoundingClientRect());
  cut({ left: 0, top: 0, right: innerWidth, bottom: innerHeight });
  const heading = el.closest('.add')?.querySelector('summary'); if (heading) box.top = Math.max(box.top, heading.getBoundingClientRect().bottom); // Add's heading stays put over what's scrolled under it
  if (box.right <= box.left || (box.bottom - box.top) * 2 < Math.min(all.height, innerHeight / 2)) return null;
  return el.contains(document.elementFromPoint((box.left + box.right) / 2, (box.top + box.bottom) / 2)) ? box : null;
}
function light() {
  const part = parts[now]?.part;
  panel.querySelectorAll('.words > ol > li').forEach((li, i) => { li.classList.toggle('now', i + 1 === part); if (i + 1 === part) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
}
