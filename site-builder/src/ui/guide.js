// The ring: round the place the lesson names for the part of the step they're on, and that part is lit in the lesson panel.
// It only points. It never changes the site or scrolls anything, and locks nothing. If the place isn't on the screen (another
// page, Preview, scrolled away, under a window), there's no ring. Nothing is remembered: which part they're on is read from the
// site each time, so Undo or deleting something puts the ring back where it should be.
import { h } from './dom.js';
import { isWritten } from '../core/generate.js';
import { STARTING_WORDS } from '../core/types.js';
import { hasName } from '../core/lesson-checks.js';
import { PLACES } from '../core/lesson-guide.js';
import { codeSpot, mistakeSpot } from './write.js';
import { onChange, page, state } from '../state.js';

const PAUSE = 1500, REST = 1000;
let slip = null, ring, line, says, next, finished = [], panel, isSo, parts = null, now = -1, stale = true, changed = 0;

// met(check): is it so on the site?
export function mountGuide(met) {
  isSo = met; ring = h('div', { class: 'guide-ring', 'aria-hidden': 'true', hidden: true }); line = h('div', { class: 'guide-line', 'aria-hidden': 'true', hidden: true }); says = h('div', { class: 'guide-says', 'aria-hidden': 'true', hidden: true }); document.body.append(ring, line, says); // (the lit part says the same to a screen reader)
  onChange((what) => { if (what === 'project') { stale = true; changed = Date.now(); } else if (what === 'page') stale = true; });
  addEventListener('scroll', place, true); addEventListener('resize', place);
  setInterval(() => { if (parts) place(); }, 200); // the screen changes in more ways than there are events for
}
// A step's guide, or null for no ring. el: the lesson panel, just drawn. done: its parts that are; wrong: a mistake in their code to point at first; on: the part they're on, for when nothing needs pointing at
export function guide(list, el, done = [], on = 0, wrong = null) { slip = list && wrong; if (list !== parts) now = -1; parts = list; panel = el; finished = done; next = on; stale = true; light(); place(); } // (the panel is drawn again as they go: same part)

const isKind = (p, kind) => isWritten(p) === (kind === 'typed');
function over(g) {
  if (g.until === 'done') return finished.includes(g.part); // a guide with no parts lasts as long as its step
  if (g.until === 'home' || g.until === 'last page') return page() === state.project.pages.at(g.until === 'home' ? 0 : -1);
  const pages = state.project.pages.filter((p) => isKind(p, g.page));
  if (g.until === 'made') return pages.length > 0;
  if (g.until !== 'named' && !g.until.needs?.[0].named) return isSo(g.until);
  if (document.activeElement?.name === 'page-name' && Date.now() - changed < PAUSE) { stale = true; return false; } // still typing it: look again
  return g.until === 'named' ? pages.some(hasName) : isSo(g.until);
}

// Half way through typing on the page: wait for a rest, and for there to be words, before going on
const typing = () => { const on = document.activeElement; return on?.classList.contains('editor') && (!on.value.trim() || Date.now() - changed < REST); };
// (nothing's pointed at while an earlier part, such as a question, is still to do)
function place() {
  ring.hidden = line.hidden = says.hidden = true; if (!parts) return;
  if (stale && !(now >= 0 && typing())) { stale = false; now = parts.findIndex((g) => !over(g)); if (now >= 0 && next && parts[now].part > next) now = -1; light(); }
  // (an end tag that's simply what comes next isn't a mistake yet: point at where the lesson says it goes, if it does)
  const g = parts[now], spot = (!slip || slip.next) && g && (['made', 'home', 'last page'].includes(g.until) || g.until.needs?.[0].made || isKind(page(), g.page)) && g.at.map(seen).find(Boolean);
  if (slip && !spot) { // until it's mended, that's the place to look
    const s = Date.now() - changed < 500 ? null : mistakeSpot(slip.at), box = s && shown(s.el, s); if (!box) return;
    Object.assign(ring.style, { left: box.left - 4 + 'px', top: box.top - 3 + 'px', width: box.right - box.left + 8 + 'px', height: box.bottom - box.top + 6 + 'px' }); ring.hidden = false;
    return speak(slip.short, box);
  }
  if (!spot) return;
  if (spot.line) { Object.assign(line.style, { left: spot.left + 'px', top: spot.top + 'px', width: spot.right - spot.left + 'px' }); line.hidden = false; } else Object.assign(ring.style, { left: spot.left - 6 + 'px', top: spot.top - 6 + 'px', width: spot.right - spot.left + 12 + 'px', height: spot.bottom - spot.top + 12 + 'px' }); ring.hidden = Boolean(spot.line);
  if (g.label) speak(g.label, spot);
}
// The label: under a button; over words on the page, at the right, clear of what shows round words being typed
// (and beside a line in the code, at its right-hand end)
function speak(label, spot) {
  if (says.textContent !== label) says.textContent = label;
  says.hidden = false; const { width, height } = says.getBoundingClientRect(), below = spot.bottom + (spot.line ? 3 : 12), over = (spot.onPage || below + height > innerHeight - 6) && spot.top - height - 12 >= 6;
  Object.assign(says.style, { left: Math.max(6, Math.min(spot.onPage || spot.line ? spot.right - width : spot.left, innerWidth - width - 6)) + 'px', top: Math.max(6, Math.min(over ? spot.top - height - 12 : below, innerHeight - height - 6)) + 'px' });
}
// Where the place is on the screen, if at least half of it can be seen and nothing is over it
function seen(name) {
  if (PLACES[name].tags || PLACES[name].first) return onPage(PLACES[name].tags, PLACES[name].first);
  if (PLACES[name].code) { const s = Date.now() - changed < REST ? null : codeSpot(PLACES[name]), box = s && shown(s.el, s); return box && { ...box, line: s.line }; }
  const el = [...document.querySelectorAll(PLACES[name])].find((e) => e.checkVisibility()); if (!el) return null;
  const box = shown(el, el.getBoundingClientRect());
  return box && el.contains(document.elementFromPoint((box.left + box.right) / 2, (box.top + box.bottom) / 2)) ? box : null;
}
// The part of a box that can be seen, if at least half of it can. el: what it's in
function shown(el, all) {
  const box = { left: all.left, top: all.top, right: all.right, bottom: all.bottom };
  const cut = (x) => { box.left = Math.max(box.left, x.left); box.top = Math.max(box.top, x.top); box.right = Math.min(box.right, x.right); box.bottom = Math.min(box.bottom, x.bottom); };
  for (let p = el.parentElement; p; p = p.parentElement) if (getComputedStyle(p).overflowY !== 'visible') cut(p.getBoundingClientRect());
  cut({ left: 0, top: 0, right: innerWidth, bottom: innerHeight });
  const heading = el.closest('.add')?.querySelector('summary'); if (heading) box.top = Math.max(box.top, heading.getBoundingClientRect().bottom); // Add's heading stays put over what's scrolled under it
  return box.right <= box.left || (box.bottom - box.top) * 2 < Math.min(all.bottom - all.top, innerHeight / 2) ? null : box;
}
// On the page: words that are still the ones it came with, or the box they're typing in. The page is a frame, so it has its own corner
function onPage(tags, any) {
  const typed = document.querySelector('.editor'), frame = document.querySelector('.sheet iframe'), at = frame?.getBoundingClientRect(); if (!frame || state.view === 'preview') return null;
  const still = any ? frame.contentDocument?.querySelector(any) : [...(frame.contentDocument?.querySelectorAll(tags) || [])].find((e) => STARTING_WORDS.has(e.textContent.trim())), r = !typed && still?.getBoundingClientRect();
  if (!typed && !still) return null;
  const box = shown(frame, typed ? typed.getBoundingClientRect() : { left: at.left + r.left, top: at.top + r.top, right: at.left + r.right, bottom: at.top + r.bottom });
  if (!box || !frame.closest('.sheet').contains(document.elementFromPoint((box.left + box.right) / 2, (box.top + box.bottom) / 2))) return null;
  return { ...box, onPage: true };
}
function light() {
  if (!parts) return; const part = parts[now]?.part ?? next;
  panel.querySelectorAll('.words > ol > li').forEach((li, i) => { li.classList.toggle('now', i + 1 === part); if (i + 1 === part) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
}
