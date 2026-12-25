// What an app and the web page it's in say to each other: App Builder's side. No page needed, so core/ could use it.
//   project.webPage   nothing, or { sends: 'chordChosen', listens: 'showChord', choices: { chordChosen: ['C', 'F', 'G'] } }
// To the app's events the page is one more Embed, called WebPage, with nothing on the screen. So the blocks for an Embed do
// the work: "WebPage sends showChord", WebPage.showChord, and "Send chordChosen = … to WebPage".
import { messageNames, plainValue } from '../../../../app-builder/src/core/embed-bridge.js';

export const WEB_PAGE = 'WebPage', WEB_ID = 'web-page';
const pageObject = ({ webPage: w }) => ({ name: WEB_PAGE, kind: 'embed', instanceVars: [], instances: [{ id: WEB_ID, text: '', page: '', x: 0, y: 0, w: 0, h: 0, visible: false, vars: {}, sends: w.listens || '', listens: w.sends || '' }] });
export const withWebPage = (project, screen) => (project?.webPage && screen && !screen.objects?.some((o) => o.name === WEB_PAGE) ? { ...screen, objects: [...(screen.objects || []), pageObject(project)] } : screen);
export const projectWithWebPage = (project) => (project?.webPage ? { ...project, screens: project.screens.map((s) => withWebPage(project, s)) } : project);

export const cleanChoices = (text) => [...new Set(String(text ?? '').split(',').map((t) => t.trim()).filter(Boolean))].slice(0, 30);
// What Site Builder keeps about an app's messages, so it can offer them in lists
export function messageFacts(project) {
  const w = project.webPage;
  if (!w) return {};
  const sends = messageNames(w.sends), listens = messageNames(w.listens), choices = Object.fromEntries([...sends, ...listens].filter((n) => w.choices?.[n]?.length).map((n) => [n, w.choices[n]]));
  return { messages: { sends, listens, choices } };
}
// One message, checked: a name on the list, one plain value, and one of its choices if it has any
export function readPageMessage(data, names, choices = {}) {
  if (!data || typeof data !== 'object' || !names.includes(data.name)) return null;
  const value = plainValue(data.value), allowed = choices[data.name];
  return value === undefined || (allowed?.length && !allowed.includes(String(value))) ? null : { name: data.name, value };
}

// While it runs in a page: the app says it's ready, the page answers with a private channel, and only that is used
export function connectToPage(player, project) {
  const { messages: m } = messageFacts(project);
  if (!m || parent === window) return;
  let port = null;
  addEventListener('message', (e) => {
    if (e.source !== parent || e.data?.type !== 'app-player:connect' || e.data.version !== 1 || !e.ports[0]) return;
    port?.close(); port = e.ports[0];
    port.onmessage = ({ data }) => { const ok = readPageMessage(data, m.listens, m.choices); if (ok) player.fromPage(ok.name, ok.value); };
    port.postMessage({ type: 'ready', version: 1 });
  });
  player.toPage = (name, value) => { const ok = readPageMessage({ name, value }, m.sends, m.choices); if (ok) port?.postMessage(ok); };
  parent.postMessage('app-player:ready', '*'); // says nothing else: values only ever go down the private channel
}
