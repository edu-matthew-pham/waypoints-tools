// Update my site: an app opened from a website in Site Builder goes straight back into it (shared/app-handoff.js).
// The button belongs to that one app, known by its appId, so New, a template or an app from Recent never goes to the site by
// mistake. It's kept for this tab, so a refresh doesn't lose it.
import { appIdOf, setAppId } from './records.js';
import { buildSave } from './project-file.js';
import { handoffChannel, isTicket, putInBox, takeFromBox } from '../../shared/app-handoff.js';

const KEY = 'appbuilder.site', ANSWER = 3000;
const session = (fn) => { try { return fn(sessionStorage); } catch { return null; } };

export function createSiteReturn({ getProject, notify, redraw, onTaken = () => {}, hasKept = () => false }) {
  let link = null; // { ticket, appId: this copy's, was: the id it has in the site }
  try { const l = JSON.parse(session((s) => s.getItem(KEY)) || 'null'); if (isTicket(l?.ticket) && l.appId) link = l; } catch { /* none */ }
  let sending = false, timer = 0;
  const showing = () => !!link && appIdOf(getProject()) === link.appId;
  const done = () => { clearTimeout(timer); sending = false; redraw(); };
  const channel = handoffChannel((m) => {
    if (m.ticket !== link?.ticket) return;
    if (m.what === 'taken') { done(); onTaken(); notify('Your site is updated. Go back to its tab to see it.' + (hasKept() ? ' What you typed while running the app stays here.' : '')); }
    if (m.what === 'refused') { done(); notify(m.why || 'Your site couldn’t take that app. Press Save here, then Replace… in Site Builder.'); }
  });
  return {
    showing, sending: () => sending,
    start(ticket, was = null) {
      link = { ticket, appId: appIdOf(getProject()), was };
      session((s) => s.setItem(KEY, JSON.stringify(link)));
      redraw();
    },
    async send() {
      if (sending || !showing()) return;
      sending = true; redraw();
      try {
        const p = structuredClone(getProject());
        if (link.was) setAppId(p, link.was); // so visitors keep what the app has kept for them
        const file = await buildSave(p); // never what was typed while running it
        if (file.missing) throw new Error('One of its pictures or sounds isn’t in this browser.');
        const bytes = typeof file.data === 'string' ? new TextEncoder().encode(file.data) : file.data;
        await putInBox(`to-site:${link.ticket}`, { bytes, name: file.filename });
        timer = setTimeout(() => { done(); notify('Your changes are ready, but your site isn’t open. Open it in Site Builder in this browser, and they’ll go in.'); }, ANSWER);
        channel.tell({ what: 'sent', ticket: link.ticket });
      } catch (e) { done(); notify(`Your site couldn’t be updated. ${e?.message || ''} You can press Save here, then Replace… in Site Builder.`.replace(/ +/g, ' ')); }
    },
    // An app Site Builder left for us. It may still be on its way
    async collect(ticket) {
      for (let i = 0; i < 40; i++) {
        const got = await takeFromBox(`to-app:${ticket}`);
        if (got) return new Uint8Array(got.bytes);
        await new Promise((ok) => setTimeout(ok, 200));
      }
      return null;
    },
  };
}
