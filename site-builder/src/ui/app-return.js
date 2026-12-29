// Apps going to App Builder to be changed, and coming straight back (Update my site there). shared/app-handoff.js carries them.
import { appBySlug } from '../core/apps.js';
import { readTickets, sameSite, ticketFor, ticketsOf } from '../core/app-tickets.js';
import { canHandOver, handoffChannel, keysInBox, newTicket, putInBox, takeFromBox, tidyBox } from '../../../shared/app-handoff.js';
import { onChange, say, state } from '../state.js';
import { readAppUploadBytes } from './app-upload.js';
import { putAppInPlace } from './app-replace.js';

const TICKETS = 'site-builder.app-tickets';
const read = () => { try { return readTickets(localStorage.getItem(TICKETS)); } catch { return {}; } };
const write = (all) => { try { localStorage.setItem(TICKETS, JSON.stringify(all)); return true; } catch { return false; } };
const before = () => (state.key === state.loadedAs ? state.keyBefore : null); // the open site's name last visit

export { canHandOver };
// null when it can't be remembered: then it's Save there, and Replace… here
export function ticketForApp(slug) {
  const { ticket, all } = ticketFor(read(), { slug, key: state.key, before: before(), id: newTicket() });
  return write(all) ? ticket : null;
}
export const sendToEdit = (ticket, bytes, name) => putInBox(`to-app:${ticket}`, { bytes, name });

let channel = null, busy = false, again = false;
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

async function look(redraw) {
  if (busy) { again = true; return; }
  busy = true;
  try {
    do {
      again = false;
      const waiting = new Set((await keysInBox()).filter((k) => String(k).startsWith('to-site:')));
      if (!waiting.size) continue;
      for (const { ticket, here } of ticketsOf(read(), state.key)) {
        if (!waiting.has(`to-site:${ticket}`)) continue;
        if (!here) await wait(500); // the tab it was opened from goes first
        const mine = () => ticketsOf(read(), state.key).find((t) => t.ticket === ticket);
        if (!mine()) continue; // another site was opened here meanwhile
        const got = await takeFromBox(`to-site:${ticket}`);
        if (got) await putIn(ticket, mine, got, redraw);
      }
    } while (again);
  } catch { /* storage trouble: App Builder says it's still waiting */ } finally { busy = false; }
}

async function putIn(ticket, mine, got, redraw) {
  const refuse = (why) => channel.tell({ what: 'refused', ticket, why });
  const gone = 'That app isn’t in your site any more, so nothing was changed.';
  try {
    const app = await readAppUploadBytes(new Uint8Array(got.bytes), got.name);
    const slug = mine()?.slug;
    if (!slug || !appBySlug(state.project, slug)) return refuse(gone);
    const message = await putAppInPlace(slug, app, { from: 'App Builder', stillHere: () => !!mine() });
    if (!message) return refuse(gone);
    redraw();
    channel.tell({ what: 'taken', ticket });
    sayWhenSeen(message);
  } catch (e) { refuse(e?.message || 'Your site couldn’t read that app.'); }
}
// They're in App Builder's tab, and a message here fades, so it's said again when they come back
function sayWhenSeen(message) {
  if (document.visibilityState !== 'hidden') return;
  const key = state.key;
  document.addEventListener('visibilitychange', () => { if (state.key === key) say(message); }, { once: true });
}

// redraw: show the App part's settings again
export function watchForApps(redraw) {
  const kept = read(), all = sameSite(kept, before(), state.key);
  if (all !== kept) write(all);
  const go = () => look(redraw);
  channel = handoffChannel((m) => { if (m.what === 'sent') go(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') go(); });
  let key = state.key;
  onChange(() => { if (state.key !== key) { key = state.key; go(); } }); // another site, from Recent or Undo
  tidyBox().catch(() => {}).then(go);
}
